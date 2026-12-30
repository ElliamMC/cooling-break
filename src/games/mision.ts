import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, age, type Player, type Tier } from '../data/players';
import { MISIONES, type Mision } from '../data/content';
import { estValue } from '../data/value';

export interface Lot { p: Player; base: number }
export interface MState {
  ids: PID[];
  budget: Record<PID, number>;
  bought: Record<PID, { p: Player; price: number }[]>;
  missions: Record<PID, string>;
  /** Lista que se muestra al acusar: misiones en juego + señuelos, mezcladas. */
  board: string[];
  out: PID[];
  lot: Lot | null;
  bid: { by: PID; amount: number } | null;
  phase: 'reveal' | 'auction' | 'sold' | 'end';
  seen: PID[];
  log: string[];
  winner: PID | null;
  used: string[];
  lotsLeft: number;
  points: Record<PID, number>;
  opts: Opts;
  mode: 'local' | 'online';
}

export function checkMission(m: Mision, items: { p: Player; price: number }[], year = new Date().getFullYear()): boolean {
  const spent = items.reduce((a, b) => a + b.price, 0);
  const ps = items.map((x) => x.p);
  return m.need.every((n) => {
    switch (n.kind) {
      case 'nat': return ps.filter((p) => p.nat === n.value).length >= n.n;
      case 'pos': return ps.filter((p) => p.pos === n.value).length >= n.n;
      case 'age+': return ps.filter((p) => !p.ret && (age(p, year) ?? 0) >= Number(n.value)).length >= n.n;
      case 'age-': return ps.filter((p) => !p.ret && (age(p, year) ?? 99) <= Number(n.value)).length >= n.n;
      case 'ret': return ps.filter((p) => p.ret).length >= n.n;
      case 'tier': return ps.filter((p) => String(p.t) === n.value).length >= n.n;
      case 'count': return ps.length >= n.n;
      case 'count-exact': return ps.length === n.n;
      case 'spent-': return spent <= Number(n.value);
      case 'spent+': return spent >= Number(n.value);
      case 'countries': return new Set(ps.map((p) => p.nat).filter(Boolean)).size >= n.n;
      case 'sameclub': {
        const c: Record<string, number> = {};
        for (const p of ps) for (const cl of new Set(p.clubs)) c[cl] = (c[cl] || 0) + 1;
        return Object.values(c).some((v) => v >= n.n);
      }
    }
    return false;
  });
}

function nextLot(s: MState, ctx: Ctx): MState {
  if (s.lotsLeft <= 0) return { ...s, lot: null, phase: 'end' };
  const tiers: Tier[] = s.opts.tiers?.length ? s.opts.tiers : [1, 2];
  const [p] = pickPlayers(ctx.db.players, 1, { tiers, exclude: new Set(s.used), filter: (x) => !!x.pos }, ctx.rng);
  if (!p) return { ...s, lot: null, phase: 'end' };
  return { ...s, lot: { p, base: estValue(p) }, bid: null, phase: 'auction', used: [...s.used, p.id], lotsLeft: s.lotsLeft - 1 };
}

export function setupMision(ctx: Ctx, opts: Opts): MState {
  const ids = ctx.seats.map((x) => x.id);
  const ms = ctx.rng.sample(MISIONES, Math.min(MISIONES.length, ids.length + 3));
  const missions = Object.fromEntries(ids.map((id, i) => [id, ms[i].id]));
  const board = ctx.rng.shuffle(ms.map((m) => m.id));
  const budget = opts.presupuesto ?? 1000;
  return {
    ids,
    budget: Object.fromEntries(ids.map((i) => [i, budget])),
    bought: Object.fromEntries(ids.map((i) => [i, []])),
    missions,
    board,
    out: [],
    lot: null,
    bid: null,
    phase: 'reveal',
    seen: [],
    log: [],
    winner: null,
    used: [],
    lotsLeft: opts.lotes ?? 40,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
    opts,
    mode: ctx.mode,
  };
}

export type MAction =
  | { t: 'seen' }
  | { t: 'bid'; amount: number }
  | { t: 'sell'; to?: PID; price?: number }
  | { t: 'skip' }
  | { t: 'accuse'; accuser: PID; target: PID; mission: string }
  | { t: 'next' };

const MIN_STEP = 5;
export const MAX_TEAM = 11;
const missionOf = (id: string) => MISIONES.find((m) => m.id === id)!;

function finish(s: MState, winner: PID, why: string): MState {
  const points = { ...s.points, [winner]: s.points[winner] + 3 };
  return { ...s, winner, points, phase: 'end', log: [...s.log, why] };
}

export function reduceMision(s: MState, a: MAction, by: By, ctx: Ctx): MState {
  switch (a.t) {
    case 'seen': {
      if (by === 'host' || s.phase !== 'reveal' || s.seen.includes(by)) return s;
      const seen = [...s.seen, by];
      const n = { ...s, seen };
      return seen.length >= s.ids.length ? nextLot(n, ctx) : n;
    }
    case 'bid': {
      if (by === 'host' || s.phase !== 'auction' || !s.lot || s.out.includes(by) || s.mode !== 'online' || s.bought[by].length >= MAX_TEAM) return s;
      const min = s.bid ? s.bid.amount + MIN_STEP : s.lot.base;
      if (a.amount < min || a.amount > s.budget[by] || a.amount % 5 !== 0) return s;
      return { ...s, bid: { by, amount: a.amount } };
    }
    case 'sell': {
      if (by !== 'host' || s.phase !== 'auction' || !s.lot) return s;
      const to = s.mode === 'online' ? s.bid?.by : a.to;
      const price = s.mode === 'online' ? s.bid?.amount : a.price;
      if (!to || price === undefined || s.out.includes(to) || price > s.budget[to] || price < s.lot.base || s.bought[to].length >= MAX_TEAM) return s;
      const bought = { ...s.bought, [to]: [...s.bought[to], { p: s.lot.p, price }] };
      const budget = { ...s.budget, [to]: s.budget[to] - price };
      const n: MState = { ...s, bought, budget, phase: 'sold', log: [...s.log, `${s.lot.p.n} → @${to} por ${price} M`] };
      if (checkMission(missionOf(s.missions[to]), bought[to])) return finish(n, to, `@${to} cumplió su misión`);
      return n;
    }
    case 'skip':
      if (by !== 'host' || s.phase !== 'auction') return s;
      return nextLot({ ...s, log: s.lot ? [...s.log, `${s.lot.p.n} quedó sin dueño`] : s.log }, ctx);
    case 'next':
      if (by !== 'host' || s.phase !== 'sold') return s;
      return nextLot(s, ctx);
    case 'accuse': {
      if (s.phase === 'end' || s.phase === 'reveal') return s;
      const accuser = s.mode === 'online' ? by : a.accuser;
      if (accuser === 'host' || (s.mode === 'online' && by === 'host')) return s;
      if (s.out.includes(accuser) || s.out.includes(a.target) || accuser === a.target) return s;
      const right = s.missions[a.target] === a.mission;
      const loser = right ? a.target : accuser;
      const out = [...s.out, loser];
      const n = { ...s, out, log: [...s.log, right ? `@${accuser} descubrió la misión de @${a.target}` : `@${accuser} se equivocó al acusar a @${a.target}`] };
      const alive = s.ids.filter((id) => !out.includes(id));
      if (alive.length === 1) return finish(n, alive[0], `@${alive[0]} es el último en pie`);
      if (n.bid && out.includes(n.bid.by)) n.bid = null;
      return n;
    }
  }
  return s;
}

export function pendingMision(s: MState): PID[] {
  return s.phase === 'reveal' ? s.ids.filter((id) => !s.seen.includes(id)) : [];
}

export function viewMision(s: MState, me: PID | null) {
  const done = s.phase === 'end';
  return {
    phase: s.phase,
    myMission: me && s.missions[me] ? missionOf(s.missions[me]).text : null,
    board: s.board.map((id) => ({ id, text: missionOf(id).text })),
    budget: s.budget,
    bought: Object.fromEntries(Object.entries(s.bought).map(([k, v]) => [k, v.map((x) => ({ n: x.p.n, nat: x.p.nat, pos: x.p.pos, price: x.price }))])),
    out: s.out,
    lot: s.lot ? { n: s.lot.p.n, nat: s.lot.p.nat, pos: s.lot.p.pos, club: s.lot.p.club, ret: s.lot.p.ret, base: s.lot.base } : null,
    bid: s.bid,
    log: s.log.slice(-6),
    winner: s.winner,
    lotsLeft: s.lotsLeft,
    missions: done ? Object.fromEntries(Object.entries(s.missions).map(([k, v]) => [k, missionOf(v).text])) : null,
    points: s.points,
    pending: pendingMision(s),
  };
}
export type MView = ReturnType<typeof viewMision>;

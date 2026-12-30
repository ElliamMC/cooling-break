import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, type Player, type Tier } from '../data/players';

export interface Claim { by: PID; kind: 'objetiva' | 'subjetiva'; text: string }
export interface JState {
  ids: PID[];
  ronda: number;
  total: number;
  cards: Record<PID, Pick<Player, 'id' | 'n' | 'nat' | 'club' | 'pos'>>;
  claims: Record<PID, [string, string] | undefined>;
  phase: 'write' | 'judge' | 'claimResult' | 'end';
  order: Claim[];
  idx: number;
  votes: Record<PID, PID>;
  lastWinner: PID | null;
  points: Record<PID, number>;
  used: string[];
  opts: Opts;
  mode: 'local' | 'online';
}

function deal(s: Pick<JState, 'ids' | 'used' | 'opts'>, ctx: Ctx) {
  const tiers: Tier[] = s.opts.tiers?.length ? s.opts.tiers : [1];
  const ps = pickPlayers(ctx.db.players, s.ids.length, { tiers, exclude: new Set(s.used) }, ctx.rng);
  const cards: JState['cards'] = {};
  s.ids.forEach((id, i) => {
    const p = ps[i % ps.length];
    cards[id] = { id: p.id, n: p.n, nat: p.nat, club: p.club, pos: p.pos };
  });
  return { cards, used: [...s.used, ...ps.map((p) => p.id)] };
}

export function setupJuzgado(ctx: Ctx, opts: Opts): JState {
  const ids = ctx.seats.map((x) => x.id);
  const base = { ids, used: [] as string[], opts };
  return {
    ...base,
    ...deal(base, ctx),
    ronda: 1,
    total: opts.rondas ?? 3,
    claims: {},
    phase: 'write',
    order: [],
    idx: 0,
    votes: {},
    lastWinner: null,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
    mode: ctx.mode,
  };
}

export type JAction =
  | { t: 'claims'; obj: string; sub: string }
  | { t: 'vote'; target: PID }
  | { t: 'decide'; target: PID }
  | { t: 'next' };

function finishClaim(s: JState, winner: PID): JState {
  const points = { ...s.points, [winner]: s.points[winner] + 1 };
  return { ...s, points, lastWinner: winner, phase: 'claimResult', votes: {} };
}

export function reduceJuzgado(s: JState, a: JAction, by: By, ctx: Ctx): JState {
  switch (a.t) {
    case 'claims': {
      if (by === 'host' || s.phase !== 'write' || s.claims[by]) return s;
      const obj = a.obj.trim().slice(0, 140), sub = a.sub.trim().slice(0, 140);
      if (!obj || !sub) return s;
      const claims = { ...s.claims, [by]: [obj, sub] as [string, string] };
      if (s.ids.some((id) => !claims[id])) return { ...s, claims };
      const order: Claim[] = [];
      for (const id of ctx.rng.shuffle(s.ids)) {
        order.push({ by: id, kind: 'objetiva', text: claims[id]![0] }, { by: id, kind: 'subjetiva', text: claims[id]![1] });
      }
      return { ...s, claims, order, idx: 0, phase: 'judge', votes: {} };
    }
    case 'vote': {
      if (by === 'host' || s.phase !== 'judge' || s.mode !== 'online' || !s.ids.includes(a.target)) return s;
      const votes = { ...s.votes, [by]: a.target };
      if (Object.keys(votes).length < s.ids.length) return { ...s, votes };
      const c: Record<string, number> = {};
      for (const t of Object.values(votes)) c[t] = (c[t] || 0) + 1;
      const max = Math.max(...Object.values(c));
      const top = Object.keys(c).filter((k) => c[k] === max);
      // Empate: gana el autor si está entre los empatados; si no, el primero en la mesa.
      const author = s.order[s.idx].by;
      const w = top.includes(author) ? author : s.ids.find((id) => top.includes(id))!;
      return finishClaim({ ...s, votes }, w);
    }
    case 'decide':
      if (by !== 'host' || s.phase !== 'judge' || !s.ids.includes(a.target)) return s;
      return finishClaim(s, a.target);
    case 'next': {
      if (by !== 'host' || s.phase !== 'claimResult') return s;
      if (s.idx + 1 < s.order.length) return { ...s, idx: s.idx + 1, phase: 'judge', lastWinner: null };
      if (s.ronda >= s.total) return { ...s, phase: 'end' };
      return { ...s, ...deal(s, ctx), ronda: s.ronda + 1, claims: {}, phase: 'write', order: [], idx: 0, lastWinner: null };
    }
  }
  return s;
}

export function pendingJuzgado(s: JState): PID[] {
  if (s.phase === 'write') return s.ids.filter((id) => !s.claims[id]);
  if (s.phase === 'judge' && s.mode === 'online') return s.ids.filter((id) => !(id in s.votes));
  return [];
}

export function viewJuzgado(s: JState, me: PID | null) {
  const open = s.phase !== 'write';
  return {
    phase: s.phase,
    ronda: s.ronda,
    total: s.total,
    myCard: me ? s.cards[me] ?? null : null,
    sent: me ? !!s.claims[me] : false,
    /** Las cartas de todos solo se muestran cuando ya escribieron todos. */
    cards: open ? s.cards : null,
    claim: open && s.order[s.idx] ? s.order[s.idx] : null,
    idx: s.idx,
    nClaims: s.order.length,
    voted: Object.keys(s.votes),
    myVote: me ? s.votes[me] ?? null : null,
    lastWinner: s.lastWinner,
    points: s.points,
    pending: pendingJuzgado(s),
  };
}
export type JView = ReturnType<typeof viewJuzgado>;

/**
 * Subasta futbolera: todos arman un 4-3-3 con el mismo presupuesto.
 * Los jugadores salen tapados: solo se ve el puesto y un valor estimado. Se puja de 5 en 5.
 * Al final se destapan los onces y se vota el mejor.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, type Player, type Pos, type Tier } from '../data/players';
import { estValue } from '../data/value';
import { natOf } from '../data/clues';

const NEED: Record<Pos, number> = { POR: 1, DEF: 4, MED: 3, DEL: 3 };
const ORDER: Pos[] = ['POR', 'DEF', 'MED', 'DEL'];
const BASE: Record<Pos, number> = { POR: 30, DEF: 30, MED: 50, DEL: 70 };
export const POS_NAME: Record<Pos, string> = { POR: 'Arquero', DEF: 'Defensa', MED: 'Mediocampista', DEL: 'Delantero' };

export interface SLot { name: string; pos: Pos; value: number; nat: string; club: string; base: number }
export interface SState {
  ids: PID[];
  lots: SLot[];
  idx: number;
  budget: Record<PID, number>;
  teams: Record<PID, { name: string; pos: Pos; price: number }[]>;
  bid: { by: PID; amount: number } | null;
  sealed: Record<PID, number>;
  secreta: boolean;
  pista: boolean;
  phase: 'auction' | 'sold' | 'vote' | 'end';
  last: { name: string; by: PID | null; price: number } | null;
  votes: Record<PID, PID>;
  points: Record<PID, number>;
}

export function setupSubasta(ctx: Ctx, o: Opts): SState {
  const ids = ctx.seats.map((s) => s.id);
  const tiers: Tier[] = o.tiers?.length ? o.tiers : [1, 2];
  const used = new Set<string>();
  const lots: SLot[] = [];
  for (const pos of ORDER) {
    const n = NEED[pos] * ids.length + Math.max(2, ids.length);
    const ps = pickPlayers(ctx.db.players, n, { tiers, exclude: used, filter: (p: Player) => p.pos === pos }, ctx.rng);
    for (const p of ps) {
      used.add(p.id);
      const value = estValue(p);
      lots.push({ name: p.n, pos, value, nat: natOf(p), club: p.club || p.clubs.slice(-1)[0] || '', base: o.precio === 'valor' ? value : BASE[pos] });
    }
  }
  const budget = o.presupuesto ?? 1000;
  return {
    ids, lots, idx: 0, budget: Object.fromEntries(ids.map((i) => [i, budget])), teams: Object.fromEntries(ids.map((i) => [i, []])),
    bid: null, sealed: {}, secreta: !!o.secreta, pista: o.pista ?? true, phase: 'auction', last: null, votes: {},
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type SAction =
  | { t: 'bid'; amount: number; pid?: PID }
  | { t: 'sell' }
  | { t: 'next' }
  | { t: 'vote'; target: PID };

const needs = (s: SState, pid: PID, pos: Pos) => s.teams[pid].filter((x) => x.pos === pos).length < NEED[pos];
const slotsLeft = (s: SState, pid: PID) => 11 - s.teams[pid].length;
/** Lo máximo que puede pagar sin quedarse sin plata para completar el once (5 por puesto que falta). */
export const maxBid = (s: SState, pid: PID) => s.budget[pid] - 5 * Math.max(0, slotsLeft(s, pid) - 1);
export const canBid = (s: SState, pid: PID) => {
  const lot = s.lots[s.idx];
  return !!lot && needs(s, pid, lot.pos) && maxBid(s, pid) >= Math.max(lot.base, (s.bid?.amount ?? 0) + 5);
};
export const eligible = (s: SState) => s.ids.filter((id) => { const lot = s.lots[s.idx]; return lot && needs(s, id, lot.pos) && maxBid(s, id) >= lot.base; });

function skipToUseful(s: SState): SState {
  let idx = s.idx;
  while (idx < s.lots.length && !s.ids.some((id) => needs(s, id, s.lots[idx].pos) && maxBid(s, id) >= s.lots[idx].base)) idx++;
  if (idx >= s.lots.length || s.ids.every((id) => slotsLeft(s, id) === 0)) return { ...s, idx, phase: 'vote', bid: null, sealed: {} };
  return { ...s, idx, phase: 'auction', bid: null, sealed: {} };
}

function sold(s: SState, by: PID | null, price: number): SState {
  const lot = s.lots[s.idx];
  if (!by) return { ...s, phase: 'sold', last: { name: lot.name, by: null, price: 0 } };
  return {
    ...s, phase: 'sold', last: { name: lot.name, by, price },
    budget: { ...s.budget, [by]: s.budget[by] - price },
    teams: { ...s.teams, [by]: [...s.teams[by], { name: lot.name, pos: lot.pos, price }] },
  };
}

export function reduceSubasta(s: SState, a: SAction, by: By, ctx: Ctx): SState {
  if (s.phase === 'end') return s;
  const lot = s.lots[s.idx];
  switch (a.t) {
    case 'bid': {
      if (s.phase !== 'auction' || !lot) return s;
      const pid = by === 'host' && ctx.mode === 'local' ? a.pid : by;
      if (!pid || pid === 'host' || !s.ids.includes(pid)) return s;
      const amount = Math.round(a.amount / 5) * 5;
      if (s.secreta) {
        if (pid in s.sealed || !needs(s, pid, lot.pos) || amount < lot.base || amount > maxBid(s, pid)) return s;
        const sealed = { ...s.sealed, [pid]: amount };
        const el = eligible(s);
        if (!el.every((id) => id in sealed)) return { ...s, sealed };
        const best = Object.entries(sealed).sort((x, y) => y[1] - x[1])[0];
        return sold({ ...s, sealed }, best[0], best[1]);
      }
      if (!canBid(s, pid) || amount < Math.max(lot.base, (s.bid?.amount ?? 0) + 5) || amount > maxBid(s, pid)) return s;
      return { ...s, bid: { by: pid, amount } };
    }
    case 'sell':
      // "A la una, a las dos... ¡vendido!" (o nadie lo quiso).
      if (by !== 'host' || s.phase !== 'auction') return s;
      if (s.secreta) {
        const best = Object.entries(s.sealed).sort((x, y) => y[1] - x[1])[0];
        return sold(s, best?.[0] ?? null, best?.[1] ?? 0);
      }
      return sold(s, s.bid?.by ?? null, s.bid?.amount ?? 0);
    case 'next':
      if (by !== 'host' || s.phase !== 'sold') return s;
      return skipToUseful({ ...s, idx: s.idx + 1, last: null });
    case 'vote': {
      if (s.phase !== 'vote' || by === 'host' || !s.ids.includes(by) || s.votes[by] || a.target === by || !s.ids.includes(a.target)) return s;
      const votes = { ...s.votes, [by]: a.target };
      if (Object.keys(votes).length < s.ids.length) return { ...s, votes };
      const count: Record<PID, number> = Object.fromEntries(s.ids.map((i) => [i, 0]));
      Object.values(votes).forEach((t) => count[t]++);
      const max = Math.max(...Object.values(count));
      const points = { ...s.points };
      for (const id of s.ids) points[id] += count[id] * 2 + (count[id] === max && max > 0 ? 3 : 0);
      return { ...s, votes, points, phase: 'end' };
    }
  }
  return s;
}

export function pendingSubasta(s: SState): PID[] {
  if (s.phase === 'vote') return s.ids.filter((id) => !s.votes[id]);
  if (s.phase === 'auction' && s.secreta) return eligible(s).filter((id) => !(id in s.sealed));
  return [];
}

export function viewSubasta(s: SState, me: PID | null) {
  const lot = s.lots[s.idx];
  return {
    phase: s.phase, idx: s.idx, total: s.lots.length, secreta: s.secreta,
    lot: lot ? { pos: lot.pos, value: lot.value, base: lot.base, hint: s.pista ? lot.nat : '' } : null,
    bid: s.bid, last: s.last, budget: s.budget, teams: s.teams, myMax: me ? maxBid(s, me) : 0,
    canBid: me ? canBid(s, me) : false, eligible: eligible(s), sealedBy: Object.keys(s.sealed), mySealed: me ? s.sealed[me] ?? null : null,
    votes: s.phase === 'end' ? s.votes : null, myVote: me ? s.votes[me] ?? null : null, pending: pendingSubasta(s), points: s.points, ids: s.ids,
  };
}
export type SView = ReturnType<typeof viewSubasta>;

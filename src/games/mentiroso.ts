/**
 * Mentiroso: duelo de a dos. Con una categoría, se apuesta cuántos puedes nombrar
 * ("yo nombro 5", "yo 7") hasta que uno grita "¡mentiroso!" y el otro tiene que cumplir.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { CATS_RONDA } from '../data/content';

export interface LState {
  ids: PID[];
  duels: { a: PID; b: PID; cat: string }[];
  idx: number;
  bid: { by: PID; n: number } | null;
  turn: PID; // a quién le toca subir o acusar
  phase: 'bid' | 'prove' | 'result' | 'end';
  winner: PID | null;
  seconds: number;
  points: Record<PID, number>;
}

export function setupMentiroso(ctx: Ctx, o: Opts): LState {
  const ids = ctx.seats.map((s) => s.id);
  const pairs: [PID, PID][] = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]]);
  const n = Math.min(o.duelos ?? 6, pairs.length) || 1;
  const picked = ctx.rng.shuffle(pairs).slice(0, n);
  const cats = ctx.rng.sample(CATS_RONDA, picked.length);
  const duels = picked.map(([a, b], i) => (ctx.rng.next() < 0.5 ? { a, b, cat: cats[i] } : { a: b, b: a, cat: cats[i] }));
  return {
    ids, duels, idx: 0, bid: null, turn: duels[0].a, phase: 'bid', winner: null, seconds: o.segundos ?? 45,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type LAction = { t: 'bid'; n: number } | { t: 'liar' } | { t: 'proved'; ok: boolean } | { t: 'next' };

export function reduceMentiroso(s: LState, a: LAction, by: By, ctx: Ctx): LState {
  const d = s.duels[s.idx];
  if (!d || s.phase === 'end') return s;
  const canTurn = by === s.turn || (by === 'host' && ctx.mode === 'local');
  const other = (p: PID) => (p === d.a ? d.b : d.a);
  switch (a.t) {
    case 'bid': {
      if (s.phase !== 'bid' || !canTurn) return s;
      const n = Math.floor(a.n);
      if (!(n >= 1 && n <= 50) || (s.bid && n <= s.bid.n)) return s;
      return { ...s, bid: { by: s.turn, n }, turn: other(s.turn) };
    }
    case 'liar':
      if (s.phase !== 'bid' || !canTurn || !s.bid) return s;
      return { ...s, phase: 'prove' };
    case 'proved': {
      // Lo decide el anfitrión (o el grupo en voz alta) después de escuchar la lista.
      if (by !== 'host' || s.phase !== 'prove' || !s.bid) return s;
      const winner = a.ok ? s.bid.by : other(s.bid.by);
      return { ...s, phase: 'result', winner, points: { ...s.points, [winner]: s.points[winner] + 3 } };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'result') return s;
      if (s.idx + 1 >= s.duels.length) return { ...s, phase: 'end' };
      const nd = s.duels[s.idx + 1];
      return { ...s, idx: s.idx + 1, bid: null, turn: nd.a, phase: 'bid', winner: null };
    }
  }
  return s;
}

export const pendingMentiroso = (_s: LState): PID[] => [];

export function viewMentiroso(s: LState, _me: PID | null) {
  const d = s.duels[s.idx];
  return { ...s, duel: d ?? null, total: s.duels.length };
}
export type LView = ReturnType<typeof viewMentiroso>;

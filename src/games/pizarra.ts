/** Pizarra: pregunta con respuesta en número. Cada uno escribe el suyo; el más cercano suma 5, luego 4, 3... */
import type { By, Ctx, Opts, PID } from '../core/types';
import { genNumeric } from '../data/preguntas';

export interface ZState {
  ids: PID[];
  qs: { q: string; a: number }[];
  idx: number;
  bets: Record<PID, number>;
  phase: 'write' | 'reveal' | 'end';
  points: Record<PID, number>;
  last: Record<PID, number>;
}

export function setupPizarra(ctx: Ctx, o: Opts): ZState {
  const ids = ctx.seats.map((s) => s.id);
  return { ids, qs: genNumeric(ctx.db.players, ctx.rng, o.preguntas ?? 10), idx: 0, bets: {}, phase: 'write', points: Object.fromEntries(ids.map((i) => [i, 0])), last: {} };
}

export type ZAction = { t: 'bet'; n: number } | { t: 'next' };

/** Puntos por cercanía. Empatados reciben lo mismo. El más lejos, 0. */
export function rankPoints(bets: Record<PID, number>, a: number): Record<PID, number> {
  const ids = Object.keys(bets);
  const dist = (id: PID) => Math.abs(bets[id] - a);
  const sorted = [...new Set(ids.map(dist))].sort((x, y) => x - y);
  const out: Record<PID, number> = {};
  for (const id of ids) {
    const r = sorted.indexOf(dist(id));
    out[id] = ids.length > 1 && r === sorted.length - 1 && sorted.length > 1 ? 0 : Math.max(0, 5 - r);
  }
  return out;
}

export function reducePizarra(s: ZState, a: ZAction, by: By, _ctx: Ctx): ZState {
  switch (a.t) {
    case 'bet': {
      if (s.phase !== 'write' || by === 'host' || !s.ids.includes(by) || by in s.bets) return s;
      const n = Math.round(Number(a.n));
      if (!Number.isFinite(n) || n < 0 || n > 100000) return s;
      const bets = { ...s.bets, [by]: n };
      if (Object.keys(bets).length < s.ids.length) return { ...s, bets };
      const last = rankPoints(bets, s.qs[s.idx].a);
      const points = { ...s.points };
      for (const id of s.ids) points[id] += last[id];
      return { ...s, bets, last, points, phase: 'reveal' };
    }
    case 'next':
      if (by !== 'host' || s.phase !== 'reveal') return s;
      if (s.idx + 1 >= s.qs.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, bets: {}, last: {}, phase: 'write' };
  }
  return s;
}

export const pendingPizarra = (s: ZState): PID[] => (s.phase === 'write' ? s.ids.filter((id) => !(id in s.bets)) : []);

export function viewPizarra(s: ZState, me: PID | null) {
  const q = s.qs[s.idx];
  const open = s.phase !== 'write';
  return {
    phase: s.phase, idx: s.idx, total: s.qs.length, q: q?.q ?? '', a: open ? q?.a ?? null : null,
    bets: open ? s.bets : null, myBet: me ? s.bets[me] ?? null : null, last: s.last, points: s.points, pending: pendingPizarra(s),
  };
}
export type ZView = ReturnType<typeof viewPizarra>;

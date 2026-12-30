/**
 * Buscaminas: 16 jugadores para una categoría. 12 la cumplen y 4 son bombas.
 * Por turnos se destapa una casilla: si cumple, +2 y sigues; si es bomba, pasa el turno.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import type { Player } from '../data/players';
import { CLUBES_TABLERO, EXTRA_CRITS, PAISES_TABLERO, clubCrit, natCrit, type Crit } from '../data/criterios';

export interface Tile { name: string; good: boolean; open: boolean; by?: PID }
export interface BState {
  ids: PID[];
  boards: { label: string; tiles: Tile[] }[];
  idx: number;
  turn: number;
  phase: 'play' | 'done' | 'end';
  points: Record<PID, number>;
}

/** Arma un tablero: bombas parecidas (mismo nivel de fama) para que no sea obvio. */
export function makeBoard(list: Player[], crit: Crit, tiers: number[], ctx: Ctx): { label: string; tiles: Tile[] } | null {
  const pool = list.filter((p) => tiers.includes(p.t));
  const good = ctx.rng.sample(pool.filter(crit.test), 12);
  if (good.length < 12) return null;
  const goodNats = new Set(good.map((p) => p.nat));
  const near = pool.filter((p) => !crit.test(p) && goodNats.has(p.nat));
  const bad = ctx.rng.sample(near.length >= 4 ? near : pool.filter((p) => !crit.test(p)), 4);
  if (bad.length < 4) return null;
  const tiles = ctx.rng.shuffle([...good.map((p) => ({ name: p.n, good: true, open: false })), ...bad.map((p) => ({ name: p.n, good: false, open: false }))]);
  return { label: crit.label, tiles };
}

export function setupBuscaminas(ctx: Ctx, o: Opts): BState {
  const ids = ctx.seats.map((s) => s.id);
  const tiers = o.tiers ?? [1, 2];
  const crits = ctx.rng.shuffle([...CLUBES_TABLERO.map(clubCrit), ...PAISES_TABLERO.map(natCrit), ...EXTRA_CRITS]);
  const boards: BState['boards'] = [];
  for (const c of crits) {
    if (boards.length >= (o.tableros ?? 3)) break;
    const b = makeBoard(ctx.db.players, c, tiers, ctx) ?? makeBoard(ctx.db.players, c, [1, 2, 3], ctx);
    if (b) boards.push(b);
  }
  return { ids, boards, idx: 0, turn: 0, phase: 'play', points: Object.fromEntries(ids.map((i) => [i, 0])) };
}

export type BAction = { t: 'open'; i: number } | { t: 'next' };

export function reduceBuscaminas(s: BState, a: BAction, by: By, ctx: Ctx): BState {
  const b = s.boards[s.idx];
  if (!b || s.phase === 'end') return s;
  const who = s.ids[s.turn];
  switch (a.t) {
    case 'open': {
      if (s.phase !== 'play' || !(by === who || (by === 'host' && ctx.mode === 'local'))) return s;
      const t = b.tiles[a.i];
      if (!t || t.open) return s;
      const tiles = b.tiles.slice();
      tiles[a.i] = { ...t, open: true, by: who };
      const boards = s.boards.slice();
      boards[s.idx] = { ...b, tiles };
      const points = t.good ? { ...s.points, [who]: s.points[who] + 2 } : s.points;
      const allGood = tiles.filter((x) => x.good).every((x) => x.open);
      const allBad = tiles.filter((x) => !x.good).every((x) => x.open);
      const next = { ...s, boards, points, turn: t.good ? s.turn : (s.turn + 1) % s.ids.length };
      return allGood || allBad ? { ...next, phase: 'done' } : next;
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'done') return s;
      if (s.idx + 1 >= s.boards.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, phase: 'play', turn: (s.idx + 1) % s.ids.length };
    }
  }
  return s;
}

export const pendingBuscaminas = (_s: BState): PID[] => [];

export function viewBuscaminas(s: BState, _me: PID | null) {
  const b = s.boards[s.idx];
  const open = s.phase !== 'play';
  return {
    phase: s.phase, idx: s.idx, total: s.boards.length, label: b?.label ?? '', turn: s.ids[s.turn], points: s.points,
    tiles: (b?.tiles ?? []).map((t) => ({ name: t.name, open: t.open, by: t.by, good: t.open || open ? t.good : null })),
  };
}
export type BView = ReturnType<typeof viewBuscaminas>;

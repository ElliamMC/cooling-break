/**
 * Conexiones: 16 jugadores, 4 grupos de 4 con algo en común (mismo club, mismo país, mismo premio...).
 * Por turnos se eligen 4. Si es un grupo, se destapa la razón y suma: el primero 4, luego 3, 2 y 1.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import type { Player } from '../data/players';
import { CLUBES_TABLERO, EXTRA_CRITS, PAISES_TABLERO, clubCrit, natCrit, type Crit } from '../data/criterios';

export interface CxPuzzle { tiles: { name: string; g: number }[]; groups: string[]; found: number[] }
export interface CxState {
  ids: PID[];
  puzzles: CxPuzzle[];
  idx: number;
  turn: number;
  phase: 'play' | 'done' | 'end';
  last: { by: PID; ok: boolean; label?: string } | null;
  points: Record<PID, number>;
}

export function makePuzzle(list: Player[], tiers: number[], ctx: Ctx): CxPuzzle | null {
  const pool = list.filter((p) => tiers.includes(p.t));
  for (let tries = 0; tries < 60; tries++) {
    const crits: Crit[] = [
      ...ctx.rng.sample(CLUBES_TABLERO.map(clubCrit), 2),
      ...ctx.rng.sample(PAISES_TABLERO.map(natCrit), 1),
      ...ctx.rng.sample(ctx.rng.next() < 0.5 ? EXTRA_CRITS : CLUBES_TABLERO.map(clubCrit), 1),
    ];
    if (new Set(crits.map((c) => c.id)).size < 4) continue;
    const used = new Set<string>();
    const groups: Player[][] = [];
    for (const [gi, c] of crits.entries()) {
      // Cada jugador cumple solo su propio grupo, para que no haya dos respuestas posibles.
      const only = pool.filter((p) => !used.has(p.id) && c.test(p) && crits.every((o, oi) => oi === gi || !o.test(p)));
      if (only.length < 4) break;
      const g = ctx.rng.sample(only, 4);
      g.forEach((p) => used.add(p.id));
      groups.push(g);
    }
    if (groups.length < 4) continue;
    const tiles = ctx.rng.shuffle(groups.flatMap((g, gi) => g.map((p) => ({ name: p.n, g: gi }))));
    return { tiles, groups: crits.map((c) => c.label), found: [] };
  }
  return null;
}

export function setupConexiones(ctx: Ctx, o: Opts): CxState {
  const ids = ctx.seats.map((s) => s.id);
  const puzzles: CxPuzzle[] = [];
  for (let i = 0; i < (o.tableros ?? 3); i++) {
    const p = makePuzzle(ctx.db.players, o.tiers ?? [1, 2], ctx) ?? makePuzzle(ctx.db.players, [1, 2, 3], ctx);
    if (p) puzzles.push(p);
  }
  return { ids, puzzles, idx: 0, turn: 0, phase: 'play', last: null, points: Object.fromEntries(ids.map((i) => [i, 0])) };
}

export type CxAction = { t: 'try'; pick: number[] } | { t: 'giveup' } | { t: 'next' };

export function reduceConexiones(s: CxState, a: CxAction, by: By, ctx: Ctx): CxState {
  const pz = s.puzzles[s.idx];
  if (!pz || s.phase === 'end') return s;
  const who = s.ids[s.turn];
  switch (a.t) {
    case 'try': {
      if (s.phase !== 'play' || !(by === who || (by === 'host' && ctx.mode === 'local'))) return s;
      const pick = [...new Set(a.pick)].filter((i) => pz.tiles[i] && !pz.found.includes(pz.tiles[i].g));
      if (pick.length !== 4) return s;
      const g = pz.tiles[pick[0]].g;
      const ok = pick.every((i) => pz.tiles[i].g === g);
      const turn = (s.turn + 1) % s.ids.length;
      if (!ok) return { ...s, turn, last: { by: who, ok: false } };
      const found = [...pz.found, g];
      const pts = Math.max(1, 4 - pz.found.length);
      const puzzles = s.puzzles.slice();
      puzzles[s.idx] = { ...pz, found };
      const next: CxState = { ...s, puzzles, turn, last: { by: who, ok: true, label: pz.groups[g] }, points: { ...s.points, [who]: s.points[who] + pts } };
      return found.length >= 3 ? { ...next, puzzles: puzzles.map((p, i) => (i === s.idx ? { ...p, found: [0, 1, 2, 3] } : p)), phase: 'done' } : next;
    }
    case 'giveup':
      if (by !== 'host' || s.phase !== 'play') return s;
      return { ...s, phase: 'done', puzzles: s.puzzles.map((p, i) => (i === s.idx ? { ...p, found: [...p.found, ...[0, 1, 2, 3].filter((x) => !p.found.includes(x))] } : p)) };
    case 'next':
      if (by !== 'host' || s.phase !== 'done') return s;
      if (s.idx + 1 >= s.puzzles.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, phase: 'play', last: null };
  }
  return s;
}

export const pendingConexiones = (_s: CxState): PID[] => [];

export function viewConexiones(s: CxState, _me: PID | null) {
  const pz = s.puzzles[s.idx];
  return {
    phase: s.phase, idx: s.idx, total: s.puzzles.length, turn: s.ids[s.turn], last: s.last, points: s.points,
    tiles: pz?.tiles.map((t) => ({ name: t.name, g: pz.found.includes(t.g) ? t.g : -1 })) ?? [],
    found: pz?.found.map((g) => ({ g, label: pz.groups[g] })) ?? [],
  };
}
export type CxView = ReturnType<typeof viewConexiones>;

/**
 * Tateti futbolero: tres en raya. Cada fila y columna tiene una condición (club o país).
 * Para marcar una casilla hay que decir un jugador que cumpla las dos. Si fallas, pierdes el turno.
 * Se juega en dos equipos (con dos personas es 1 contra 1).
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { findPlayer } from '../data/players';
import { sameName } from '../data/normalize';
import { CLUBES_TABLERO, PAISES_TABLERO, clubCrit, natCrit, type Crit } from '../data/criterios';

export interface TTState {
  ids: PID[];
  teams: [PID[], PID[]];
  rows: string[][]; // por partida: 3 filas
  cols: string[][];
  idx: number;
  cells: ({ team: 0 | 1; name: string } | null)[];
  turnTeam: 0 | 1;
  turnIdx: [number, number];
  claim: { cell: number; text: string; by: PID } | null;
  phase: 'play' | 'check' | 'done' | 'end';
  winner: 0 | 1 | 'empate' | null;
  last: string | null;
  points: Record<PID, number>;
}

const critById = (id: string): Crit => (id.startsWith('c:') ? clubCrit(id.slice(2)) : natCrit(id.slice(2)));
export const critLabel = (id: string) => critById(id).short;

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];

function makeGrid(ctx: Ctx): { rows: string[]; cols: string[] } {
  const clubs = CLUBES_TABLERO.map((c) => 'c:' + c);
  const nats = PAISES_TABLERO.slice(0, 16).map((n) => 'n:' + n);
  const list = ctx.db.players;
  for (let tries = 0; tries < 200; tries++) {
    const rows = ctx.rng.sample(clubs, 3);
    const colPool = ctx.rng.next() < 0.5 ? nats : clubs.filter((c) => !rows.includes(c));
    const cols = ctx.rng.sample(colPool, 3);
    const ok = rows.every((r) => cols.every((c) => {
      const a = critById(r), b = critById(c);
      return list.filter((p) => p.t <= 2 && a.test(p) && b.test(p)).length >= 2;
    }));
    if (ok) return { rows, cols };
  }
  return { rows: ['c:Real Madrid', 'c:Barcelona', 'c:Milan'], cols: ['n:Brasil', 'n:Argentina', 'n:Francia'] };
}

export function setupTateti(ctx: Ctx, o: Opts): TTState {
  const ids = ctx.seats.map((s) => s.id);
  const sh = ctx.rng.shuffle(ids);
  const teams: [PID[], PID[]] = [sh.filter((_, i) => i % 2 === 0), sh.filter((_, i) => i % 2 === 1)];
  const n = o.partidas ?? 3;
  const rows: string[][] = [], cols: string[][] = [];
  for (let i = 0; i < n; i++) { const g = makeGrid(ctx); rows.push(g.rows); cols.push(g.cols); }
  return {
    ids, teams, rows, cols, idx: 0, cells: Array(9).fill(null), turnTeam: 0, turnIdx: [0, 0], claim: null,
    phase: 'play', winner: null, last: null, points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type TTAction = { t: 'claim'; cell: number; text: string } | { t: 'judge'; ok: boolean } | { t: 'next' };

export const playerOf = (s: TTState) => s.teams[s.turnTeam][s.turnIdx[s.turnTeam] % s.teams[s.turnTeam].length];

function finish(s: TTState): TTState {
  const line = LINES.find((l) => l.every((i) => s.cells[i] && s.cells[i]!.team === s.cells[l[0]]!.team));
  const points = { ...s.points };
  if (line) {
    const w = s.cells[line[0]]!.team;
    for (const p of s.teams[w]) points[p] += 3;
    return { ...s, points, phase: 'done', winner: w };
  }
  if (s.cells.every(Boolean)) {
    for (const p of s.ids) points[p] += 1;
    return { ...s, points, phase: 'done', winner: 'empate' };
  }
  return s;
}

function passTurn(s: TTState): TTState {
  const ti: [number, number] = [...s.turnIdx] as [number, number];
  ti[s.turnTeam]++;
  return { ...s, turnTeam: (1 - s.turnTeam) as 0 | 1, turnIdx: ti, claim: null, phase: 'play' };
}

function place(s: TTState, cell: number, name: string): TTState {
  const cells = s.cells.slice();
  cells[cell] = { team: s.turnTeam, name };
  const f = finish({ ...s, cells, last: null });
  return f.phase === 'done' ? f : passTurn(f);
}

export function reduceTateti(s: TTState, a: TTAction, by: By, ctx: Ctx): TTState {
  if (s.phase === 'end') return s;
  const who = playerOf(s);
  switch (a.t) {
    case 'claim': {
      if (s.phase !== 'play' || !(by === who || (by === 'host' && ctx.mode === 'local'))) return s;
      if (a.cell < 0 || a.cell > 8 || s.cells[a.cell]) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      if (s.cells.some((c) => c && sameName(text, c.name))) return { ...passTurn(s), last: `"${text}" ya está en el tablero. Pierde el turno.` };
      const r = critById(s.rows[s.idx][Math.floor(a.cell / 3)]), c = critById(s.cols[s.idx][a.cell % 3]);
      const p = findPlayer(ctx.db.players, text, sameName, (x) => r.test(x) && c.test(x));
      if (p) return place(s, a.cell, p.n);
      // No está en la base con esas dos condiciones: decide el rival.
      return { ...s, phase: 'check', claim: { cell: a.cell, text, by: who } };
    }
    case 'judge': {
      if (s.phase !== 'check' || !s.claim) return s;
      const rival = s.teams[1 - s.turnTeam];
      if (!(by === 'host' || rival.includes(by))) return s;
      if (a.ok) return place(s, s.claim.cell, s.claim.text);
      return { ...passTurn(s), last: `"${s.claim.text}" no vale. Pierde el turno.` };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'done') return s;
      if (s.idx + 1 >= s.rows.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, cells: Array(9).fill(null), turnTeam: ((s.idx + 1) % 2) as 0 | 1, claim: null, phase: 'play', winner: null, last: null };
    }
  }
  return s;
}

export const pendingTateti = (_s: TTState): PID[] => [];

export function viewTateti(s: TTState, _me: PID | null) {
  return {
    phase: s.phase, idx: s.idx, total: s.rows.length, teams: s.teams, cells: s.cells, turnTeam: s.turnTeam, player: playerOf(s),
    rows: s.rows[s.idx]?.map(critLabel) ?? [], cols: s.cols[s.idx]?.map(critLabel) ?? [], claim: s.claim,
    winner: s.winner, last: s.last, points: s.points,
  };
}
export type TTView = ReturnType<typeof viewTateti>;

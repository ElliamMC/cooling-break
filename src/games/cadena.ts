/**
 * Juegos de "nombra uno en tu turno": Último en pie, Bomba, Conectados, Basta y Formidable.
 * Se dice en voz alta; la web lleva el turno, el reloj, lo ya dicho y los puntos.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { CATS_RONDA } from '../data/content';
import { normalize, sameName } from '../data/normalize';
import { findPlayer } from '../data/players';

export type CVariant = 'ultimo' | 'bomba' | 'conectados' | 'basta' | 'formidable';

export interface Entry { by: PID; text: string; pts?: number; tier?: number }

export interface CState {
  variant: CVariant;
  ids: PID[];
  alive: PID[];
  out: PID[]; // orden de eliminación de la ronda
  turn: number; // índice en alive
  round: number;
  rounds: number;
  cats: string[];
  entries: Entry[];
  letters: string[];
  phase: 'play' | 'roundEnd' | 'end';
  warn: string | null;
  explodeAt: number; // bomba: hora en que explota (ms)
  seconds: number;
  laps: number; // formidable: vueltas por categoría
  points: Record<PID, number>;
}

const ELIM: CVariant[] = ['ultimo', 'bomba', 'conectados', 'basta'];

function fuse(ctx: Ctx): number {
  return Date.now() + ctx.rng.int(25, 70) * 1000;
}

export function setupCadena(variant: CVariant, ctx: Ctx, o: Opts): CState {
  const ids = ctx.seats.map((s) => s.id);
  const rounds = o.rondas ?? 3;
  const order = ctx.rng.shuffle(ids);
  return {
    variant, ids, alive: order, out: [], turn: 0, round: 1, rounds,
    cats: variant === 'conectados' ? Array(rounds).fill('') : ctx.rng.sample(CATS_RONDA, rounds),
    entries: [], letters: [], phase: 'play', warn: null,
    explodeAt: variant === 'bomba' ? fuse(ctx) : 0,
    seconds: o.segundos ?? (variant === 'basta' ? 10 : variant === 'formidable' ? 5 : 5),
    laps: o.vueltas ?? 3,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type CAction =
  | { t: 'say'; text: string }
  | { t: 'fail' }
  | { t: 'reject'; i: number }
  | { t: 'boom' }
  | { t: 'next' };

const cur = (s: CState) => s.alive[s.turn % s.alive.length];
const canPlay = (s: CState, by: By, ctx: Ctx) => by === cur(s) || (by === 'host' && ctx.mode === 'local');

/** Conectados alterna: jugador, enlace (club o título), jugador... */
export const needs = (s: CState) => (s.variant === 'conectados' ? (s.entries.length % 2 === 0 ? 'jugador' : 'enlace') : null);

function eliminate(s: CState, pid: PID): CState {
  const idx = s.alive.indexOf(pid);
  if (idx < 0) return s;
  const alive = s.alive.filter((p) => p !== pid);
  const out = [...s.out, pid];
  if (alive.length <= 1) {
    const points = { ...s.points };
    if (alive[0]) points[alive[0]] += 3;
    points[pid] += 1; // el último en caer, segundo puesto
    return { ...s, alive, out, points, phase: 'roundEnd', warn: null };
  }
  const turn = idx < s.turn % s.alive.length ? s.turn - 1 : s.turn;
  return { ...s, alive, out, turn: turn % alive.length, warn: null, explodeAt: s.variant === 'bomba' ? s.explodeAt : 0 };
}

export function reduceCadena(s: CState, a: CAction, by: By, ctx: Ctx): CState {
  if (s.phase === 'end') return s;
  switch (a.t) {
    case 'say': {
      if (s.phase !== 'play' || !canPlay(s, by, ctx)) return s;
      const spoken = s.variant === 'ultimo' || s.variant === 'bomba';
      const text = a.text.trim().slice(0, 80) || (spoken ? '(en voz alta)' : '');
      if (!text) return s;
      const n = normalize(text);
      if (!text.startsWith('(') && s.entries.some((e) => normalize(e.text) === n)) return { ...s, warn: `"${text}" ya se dijo.` };
      const who = cur(s);
      let letters = s.letters;
      if (s.variant === 'basta') {
        const L = n[0];
        if (!L || !/[a-z]/.test(L)) return { ...s, warn: 'Tiene que empezar con una letra.' };
        if (letters.includes(L)) return { ...s, warn: `La ${L.toUpperCase()} ya se bajó. Di otro.` };
        letters = [...letters, L];
      }
      const entry: Entry = { by: who, text };
      const points = { ...s.points };
      if (s.variant === 'formidable') {
        const p = findPlayer(ctx.db.players, text, sameName);
        entry.tier = p?.t ?? 0;
        entry.pts = p ? ({ 1: 1, 2: 3, 3: 5 } as const)[p.t] : 3;
        points[who] += entry.pts;
      }
      const entries = [...s.entries, entry];
      let next: CState = { ...s, entries, letters, points, warn: null, turn: (s.turn + 1) % s.alive.length };
      if (s.variant === 'formidable' && entries.length >= s.laps * s.alive.length) next = { ...next, phase: 'roundEnd' };
      if (s.variant === 'basta' && letters.length >= 26) next = { ...next, phase: 'roundEnd' };
      return next;
    }
    case 'fail': {
      // Se quedó en blanco, se pasó del tiempo o dijo uno que no vale.
      if (by !== 'host' || s.phase !== 'play') return s;
      if (s.variant === 'formidable') {
        const entries = [...s.entries, { by: cur(s), text: '(no dijo nada)', pts: 0 }];
        const done = entries.length >= s.laps * s.alive.length;
        return { ...s, turn: (s.turn + 1) % s.alive.length, warn: null, entries, phase: done ? 'roundEnd' : 'play' };
      }
      return eliminate(s, cur(s));
    }
    case 'reject': {
      // Alguien protestó y el grupo decidió que una respuesta no valía.
      if (by !== 'host' || s.phase !== 'play') return s;
      const e = s.entries[a.i];
      if (!e || e.text.startsWith('(')) return s;
      if (s.variant === 'formidable') {
        const entries = s.entries.slice();
        entries[a.i] = { ...e, text: e.text + ' (no vale)', pts: 0 };
        return { ...s, entries, points: { ...s.points, [e.by]: s.points[e.by] - (e.pts ?? 0) } };
      }
      return eliminate(s, e.by);
    }
    case 'boom':
      if (by !== 'host' || s.variant !== 'bomba' || s.phase !== 'play') return s;
      {
        const n = eliminate(s, cur(s));
        return n.phase === 'play' ? { ...n, explodeAt: fuse(ctx), entries: [] } : n;
      }
    case 'next': {
      if (by !== 'host' || s.phase !== 'roundEnd') return s;
      if (s.round >= s.rounds) return { ...s, phase: 'end' };
      const alive = ctx.rng.shuffle(s.ids);
      return {
        ...s, round: s.round + 1, alive, out: [], turn: 0, entries: [], letters: [], phase: 'play', warn: null,
        explodeAt: s.variant === 'bomba' ? fuse(ctx) : 0,
      };
    }
  }
  return s;
}

export const pendingCadena = (_s: CState): PID[] => [];

export function viewCadena(s: CState, _me: PID | null) {
  return {
    variant: s.variant, phase: s.phase, round: s.round, rounds: s.rounds, cat: s.cats[s.round - 1] ?? '',
    alive: s.alive, out: s.out, turn: s.alive.length ? cur(s) : null, entries: s.entries, letters: s.letters,
    warn: s.warn, explodeAt: s.explodeAt, seconds: s.seconds, points: s.points, needs: needs(s),
    elim: ELIM.includes(s.variant), laps: s.laps, ids: s.ids,
  };
}
export type CView = ReturnType<typeof viewCadena>;

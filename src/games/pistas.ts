/**
 * 9 pistas y Ahorcado: hay un jugador escondido para todos y se va destapando
 * de a poco (con pistas o con letras).
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, type Player } from '../data/players';
import { cluesFor } from '../data/clues';
import { normalize, sameName } from '../data/normalize';

export type PVariant = 'pistas' | 'ahorcado';

export interface PState {
  variant: PVariant;
  ids: PID[];
  items: { name: string; clues: string[] }[];
  idx: number;
  shown: number; // pistas visibles
  letters: string[]; // ahorcado: letras pedidas (normalizadas)
  errors: number;
  turn: number; // ahorcado: a quién le toca
  tried: Record<PID, string>; // 9 pistas: ya arriesgó en este jugador
  winner: PID | null;
  phase: 'play' | 'reveal' | 'end';
  points: Record<PID, number>;
  log: string[];
}

export const MAX_ERRORS = 7;

export function setupPistas(variant: PVariant, ctx: Ctx, o: Opts): PState {
  const ids = ctx.seats.map((s) => s.id);
  const n = o.jugadores ?? 5;
  const list = pickPlayers(ctx.db.players, n, { tiers: o.tiers ?? [1], era: o.era ?? 'todos' }, ctx.rng)
    .map((p: Player) => ({ name: p.n, clues: cluesFor(p) }));
  return {
    variant, ids, items: list, idx: 0, shown: 1, letters: [], errors: 0, turn: 0, tried: {}, winner: null,
    phase: 'play', points: Object.fromEntries(ids.map((i) => [i, 0])), log: [],
  };
}

export type PAction =
  | { t: 'clue' }
  | { t: 'guess'; text: string; who?: PID }
  | { t: 'mark'; pid: PID; ok: boolean }
  | { t: 'letter'; ch: string }
  | { t: 'next' }
  | { t: 'giveup' };

/** Puntos de 9 pistas según cuántas pistas se vieron. */
export const cluePoints = (shown: number) => (shown <= 3 ? 3 : shown <= 6 ? 2 : 1);

const lettersOf = (name: string) => new Set(normalize(name).replace(/[^a-z]/g, '').split(''));
const solvedByLetters = (s: PState) => [...lettersOf(s.items[s.idx].name)].every((c) => s.letters.includes(c));

function win(s: PState, pid: PID, pts: number): PState {
  return { ...s, winner: pid, phase: 'reveal', points: { ...s.points, [pid]: s.points[pid] + pts } };
}

function nextTurn(s: PState): PState {
  return { ...s, turn: (s.turn + 1) % s.ids.length };
}

export function reducePistas(s: PState, a: PAction, by: By, ctx: Ctx): PState {
  const cur = s.items[s.idx];
  if (!cur) return s;
  const local = ctx.mode === 'local';
  switch (a.t) {
    case 'clue': {
      if (by !== 'host' || s.phase !== 'play' || s.variant !== 'pistas') return s;
      if (s.shown >= cur.clues.length) return { ...s, phase: 'reveal', winner: null };
      return { ...s, shown: s.shown + 1 };
    }
    case 'mark': {
      // Modo local: alguien dijo "¡yo!" y respondió en voz alta; la pantalla anota si acertó.
      if (by !== 'host' || s.phase !== 'play' || s.variant !== 'pistas' || !s.ids.includes(a.pid) || s.tried[a.pid]) return s;
      if (a.ok) return win(s, a.pid, cluePoints(s.shown));
      return { ...s, tried: { ...s.tried, [a.pid]: '(falló)' }, points: { ...s.points, [a.pid]: s.points[a.pid] - 1 } };
    }
    case 'guess': {
      if (s.phase !== 'play') return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      if (s.variant === 'pistas') {
        if (by === 'host' || !s.ids.includes(by) || s.tried[by]) return s;
        if (sameName(text, cur.name)) return win(s, by, cluePoints(s.shown));
        return { ...s, tried: { ...s.tried, [by]: text }, points: { ...s.points, [by]: s.points[by] - 1 } };
      }
      const pid = s.ids[s.turn];
      if (!(by === pid || (by === 'host' && local))) return s;
      if (sameName(text, cur.name)) return win(s, pid, 2);
      const errors = s.errors + 1;
      const log = [...s.log, `${pid}|"${text}" no es`];
      if (errors >= MAX_ERRORS) return { ...s, errors, log, phase: 'reveal', winner: null };
      return nextTurn({ ...s, errors, log, shown: Math.min(cur.clues.length, s.shown + 1) });
    }
    case 'letter': {
      if (s.variant !== 'ahorcado' || s.phase !== 'play') return s;
      const pid = s.ids[s.turn];
      if (!(by === pid || (by === 'host' && local))) return s;
      const ch = normalize(a.ch).replace(/[^a-z]/g, '').slice(0, 1);
      if (!ch || s.letters.includes(ch)) return s;
      const letters = [...s.letters, ch];
      const hit = lettersOf(cur.name).has(ch);
      if (hit) {
        const next = { ...s, letters };
        if (solvedByLetters(next)) return win(next, pid, 1);
        return next; // si acierta, sigue
      }
      const errors = s.errors + 1;
      if (errors >= MAX_ERRORS) return { ...s, letters, errors, phase: 'reveal', winner: null };
      return nextTurn({ ...s, letters, errors, shown: Math.min(cur.clues.length, s.shown + 1) });
    }
    case 'giveup':
      if (by !== 'host' || s.phase !== 'play') return s;
      return { ...s, phase: 'reveal', winner: null };
    case 'next': {
      if (by !== 'host' || s.phase !== 'reveal') return s;
      if (s.idx + 1 >= s.items.length) return { ...s, phase: 'end' };
      return {
        ...s, idx: s.idx + 1, shown: 1, letters: [], errors: 0, tried: {}, winner: null, phase: 'play', log: [],
        turn: (s.idx + 1) % s.ids.length,
      };
    }
  }
  return s;
}

export const pendingPistas = (_s: PState): PID[] => [];

/** Nombre con las letras no descubiertas tapadas. */
export function mask(name: string, letters: string[]): string {
  return [...name].map((c) => {
    const n = normalize(c);
    if (!/[a-z]/.test(n)) return c;
    return letters.includes(n[0]) ? c : '_';
  }).join('');
}

export function viewPistas(s: PState, _me: PID | null) {
  const cur = s.items[s.idx];
  const open = s.phase !== 'play';
  return {
    variant: s.variant, phase: s.phase, idx: s.idx, total: s.items.length,
    clues: cur ? cur.clues.slice(0, s.shown) : [], nClues: cur?.clues.length ?? 0,
    masked: cur ? mask(cur.name, s.letters) : '', answer: open && cur ? cur.name : null,
    letters: s.letters, errors: s.errors, turn: s.ids[s.turn], tried: s.tried, winner: s.winner,
    points: s.points, log: s.log, ids: s.ids, nextPts: cluePoints(s.shown),
  };
}
export type PView = ReturnType<typeof viewPistas>;

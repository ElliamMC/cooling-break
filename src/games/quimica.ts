/**
 * Química: en parejas. Hay una escala (feo a facha) y una aguja escondida.
 * El que da la pista ve la aguja y dice un jugador que caiga ahí; su compañero marca dónde cree que está.
 * Más cerca, más puntos para los dos.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { ESCALAS } from '../data/content';

export interface KState {
  ids: PID[];
  turns: { giver: PID; guesser: PID; scale: [string, string]; target: number }[];
  idx: number;
  clue: string | null;
  guess: number | null;
  phase: 'clue' | 'guess' | 'reveal' | 'end';
  points: Record<PID, number>;
}

export function setupQuimica(ctx: Ctx, o: Opts): KState {
  const ids = ctx.seats.map((s) => s.id);
  const vueltas = o.vueltas ?? 2;
  const scales = ctx.rng.shuffle(ESCALAS);
  const turns: KState['turns'] = [];
  for (let v = 0; v < vueltas; v++)
    ids.forEach((id, i) => turns.push({ giver: id, guesser: ids[(i + 1 + v) % ids.length] === id ? ids[(i + 1) % ids.length] : ids[(i + 1 + v) % ids.length], scale: scales[turns.length % scales.length], target: ctx.rng.int(3, 97) }));
  return { ids, turns, idx: 0, clue: null, guess: null, phase: 'clue', points: Object.fromEntries(ids.map((i) => [i, 0])) };
}

export const distPoints = (d: number) => (d <= 5 ? 4 : d <= 10 ? 3 : d <= 20 ? 2 : d <= 30 ? 1 : 0);

export type KAction = { t: 'clue'; text: string } | { t: 'guess'; n: number } | { t: 'next' };

export function reduceQuimica(s: KState, a: KAction, by: By, ctx: Ctx): KState {
  const t = s.turns[s.idx];
  if (!t || s.phase === 'end') return s;
  switch (a.t) {
    case 'clue': {
      if (s.phase !== 'clue' || by !== t.giver) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      return { ...s, clue: text, phase: 'guess' };
    }
    case 'guess': {
      if (s.phase !== 'guess' || !(by === t.guesser || (by === 'host' && ctx.mode === 'local'))) return s;
      const n = Math.max(0, Math.min(100, Math.round(a.n)));
      const p = distPoints(Math.abs(n - t.target));
      return { ...s, guess: n, phase: 'reveal', points: { ...s.points, [t.giver]: s.points[t.giver] + p, [t.guesser]: s.points[t.guesser] + p } };
    }
    case 'next':
      if (by !== 'host' || s.phase !== 'reveal') return s;
      if (s.idx + 1 >= s.turns.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, clue: null, guess: null, phase: 'clue' };
  }
  return s;
}

export const pendingQuimica = (s: KState): PID[] => (s.phase === 'clue' ? [s.turns[s.idx].giver] : []);

export function viewQuimica(s: KState, me: PID | null) {
  const t = s.turns[s.idx];
  const seeTarget = (s.phase === 'clue' && me === t?.giver) || s.phase === 'reveal';
  return {
    phase: s.phase, idx: s.idx, total: s.turns.length, giver: t?.giver ?? null, guesser: t?.guesser ?? null, scale: t?.scale ?? ['', ''],
    target: seeTarget ? t.target : null, clue: s.clue, guess: s.guess, points: s.points,
    gained: s.phase === 'reveal' && s.guess !== null ? distPoints(Math.abs(s.guess - t.target)) : null,
  };
}
export type KView = ReturnType<typeof viewQuimica>;

/**
 * Tutti frutti y Tutti factos: sale una letra y cada uno completa categorías en secreto.
 * Único 10, repetido 5, vacío 0. En Tutti factos las categorías de opinión se votan: la mejor vale 20.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { FACTOS_CATS, LETRAS_FACILES, TUTTI_CATS } from '../data/content';
import { normalize } from '../data/normalize';

export type TVariant = 'frutti' | 'factos';

export interface TState {
  variant: TVariant;
  ids: PID[];
  cats: { n: string; sub: boolean }[];
  letters: string[];
  idx: number;
  answers: Record<PID, string[]>;
  bad: string[]; // "pid:cat" anuladas por el grupo
  best: Record<number, string>; // factos: cat -> respuesta normalizada ganadora
  phase: 'write' | 'review' | 'end';
  seconds: number;
  points: Record<PID, number>;
  last: Record<PID, number>;
}

export function setupTutti(variant: TVariant, ctx: Ctx, o: Opts): TState {
  const ids = ctx.seats.map((s) => s.id);
  const cats = variant === 'frutti' ? TUTTI_CATS.map((n) => ({ n, sub: false })) : FACTOS_CATS;
  return {
    variant, ids, cats, letters: ctx.rng.sample(LETRAS_FACILES, o.letras ?? 3), idx: 0, answers: {}, bad: [], best: {},
    phase: 'write', seconds: o.segundos ?? 90, points: Object.fromEntries(ids.map((i) => [i, 0])), last: {},
  };
}

export type TAction =
  | { t: 'write'; answers: string[] }
  | { t: 'basta' }
  | { t: 'toggle'; pid: PID; cat: number }
  | { t: 'best'; cat: number; key: string }
  | { t: 'next' };

const startsOk = (txt: string, L: string) => normalize(txt).startsWith(L.toLowerCase());

/** Puntaje de la letra actual, con lo anulado y lo votado. */
export function scoreRound(s: TState): Record<PID, number> {
  const L = s.letters[s.idx];
  const out: Record<PID, number> = Object.fromEntries(s.ids.map((i) => [i, 0]));
  s.cats.forEach((c, ci) => {
    const valid: Record<PID, string> = {};
    for (const id of s.ids) {
      const a = (s.answers[id]?.[ci] ?? '').trim();
      if (a && startsOk(a, L) && !s.bad.includes(`${id}:${ci}`)) valid[id] = normalize(a);
    }
    const count: Record<string, number> = {};
    Object.values(valid).forEach((k) => (count[k] = (count[k] ?? 0) + 1));
    for (const [id, k] of Object.entries(valid)) {
      if (s.variant === 'factos' && c.sub) out[id] += s.best[ci] === k ? 20 : count[k] > 1 ? 5 : 10;
      else out[id] += count[k] > 1 ? 5 : 10;
    }
  });
  return out;
}

export function reduceTutti(s: TState, a: TAction, by: By, _ctx: Ctx): TState {
  switch (a.t) {
    case 'write': {
      if (s.phase !== 'write' || by === 'host' || !s.ids.includes(by) || s.answers[by]) return s;
      const list = s.cats.map((_, i) => (a.answers[i] ?? '').trim().slice(0, 60));
      const answers = { ...s.answers, [by]: list };
      if (s.ids.every((id) => answers[id])) return { ...s, answers, phase: 'review', bad: [], best: {} };
      return { ...s, answers };
    }
    case 'basta': {
      // Se corta la letra: los que no mandaron quedan con todo vacío.
      if (by !== 'host' || s.phase !== 'write') return s;
      const answers = { ...s.answers };
      for (const id of s.ids) if (!answers[id]) answers[id] = s.cats.map(() => '');
      return { ...s, answers, phase: 'review', bad: [], best: {} };
    }
    case 'toggle': {
      if (by !== 'host' || s.phase !== 'review') return s;
      const k = `${a.pid}:${a.cat}`;
      return { ...s, bad: s.bad.includes(k) ? s.bad.filter((x) => x !== k) : [...s.bad, k] };
    }
    case 'best':
      if (by !== 'host' || s.phase !== 'review' || !s.cats[a.cat]?.sub) return s;
      return { ...s, best: { ...s.best, [a.cat]: a.key } };
    case 'next': {
      if (by !== 'host' || s.phase !== 'review') return s;
      const r = scoreRound(s);
      const points = { ...s.points };
      for (const id of s.ids) points[id] += r[id];
      if (s.idx + 1 >= s.letters.length) return { ...s, points, last: r, phase: 'end' };
      return { ...s, points, last: r, idx: s.idx + 1, answers: {}, bad: [], best: {}, phase: 'write' };
    }
  }
  return s;
}

export const pendingTutti = (s: TState): PID[] => (s.phase === 'write' ? s.ids.filter((id) => !s.answers[id]) : []);

export function viewTutti(s: TState, me: PID | null) {
  const open = s.phase !== 'write';
  return {
    variant: s.variant, phase: s.phase, cats: s.cats, letter: s.letters[s.idx], idx: s.idx, total: s.letters.length,
    sent: me ? !!s.answers[me] : false, answers: open ? s.answers : null, bad: s.bad, best: s.best,
    round: open ? scoreRound(s) : null, points: s.points, seconds: s.seconds, pending: pendingTutti(s), ids: s.ids,
  };
}
export type TView = ReturnType<typeof viewTutti>;

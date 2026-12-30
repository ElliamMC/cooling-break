/**
 * Motor común de Mentalista y ¿Quién conoce más al otro?:
 * alguien tiene una respuesta secreta y los demás escriben qué creen que respondió.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { MENTALISTA_CATS, PREGUNTAS_CONOCE } from '../data/content';
import { normalize, sameName } from '../data/normalize';

export type AVariant = 'mentalista' | 'conoce';

export interface Turn { subject: PID; prompt: string }

export interface AState {
  variant: AVariant;
  ids: PID[];
  phase: 'prep' | 'answer' | 'guess' | 'reveal' | 'end';
  /** conoce: preguntas que le tocan a cada uno; respuestas dadas en 'prep'. */
  prep: Record<PID, { q: string; a?: string }[]>;
  turns: Turn[];
  idx: number;
  answer: string | null;
  guesses: Record<PID, string>;
  hits: PID[];
  points: Record<PID, number>;
  opts: Opts;
}

export function setupAdivinanza(variant: AVariant, ctx: Ctx, opts: Opts): AState {
  const ids = ctx.seats.map((s) => s.id);
  const points = Object.fromEntries(ids.map((i) => [i, 0]));
  if (variant === 'mentalista') {
    const vueltas = opts.vueltas ?? 1;
    const cats = ctx.rng.shuffle(MENTALISTA_CATS);
    const turns: Turn[] = [];
    for (let v = 0; v < vueltas; v++) for (const id of ids) turns.push({ subject: id, prompt: cats[turns.length % cats.length] });
    return { variant, ids, phase: 'answer', prep: {}, turns, idx: 0, answer: null, guesses: {}, hits: [], points, opts };
  }
  const k = opts.preguntas ?? 3;
  const qs = ctx.rng.shuffle(PREGUNTAS_CONOCE);
  const prep: AState['prep'] = {};
  ids.forEach((id, i) => {
    prep[id] = Array.from({ length: k }, (_, j) => ({ q: qs[(i * k + j) % qs.length] }));
  });
  return { variant, ids, phase: 'prep', prep, turns: [], idx: 0, answer: null, guesses: {}, hits: [], points, opts };
}

export type AAction =
  | { t: 'prep'; answers: string[] }
  | { t: 'answer'; text: string }
  | { t: 'guess'; text: string }
  | { t: 'toggleHit'; pid: PID }
  | { t: 'next' };

function autoHits(s: AState): PID[] {
  const ans = s.answer ?? '';
  return Object.entries(s.guesses)
    .filter(([, g]) => sameName(g, ans) || normalize(g) === normalize(ans))
    .map(([p]) => p);
}

function toGuess(s: AState): AState {
  return { ...s, phase: 'guess', guesses: {}, hits: [] };
}

export function reduceAdivinanza(s: AState, a: AAction, by: By, ctx: Ctx): AState {
  const cur = s.turns[s.idx];
  switch (a.t) {
    case 'prep': {
      if (by === 'host' || s.phase !== 'prep' || !s.prep[by] || s.prep[by].every((x) => x.a)) return s;
      const list = s.prep[by].map((x, i) => ({ q: x.q, a: (a.answers[i] ?? '').trim().slice(0, 80) }));
      if (list.some((x) => !x.a)) return s;
      const prep = { ...s.prep, [by]: list };
      if (s.ids.some((id) => prep[id].some((x) => !x.a))) return { ...s, prep };
      const turns: Turn[] = [];
      const kk = list.length;
      for (let j = 0; j < kk; j++) for (const id of ctx.rng.shuffle(s.ids)) turns.push({ subject: id, prompt: prep[id][j].q });
      const first = turns[0];
      return toGuess({ ...s, prep, turns, idx: 0, answer: prep[first.subject].find((x) => x.q === first.prompt)!.a! });
    }
    case 'answer': {
      if (s.variant !== 'mentalista' || s.phase !== 'answer' || by !== cur.subject) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      return toGuess({ ...s, answer: text });
    }
    case 'guess': {
      if (by === 'host' || s.phase !== 'guess' || by === cur.subject || !s.ids.includes(by) || s.guesses[by]) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      const guesses = { ...s.guesses, [by]: text };
      const n = s.ids.length - 1;
      if (Object.keys(guesses).length < n) return { ...s, guesses };
      const next = { ...s, guesses, phase: 'reveal' as const };
      return { ...next, hits: autoHits(next) };
    }
    case 'toggleHit': {
      if (by !== 'host' || s.phase !== 'reveal' || !(a.pid in s.guesses)) return s;
      const hits = s.hits.includes(a.pid) ? s.hits.filter((p) => p !== a.pid) : [...s.hits, a.pid];
      return { ...s, hits };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'reveal') return s;
      const points = { ...s.points };
      for (const h of s.hits) points[h] += s.variant === 'mentalista' ? 2 : 1;
      if (s.variant === 'mentalista') points[cur.subject] += s.hits.length;
      if (s.idx + 1 >= s.turns.length) return { ...s, points, phase: 'end' };
      const idx = s.idx + 1;
      const t = s.turns[idx];
      if (s.variant === 'mentalista') return { ...s, points, idx, phase: 'answer', answer: null, guesses: {}, hits: [] };
      return toGuess({ ...s, points, idx, answer: s.prep[t.subject].find((x) => x.q === t.prompt)!.a! });
    }
  }
  return s;
}

export function pendingAdivinanza(s: AState): PID[] {
  if (s.phase === 'prep') return s.ids.filter((id) => s.prep[id].some((x) => !x.a));
  const cur = s.turns[s.idx];
  if (s.phase === 'answer') return [cur.subject];
  if (s.phase === 'guess') return s.ids.filter((id) => id !== cur.subject && !(id in s.guesses));
  return [];
}

export function viewAdivinanza(s: AState, me: PID | null) {
  const cur = s.turns[s.idx] ?? null;
  const showAll = s.phase === 'reveal' || s.phase === 'end';
  return {
    variant: s.variant,
    phase: s.phase,
    idx: s.idx,
    nTurns: s.turns.length,
    subject: cur?.subject ?? null,
    prompt: cur?.prompt ?? null,
    myPrep: me && s.phase === 'prep' ? s.prep[me] ?? null : null,
    prepDone: me && s.prep[me] ? s.prep[me].every((x) => x.a) : false,
    answer: showAll || (me && cur && me === cur.subject && s.phase !== 'answer') ? s.answer : null,
    myGuess: me ? s.guesses[me] ?? null : null,
    guessed: Object.keys(s.guesses),
    guesses: showAll ? s.guesses : null,
    hits: showAll ? s.hits : [],
    points: s.points,
    pending: pendingAdivinanza(s),
  };
}
export type AView = ReturnType<typeof viewAdivinanza>;

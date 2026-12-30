/**
 * Pinturillo: todos dibujan a la vez algo distinto de la misma categoría y después se adivina cada dibujo.
 * Teléfono descompuesto: uno escribe una situación, otro la dibuja y un tercero adivina qué era.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { DIBUJOS } from '../data/content';
import { normalize, sameName } from '../data/normalize';
import { sanitize, type Drawing } from '../ui/Draw';

export type DVariant = 'pinturillo' | 'telefono';

export interface Chain { writer: PID; drawer: PID; guesser: PID; text: string | null; drawing: Drawing | null; guess: string | null }

export interface DState {
  variant: DVariant;
  ids: PID[];
  // pinturillo
  rounds: { cat: string; prompts: Record<PID, string> }[];
  round: number;
  drawings: Record<PID, Drawing>;
  showing: number; // índice del dibujo que se adivina
  guesses: Record<PID, string>;
  hits: PID[];
  // teléfono
  chains: Chain[];
  phase: 'write' | 'draw' | 'guess' | 'reveal' | 'end';
  seconds: number;
  points: Record<PID, number>;
}

export function setupDibujo(variant: DVariant, ctx: Ctx, o: Opts): DState {
  const ids = ctx.seats.map((s) => s.id);
  const base: DState = {
    variant, ids, rounds: [], round: 0, drawings: {}, showing: 0, guesses: {}, hits: [], chains: [],
    phase: variant === 'telefono' ? 'write' : 'draw', seconds: o.segundos ?? 90, points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
  if (variant === 'pinturillo') {
    const cats = ctx.rng.shuffle(DIBUJOS);
    for (let r = 0; r < (o.rondas ?? 3); r++) {
      const c = cats[r % cats.length];
      const items = ctx.rng.sample(c.items, ids.length);
      base.rounds.push({ cat: c.cat, prompts: Object.fromEntries(ids.map((id, i) => [id, items[i % items.length]])) });
    }
  } else {
    const n = ids.length;
    base.chains = ids.map((id, i) => ({ writer: id, drawer: ids[(i + 1) % n], guesser: ids[(i + 2) % n], text: null, drawing: null, guess: null }));
  }
  return base;
}

export type DAction =
  | { t: 'write'; text: string }
  | { t: 'draw'; d: Drawing }
  | { t: 'guess'; text: string }
  | { t: 'toggleHit'; pid: PID }
  | { t: 'next' };

/** Orden de los dibujos de la ronda de Pinturillo. */
const drawers = (s: DState) => s.ids.filter((id) => s.drawings[id]);
export const pinShowing = (s: DState) => drawers(s)[s.showing] ?? null;

function hitText(guess: string, answer: string) {
  const g = normalize(guess), a = normalize(answer);
  return !!g && (a.includes(g) && g.length >= 4 || sameName(guess, answer));
}

export function reduceDibujo(s: DState, a: DAction, by: By, ctx: Ctx): DState {
  if (s.phase === 'end') return s;
  const local = ctx.mode === 'local';
  if (s.variant === 'telefono') {
    switch (a.t) {
      case 'write': {
        if (s.phase !== 'write' || by === 'host') return s;
        const i = s.chains.findIndex((c) => c.writer === by && !c.text);
        const text = a.text.trim().slice(0, 100);
        if (i < 0 || !text) return s;
        const chains = s.chains.map((c, k) => (k === i ? { ...c, text } : c));
        return { ...s, chains, phase: chains.every((c) => c.text) ? 'draw' : 'write' };
      }
      case 'draw': {
        if (s.phase !== 'draw' || by === 'host') return s;
        const i = s.chains.findIndex((c) => c.drawer === by && !c.drawing);
        if (i < 0) return s;
        const chains = s.chains.map((c, k) => (k === i ? { ...c, drawing: sanitize(a.d) } : c));
        return { ...s, chains, phase: chains.every((c) => c.drawing) ? 'guess' : 'draw' };
      }
      case 'guess': {
        if (s.phase !== 'guess' || by === 'host') return s;
        const i = s.chains.findIndex((c) => c.guesser === by && !c.guess);
        const text = a.text.trim().slice(0, 100);
        if (i < 0 || !text) return s;
        const chains = s.chains.map((c, k) => (k === i ? { ...c, guess: text } : c));
        if (!chains.every((c) => c.guess)) return { ...s, chains };
        return { ...s, chains, phase: 'reveal', showing: 0, hits: [] };
      }
      case 'toggleHit': {
        // En Teléfono, "hit" marca si la cadena que se muestra llegó bien.
        if (by !== 'host' || s.phase !== 'reveal') return s;
        return { ...s, hits: s.hits.length ? [] : ['ok'] };
      }
      case 'next': {
        if (by !== 'host' || s.phase !== 'reveal') return s;
        const c = s.chains[s.showing];
        const points = { ...s.points };
        if (s.hits.length && c) { points[c.guesser] += 3; points[c.drawer] += 3; }
        if (s.showing + 1 >= s.chains.length) return { ...s, points, phase: 'end' };
        return { ...s, points, showing: s.showing + 1, hits: [] };
      }
    }
    return s;
  }

  // Pinturillo
  const cur = pinShowing(s);
  const prompt = cur ? s.rounds[s.round].prompts[cur] : '';
  switch (a.t) {
    case 'draw': {
      if (s.phase !== 'draw' || by === 'host' || !s.ids.includes(by) || s.drawings[by]) return s;
      const drawings = { ...s.drawings, [by]: sanitize(a.d) };
      if (!s.ids.every((id) => drawings[id])) return { ...s, drawings };
      return { ...s, drawings, phase: local ? 'reveal' : 'guess', showing: 0, guesses: {}, hits: [] };
    }
    case 'guess': {
      if (s.phase !== 'guess' || by === 'host' || by === cur || !s.ids.includes(by) || s.guesses[by]) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      const guesses = { ...s.guesses, [by]: text };
      if (Object.keys(guesses).length < s.ids.length - 1) return { ...s, guesses };
      const hits = Object.entries(guesses).filter(([, g]) => hitText(g, prompt)).map(([p]) => p);
      return { ...s, guesses, hits, phase: 'reveal' };
    }
    case 'toggleHit': {
      if (by !== 'host' || s.phase !== 'reveal' || a.pid === cur || !s.ids.includes(a.pid)) return s;
      return { ...s, hits: s.hits.includes(a.pid) ? s.hits.filter((p) => p !== a.pid) : [...s.hits, a.pid] };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'reveal' || !cur) return s;
      const points = { ...s.points };
      for (const h of s.hits) { points[h] += 2; points[cur] += 1; }
      const ds = drawers(s);
      if (s.showing + 1 < ds.length) return { ...s, points, showing: s.showing + 1, guesses: {}, hits: [], phase: local ? 'reveal' : 'guess' };
      if (s.round + 1 >= s.rounds.length) return { ...s, points, phase: 'end' };
      return { ...s, points, round: s.round + 1, drawings: {}, showing: 0, guesses: {}, hits: [], phase: 'draw' };
    }
  }
  return s;
}

export function pendingDibujo(s: DState): PID[] {
  if (s.variant === 'telefono') {
    if (s.phase === 'write') return s.chains.filter((c) => !c.text).map((c) => c.writer);
    if (s.phase === 'draw') return s.chains.filter((c) => !c.drawing).map((c) => c.drawer);
    if (s.phase === 'guess') return s.chains.filter((c) => !c.guess).map((c) => c.guesser);
    return [];
  }
  return s.phase === 'draw' ? s.ids.filter((id) => !s.drawings[id]) : [];
}

export function viewDibujo(s: DState, me: PID | null) {
  if (s.variant === 'telefono') {
    const myDraw = me ? s.chains.find((c) => c.drawer === me) : undefined;
    const myGuess = me ? s.chains.find((c) => c.guesser === me) : undefined;
    const c = s.chains[s.showing];
    return {
      variant: s.variant, phase: s.phase, seconds: s.seconds, points: s.points, pending: pendingDibujo(s),
      wrote: me ? !!s.chains.find((x) => x.writer === me)?.text : false,
      toDraw: s.phase === 'draw' && myDraw && !myDraw.drawing ? myDraw.text : null,
      toGuess: s.phase === 'guess' && myGuess && !myGuess.guess ? myGuess.drawing : null,
      chain: s.phase === 'reveal' && c ? c : null, chainN: s.showing, chainsTotal: s.chains.length, ok: s.hits.length > 0,
      // pinturillo (sin uso aquí)
      cat: '', myPrompt: null as string | null, drew: false, drawing: null as Drawing | null, drawer: null as PID | null, prompt: null as string | null,
      guesses: null as Record<PID, string> | null, myGuess: null as string | null, hits: [] as PID[], round: 0, rounds: 0, showing: 0, nDrawings: 0,
    };
  }
  const cur = pinShowing(s);
  const r = s.rounds[s.round];
  const open = s.phase === 'reveal';
  return {
    variant: s.variant, phase: s.phase, seconds: s.seconds, points: s.points, pending: pendingDibujo(s),
    wrote: false, toDraw: null, toGuess: null, chain: null, chainN: 0, chainsTotal: 0, ok: false,
    cat: r?.cat ?? '', myPrompt: me && s.phase === 'draw' ? r?.prompts[me] ?? null : null, drew: me ? !!s.drawings[me] : false,
    drawing: cur && s.phase !== 'draw' ? s.drawings[cur] : null, drawer: cur,
    prompt: cur && (open || me === cur) ? r.prompts[cur] : null,
    guesses: open ? s.guesses : null, myGuess: me ? s.guesses[me] ?? null : null, hits: open ? s.hits : [],
    round: s.round, rounds: s.rounds.length, showing: s.showing, nDrawings: drawers(s).length,
  };
}
export type DView = ReturnType<typeof viewDibujo>;

/**
 * Juegos de "carta en la frente": cada uno tiene algo que todos ven menos él
 * (un jugador, un número o una categoría). Por turnos hace una pregunta de sí o no
 * en voz alta y puede arriesgar una respuesta.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { CLUBS, CATS_OBJETIVAS, CATS_SUBJETIVAS } from '../data/content';
import { pickPlayers } from '../data/players';
import { sameName } from '../data/normalize';

export type FVariant = 'quien' | 'numero' | 'categoria' | 'torres';

export interface FCard { text: string; aliases?: string[]; num?: number }

export interface FState {
  variant: FVariant;
  ids: PID[];
  cards: Record<PID, FCard>;
  turn: number; // índice en ids
  round: number;
  maxRounds: number;
  fin: 'primero' | 'todos';
  solved: PID[];
  phase: 'play' | 'judge' | 'end';
  guess: { by: PID; text: string } | null;
  last: { by: PID; text: string; ok: boolean } | null;
  tries: Record<PID, number>;
  points: Record<PID, number>;
}

export function setupFrente(variant: FVariant, ctx: Ctx, o: Opts): FState {
  const ids = ctx.seats.map((s) => s.id);
  const cards: Record<PID, FCard> = {};
  if (variant === 'quien') {
    if (o.tema === 'clubes') {
      const pool = CLUBS.filter((c) => (o.tiers ?? [1]).includes(c.t));
      ctx.rng.sample(pool.length >= ids.length ? pool : CLUBS, ids.length).forEach((c, i) => (cards[ids[i]] = { text: c.n }));
    } else {
      pickPlayers(ctx.db.players, ids.length, { tiers: o.tiers ?? [1], era: o.era ?? 'todos' }, ctx.rng)
        .forEach((p, i) => (cards[ids[i]] = { text: p.n }));
    }
  } else if (variant === 'numero') {
    const max = o.maximo ?? 99;
    const nums = ctx.rng.sample(Array.from({ length: max }, (_, i) => i + 1), ids.length);
    ids.forEach((id, i) => (cards[id] = { text: String(nums[i]), num: nums[i] }));
  } else {
    const list = variant === 'categoria' ? CATS_SUBJETIVAS : CATS_OBJETIVAS;
    ctx.rng.sample(list, ids.length).forEach((c, i) => (cards[ids[i]] = { text: c }));
  }
  return {
    variant, ids, cards, turn: 0, round: 1, maxRounds: o.rondas ?? 10, fin: o.fin ?? 'todos',
    solved: [], phase: 'play', guess: null, last: null,
    tries: Object.fromEntries(ids.map((i) => [i, 0])), points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type FAction = { t: 'pass' } | { t: 'guess'; text: string } | { t: 'judge'; ok: boolean } | { t: 'end' };

const current = (s: FState) => s.ids[s.turn];

/** ¿Quién puede actuar por el que tiene el turno? Él mismo, o la pantalla compartida en local. */
const canPlay = (s: FState, by: By, ctx: Ctx) => by === current(s) || (by === 'host' && ctx.mode === 'local');

function advance(s: FState): FState {
  const left = s.ids.filter((i) => !s.solved.includes(i));
  if (s.fin === 'primero' && s.solved.length) return { ...s, phase: 'end' };
  if (left.length <= 1) return { ...s, phase: 'end' };
  let turn = s.turn, round = s.round;
  do {
    turn = (turn + 1) % s.ids.length;
    if (turn === 0) round++;
  } while (s.solved.includes(s.ids[turn]));
  if (round > s.maxRounds) return { ...s, phase: 'end' };
  return { ...s, turn, round, phase: 'play', guess: null };
}

function resolve(s: FState, by: PID, text: string, ok: boolean): FState {
  const tries = { ...s.tries, [by]: s.tries[by] + 1 };
  let next: FState = { ...s, tries, last: { by, text, ok }, guess: null };
  if (ok) {
    const pos = s.solved.length;
    const pts = Math.max(1, 3 - pos);
    next = { ...next, solved: [...s.solved, by], points: { ...s.points, [by]: s.points[by] + pts } };
  }
  return advance(next);
}

/** Corrección automática cuando se puede. null = la deciden los demás. */
function autoCheck(s: FState, card: FCard, text: string): boolean | null {
  if (s.variant === 'numero') {
    const n = parseInt(text.replace(/\D/g, ''), 10);
    return n === card.num;
  }
  if (s.variant === 'quien' && sameName(text, card.text, card.aliases)) return true;
  return null;
}

export function reduceFrente(s: FState, a: FAction, by: By, ctx: Ctx): FState {
  if (s.phase === 'end') return s;
  const cur = current(s);
  switch (a.t) {
    case 'pass':
      if (s.phase !== 'play' || !canPlay(s, by, ctx)) return s;
      return advance({ ...s, last: null });
    case 'guess': {
      if (s.phase !== 'play' || !canPlay(s, by, ctx)) return s;
      const text = a.text.trim().slice(0, 80);
      if (!text) return s;
      const auto = autoCheck(s, s.cards[cur], text);
      if (auto !== null) return resolve(s, cur, text, auto);
      return { ...s, phase: 'judge', guess: { by: cur, text } };
    }
    case 'judge':
      if (s.phase !== 'judge' || !s.guess || by === s.guess.by) return s;
      if (by !== 'host' && !s.ids.includes(by)) return s;
      return resolve(s, s.guess.by, s.guess.text, a.ok);
    case 'end':
      if (by !== 'host') return s;
      return { ...s, phase: 'end' };
  }
  return s;
}

export const pendingFrente = (_s: FState): PID[] => [];

export function viewFrente(s: FState, me: PID | null) {
  const over = s.phase === 'end';
  const cards: Record<PID, string | null> = {};
  for (const id of s.ids) cards[id] = over || s.solved.includes(id) || id !== me ? s.cards[id].text : null;
  return {
    variant: s.variant, phase: s.phase, turn: current(s), round: s.round, maxRounds: s.maxRounds, fin: s.fin,
    ids: s.ids, cards, solved: s.solved, guess: s.guess, last: s.last, tries: s.tries, points: s.points,
  };
}
export type FView = ReturnType<typeof viewFrente>;

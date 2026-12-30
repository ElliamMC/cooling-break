/**
 * Preguntas relámpago (el primero que dice "¡yo!" responde) y Club de la pelea
 * (tablero de categorías de 100 a 500 con comodines). Se responde en voz alta y los demás juzgan.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { BANCO, genQuestions, type Pregunta } from '../data/preguntas';

export type QVariant = 'relampago' | 'pelea';
export const VALUES = [100, 200, 300, 400, 500];

export interface QState {
  variant: QVariant;
  ids: PID[];
  // relámpago
  qs: Pregunta[];
  idx: number;
  locked: PID[];
  // pelea
  boards: { cat: string; qs: Pregunta[]; used: boolean[] }[][];
  board: number;
  cell: [number, number] | null;
  jokers: Record<PID, { x2: boolean; x3: boolean; robo: boolean }>;
  mult: number;
  turn: number;
  // común
  answerer: PID | null;
  phase: 'ask' | 'pick' | 'answer' | 'reveal' | 'end';
  ok: boolean | null;
  points: Record<PID, number>;
  log: string | null;
}

function buildBoards(ctx: Ctx, rounds: number): QState['boards'] {
  const all = [...BANCO, ...genQuestions(ctx.db.players, ctx.rng, 80)];
  const byCat = new Map<string, Pregunta[]>();
  for (const q of all) byCat.set(q.cat, [...(byCat.get(q.cat) ?? []), q]);
  const cats = ctx.rng.shuffle([...byCat.keys()].filter((c) => byCat.get(c)!.length >= 5));
  const boards: QState['boards'] = [];
  for (let r = 0; r < rounds && cats.length >= 5 * (r + 1); r++) {
    boards.push(cats.slice(r * 5, r * 5 + 5).map((cat) => {
      const list = ctx.rng.shuffle(byCat.get(cat)!).slice(0, 5).sort((a, b) => a.lvl - b.lvl);
      return { cat, qs: list, used: [false, false, false, false, false] };
    }));
  }
  return boards;
}

export function setupQuiz(variant: QVariant, ctx: Ctx, o: Opts): QState {
  const ids = ctx.seats.map((s) => s.id);
  const base: QState = {
    variant, ids, qs: [], idx: 0, locked: [], boards: [], board: 0, cell: null,
    jokers: Object.fromEntries(ids.map((i) => [i, { x2: true, x3: true, robo: true }])), mult: 1, turn: 0,
    answerer: null, phase: variant === 'relampago' ? 'ask' : 'pick', ok: null, points: Object.fromEntries(ids.map((i) => [i, 0])), log: null,
  };
  if (variant === 'relampago') {
    const n = o.preguntas ?? 20;
    const gen = genQuestions(ctx.db.players, ctx.rng, Math.ceil(n / 2));
    base.qs = ctx.rng.shuffle([...ctx.rng.sample(BANCO, n - gen.length), ...gen]).slice(0, n);
  } else {
    base.boards = buildBoards(ctx, o.rondas ?? 1);
  }
  return base;
}

export type QAction =
  | { t: 'buzz'; pid?: PID }
  | { t: 'judge'; ok: boolean }
  | { t: 'skip' }
  | { t: 'pick'; c: number; r: number }
  | { t: 'joker'; kind: 'x2' | 'x3' }
  | { t: 'robo'; target: PID }
  | { t: 'next' };

export const chooser = (s: QState) => s.ids[s.turn % s.ids.length];

export function current(s: QState): { q: Pregunta; value: number } | null {
  if (s.variant === 'relampago') return s.qs[s.idx] ? { q: s.qs[s.idx], value: 1 } : null;
  if (!s.cell) return null;
  const col = s.boards[s.board]?.[s.cell[0]];
  return col ? { q: col.qs[s.cell[1]], value: VALUES[s.cell[1]] } : null;
}

function boardDone(s: QState) {
  return (s.boards[s.board] ?? []).every((c) => c.used.every(Boolean));
}

export function reduceQuiz(s: QState, a: QAction, by: By, ctx: Ctx): QState {
  if (s.phase === 'end') return s;
  const local = ctx.mode === 'local';
  switch (a.t) {
    case 'buzz': {
      if (s.variant !== 'relampago' || s.phase !== 'ask') return s;
      const pid = by === 'host' ? a.pid : by;
      if (!pid || !s.ids.includes(pid) || s.locked.includes(pid)) return s;
      return { ...s, answerer: pid, phase: 'answer' };
    }
    case 'judge': {
      if (s.phase !== 'answer' || !s.answerer) return s;
      if (by !== 'host' && (by === s.answerer || !s.ids.includes(by))) return s;
      const cur = current(s);
      if (!cur) return s;
      const points = { ...s.points };
      if (s.variant === 'relampago') {
        if (a.ok) { points[s.answerer] += 1; return { ...s, points, ok: true, phase: 'reveal' }; }
        points[s.answerer] -= 1;
        const locked = [...s.locked, s.answerer];
        if (locked.length >= s.ids.length) return { ...s, points, locked, ok: false, phase: 'reveal' };
        return { ...s, points, locked, answerer: null, phase: 'ask', log: `${s.answerer}|falló` };
      }
      const gain = a.ok ? cur.value * s.mult : 0;
      points[s.answerer] += gain;
      return { ...s, points, ok: a.ok, phase: 'reveal', log: a.ok && s.mult > 1 ? `${s.answerer}|con x${s.mult}` : null };
    }
    case 'skip':
      if (by !== 'host' || s.phase !== 'ask') return s;
      return { ...s, ok: null, phase: 'reveal' };
    case 'pick': {
      if (s.variant !== 'pelea' || s.phase !== 'pick') return s;
      const who = chooser(s);
      if (!(by === who || (by === 'host' && local))) return s;
      const col = s.boards[s.board]?.[a.c];
      if (!col || col.used[a.r] || !col.qs[a.r]) return s;
      return { ...s, cell: [a.c, a.r], answerer: who, phase: 'answer' };
    }
    case 'joker': {
      if (s.variant !== 'pelea' || s.phase !== 'pick') return s;
      const who = chooser(s);
      if (!(by === who || (by === 'host' && local)) || !s.jokers[who][a.kind] || s.mult > 1) return s;
      return { ...s, mult: a.kind === 'x2' ? 2 : 3, jokers: { ...s.jokers, [who]: { ...s.jokers[who], [a.kind]: false } } };
    }
    case 'robo': {
      if (s.variant !== 'pelea' || s.phase !== 'pick') return s;
      const who = chooser(s);
      if (!(by === who || (by === 'host' && local)) || !s.jokers[who].robo || a.target === who || !s.ids.includes(a.target)) return s;
      return {
        ...s, points: { ...s.points, [a.target]: s.points[a.target] - 500 },
        jokers: { ...s.jokers, [who]: { ...s.jokers[who], robo: false } }, log: `${who}|le restó 500 a @${a.target}`,
      };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'reveal') return s;
      if (s.variant === 'relampago') {
        if (s.idx + 1 >= s.qs.length) return { ...s, phase: 'end' };
        return { ...s, idx: s.idx + 1, locked: [], answerer: null, ok: null, phase: 'ask', log: null };
      }
      const boards = s.boards.map((b) => b.map((c) => ({ ...c, used: c.used.slice() })));
      if (s.cell) boards[s.board][s.cell[0]].used[s.cell[1]] = true;
      let next: QState = { ...s, boards, cell: null, answerer: null, ok: null, mult: 1, turn: s.turn + 1, phase: 'pick', log: null };
      if (boardDone(next)) {
        if (s.board + 1 >= s.boards.length) return { ...next, phase: 'end' };
        next = { ...next, board: s.board + 1 };
      }
      return next;
    }
  }
  return s;
}

export const pendingQuiz = (_s: QState): PID[] => [];

export function viewQuiz(s: QState, me: PID | null) {
  const cur = current(s);
  const seeAnswer = s.phase === 'reveal' || (s.phase === 'answer' && me !== s.answerer);
  return {
    variant: s.variant, phase: s.phase, idx: s.idx, total: s.qs.length, q: cur?.q.q ?? null, cat: cur?.q.cat ?? null, value: cur?.value ?? 0,
    answer: cur && seeAnswer ? cur.q.a : null, answerer: s.answerer, locked: s.locked, ok: s.ok, points: s.points, log: s.log,
    board: s.boards[s.board]?.map((c) => ({ cat: c.cat, used: c.used })) ?? [], boardN: s.board, boardsTotal: s.boards.length,
    chooser: s.variant === 'pelea' ? chooser(s) : null, jokers: s.jokers, mult: s.mult, ids: s.ids,
  };
}
export type QView = ReturnType<typeof viewQuiz>;

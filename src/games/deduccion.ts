/**
 * Motor común de Impostor, Impostor detective, Infiltrado e Impostor + Infiltrado.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, type Tier } from '../data/players';
import { CLUBS, SELECCIONES, INFILTRADO_PARES } from '../data/content';

export type Variant = 'impostor' | 'detective' | 'infiltrado' | 'mezcla';
export type RoundKind = 'impostor' | 'infiltrado';

export interface Card {
  /** Qué ve el jugador. */
  kind: 'word' | 'impostor' | 'category';
  text: string;
  hint?: string;
}

export interface DState {
  variant: Variant;
  ids: PID[];
  partida: number;
  total: number;
  kind: RoundKind;
  bad: PID[];               // impostores o infiltrados
  cards: Record<PID, Card>;
  crewText: string;         // palabra o categoría del grupo (para el resultado)
  badText: string;          // categoría del infiltrado
  phase: 'reveal' | 'talk' | 'vote' | 'out' | 'result' | 'end';
  seen: PID[];
  peek: PID[];              // quién pidió volver a ver su carta (local)
  alive: PID[];
  starter: number;          // índice en alive de quien empieza la vuelta
  vuelta: number;
  votes: Record<PID, PID>;
  lastOut: { pid: PID; wasBad: boolean } | null;
  tie: boolean;
  winner: 'crew' | 'bad' | null;
  points: Record<PID, number>;
  used: string[];
  opts: Opts;
  mode: 'local' | 'online';
}

const POINTS_BAD = 3;
const POINTS_CREW = 1;

function dealWord(ctx: Ctx, o: Opts, used: Set<string>): { text: string; key: string; hint?: string } {
  const tiers: Tier[] = o.tiers?.length ? o.tiers : [1, 2];
  if (o.tema === 'clubes') {
    let pool = CLUBS.filter((c) => tiers.includes(c.t) && !used.has(c.n));
    if (!pool.length) pool = CLUBS.filter((c) => !used.has(c.n));
    { const n = ctx.rng.pick(pool).n; return { text: n, key: n }; }
  }
  if (o.tema === 'selecciones') {
    let pool = SELECCIONES.filter((c) => tiers.includes(c.t) && !used.has(c.n));
    if (!pool.length) pool = SELECCIONES.filter((c) => !used.has(c.n));
    { const n = ctx.rng.pick(pool).n; return { text: n, key: n }; }
  }
  const era = o.tema === 'leyendas' ? 'leyendas' : o.tema === 'actuales' ? 'actuales' : 'todos';
  const [p] = pickPlayers(ctx.db.players, 1, { tiers, era, exclude: used }, ctx.rng);
  const posName: Record<string, string> = { POR: 'arquero', DEF: 'defensa', MED: 'mediocampista', DEL: 'delantero' };
  const hint = [p.nat, p.pos ? posName[p.pos] : ''].filter(Boolean).join(', ');
  return { text: p.n, key: p.id, hint };
}

function newPartida(s: Omit<DState, 'cards'> & { cards?: Record<PID, Card> }, ctx: Ctx): DState {
  const o = s.opts;
  const kind: RoundKind =
    s.variant === 'infiltrado' ? 'infiltrado' : s.variant === 'mezcla' ? (ctx.rng.next() < 0.5 ? 'impostor' : 'infiltrado') : 'impostor';
  const nBad = Math.min(o.malos ?? 1, Math.max(1, Math.floor((s.ids.length - 1) / 2)));
  const bad = ctx.rng.sample(s.ids, nBad);
  const cards: Record<PID, Card> = {};
  let crewText = '';
  let badText = '';
  const used = new Set(s.used);
  if (kind === 'impostor') {
    const w = dealWord(ctx, o, used);
    crewText = w.text;
    used.add(w.key);
    for (const id of s.ids) {
      cards[id] = bad.includes(id)
        ? { kind: 'impostor', text: 'Eres el impostor', hint: o.pista ? w.hint : undefined }
        : { kind: 'word', text: w.text };
    }
  } else {
    let pares = INFILTRADO_PARES.filter((p) => !used.has(p[0]));
    if (!pares.length) pares = INFILTRADO_PARES;
    const par = ctx.rng.pick(pares);
    const flip = ctx.rng.next() < 0.5;
    crewText = flip ? par[1] : par[0];
    badText = flip ? par[0] : par[1];
    used.add(par[0]);
    for (const id of s.ids) cards[id] = { kind: 'category', text: bad.includes(id) ? badText : crewText };
  }
  const alive = ctx.rng.shuffle(s.ids);
  return {
    ...(s as DState),
    kind,
    bad,
    cards,
    crewText,
    badText,
    phase: 'reveal',
    seen: [],
    peek: [],
    alive,
    starter: 0,
    vuelta: 1,
    votes: {},
    lastOut: null,
    tie: false,
    winner: null,
    used: [...used],
  };
}

export function setupDeduccion(variant: Variant, ctx: Ctx, opts: Opts): DState {
  const ids = ctx.seats.map((x) => x.id);
  const base = {
    variant,
    ids,
    partida: 1,
    total: opts.partidas ?? 5,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
    used: [],
    opts,
    mode: ctx.mode,
  } as any;
  return newPartida(base, ctx);
}

function checkWin(s: DState): 'crew' | 'bad' | null {
  const badAlive = s.alive.filter((p) => s.bad.includes(p)).length;
  const crewAlive = s.alive.length - badAlive;
  if (badAlive === 0) return 'crew';
  if (badAlive >= crewAlive) return 'bad';
  return null;
}

function eliminate(s: DState, target: PID | null): DState {
  if (!target || !s.alive.includes(target)) {
    return { ...s, phase: 'talk', votes: {}, tie: true, vuelta: s.vuelta + 1, starter: (s.starter + 1) % s.alive.length };
  }
  const alive = s.alive.filter((p) => p !== target);
  const wasBad = s.bad.includes(target);
  const next: DState = { ...s, alive, votes: {}, tie: false, lastOut: { pid: target, wasBad }, phase: 'out' };
  return next;
}

export function tally(votes: Record<PID, PID>): PID | null {
  const c: Record<PID, number> = {};
  for (const t of Object.values(votes)) c[t] = (c[t] || 0) + 1;
  const max = Math.max(0, ...Object.values(c));
  const top = Object.keys(c).filter((k) => c[k] === max);
  return top.length === 1 ? top[0] : null;
}

export type DAction =
  | { t: 'seen' }
  | { t: 'peek'; pid: PID }
  | { t: 'toVote' }
  | { t: 'vote'; target: PID }
  | { t: 'eliminate'; target: PID | null }
  | { t: 'afterOut' }
  | { t: 'next' };

export function reduceDeduccion(s: DState, a: DAction, by: By, ctx: Ctx): DState {
  switch (a.t) {
    case 'seen': {
      if (by === 'host') return s;
      if (s.phase === 'reveal' && !s.seen.includes(by)) {
        const seen = [...s.seen, by];
        return { ...s, seen, phase: seen.length >= s.ids.length ? 'talk' : 'reveal' };
      }
      if (s.peek.includes(by)) return { ...s, peek: s.peek.filter((p) => p !== by) };
      return s;
    }
    case 'peek':
      if (by !== 'host' || s.peek.includes(a.pid)) return s;
      return { ...s, peek: [...s.peek, a.pid] };
    case 'toVote':
      if (by !== 'host' || s.phase !== 'talk') return s;
      return { ...s, phase: 'vote', votes: {}, tie: false };
    case 'vote': {
      if (by === 'host' || s.phase !== 'vote' || ctx.mode !== 'online') return s;
      if (!s.alive.includes(by) || !s.alive.includes(a.target) || a.target === by) return s;
      const votes = { ...s.votes, [by]: a.target };
      if (Object.keys(votes).length < s.alive.length) return { ...s, votes };
      return eliminate({ ...s, votes }, tally(votes));
    }
    case 'eliminate':
      if (by !== 'host' || s.phase !== 'vote') return s;
      return eliminate(s, a.target);
    case 'afterOut': {
      if (by !== 'host' || s.phase !== 'out') return s;
      const w = checkWin(s);
      if (!w) return { ...s, phase: 'talk', vuelta: s.vuelta + 1, starter: (s.starter + 1) % s.alive.length };
      const points = { ...s.points };
      if (w === 'bad') for (const b of s.bad) points[b] += POINTS_BAD;
      else for (const id of s.ids) if (!s.bad.includes(id)) points[id] += POINTS_CREW;
      return { ...s, winner: w, points, phase: 'result' };
    }
    case 'next':
      if (by !== 'host' || s.phase !== 'result') return s;
      if (s.partida >= s.total) return { ...s, phase: 'end' };
      return newPartida({ ...s, partida: s.partida + 1 }, ctx);
  }
  return s;
}

export function pendingDeduccion(s: DState): PID[] {
  if (s.phase === 'reveal') return s.ids.filter((p) => !s.seen.includes(p));
  if (s.peek.length) return s.peek;
  if (s.phase === 'vote' && s.mode === 'online') return s.alive.filter((p) => !(p in s.votes));
  return [];
}

export interface DView {
  variant: Variant;
  kind: RoundKind;
  phase: DState['phase'];
  partida: number;
  total: number;
  vuelta: number;
  myCard: Card | null;
  order: PID[];
  alive: PID[];
  voted: PID[];
  myVote: PID | null;
  tie: boolean;
  lastOut: DState['lastOut'];
  winner: DState['winner'];
  points: Record<PID, number>;
  nBad: number;
  /** Solo al terminar la partida. */
  reveal: { bad: PID[]; crewText: string; badText: string } | null;
  pending: PID[];
}

export function viewDeduccion(s: DState, me: PID | null): DView {
  const order = [...s.alive.slice(s.starter), ...s.alive.slice(0, s.starter)];
  const done = s.phase === 'result' || s.phase === 'end';
  return {
    variant: s.variant,
    kind: s.kind,
    phase: s.phase,
    partida: s.partida,
    total: s.total,
    vuelta: s.vuelta,
    myCard: me && s.cards[me] ? s.cards[me] : null,
    order,
    alive: s.alive,
    voted: Object.keys(s.votes),
    myVote: me ? s.votes[me] ?? null : null,
    tie: s.tie,
    lastOut: s.lastOut,
    winner: s.winner,
    points: s.points,
    nBad: s.bad.length,
    reveal: done ? { bad: s.bad, crewText: s.crewText, badText: s.badText } : null,
    pending: pendingDeduccion(s),
  };
}

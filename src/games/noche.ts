/**
 * Noches de juego: formatos que encadenan varios juegos de la web.
 * Ruleta futbolera (la ruleta elige el juego), Gana o castigo (el último de cada juego paga),
 * Gran Hermano (nominaciones y eliminados) y Copa Cooling Break (la tabla que se guarda de noche en noche).
 */
import type { By, Ctx, GameDef, Opts, PID } from '../core/types';
import { CASTIGOS } from '../data/content';

export type NVariant = 'ruleta' | 'castigo' | 'gh' | 'copa';

let registry: () => GameDef[] = () => [];
export const setRegistry = (f: () => GameDef[]) => { registry = f; };
export const subGame = (id: string | null) => registry().find((g) => g.id === id) ?? null;

/** Juegos cortos que sirven para una noche. */
export const QUICK = ['impostor', 'mimica', 'mentiroso', 'relampago', 'nueve-pistas', 'higher-lower', 'bomba', 'ultimo-en-pie', 'pizarra',
  'conexiones', 'buscaminas', 'quien-soy', 'basta', 'formidable', 'infiltrado', 'ahorcado', 'tutti-frutti', 'quimica'];

const SHORT: Record<string, number> = { partidas: 2, rondas: 2, preguntas: 6, jugadores: 3, vueltas: 1, letras: 1, duelos: 3, tableros: 1, turnos: 1 };
export function quickOpts(g: GameDef): Opts {
  const o: Opts = {};
  for (const d of g.options) o[d.key] = d.key in SHORT && d.type === 'number' ? Math.max(d.min, Math.min(d.default, SHORT[d.key])) : d.default;
  return o;
}

export interface NState {
  variant: NVariant;
  id: string;
  ids: PID[];
  alive: PID[];
  out: PID[]; // Gran Hermano: orden de eliminación
  wheel: string[];
  round: number;
  rounds: number;
  subId: string | null;
  sub: any;
  phase: 'spin' | 'play' | 'after' | 'nominate' | 'placa' | 'final' | 'end';
  last: Record<PID, number>;
  table: Record<PID, number>;
  castigo: { pids: PID[]; text: string } | null;
  noms: Record<PID, [PID, PID]>;
  placa: PID[];
  votes: Record<PID, PID>;
  winner: PID | null;
}

export function setupNoche(variant: NVariant, ctx: Ctx, o: Opts): NState {
  const ids = ctx.seats.map((s) => s.id);
  const wheel = ctx.rng.shuffle(QUICK.filter((id) => { const g = subGame(id); return g && g.min <= ids.length && g.max >= ids.length; })).slice(0, 8);
  return {
    variant, id: Math.floor(ctx.rng.next() * 1e9).toString(36), ids, alive: ids.slice(), out: [], wheel, round: 0,
    rounds: variant === 'gh' ? 99 : o.juegos ?? 4, subId: null, sub: null, phase: 'spin', last: {}, castigo: null,
    table: Object.fromEntries(ids.map((i) => [i, 0])), noms: {}, placa: [], votes: {}, winner: null,
  };
}

export type NAction =
  | { t: 'spin' }
  | { t: 'sub'; a: any }
  | { t: 'finish' }
  | { t: 'next' }
  | { t: 'nominate'; first: PID; second: PID }
  | { t: 'vote'; target: PID };

const subCtx = (s: NState, ctx: Ctx): Ctx => ({ ...ctx, seats: ctx.seats.filter((x) => s.alive.includes(x.id)), db: ctx.db });

function startSub(s: NState, id: string, ctx: Ctx): NState {
  const g = subGame(id);
  if (!g) return s;
  return { ...s, subId: id, sub: g.setup(subCtx(s, ctx), quickOpts(g)), phase: 'play', round: s.round + 1, castigo: null };
}

function tally(votes: Record<PID, PID>, among: PID[], ctx: Ctx): PID {
  const c: Record<PID, number> = Object.fromEntries(among.map((i) => [i, 0]));
  Object.values(votes).forEach((t) => { if (t in c) c[t]++; });
  const max = Math.max(...Object.values(c));
  return ctx.rng.pick(among.filter((i) => c[i] === max));
}

function ghStanding(s: NState, winner: PID): Record<PID, number> {
  const t = { ...s.table };
  const order = [winner, ...s.alive.filter((x) => x !== winner), ...[...s.out].reverse()];
  order.forEach((id, i) => (t[id] = (t[id] ?? 0) + Math.max(0, 10 - i * 3)));
  return t;
}

export function reduceNoche(s: NState, a: NAction, by: By, ctx: Ctx): NState {
  if (s.phase === 'end') return s;
  switch (a.t) {
    case 'spin': {
      if (by !== 'host' || s.phase !== 'spin') return s;
      const ok = s.wheel.filter((id) => { const g = subGame(id); return g && g.min <= s.alive.length && g.max >= s.alive.length; });
      if (!ok.length) return { ...s, phase: 'end' };
      return startSub(s, ctx.rng.pick(ok), ctx);
    }
    case 'sub': {
      if (s.phase !== 'play') return s;
      const g = subGame(s.subId);
      if (!g) return s;
      if (by !== 'host' && !s.alive.includes(by)) return s;
      return { ...s, sub: g.reduce(s.sub, a.a, by, subCtx(s, ctx)) };
    }
    case 'finish': {
      if (by !== 'host' || s.phase !== 'play') return s;
      const g = subGame(s.subId)!;
      const pts = g.over(s.sub) ? g.scores(s.sub) : Object.fromEntries(s.alive.map((i) => [i, 0]));
      const table = { ...s.table };
      for (const [k, v] of Object.entries(pts)) table[k] = (table[k] ?? 0) + (v as number);
      let castigo: NState['castigo'] = null;
      if (s.variant === 'castigo') {
        const min = Math.min(...s.alive.map((i) => pts[i] ?? 0));
        castigo = { pids: s.alive.filter((i) => (pts[i] ?? 0) === min), text: ctx.rng.pick(CASTIGOS) };
      }
      const next: NState = { ...s, table, last: pts, castigo, sub: null };
      if (s.variant === 'gh') return { ...next, phase: s.alive.length <= 2 ? 'final' : 'nominate', noms: {}, votes: {}, placa: [] };
      return { ...next, phase: 'after' };
    }
    case 'next': {
      if (by !== 'host' || s.phase !== 'after') return s;
      if (s.round >= s.rounds) return { ...s, phase: 'end' };
      return { ...s, phase: 'spin', subId: null };
    }
    case 'nominate': {
      if (s.phase !== 'nominate' || by === 'host' || !s.alive.includes(by) || s.noms[by]) return s;
      const { first, second } = a;
      if (first === second || first === by || second === by || !s.alive.includes(first) || !s.alive.includes(second)) return s;
      const noms = { ...s.noms, [by]: [first, second] as [PID, PID] };
      if (Object.keys(noms).length < s.alive.length) return { ...s, noms };
      const c: Record<PID, number> = Object.fromEntries(s.alive.map((i) => [i, 0]));
      Object.values(noms).forEach(([f, sec]) => { c[f] += 2; c[sec] += 1; });
      const placa = ctx.rng.shuffle(s.alive).sort((x, y) => c[y] - c[x]).slice(0, 2);
      return { ...s, noms, placa, votes: {}, phase: 'placa' };
    }
    case 'vote': {
      if (by === 'host') return s;
      if (s.phase === 'placa') {
        const voters = s.alive.filter((i) => !s.placa.includes(i));
        if (!voters.includes(by) || s.votes[by] || !s.placa.includes(a.target)) return s;
        const votes = { ...s.votes, [by]: a.target };
        if (Object.keys(votes).length < voters.length) return { ...s, votes };
        const gone = tally(votes, s.placa, ctx);
        return { ...s, votes, alive: s.alive.filter((i) => i !== gone), out: [...s.out, gone], phase: 'spin', subId: null };
      }
      if (s.phase === 'final') {
        const voters = s.out.length ? s.out : s.alive;
        if (!voters.includes(by) || s.votes[by] || !s.alive.includes(a.target) || (voters === s.alive && a.target === by)) return s;
        const votes = { ...s.votes, [by]: a.target };
        if (Object.keys(votes).length < voters.length) return { ...s, votes };
        const winner = tally(votes, s.alive, ctx);
        return { ...s, votes, winner, table: ghStanding(s, winner), phase: 'end' };
      }
      return s;
    }
  }
  return s;
}

export function pendingNoche(s: NState): PID[] {
  if (s.phase === 'play') { const g = subGame(s.subId); return g ? g.pending(s.sub) : []; }
  if (s.phase === 'nominate') return s.alive.filter((i) => !s.noms[i]);
  if (s.phase === 'placa') return s.alive.filter((i) => !s.placa.includes(i) && !s.votes[i]);
  if (s.phase === 'final') return (s.out.length ? s.out : s.alive).filter((i) => !s.votes[i]);
  return [];
}

export function viewNoche(s: NState, me: PID | null) {
  const g = subGame(s.subId);
  return {
    variant: s.variant, id: s.id, phase: s.phase, round: s.round, rounds: s.rounds, subId: s.subId, subName: g?.name ?? '',
    subView: s.phase === 'play' && g ? g.view(s.sub, me) : null, subOver: s.phase === 'play' && g ? g.over(s.sub) : false,
    alive: s.alive, out: s.out, wheel: s.wheel.map((id) => subGame(id)?.name ?? id), table: s.table, last: s.last, castigo: s.castigo,
    placa: s.placa, myNom: me ? s.noms[me] ?? null : null, myVote: me ? s.votes[me] ?? null : null, winner: s.winner,
    pending: pendingNoche(s), ids: s.ids,
  };
}
export type NView = ReturnType<typeof viewNoche>;

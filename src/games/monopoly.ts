/**
 * Monopoly futbolero: tiras el dado, caes en jugadores y los compras. Cada jugador da puntos:
 * Copa de la Liga a los 20, Liga a los 40 y Champions a los 60. El primero en el triplete gana.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers } from '../data/players';
import { estValue } from '../data/value';

export type SqKind = 'salida' | 'jugador' | 'desafio' | 'suerte' | 'carcel' | 'alacarcel';
export interface Square { kind: SqKind; name?: string; price?: number; pts?: number; owner?: PID | null; legend?: boolean }

export const DESAFIOS = [
  'Nombra 5 campeones del mundo de 2014 en 15 segundos.', 'Nombra 4 técnicos campeones de Champions en 15 segundos.',
  'Nombra 5 jugadores que jugaron en Boca y en Europa en 15 segundos.', 'Di el once del último campeón de la Champions.',
  'Nombra 6 arqueros que jugaron un Mundial en 15 segundos.', 'Nombra 5 peruanos que jugaron en Europa en 15 segundos.',
  'Nombra 5 jugadores con más de 100 partidos en su selección.', 'Imita el festejo de un jugador y que alguien lo adivine.',
  'Nombra 5 estadios de la Premier League en 15 segundos.', 'Nombra 5 ganadores del Balón de Oro en 10 segundos.',
];
const SUERTES: { text: string; money?: number; move?: number; jail?: boolean }[] = [
  { text: 'Te venden la camiseta oficial: cobras 50 M.', money: 50 }, { text: 'Premio al juego limpio: cobras 30 M.', money: 30 },
  { text: 'Multa por tarjeta roja: pagas 40 M.', money: -40 }, { text: 'El club no te paga a tiempo: pierdes 20 M.', money: -20 },
  { text: 'Fichaje de verano: avanzas 3 casillas.', move: 3 }, { text: 'Escándalo en redes: vas a la cárcel.', jail: true },
  { text: 'Ganaste la apuesta del clásico: cobras 80 M.', money: 80 }, { text: 'Lesión en la pretemporada: pagas 30 M de médicos.', money: -30 },
];
export const TROFEOS = [{ pts: 20, name: 'Copa de la Liga' }, { pts: 40, name: 'Liga' }, { pts: 60, name: 'Champions' }];
const JAIL = 7;

export interface YState {
  ids: PID[];
  board: Square[];
  pos: Record<PID, number>;
  money: Record<PID, number>;
  jailed: Record<PID, boolean>;
  turn: number;
  die: number | null;
  phase: 'roll' | 'buy' | 'desafio' | 'jail' | 'end';
  card: string | null;
  log: string[];
  winner: PID | null;
  points: Record<PID, number>;
}

export function setupMonopoly(ctx: Ctx, o: Opts): YState {
  const ids = ctx.seats.map((s) => s.id);
  const layout: SqKind[] = ['salida', 'jugador', 'jugador', 'suerte', 'desafio', 'jugador', 'jugador', 'carcel', 'jugador', 'jugador', 'desafio', 'jugador', 'jugador', 'suerte',
    'jugador', 'jugador', 'desafio', 'jugador', 'jugador', 'jugador', 'suerte', 'alacarcel', 'jugador', 'jugador', 'desafio', 'jugador', 'jugador', 'jugador'];
  const nPlayers = layout.filter((k) => k === 'jugador').length;
  const legends = pickPlayers(ctx.db.players, 2, { tiers: [1], era: 'leyendas' }, ctx.rng);
  const actives = pickPlayers(ctx.db.players, nPlayers - legends.length, { tiers: o.tiers ?? [1, 2], era: 'actuales', exclude: new Set(legends.map((p) => p.id)) }, ctx.rng)
    .sort((a, b) => estValue(a) - estValue(b));
  const list = [...actives.map((p) => ({ name: p.n, price: estValue(p), pts: p.t === 1 ? 10 : p.t === 2 ? 6 : 4 })), ...legends.map((p) => ({ name: p.n, price: 150, pts: 15, legend: true }))];
  let k = 0;
  const board: Square[] = layout.map((kind) => (kind === 'jugador' ? { kind, ...list[k++], owner: null } : { kind }));
  return {
    ids, board, pos: Object.fromEntries(ids.map((i) => [i, 0])), money: Object.fromEntries(ids.map((i) => [i, o.plata ?? 500])),
    jailed: Object.fromEntries(ids.map((i) => [i, false])), turn: 0, die: null, phase: 'roll', card: null, log: [], winner: null,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type YAction = { t: 'roll' } | { t: 'buy'; yes: boolean } | { t: 'desafio'; ok: boolean } | { t: 'jail'; how: 'pagar' | 'esperar' | 'desafio' } | { t: 'end' };

const who = (s: YState) => s.ids[s.turn];
const say = (s: YState, line: string): YState => ({ ...s, log: [line, ...s.log].slice(0, 8) });

function nextTurn(s: YState): YState {
  const turn = (s.turn + 1) % s.ids.length;
  const p = s.ids[turn];
  return { ...s, turn, die: null, card: null, phase: s.jailed[p] ? 'jail' : 'roll' };
}

function checkWin(s: YState, p: PID): YState {
  return s.points[p] >= 60 ? { ...s, winner: p, phase: 'end', log: [`@${p} ganó el triplete`, ...s.log] } : s;
}

function land(s: YState, p: PID, ctx: Ctx): YState {
  const sq = s.board[s.pos[p]];
  switch (sq.kind) {
    case 'jugador':
      if (!sq.owner) return s.money[p] >= sq.price! ? { ...s, phase: 'buy' } : nextTurn(say(s, `@${p} no tiene plata para ${sq.name}`));
      if (sq.owner !== p) {
        const rent = Math.max(5, Math.round((sq.price! * 0.15) / 5) * 5);
        const pay = Math.min(rent, s.money[p]);
        return nextTurn(say({ ...s, money: { ...s.money, [p]: s.money[p] - pay, [sq.owner]: s.money[sq.owner] + pay } }, `@${p} le pagó ${pay} M a @${sq.owner} por ${sq.name}`));
      }
      return nextTurn(s);
    case 'desafio':
      return { ...s, phase: 'desafio', card: ctx.rng.pick(DESAFIOS) };
    case 'suerte': {
      const c = ctx.rng.pick(SUERTES);
      let n = say({ ...s, card: c.text }, `@${p}: ${c.text}`);
      if (c.money) n = { ...n, money: { ...n.money, [p]: Math.max(0, n.money[p] + c.money) } };
      if (c.jail) return nextTurn({ ...n, pos: { ...n.pos, [p]: JAIL }, jailed: { ...n.jailed, [p]: true } });
      if (c.move) return land({ ...n, pos: { ...n.pos, [p]: (n.pos[p] + c.move) % n.board.length } }, p, ctx);
      return nextTurn(n);
    }
    case 'alacarcel':
      return nextTurn(say({ ...s, pos: { ...s.pos, [p]: JAIL }, jailed: { ...s.jailed, [p]: true } }, `@${p} fue a la cárcel`));
    default:
      return nextTurn(s);
  }
}

export function reduceMonopoly(s: YState, a: YAction, by: By, ctx: Ctx): YState {
  if (s.phase === 'end') return s;
  const p = who(s);
  const can = by === p || (by === 'host' && ctx.mode === 'local');
  switch (a.t) {
    case 'roll': {
      if (s.phase !== 'roll' || !can) return s;
      const die = ctx.rng.int(1, 6);
      const from = s.pos[p];
      const to = (from + die) % s.board.length;
      let n: YState = { ...s, die, pos: { ...s.pos, [p]: to }, card: null };
      if (to < from) n = say({ ...n, money: { ...n.money, [p]: n.money[p] + 100 } }, `@${p} pasó por la salida: +100 M`);
      return land(n, p, ctx);
    }
    case 'buy': {
      if (s.phase !== 'buy' || !can) return s;
      const i = s.pos[p], sq = s.board[i];
      if (!a.yes) return nextTurn(s);
      if (s.money[p] < sq.price!) return s;
      const board = s.board.slice();
      board[i] = { ...sq, owner: p };
      const n = say({ ...s, board, money: { ...s.money, [p]: s.money[p] - sq.price! }, points: { ...s.points, [p]: s.points[p] + sq.pts! } }, `@${p} compró a ${sq.name} (+${sq.pts} pts)`);
      const w = checkWin(n, p);
      return w.phase === 'end' ? w : nextTurn(w);
    }
    case 'desafio': {
      if (s.phase !== 'desafio' || !(by === 'host' || (s.ids.includes(by) && by !== p))) return s;
      if (s.jailed[p]) return nextTurn(say({ ...s, jailed: { ...s.jailed, [p]: !a.ok } }, a.ok ? `@${p} cumplió y sale de la cárcel` : `@${p} sigue en la cárcel`));
      return nextTurn(a.ok ? say({ ...s, money: { ...s.money, [p]: s.money[p] + 60 } }, `@${p} cumplió el desafío: +60 M`) : say(s, `@${p} no cumplió el desafío`));
    }
    case 'jail': {
      if (s.phase !== 'jail' || !can) return s;
      if (a.how === 'pagar') {
        if (s.money[p] < 50) return s;
        return { ...say({ ...s, money: { ...s.money, [p]: s.money[p] - 50 }, jailed: { ...s.jailed, [p]: false } }, `@${p} pagó la fianza`), phase: 'roll' };
      }
      if (a.how === 'desafio') return { ...s, phase: 'desafio', card: ctx.rng.pick(DESAFIOS) };
      return nextTurn(say({ ...s, jailed: { ...s.jailed, [p]: false } }, `@${p} esperó un turno en la cárcel`));
    }
    case 'end': {
      if (by !== 'host') return s;
      const best = [...s.ids].sort((x, y) => s.points[y] - s.points[x])[0];
      return { ...s, phase: 'end', winner: best };
    }
  }
  return s;
}

export const pendingMonopoly = (_s: YState): PID[] => [];

export function viewMonopoly(s: YState, _me: PID | null) {
  return { ...s, current: who(s), here: s.board[s.pos[who(s)]] };
}
export type YView = ReturnType<typeof viewMonopoly>;

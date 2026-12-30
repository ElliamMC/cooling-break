/**
 * Higher or Lower: se ve el dato de un jugador y hay que decir si el siguiente tiene más o menos.
 * Juegas en racha hasta fallar; cada acierto vale 1 punto. Luego le toca al siguiente.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import type { Player } from '../data/players';
import { STATS } from '../data/criterios';

interface Card { name: string; value: number; club: string }

export interface HState {
  ids: PID[];
  stat: number; // índice en STATS
  deck: Card[];
  pos: number; // deck[pos] visible, deck[pos+1] a adivinar
  turn: number;
  turnsLeft: Record<PID, number>;
  streak: number;
  phase: 'pick' | 'reveal' | 'end';
  lastOk: boolean | null;
  points: Record<PID, number>;
}

const STAT_OPTS = ['cg', 'cm', 'nm', 'ng', 'b'];

function makeDeck(list: Player[], stat: number, tiers: number[], ctx: Ctx): Card[] {
  const st = STATS[stat];
  const pool = list.filter((p) => tiers.includes(p.t) && st.get(p) >= (st.id === 'b' ? 1900 : 1));
  return ctx.rng.sample(pool, 400).map((p) => ({ name: p.n, value: st.get(p), club: p.club || p.clubs[p.clubs.length - 1] || '' }));
}

export function setupHol(ctx: Ctx, o: Opts): HState {
  const ids = ctx.seats.map((s) => s.id);
  const id = o.dato === 'azar' || !o.dato ? ctx.rng.pick(STAT_OPTS) : o.dato;
  const stat = Math.max(0, STATS.findIndex((x) => x.id === id));
  return {
    ids, stat, deck: makeDeck(ctx.db.players, stat, o.tiers ?? [1], ctx), pos: 0, turn: 0,
    turnsLeft: Object.fromEntries(ids.map((i) => [i, o.turnos ?? 2])), streak: 0, phase: 'pick', lastOk: null,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type HAction = { t: 'pick'; more: boolean } | { t: 'next' };

export function reduceHol(s: HState, a: HAction, by: By, ctx: Ctx): HState {
  if (s.phase === 'end') return s;
  const who = s.ids[s.turn];
  switch (a.t) {
    case 'pick': {
      if (s.phase !== 'pick' || !(by === who || (by === 'host' && ctx.mode === 'local'))) return s;
      const A = s.deck[s.pos], B = s.deck[s.pos + 1];
      if (!A || !B) return { ...s, phase: 'end' };
      const ok = B.value === A.value || (a.more ? B.value > A.value : B.value < A.value);
      const points = ok ? { ...s.points, [who]: s.points[who] + 1 } : s.points;
      return { ...s, points, phase: 'reveal', lastOk: ok, streak: ok ? s.streak + 1 : s.streak };
    }
    case 'next': {
      if (s.phase !== 'reveal' || !(by === 'host' || by === who)) return s;
      const pos = s.pos + 1;
      if (pos + 1 >= s.deck.length) return { ...s, phase: 'end' };
      if (s.lastOk) return { ...s, pos, phase: 'pick', lastOk: null };
      const turnsLeft = { ...s.turnsLeft, [who]: s.turnsLeft[who] - 1 };
      if (s.ids.every((id) => turnsLeft[id] <= 0)) return { ...s, turnsLeft, phase: 'end' };
      let turn = s.turn;
      do { turn = (turn + 1) % s.ids.length; } while (turnsLeft[s.ids[turn]] <= 0);
      return { ...s, turnsLeft, turn, pos, streak: 0, phase: 'pick', lastOk: null };
    }
  }
  return s;
}

export const pendingHol = (_s: HState): PID[] => [];

export function viewHol(s: HState, _me: PID | null) {
  const A = s.deck[s.pos], B = s.deck[s.pos + 1];
  return {
    phase: s.phase, stat: STATS[s.stat].label, turn: s.ids[s.turn], streak: s.streak, lastOk: s.lastOk,
    a: A ?? null, b: B ? { name: B.name, club: B.club, value: s.phase === 'reveal' ? B.value : null } : null,
    turnsLeft: s.turnsLeft, points: s.points,
  };
}
export type HView = ReturnType<typeof viewHol>;

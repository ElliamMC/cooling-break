/** Mímica: uno ve un jugador en secreto y lo imita sin hablar durante un minuto. */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers } from '../data/players';

export interface MState {
  ids: PID[];
  turns: { actor: PID; name: string }[];
  idx: number;
  phase: 'look' | 'act' | 'result' | 'end';
  guesser: PID | null;
  points: Record<PID, number>;
  seconds: number;
}

export function setupMimica(ctx: Ctx, o: Opts): MState {
  const ids = ctx.seats.map((s) => s.id);
  const vueltas = o.vueltas ?? 2;
  const n = ids.length * vueltas;
  const ps = pickPlayers(ctx.db.players, n, { tiers: o.tiers ?? [1], era: o.era ?? 'todos' }, ctx.rng);
  const turns = ps.map((p, i) => ({ actor: ids[i % ids.length], name: p.n }));
  return { ids, turns, idx: 0, phase: 'look', guesser: null, points: Object.fromEntries(ids.map((i) => [i, 0])), seconds: o.segundos ?? 60 };
}

export type MAction = { t: 'seen' } | { t: 'skip' } | { t: 'result'; pid: PID | null } | { t: 'next' };

export function reduceMimica(s: MState, a: MAction, by: By, ctx: Ctx): MState {
  const cur = s.turns[s.idx];
  if (!cur || s.phase === 'end') return s;
  switch (a.t) {
    case 'seen':
      if (s.phase !== 'look' || by !== cur.actor) return s;
      return { ...s, phase: 'act' };
    case 'skip': {
      // El actor no lo conoce: le toca otro jugador.
      if (s.phase !== 'look' || by !== cur.actor) return s;
      const [p] = pickPlayers(ctx.db.players, 1, { tiers: [1], exclude: new Set() }, ctx.rng);
      if (!p) return s;
      const turns = s.turns.slice();
      turns[s.idx] = { ...cur, name: p.n };
      return { ...s, turns };
    }
    case 'result': {
      if (by !== 'host' || s.phase !== 'act') return s;
      if (a.pid && (a.pid === cur.actor || !s.ids.includes(a.pid))) return s;
      const points = { ...s.points };
      if (a.pid) { points[a.pid] += 1; points[cur.actor] += 2; }
      return { ...s, points, guesser: a.pid, phase: 'result' };
    }
    case 'next':
      if (by !== 'host' || s.phase !== 'result') return s;
      if (s.idx + 1 >= s.turns.length) return { ...s, phase: 'end' };
      return { ...s, idx: s.idx + 1, phase: 'look', guesser: null };
  }
  return s;
}

export const pendingMimica = (s: MState): PID[] => (s.phase === 'look' ? [s.turns[s.idx].actor] : []);

export function viewMimica(s: MState, me: PID | null) {
  const cur = s.turns[s.idx];
  const actorSees = me === cur?.actor && (s.phase === 'look' || s.phase === 'act');
  return {
    phase: s.phase, idx: s.idx, total: s.turns.length, actor: cur?.actor ?? null,
    name: actorSees || s.phase === 'result' ? cur.name : null,
    guesser: s.guesser, points: s.points, ids: s.ids, seconds: s.seconds,
  };
}
export type MView = ReturnType<typeof viewMimica>;

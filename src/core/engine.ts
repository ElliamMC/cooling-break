import type { Ctx, Db, GameDef, Mode, Seat } from './types';
import { makeRng } from './rng';
import { loadPlayers } from '../data/players';

let db: Db = { players: [] };

export async function ensureDb(g: GameDef): Promise<Db> {
  if (g.needsPlayers && !db.players.length) db = { players: await loadPlayers() };
  return db;
}

export function makeCtx(seats: Seat[], mode: Mode): Ctx {
  return { seats, rng: makeRng(), get db() { return db; }, mode };
}

/** Suma los puntos de una partida a la tabla de la noche. */
export function addScores(table: Record<string, number>, pts: Record<string, number>): Record<string, number> {
  const out = { ...table };
  for (const [k, v] of Object.entries(pts)) out[k] = (out[k] ?? 0) + v;
  return out;
}

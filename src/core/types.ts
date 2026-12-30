import type { ComponentType } from 'preact';
import type { Rng } from './rng';
import type { Player, Tier } from '../data/players';

export type PID = string;
export type Mode = 'local' | 'online';
/** Quién manda una acción: un jugador o los controles comunes (anfitrión / pantalla compartida). */
export type By = PID | 'host';

export interface Seat { id: PID; name: string }

export interface Db { players: Player[] }

export interface Ctx {
  seats: Seat[];
  rng: Rng;
  db: Db;
  mode: Mode;
}

export type OptionDef =
  | { key: string; label: string; type: 'tiers'; default: Tier[] }
  | { key: string; label: string; type: 'select'; choices: { v: string; label: string }[]; default: string }
  | { key: string; label: string; type: 'number'; min: number; max: number; step?: number; default: number; unit?: string }
  | { key: string; label: string; type: 'toggle'; default: boolean };

export type Opts = Record<string, any>;

export type GroupId = 'engano' | 'adivinar' | 'rapidez' | 'preguntas' | 'dibujo' | 'equipo' | 'formatos';

export interface GameUIProps<V = any, A = any> {
  view: V;
  /** null = pantalla compartida (modo local, celular en la mesa). */
  me: PID | null;
  seats: Seat[];
  mode: Mode;
  /** Acción personal del jugador `me`. */
  act: (a: A) => void;
  /** Acción de controles comunes (siguiente, revelar, marcar votado...). Solo el anfitrión en online. */
  hostAct: (a: A) => void;
  isHost: boolean;
}

export interface GameDef<S = any, A = any, V = any> {
  id: string;
  name: string;
  group: GroupId;
  min: number;
  max: number;
  /** Una línea para la tarjeta del menú. */
  short: string;
  /** Reglas cortas, en orden. */
  rules: string[];
  options: OptionDef[];
  /** Necesita la lista de jugadores cargada. */
  needsPlayers?: boolean;
  setup(ctx: Ctx, opts: Opts): S;
  reduce(s: S, a: A, by: By, ctx: Ctx): S;
  /** Lo que ve `me` (o la pantalla compartida si es null). Nunca incluye secretos ajenos. */
  view(s: S, me: PID | null): V;
  /** Jugadores que deben mirar o actuar en privado ahora (en local se pasa el celular). */
  pending(s: S): PID[];
  /** Puntos de la partida para la tabla del grupo. */
  scores(s: S): Record<PID, number>;
  over(s: S): boolean;
  UI: ComponentType<GameUIProps<V, A>>;
}

export const GROUPS: { id: GroupId; name: string; blurb: string }[] = [
  { id: 'engano', name: 'Engaño', blurb: 'Alguien miente. Descúbranlo.' },
  { id: 'adivinar', name: 'Adivinar', blurb: 'Pistas, preguntas y caras largas.' },
  { id: 'rapidez', name: 'Rapidez y memoria', blurb: 'Se te acaba el tiempo.' },
  { id: 'preguntas', name: 'Preguntas', blurb: 'El que sabe, sabe.' },
  { id: 'dibujo', name: 'Dibujo', blurb: 'Dibuja como puedas.' },
  { id: 'equipo', name: 'Armar equipo', blurb: 'Presupuesto, ruleta y el mejor once.' },
  { id: 'formatos', name: 'Noches de juego', blurb: 'Varios juegos, un campeón.' },
];

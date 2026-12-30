/**
 * Juegos de "armar tu once" (4-3-3): Abecedario, Ruleta mágica, Castigo futbolero y 11 consignas.
 * En tu turno sale una condición; dices un jugador que la cumpla y lo pones en un puesto libre.
 * La web revisa con la base; si no lo encuentra, deciden los demás. Al final se vota el mejor once.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { findPlayer, type Player } from '../data/players';
import { normalize, sameName } from '../data/normalize';
import { natOf } from '../data/clues';
import { CLUBES_TABLERO, EXTRA_CRITS, PAISES_TABLERO, clubCrit, natCrit } from '../data/criterios';
import { CAMPEONES_MUNDO, LIGAS, SUDAMERICA, juegaEn } from '../data/ligas';
import { CASTIGOS, LETRAS_FACILES } from '../data/content';

export type OVariant = 'abecedario' | 'ruleta' | 'castigo' | 'consignas';
export const SLOTS = ['POR', 'LD', 'DFC', 'DFC', 'LI', 'MC', 'MC', 'MC', 'ED', 'DC', 'EI'];
export const SLOT_NAME: Record<string, string> = { POR: 'Arquero', LD: 'Lateral derecho', DFC: 'Central', LI: 'Lateral izquierdo', MC: 'Medio', ED: 'Extremo derecho', DC: 'Centrodelantero', EI: 'Extremo izquierdo' };

/** Condición guardada como texto para que el estado se pueda mandar por la red. */
export interface Cond { id: string; label: string; letter?: string; castigo?: string; otro?: boolean }

export function testOf(id: string): ((p: Player) => boolean) | null {
  if (!id || id === 'libre') return () => true;
  if (id.includes('+')) {
    const parts = id.split('+').map(testOf);
    return parts.every(Boolean) ? (p) => parts.every((t) => t!(p)) : null;
  }
  if (id.startsWith('c:')) return clubCrit(id.slice(2)).test;
  if (id.startsWith('n:')) return natCrit(id.slice(2)).test;
  if (id.startsWith('lg:')) return juegaEn(id.slice(3));
  if (id === 'ret') return (p) => p.ret;
  if (id === 'wc') return (p) => CAMPEONES_MUNDO.includes(natOf(p));
  if (id === 'nowc') return (p) => !!natOf(p) && !CAMPEONES_MUNDO.includes(natOf(p));
  if (id === 'sa') return (p) => SUDAMERICA.includes(natOf(p));
  const ex = EXTRA_CRITS.find((c) => c.id === id);
  return ex ? ex.test : null;
}

const RULETA: Cond[] = [
  { id: 'ret', label: 'Una leyenda (ya retirado)' },
  { id: 'aw:bo', label: 'Ganó el Balón de Oro' },
  ...Object.keys(LIGAS).map((l) => ({ id: 'lg:' + l, label: `Juega hoy en ${l}` })),
  { id: 'wc', label: 'Su selección fue campeona del mundo' },
  { id: 'nowc', label: 'Su selección nunca ganó un Mundial' },
  { id: 'sa', label: 'Es sudamericano' },
  { id: 'libre', label: 'Te lo elige el siguiente jugador', otro: true },
  { id: 'libre', label: 'Comodín: el que quieras' },
];

function randomCrit(ctx: Ctx): Cond {
  const r = ctx.rng.next();
  if (r < 0.45) { const c = clubCrit(ctx.rng.pick(CLUBES_TABLERO)); return { id: c.id, label: c.label }; }
  if (r < 0.8) { const c = natCrit(ctx.rng.pick(PAISES_TABLERO)); return { id: c.id, label: c.label }; }
  const c = ctx.rng.pick(EXTRA_CRITS);
  return { id: c.id, label: c.label };
}

export function spin(v: OVariant, ctx: Ctx): Cond {
  if (v === 'abecedario') return { ...randomCrit(ctx), letter: ctx.rng.pick(LETRAS_FACILES) };
  if (v === 'ruleta') return ctx.rng.pick(RULETA);
  if (v === 'castigo') {
    const r = ctx.rng.next();
    if (r < 0.14) return { id: 'castigo', label: 'Castigo', castigo: ctx.rng.pick(CASTIGOS) };
    const club = clubCrit(ctx.rng.pick(CLUBES_TABLERO)), nat = natCrit(ctx.rng.pick(PAISES_TABLERO.slice(0, 12)));
    if (r < 0.42) return { id: club.id, label: `Equipo: ${club.short}` };
    if (r < 0.64) return { id: nat.id, label: `Selección: ${nat.short}` };
    if (r < 0.84) { const c = ctx.rng.pick(EXTRA_CRITS.filter((x) => !x.id.startsWith('b'))); return { id: c.id, label: `Categoría: ${c.label}` }; }
    return { id: `${club.id}+${nat.id}`, label: `Equipo + selección: ${club.short} y ${nat.short}` };
  }
  return randomCrit(ctx);
}

export interface Pick { slot: number; name: string; club: string }
export interface OState {
  variant: OVariant;
  ids: PID[];
  teams: Record<PID, (Pick | null)[]>;
  turn: number;
  cond: Cond | null;
  deck: Cond[]; // 11 consignas: papelitos que quedan
  check: { by: PID; slot: number; name: string; why: string } | null;
  phase: 'spin' | 'pick' | 'check' | 'vote' | 'end';
  warn: string | null;
  votes: Record<PID, PID>;
  onlyActive: boolean;
  points: Record<PID, number>;
}

export function setupOnce(variant: OVariant, ctx: Ctx, o: Opts): OState {
  const ids = ctx.seats.map((s) => s.id);
  const deck: Cond[] = variant === 'consignas' ? Array.from({ length: 11 * ids.length }, () => randomCrit(ctx)) : [];
  return {
    variant, ids, teams: Object.fromEntries(ids.map((i) => [i, Array(11).fill(null)])), turn: 0, cond: null, deck, check: null,
    phase: 'spin', warn: null, votes: {}, onlyActive: variant === 'castigo', points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
  void o;
}

export type OAction =
  | { t: 'spin' }
  | { t: 'pick'; text: string; slot: number }
  | { t: 'judge'; ok: boolean }
  | { t: 'castigoDone' }
  | { t: 'vote'; target: PID };

export const current = (s: OState) => s.ids[s.turn % s.ids.length];
/** Quién escribe el jugador: el del turno, o el siguiente si salió "te lo elige otro". */
export const chooserOf = (s: OState) => (s.cond?.otro ? s.ids[(s.turn + 1) % s.ids.length] : current(s));

function full(s: OState) { return s.ids.every((id) => s.teams[id].every(Boolean)); }

function advance(s: OState): OState {
  if (full(s)) return { ...s, phase: 'vote', cond: null, check: null };
  let turn = s.turn;
  for (let k = 0; k < s.ids.length; k++) {
    turn = (turn + 1) % s.ids.length;
    if (s.teams[s.ids[turn]].some((x) => !x)) break;
  }
  return { ...s, turn, cond: null, check: null, phase: 'spin', warn: null };
}

function place(s: OState, pid: PID, slot: number, name: string, club: string): OState {
  const team = s.teams[pid].slice();
  team[slot] = { slot, name, club };
  return advance({ ...s, teams: { ...s.teams, [pid]: team } });
}

const usedAnywhere = (s: OState, name: string) => s.ids.some((id) => s.teams[id].some((x) => x && normalize(x.name) === normalize(name)));

export function reduceOnce(s: OState, a: OAction, by: By, ctx: Ctx): OState {
  if (s.phase === 'end') return s;
  const local = ctx.mode === 'local';
  const who = current(s);
  switch (a.t) {
    case 'spin': {
      // El anfitrión puede volver a girar si sale algo imposible.
      if (!(s.phase === 'spin' && (by === who || (by === 'host' && local))) && !(s.phase === 'pick' && by === 'host')) return s;
      if (s.variant === 'consignas') {
        if (!s.deck.length) return { ...s, phase: 'vote' };
        const i = ctx.rng.int(0, s.deck.length - 1);
        return { ...s, cond: s.deck[i], deck: s.deck.filter((_, k) => k !== i), phase: 'pick', warn: null };
      }
      const cond = spin(s.variant, ctx);
      return { ...s, cond, phase: 'pick', warn: null };
    }
    case 'castigoDone':
      if (s.phase !== 'pick' || !s.cond?.castigo || !(by === who || by === 'host')) return s;
      return advance(s);
    case 'pick': {
      if (s.phase !== 'pick' || !s.cond || s.cond.castigo) return s;
      const chooser = chooserOf(s);
      if (!(by === chooser || (by === 'host' && local))) return s;
      const text = a.text.trim().slice(0, 60);
      const team = s.teams[who];
      if (!text || a.slot < 0 || a.slot > 10 || team[a.slot]) return s;
      if (s.cond.letter && !normalize(text).split(' ').some((w) => w.startsWith(s.cond!.letter!.toLowerCase())))
        return { ...s, warn: `Tiene que empezar con ${s.cond.letter} (nombre o apellido).` };
      const test = testOf(s.cond.id);
      const p = findPlayer(ctx.db.players, text, sameName, (x) => (!test || test(x)) && (!s.onlyActive || !x.ret));
      const anyP = p ?? findPlayer(ctx.db.players, text, sameName);
      const canon = (p ?? anyP)?.n ?? text;
      if (usedAnywhere(s, canon)) return { ...s, warn: `${canon} ya está en un equipo. Elige otro.` };
      const club = (p ?? anyP)?.club || (p ?? anyP)?.clubs.slice(-1)[0] || '';
      if (s.variant === 'consignas' && club && team.some((x) => x && x.club === club))
        return { ...s, warn: `Ya tienes a alguien de ${club}. En 11 consignas no se repite club.` };
      if (p) return place(s, who, a.slot, p.n, club);
      const why = anyP ? `En la base, ${anyP.n} no cumple "${s.cond.label}"${s.onlyActive && anyP.ret ? ' (y figura como retirado)' : ''}.` : 'No está en la base.';
      return { ...s, phase: 'check', check: { by: who, slot: a.slot, name: anyP?.n ?? text, why } };
    }
    case 'judge': {
      if (s.phase !== 'check' || !s.check) return s;
      if (!(by === 'host' || (s.ids.includes(by) && by !== s.check.by))) return s;
      if (a.ok) return place(s, s.check.by, s.check.slot, s.check.name, '');
      return { ...s, phase: 'pick', check: null, warn: `${s.check.name} no vale. Prueba con otro.` };
    }
    case 'vote': {
      if (s.phase !== 'vote' || by === 'host' || !s.ids.includes(by) || s.votes[by] || a.target === by || !s.ids.includes(a.target)) return s;
      const votes = { ...s.votes, [by]: a.target };
      if (Object.keys(votes).length < s.ids.length) return { ...s, votes };
      const count: Record<PID, number> = Object.fromEntries(s.ids.map((i) => [i, 0]));
      Object.values(votes).forEach((t) => count[t]++);
      const max = Math.max(...Object.values(count));
      const points = { ...s.points };
      for (const id of s.ids) points[id] += count[id] * 2 + (count[id] === max && max > 0 ? 3 : 0);
      return { ...s, votes, points, phase: 'end' };
    }
  }
  return s;
}

export function pendingOnce(s: OState): PID[] {
  if (s.phase === 'vote') return s.ids.filter((id) => !s.votes[id]);
  return [];
}

export function viewOnce(s: OState, me: PID | null) {
  return {
    variant: s.variant, phase: s.phase, turn: current(s), chooser: s.phase === 'pick' ? chooserOf(s) : null, cond: s.cond, check: s.check,
    teams: s.teams, warn: s.warn, myVote: me ? s.votes[me] ?? null : null, votes: s.phase === 'end' ? s.votes : null,
    deckLeft: s.deck.length, points: s.points, ids: s.ids, pending: pendingOnce(s), onlyActive: s.onlyActive,
  };
}
export type OView = ReturnType<typeof viewOnce>;

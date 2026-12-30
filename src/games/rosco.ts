/**
 * Rosco: cada uno tiene su abecedario de jugadores. "Empieza con A: defensor italiano que jugó en el Inter".
 * Lo lee el siguiente jugador, que ve la respuesta y marca si acertó. "Pasapalabra" deja la letra para la vuelta siguiente.
 */
import type { By, Ctx, Opts, PID } from '../core/types';
import { pickPlayers, type Player } from '../data/players';
import { natOf, posName } from '../data/clues';
import { normalize } from '../data/normalize';

export interface Q { L: string; mode: 'empieza' | 'contiene'; clue: string; answer: string; st: 'pend' | 'ok' | 'bad' }

export interface RState {
  ids: PID[];
  roscos: Record<PID, Q[]>;
  order: PID[];
  idx: number; // quién responde
  pos: number; // letra actual
  phase: 'play' | 'done' | 'end';
  seconds: number;
  points: Record<PID, number>;
}

const LETTERS = 'ABCDEFGHIJLMNOPRSTUVZ'.split('');

const surname = (n: string) => normalize(n).split(' ').filter(Boolean).pop() ?? '';

export function clueOf(p: Player): string {
  const pos = posName(p) || 'futbolista';
  const nat = natOf(p);
  const club = p.club || p.clubs[p.clubs.length - 1] || '';
  const other = p.clubs.find((c) => c !== club);
  const parts = [`${pos[0].toUpperCase()}${pos.slice(1)}${nat ? ` de ${nat}` : ''}`];
  if (club) parts.push(p.ret ? `que se retiró en ${club}` : `que juega en ${club}`);
  if (other) parts.push(`y pasó por ${other}`);
  if (p.b) parts.push(`(nació en ${p.b})`);
  return parts.join(' ');
}

function buildRosco(list: Player[], tiers: number[], used: Set<string>, ctx: Ctx): Q[] {
  const pool = ctx.rng.shuffle(list.filter((p) => tiers.includes(p.t) && !used.has(p.id) && p.clubs.length));
  const out: Q[] = [];
  for (const L of LETTERS) {
    const l = L.toLowerCase();
    let p = pool.find((x) => !used.has(x.id) && surname(x.n).startsWith(l));
    let mode: Q['mode'] = 'empieza';
    if (!p) { p = pool.find((x) => !used.has(x.id) && surname(x.n).includes(l)); mode = 'contiene'; }
    if (!p) continue;
    used.add(p.id);
    out.push({ L, mode, clue: clueOf(p), answer: p.n, st: 'pend' });
  }
  return out;
}

export function setupRosco(ctx: Ctx, o: Opts): RState {
  const ids = ctx.seats.map((s) => s.id);
  const used = new Set<string>();
  const roscos: Record<PID, Q[]> = {};
  for (const id of ids) roscos[id] = buildRosco(ctx.db.players, o.tiers ?? [1, 2], used, ctx);
  return {
    ids, roscos, order: ids.slice(), idx: 0, pos: 0, phase: 'play', seconds: o.segundos ?? 150,
    points: Object.fromEntries(ids.map((i) => [i, 0])),
  };
}

export type RAction = { t: 'mark'; r: 'ok' | 'bad' | 'pasa' } | { t: 'timeup' } | { t: 'next' };

/** El que lee: el siguiente en la ronda (en local, la pantalla compartida). */
export const readerOf = (s: RState) => s.order[(s.idx + 1) % s.order.length];

function nextPending(qs: Q[], from: number): number {
  for (let k = 1; k <= qs.length; k++) {
    const i = (from + k) % qs.length;
    if (qs[i].st === 'pend') return i;
  }
  return -1;
}

export function reduceRosco(s: RState, a: RAction, by: By, ctx: Ctx): RState {
  if (s.phase === 'end') return s;
  const who = s.order[s.idx];
  const reader = readerOf(s);
  const can = by === reader || by === 'host';
  switch (a.t) {
    case 'mark': {
      if (s.phase !== 'play' || !can) return s;
      const qs = s.roscos[who].slice();
      const q = qs[s.pos];
      if (!q || q.st !== 'pend') return s;
      if (a.r !== 'pasa') qs[s.pos] = { ...q, st: a.r };
      const roscos = { ...s.roscos, [who]: qs };
      const points = a.r === 'ok' ? { ...s.points, [who]: s.points[who] + 1 } : s.points;
      const np = nextPending(qs, s.pos);
      if (np < 0) return { ...s, roscos, points, phase: 'done' };
      return { ...s, roscos, points, pos: np };
    }
    case 'timeup':
      if (s.phase !== 'play' || !can) return s;
      return { ...s, phase: 'done' };
    case 'next': {
      if (by !== 'host' || s.phase !== 'done') return s;
      if (s.idx + 1 >= s.order.length) return { ...s, phase: 'end' };
      const idx = s.idx + 1;
      const qs = s.roscos[s.order[idx]];
      return { ...s, idx, pos: Math.max(0, qs.findIndex((q) => q.st === 'pend')), phase: qs.length ? 'play' : 'done' };
    }
  }
  void ctx;
  return s;
}

export const pendingRosco = (_s: RState): PID[] => [];

export function viewRosco(s: RState, me: PID | null) {
  const who = s.order[s.idx];
  const reader = readerOf(s);
  const qs = s.roscos[who] ?? [];
  const q = qs[s.pos];
  const seeAnswer = me === null || me === reader || s.phase !== 'play';
  return {
    phase: s.phase, who, reader, idx: s.idx, total: s.order.length, seconds: s.seconds,
    letters: qs.map((x) => ({ L: x.L, st: x.st })), pos: s.pos,
    clue: q ? `${q.mode === 'empieza' ? 'Empieza' : 'Contiene'} con ${q.L}: ${q.clue}` : null,
    answer: q && seeAnswer ? q.answer : null,
    missed: s.phase !== 'play' ? qs.filter((x) => x.st !== 'ok').map((x) => `${x.L}: ${x.answer}`) : [],
    points: s.points,
  };
}
export type RView = ReturnType<typeof viewRosco>;

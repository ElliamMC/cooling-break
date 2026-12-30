import { describe, it, expect } from 'vitest';
import { setupDeduccion, reduceDeduccion, viewDeduccion, pendingDeduccion, tally } from '../../src/games/deduccion';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';

const players: Player[] = Array.from({ length: 40 }, (_, i) => ({
  id: 'Q' + i, n: 'Jugador ' + i, t: ((i % 3) + 1) as 1 | 2 | 3, nat: 'Perú', pos: 'DEL', b: 1995, club: '', clubs: [], ret: i % 2 === 0,
}));
const seats = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, name: id.toUpperCase() }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(7), db: { players }, mode });

describe('Impostor', () => {
  it('reparte: 4 ven el mismo jugador y 1 ve IMPOSTOR', () => {
    const s = setupDeduccion('impostor', ctx(), { tiers: [1], partidas: 3, malos: 1 });
    const cards = Object.values(s.cards);
    expect(cards.filter((c) => c.kind === 'impostor').length).toBe(1);
    const words = new Set(cards.filter((c) => c.kind === 'word').map((c) => c.text));
    expect(words.size).toBe(1);
    expect(s.bad.length).toBe(1);
  });

  it('la vista de un jugador nunca trae la carta de otro ni quién es el impostor', () => {
    const s = setupDeduccion('impostor', ctx(), { tiers: [1], malos: 1 });
    const crew = s.ids.find((i) => !s.bad.includes(i))!;
    const v = viewDeduccion(s, crew);
    expect(JSON.stringify(v)).not.toContain('Eres el impostor');
    expect(v.reveal).toBeNull();
    const shared = viewDeduccion(s, null);
    expect(shared.myCard).toBeNull();
    expect(JSON.stringify(shared)).not.toContain(s.crewText);
  });

  it('todos miran su carta antes de hablar', () => {
    const c = ctx();
    let s = setupDeduccion('impostor', c, { tiers: [1] });
    expect(pendingDeduccion(s)).toEqual(s.ids);
    for (const id of s.ids) s = reduceDeduccion(s, { t: 'seen' }, id, c);
    expect(s.phase).toBe('talk');
    expect(pendingDeduccion(s)).toEqual([]);
  });

  it('si votan al impostor gana el grupo y suman 1 cada uno', () => {
    const c = ctx();
    let s = setupDeduccion('impostor', c, { tiers: [1], partidas: 2 });
    for (const id of s.ids) s = reduceDeduccion(s, { t: 'seen' }, id, c);
    s = reduceDeduccion(s, { t: 'toVote' }, 'host', c);
    const imp = s.bad[0];
    for (const id of s.alive) {
      const target = id === imp ? s.alive.find((x) => x !== imp)! : imp;
      s = reduceDeduccion(s, { t: 'vote', target }, id, c);
    }
    expect(s.phase).toBe('out');
    expect(s.lastOut).toEqual({ pid: imp, wasBad: true });
    s = reduceDeduccion(s, { t: 'afterOut' }, 'host', c);
    expect(s.winner).toBe('crew');
    expect(s.points[imp]).toBe(0);
    expect(s.ids.filter((i) => i !== imp).every((i) => s.points[i] === 1)).toBe(true);
    s = reduceDeduccion(s, { t: 'next' }, 'host', c);
    expect(s.partida).toBe(2);
    expect(s.phase).toBe('reveal');
  });

  it('empate en la votación: nadie sale y hay otra vuelta', () => {
    expect(tally({ a: 'b', b: 'a' })).toBeNull();
    const c = ctx('local');
    let s = setupDeduccion('impostor', c, { tiers: [1] });
    for (const id of s.ids) s = reduceDeduccion(s, { t: 'seen' }, id, c);
    s = reduceDeduccion(s, { t: 'toVote' }, 'host', c);
    s = reduceDeduccion(s, { t: 'eliminate', target: null }, 'host', c);
    expect(s.phase).toBe('talk');
    expect(s.tie).toBe(true);
    expect(s.alive.length).toBe(5);
  });

  it('el impostor gana si quedan tantos impostores como inocentes (+3)', () => {
    const c = ctx('local');
    let s = setupDeduccion('impostor', c, { tiers: [1] });
    for (const id of s.ids) s = reduceDeduccion(s, { t: 'seen' }, id, c);
    const imp = s.bad[0];
    for (let k = 0; k < 3; k++) {
      s = reduceDeduccion(s, { t: 'toVote' }, 'host', c);
      const victim = s.alive.find((x) => x !== imp)!;
      s = reduceDeduccion(s, { t: 'eliminate', target: victim }, 'host', c);
      s = reduceDeduccion(s, { t: 'afterOut' }, 'host', c);
    }
    expect(s.winner).toBe('bad');
    expect(s.points[imp]).toBe(3);
  });

  it('un jugador no puede votar en local ni votarse a sí mismo', () => {
    const c = ctx('online');
    let s = setupDeduccion('impostor', c, { tiers: [1] });
    for (const id of s.ids) s = reduceDeduccion(s, { t: 'seen' }, id, c);
    s = reduceDeduccion(s, { t: 'toVote' }, 'host', c);
    const s2 = reduceDeduccion(s, { t: 'vote', target: 'a' }, 'a', c);
    expect(s2.votes).toEqual({});
  });

  it('la pista del impostor solo aparece si se activa', () => {
    const s = setupDeduccion('impostor', ctx(), { tiers: [1], pista: true });
    expect(s.cards[s.bad[0]].hint).toContain('Perú');
    const s2 = setupDeduccion('impostor', ctx(), { tiers: [1], pista: false });
    expect(s2.cards[s2.bad[0]].hint).toBeUndefined();
  });

  it('no repite el mismo jugador entre partidas', () => {
    const c = ctx('local');
    let s = setupDeduccion('impostor', c, { tiers: [1], partidas: 5 });
    const seen = new Set([s.crewText]);
    for (let k = 0; k < 4; k++) {
      s = { ...s, phase: 'result' };
      s = reduceDeduccion(s, { t: 'next' }, 'host', c);
      expect(seen.has(s.crewText)).toBe(false);
      seen.add(s.crewText);
    }
  });
});

describe('Infiltrado', () => {
  it('4 tienen una categoría y 1 otra parecida; nadie ve "impostor"', () => {
    const s = setupDeduccion('infiltrado', ctx(), {});
    const texts = Object.values(s.cards).map((c) => c.text);
    expect(new Set(texts).size).toBe(2);
    expect(texts.filter((t) => t === s.badText).length).toBe(1);
    expect(Object.values(s.cards).every((c) => c.kind === 'category')).toBe(true);
  });
});

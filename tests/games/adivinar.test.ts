import { describe, it, expect } from 'vitest';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';
import { setupFrente, reduceFrente, viewFrente } from '../../src/games/frente';
import { setupPistas, reducePistas, viewPistas, mask } from '../../src/games/pistas';
import { setupMimica, reduceMimica, viewMimica, pendingMimica } from '../../src/games/mimica';
import { cluesFor } from '../../src/data/clues';

const players: Player[] = Array.from({ length: 40 }, (_, i) => ({
  id: 'Q' + i, n: ['Lionel Messi', 'Kylian Mbappé', 'Paolo Guerrero', 'Erling Haaland'][i % 4] + (i > 3 ? ' ' + i : ''),
  t: 1, nat: ['Argentina', 'Francia', 'Perú', 'Noruega'][i % 4], pos: 'DEL', b: 1987 + (i % 10),
  club: i % 2 ? '' : 'Club X', clubs: ['Primero', 'Medio', 'Club X'], ret: i % 2 === 1,
}));
const seats = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(7), db: { players }, mode });

describe('Carta en la frente', () => {
  it('cada uno ve las cartas ajenas pero no la suya', () => {
    const s = setupFrente('quien', ctx(), { tiers: [1], rondas: 5 });
    const v = viewFrente(s, 'a');
    expect(v.cards.a).toBeNull();
    expect(v.cards.b).toBe(s.cards.b.text);
  });

  it('número: se corrige solo, el primero en acertar suma 3 y solo juega quien tiene el turno', () => {
    const c = ctx();
    let s = setupFrente('numero', c, { maximo: 50, rondas: 5 });
    const n = s.cards.a.num!;
    expect(reduceFrente(s, { t: 'guess', text: String(n) }, 'b', c)).toBe(s);
    s = reduceFrente(s, { t: 'guess', text: String(n) }, 'a', c);
    expect(s.solved).toEqual(['a']);
    expect(s.points.a).toBe(3);
    expect(s.ids[s.turn]).toBe('b');
  });

  it('categoría: los demás deciden; el que arriesgó no puede juzgarse', () => {
    const c = ctx();
    let s = setupFrente('categoria', c, { rondas: 5 });
    s = reduceFrente(s, { t: 'guess', text: 'algo' }, 'a', c);
    expect(s.phase).toBe('judge');
    expect(reduceFrente(s, { t: 'judge', ok: true }, 'a', c)).toBe(s);
    s = reduceFrente(s, { t: 'judge', ok: false }, 'b', c);
    expect(s.phase).toBe('play');
    expect(s.points.a).toBe(0);
  });

  it('termina al llegar al límite de rondas', () => {
    const c = ctx();
    let s = setupFrente('torres', c, { rondas: 1 });
    for (const id of ['a', 'b', 'c']) s = reduceFrente(s, { t: 'pass' }, id, c);
    expect(s.phase).toBe('end');
  });
});

describe('9 pistas', () => {
  it('genera 9 pistas sin el nombre y paga según cuántas se vieron', () => {
    const cl = cluesFor(players[2]);
    expect(cl.length).toBe(9);
    expect(cl.join(' ')).not.toContain('Guerrero');
    const c = ctx();
    let s = setupPistas('pistas', c, { tiers: [1], jugadores: 2 });
    const name = s.items[0].name;
    s = reducePistas(s, { t: 'guess', text: 'Nadie' }, 'b', c);
    expect(s.points.b).toBe(-1);
    expect(reducePistas(s, { t: 'guess', text: name }, 'b', c)).toBe(s);
    for (let i = 0; i < 4; i++) s = reducePistas(s, { t: 'clue' }, 'host', c);
    s = reducePistas(s, { t: 'guess', text: name }, 'c', c);
    expect(s.winner).toBe('c');
    expect(s.points.c).toBe(2);
    expect(viewPistas(s, 'a').answer).toBe(name);
  });
});

describe('Ahorcado', () => {
  it('tapa letras, una letra errada pasa el turno y completar el nombre da el punto', () => {
    expect(mask('Paolo Guerrero', ['o'])).toBe('__o_o _______o');
    const c = ctx();
    let s = setupPistas('ahorcado', c, { tiers: [1], jugadores: 1 });
    s = { ...s, items: [{ name: 'Ab Ba', clues: cluesFor(players[0]) }] };
    s = reducePistas(s, { t: 'letter', ch: 'z' }, 'a', c);
    expect(s.errors).toBe(1);
    expect(s.ids[s.turn]).toBe('b');
    s = reducePistas(s, { t: 'letter', ch: 'a' }, 'b', c);
    expect(s.ids[s.turn]).toBe('b');
    s = reducePistas(s, { t: 'letter', ch: 'b' }, 'b', c);
    expect(s.winner).toBe('b');
    expect(s.points.b).toBe(1);
  });
});

describe('Mímica', () => {
  it('solo el actor ve el jugador; acertar da 2 al actor y 1 al que adivina', () => {
    const c = ctx('local');
    let s = setupMimica(c, { vueltas: 1 });
    const actor = s.turns[0].actor;
    expect(pendingMimica(s)).toEqual([actor]);
    expect(viewMimica(s, null).name).toBeNull();
    expect(viewMimica(s, actor).name).toBeTruthy();
    s = reduceMimica(s, { t: 'seen' }, actor, c);
    const other = s.ids.find((x) => x !== actor)!;
    s = reduceMimica(s, { t: 'result', pid: other }, 'host', c);
    expect(s.points[actor]).toBe(2);
    expect(s.points[other]).toBe(1);
  });
});

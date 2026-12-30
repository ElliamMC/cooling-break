import { describe, it, expect } from 'vitest';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';
import { setupJuzgado, reduceJuzgado, viewJuzgado } from '../../src/games/juzgado';
import { setupAdivinanza, reduceAdivinanza, viewAdivinanza } from '../../src/games/adivinanza';
import { setupMision, reduceMision, viewMision, checkMission } from '../../src/games/mision';
import { MISIONES } from '../../src/data/content';

const players: Player[] = Array.from({ length: 60 }, (_, i) => ({
  id: 'Q' + i, n: 'Jugador ' + i, t: 1, nat: i % 2 ? 'Brasil' : 'Argentina', pos: (['POR', 'DEF', 'MED', 'DEL'] as const)[i % 4],
  b: 1995, club: 'Club', clubs: ['Club ' + (i % 3)], ret: false,
}));
const seats = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(3), db: { players }, mode });

describe('Juzgado', () => {
  it('no muestra las cartas ajenas hasta que todos escriben, luego se juzga cada frase', () => {
    const c = ctx();
    let s = setupJuzgado(c, { rondas: 1, tiers: [1] });
    expect(viewJuzgado(s, 'a').cards).toBeNull();
    for (const id of ['a', 'b', 'c']) s = reduceJuzgado(s, { t: 'claims', obj: 'Tiene más títulos', sub: 'Es el más lindo' }, id, c);
    expect(s.phase).toBe('judge');
    expect(s.order.length).toBe(6);
    expect(viewJuzgado(s, 'a').cards).not.toBeNull();
    for (const id of ['a', 'b', 'c']) s = reduceJuzgado(s, { t: 'vote', target: 'b' }, id, c);
    expect(s.points.b).toBe(1);
    expect(s.phase).toBe('claimResult');
  });
});

describe('Mentalista', () => {
  it('suma 2 al que adivina y 1 al mentalista por cada acierto (acepta apellido)', () => {
    const c = ctx();
    let s = setupAdivinanza('mentalista', c, { vueltas: 1 });
    const m = s.turns[0].subject;
    const others = s.ids.filter((x) => x !== m);
    expect(viewAdivinanza(s, others[0]).prompt).toBeTruthy();
    s = reduceAdivinanza(s, { t: 'answer', text: 'Jamal Musiala' }, m, c);
    expect(viewAdivinanza(s, others[0]).answer).toBeNull();
    s = reduceAdivinanza(s, { t: 'guess', text: 'musiala' }, others[0], c);
    s = reduceAdivinanza(s, { t: 'guess', text: 'Kane' }, others[1], c);
    expect(s.phase).toBe('reveal');
    expect(s.hits).toEqual([others[0]]);
    s = reduceAdivinanza(s, { t: 'next' }, 'host', c);
    expect(s.points[others[0]]).toBe(2);
    expect(s.points[m]).toBe(1);
  });
});

describe('Conoce al otro', () => {
  it('primero responden todos y después se adivina cada respuesta', () => {
    const c = ctx();
    let s = setupAdivinanza('conoce', c, { preguntas: 2 });
    for (const id of s.ids) s = reduceAdivinanza(s, { t: 'prep', answers: ['Messi', 'Boca'] }, id, c);
    expect(s.phase).toBe('guess');
    expect(s.turns.length).toBe(6);
    const subj = s.turns[0].subject;
    const g = s.ids.filter((x) => x !== subj);
    s = reduceAdivinanza(s, { t: 'guess', text: 'messi' }, g[0], c);
    s = reduceAdivinanza(s, { t: 'guess', text: 'boca' }, g[1], c);
    expect(s.phase).toBe('reveal');
  });
});

describe('Misión imposible', () => {
  it('cada uno tiene una misión distinta y la vista ajena no la muestra', () => {
    const s = setupMision(ctx(), { tiers: [1] });
    expect(new Set(Object.values(s.missions)).size).toBe(3);
    const v = viewMision(s, 'a');
    expect(v.missions).toBeNull();
    expect(v.myMission).toBeTruthy();
  });
  it('comprueba misiones', () => {
    const m = MISIONES.find((x) => x.id === 'arg4')!;
    const items = players.filter((p) => p.nat === 'Argentina').slice(0, 4).map((p) => ({ p, price: 10 }));
    expect(checkMission(m, items)).toBe(true);
    expect(checkMission(m, items.slice(0, 3))).toBe(false);
  });
  it('subasta online: puja mínima y venta al que más ofreció', () => {
    const c = ctx();
    let s = setupMision(c, { tiers: [1], presupuesto: 1000 });
    for (const id of s.ids) s = reduceMision(s, { t: 'seen' }, id, c);
    expect(s.phase).toBe('auction');
    const base = s.lot!.base;
    s = reduceMision(s, { t: 'bid', amount: base - 5 }, 'a', c);
    expect(s.bid).toBeNull();
    s = reduceMision(s, { t: 'bid', amount: base }, 'a', c);
    s = reduceMision(s, { t: 'bid', amount: base + 1 }, 'b', c);
    expect(s.bid!.by).toBe('a');
    s = reduceMision(s, { t: 'bid', amount: base + 5 }, 'b', c);
    s = reduceMision(s, { t: 'sell' }, 'host', c);
    expect(s.budget.b).toBe(1000 - base - 5);
  });
  it('acusar mal elimina al que acusa', () => {
    const c = ctx();
    let s = setupMision(c, {});
    for (const id of s.ids) s = reduceMision(s, { t: 'seen' }, id, c);
    const wrong = s.board.find((m) => m !== s.missions.b)!;
    s = reduceMision(s, { t: 'accuse', accuser: 'a', target: 'b', mission: wrong }, 'a', c);
    expect(s.out).toEqual(['a']);
  });
});

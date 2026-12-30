import { describe, it, expect } from 'vitest';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';
import { GAMES } from '../../src/games';
import { setupOnce, reduceOnce, current } from '../../src/games/once';
import { setupSubasta, reduceSubasta, viewSubasta } from '../../src/games/subasta';
import { setupMonopoly, reduceMonopoly } from '../../src/games/monopoly';
import { setupNoche, reduceNoche, viewNoche } from '../../src/games/noche';
import { CLUBES_TABLERO, PAISES_TABLERO } from '../../src/data/criterios';

const POS = ['POR', 'DEF', 'MED', 'DEL'] as const;
const players: Player[] = Array.from({ length: 1500 }, (_, i) => ({
  id: 'Q' + i, n: `Rafael Jugador${i}`, t: ((i % 2) + 1) as 1 | 2, nat: PAISES_TABLERO[i % PAISES_TABLERO.length], pos: POS[i % 4], b: 1975 + (i % 30),
  club: i % 3 ? 'Real Madrid' : '', clubs: [CLUBES_TABLERO[i % CLUBES_TABLERO.length]], ret: i % 3 === 0, st: [100, 20, 30, 5],
}));
const seats = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(9), db: { players }, mode });

describe('Catálogo', () => {
  it('están los 44 juegos y ninguno repite id', () => {
    expect(GAMES.length).toBe(44);
    expect(new Set(GAMES.map((g) => g.id)).size).toBe(44);
  });
});

describe('Armar el once', () => {
  it('gira, pone un jugador válido y pasa el turno; no deja repetir jugador', () => {
    const c = ctx();
    let s = setupOnce('ruleta', c, {});
    const who = current(s);
    s = reduceOnce(s, { t: 'spin' }, who, c);
    s = { ...s, cond: { id: 'libre', label: 'Comodín' } };
    s = reduceOnce(s, { t: 'pick', text: players[1].n, slot: 0 }, who, c);
    expect(s.teams[who][0]?.name).toBe(players[1].n);
    const nxt = current(s);
    expect(nxt).not.toBe(who);
    s = reduceOnce(s, { t: 'spin' }, nxt, c);
    s = { ...s, cond: { id: 'libre', label: 'Comodín' } };
    s = reduceOnce(s, { t: 'pick', text: players[1].n, slot: 0 }, nxt, c);
    expect(s.warn).toContain('ya está');
  });
  it('abecedario: rechaza si no empieza con la letra', () => {
    const c = ctx();
    let s = setupOnce('abecedario', c, {});
    s = { ...s, phase: 'pick', cond: { id: 'libre', label: 'Libre', letter: 'Z' } };
    s = reduceOnce(s, { t: 'pick', text: players[1].n, slot: 0 }, current(s), c);
    expect(s.warn).toContain('Z');
  });
});

describe('Subasta', () => {
  it('jugador tapado, pujas de 5 en 5 y vendido', () => {
    const c = ctx();
    let s = setupSubasta(c, { tiers: [1, 2] });
    const v = viewSubasta(s, 'a') as any;
    expect(v.lot.name).toBeUndefined();
    const base = s.lots[0].base;
    s = reduceSubasta(s, { t: 'bid', amount: base }, 'a', c);
    expect(reduceSubasta(s, { t: 'bid', amount: base }, 'b', c)).toBe(s);
    s = reduceSubasta(s, { t: 'bid', amount: base + 5 }, 'b', c);
    s = reduceSubasta(s, { t: 'sell' }, 'host', c);
    expect(s.teams.b.length).toBe(1);
    expect(s.budget.b).toBe(1000 - base - 5);
  });
});

describe('Monopoly', () => {
  it('tirar mueve y se puede comprar', () => {
    const c = ctx();
    let s = setupMonopoly(c, {});
    expect(s.board.length).toBe(28);
    for (let k = 0; k < 30 && s.phase !== 'buy'; k++) {
      const who = s.ids[s.turn];
      if (s.phase === 'roll') s = reduceMonopoly(s, { t: 'roll' }, who, c);
      else if (s.phase === 'desafio') s = reduceMonopoly(s, { t: 'desafio', ok: true }, 'host', c);
      else if (s.phase === 'jail') s = reduceMonopoly(s, { t: 'jail', how: 'esperar' }, who, c);
    }
    expect(s.phase).toBe('buy');
    const who = s.ids[s.turn];
    s = reduceMonopoly(s, { t: 'buy', yes: true }, who, c);
    expect(s.points[who]).toBeGreaterThan(0);
  });
});

describe('Noches de juego', () => {
  it('ruleta: sortea un juego, lo juega adentro y suma a la tabla', () => {
    const c = ctx();
    let s = setupNoche('ruleta', c, { juegos: 1 });
    s = reduceNoche(s, { t: 'spin' }, 'host', c);
    expect(s.phase).toBe('play');
    expect(viewNoche(s, 'a').subView).toBeTruthy();
    s = reduceNoche(s, { t: 'finish' }, 'host', c);
    expect(s.phase).toBe('after');
    s = reduceNoche(s, { t: 'next' }, 'host', c);
    expect(s.phase).toBe('end');
  });
  it('gran hermano: nominaciones, placa y eliminado', () => {
    const c4: Ctx = { ...ctx(), seats: ['a', 'b', 'c', 'd'].map((id) => ({ id, name: id })) };
    let s = setupNoche('gh', c4, {});
    s = reduceNoche(s, { t: 'spin' }, 'host', c4);
    s = reduceNoche(s, { t: 'finish' }, 'host', c4);
    expect(s.phase).toBe('nominate');
    s = reduceNoche(s, { t: 'nominate', first: 'b', second: 'c' }, 'a', c4);
    s = reduceNoche(s, { t: 'nominate', first: 'c', second: 'a' }, 'b', c4);
    s = reduceNoche(s, { t: 'nominate', first: 'b', second: 'a' }, 'c', c4);
    s = reduceNoche(s, { t: 'nominate', first: 'b', second: 'c' }, 'd', c4);
    expect(s.phase).toBe('placa');
    expect(s.placa).toContain('b');
    const voters = s.alive.filter((x) => !s.placa.includes(x));
    for (const v of voters) s = reduceNoche(s, { t: 'vote', target: 'b' }, v, c4);
    expect(s.alive).not.toContain('b');
  });
});

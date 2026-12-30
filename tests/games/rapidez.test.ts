import { describe, it, expect } from 'vitest';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';
import { setupCadena, reduceCadena } from '../../src/games/cadena';
import { setupMentiroso, reduceMentiroso } from '../../src/games/mentiroso';
import { setupTutti, reduceTutti, scoreRound } from '../../src/games/tutti';
import { setupRosco, reduceRosco, viewRosco, readerOf } from '../../src/games/rosco';
import { setupBuscaminas, reduceBuscaminas } from '../../src/games/buscaminas';
import { setupTateti, reduceTateti, playerOf } from '../../src/games/tateti';
import { setupHol, reduceHol } from '../../src/games/hol';

const NAMES = ['Messi', 'Mbappé', 'Guerrero', 'Haaland', 'Neymar', 'Kane', 'Modric', 'Salah', 'Pedri', 'Vinicius', 'Rodri', 'Bellingham',
  'Lewandowski', 'Benzema', 'Suárez', 'Cavani', 'Farfán', 'Pizarro', 'Cubillas', 'Zidane', 'Totti', 'Pirlo', 'Kaká', 'Xavi', 'Iniesta', 'Ozil'];
const players: Player[] = Array.from({ length: 300 }, (_, i) => ({
  id: 'Q' + i, n: `Nombre${i} ${NAMES[i % NAMES.length]}${i}`, t: ((i % 3) + 1) as 1 | 2 | 3,
  nat: ['Argentina', 'Brasil', 'Francia'][i % 3], pos: 'DEL', b: 1980 + (i % 20), club: '',
  clubs: [['Real Madrid', 'Barcelona', 'Milan'][i % 3], ['Juventus', 'Chelsea'][i % 2]], ret: true, st: [100 + i, i, 10 + (i % 50), i % 30],
}));
const seats = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(11), db: { players }, mode });

describe('Último en pie / Basta / Formidable', () => {
  it('no deja repetir, elimina hasta que queda uno y le da 3', () => {
    const c = ctx();
    let s = setupCadena('ultimo', c, { rondas: 1 });
    const first = s.alive[0];
    s = reduceCadena(s, { t: 'say', text: 'Neymar' }, first, c);
    const second = s.alive[s.turn];
    s = reduceCadena(s, { t: 'say', text: 'neymar' }, second, c);
    expect(s.warn).toContain('ya se dijo');
    s = reduceCadena(s, { t: 'fail' }, 'host', c);
    s = reduceCadena(s, { t: 'fail' }, 'host', c);
    expect(s.phase).toBe('roundEnd');
    expect(s.alive.length).toBe(1);
    expect(s.points[s.alive[0]]).toBe(3);
  });
  it('basta: cada letra una sola vez', () => {
    const c = ctx();
    let s = setupCadena('basta', c, {});
    s = reduceCadena(s, { t: 'say', text: 'Messi' }, s.alive[0], c);
    s = reduceCadena(s, { t: 'say', text: 'Mbappé' }, s.alive[s.turn], c);
    expect(s.warn).toContain('La M');
    expect(s.letters).toEqual(['m']);
  });
  it('formidable: más puntos si el jugador es menos conocido', () => {
    const c = ctx();
    let s = setupCadena('formidable', c, { vueltas: 1 });
    const p3 = players.find((p) => p.t === 3)!;
    const who = s.alive[0];
    s = reduceCadena(s, { t: 'say', text: p3.n }, who, c);
    expect(s.points[who]).toBe(5);
  });
});

describe('Mentiroso', () => {
  it('hay que subir la apuesta; si cumple, gana el que apostó', () => {
    const c = ctx();
    let s = setupMentiroso(c, { duelos: 1 });
    const { a, b } = s.duels[0];
    s = reduceMentiroso(s, { t: 'bid', n: 3 }, a, c);
    expect(reduceMentiroso(s, { t: 'bid', n: 3 }, b, c)).toBe(s);
    s = reduceMentiroso(s, { t: 'bid', n: 5 }, b, c);
    s = reduceMentiroso(s, { t: 'liar' }, a, c);
    s = reduceMentiroso(s, { t: 'proved', ok: false }, 'host', c);
    expect(s.winner).toBe(a);
    expect(s.points[a]).toBe(3);
  });
});

describe('Tutti frutti', () => {
  it('único 10, repetido 5, letra equivocada 0', () => {
    const c = ctx();
    let s = setupTutti('frutti', c, { letras: 1 });
    s = { ...s, letters: ['M'] };
    s = reduceTutti(s, { t: 'write', answers: ['Messi', 'Milan'] }, 'a', c);
    s = reduceTutti(s, { t: 'write', answers: ['Modric', 'Milan'] }, 'b', c);
    s = reduceTutti(s, { t: 'write', answers: ['Pele', ''] }, 'c', c);
    expect(s.phase).toBe('review');
    const r = scoreRound(s);
    expect(r).toEqual({ a: 15, b: 15, c: 0 });
  });
});

describe('Rosco', () => {
  it('solo el que lee ve la respuesta y marca', () => {
    const c = ctx();
    let s = setupRosco(c, { tiers: [1, 2, 3] });
    expect(s.roscos.a.length).toBeGreaterThan(5);
    const reader = readerOf(s);
    expect(viewRosco(s, 'a').answer).toBeNull();
    expect(viewRosco(s, reader).answer).toBeTruthy();
    expect(reduceRosco(s, { t: 'mark', r: 'ok' }, 'a', c)).toBe(s);
    s = reduceRosco(s, { t: 'mark', r: 'ok' }, reader, c);
    expect(s.points.a).toBe(1);
  });
});

describe('Buscaminas', () => {
  it('acierto suma 2 y sigue; bomba pasa el turno', () => {
    const c = ctx();
    let s = setupBuscaminas(c, { tiers: [1, 2, 3], tableros: 1 });
    expect(s.boards[0].tiles.length).toBe(16);
    const tiles = s.boards[0].tiles;
    const g = tiles.findIndex((t) => t.good), bomb = tiles.findIndex((t) => !t.good);
    s = reduceBuscaminas(s, { t: 'open', i: g }, 'a', c);
    expect(s.points.a).toBe(2);
    expect(s.turn).toBe(0);
    s = reduceBuscaminas(s, { t: 'open', i: bomb }, 'a', c);
    expect(s.turn).toBe(1);
  });
});

describe('Tateti', () => {
  it('marca la casilla si el jugador cumple las dos condiciones', () => {
    const c = ctx();
    let s = setupTateti(c, { partidas: 1 });
    const who = playerOf(s);
    s = reduceTateti(s, { t: 'claim', cell: 0, text: 'alguien que no existe' }, who, c);
    expect(s.phase).toBe('check');
    s = reduceTateti(s, { t: 'judge', ok: false }, 'host', c);
    expect(s.turnTeam).toBe(1);
  });
});

describe('Higher or Lower', () => {
  it('acertar suma y sigue; fallar pasa al siguiente', () => {
    const c = ctx();
    let s = setupHol(c, { dato: 'cm', tiers: [1, 2, 3], turnos: 1 });
    const A = s.deck[0].value, B = s.deck[1].value;
    s = reduceHol(s, { t: 'pick', more: B >= A }, 'a', c);
    expect(s.points.a).toBe(1);
    s = reduceHol(s, { t: 'next' }, 'a', c);
    const A2 = s.deck[s.pos].value, B2 = s.deck[s.pos + 1].value;
    if (A2 !== B2) {
      s = reduceHol(s, { t: 'pick', more: B2 < A2 }, 'a', c);
      s = reduceHol(s, { t: 'next' }, 'a', c);
      expect(s.ids[s.turn]).toBe('b');
    }
  });
});

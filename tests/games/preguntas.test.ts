import { describe, it, expect } from 'vitest';
import { makeRng } from '../../src/core/rng';
import type { Ctx } from '../../src/core/types';
import type { Player } from '../../src/data/players';
import { setupPizarra, reducePizarra, rankPoints } from '../../src/games/pizarra';
import { setupQuiz, reduceQuiz, viewQuiz, chooser } from '../../src/games/quiz';
import { setupConexiones, reduceConexiones } from '../../src/games/conexiones';
import { setupQuimica, reduceQuimica, viewQuimica, distPoints } from '../../src/games/quimica';
import { setupDibujo, reduceDibujo, viewDibujo, pendingDibujo } from '../../src/games/dibujo';
import { sanitize } from '../../src/ui/Draw';
import { CLUBES_TABLERO, PAISES_TABLERO } from '../../src/data/criterios';

const players: Player[] = Array.from({ length: 2000 }, (_, i) => ({
  id: 'Q' + i, n: `Jugador ${i}`, t: ((i % 2) + 1) as 1 | 2, nat: PAISES_TABLERO[i % PAISES_TABLERO.length], pos: 'DEL', b: 1980 + (i % 20),
  club: '', clubs: [CLUBES_TABLERO[i % CLUBES_TABLERO.length], CLUBES_TABLERO[(i * 7) % CLUBES_TABLERO.length]], ret: true,
  st: [100 + i, 20 + (i % 300), 20 + (i % 120), 10 + (i % 60)],
}));
const seats = ['a', 'b', 'c'].map((id) => ({ id, name: id }));
const ctx = (mode: 'local' | 'online' = 'online'): Ctx => ({ seats, rng: makeRng(5), db: { players }, mode });

describe('Pizarra', () => {
  it('el más cercano 5, luego 4, el más lejano 0', () => {
    expect(rankPoints({ a: 10, b: 14, c: 40 }, 11)).toEqual({ a: 5, b: 4, c: 0 });
    const c = ctx();
    let s = setupPizarra(c, { preguntas: 3 });
    expect(s.qs.length).toBe(3);
    for (const id of ['a', 'b', 'c']) s = reducePizarra(s, { t: 'bet', n: 5 }, id, c);
    expect(s.phase).toBe('reveal');
  });
});

describe('Relámpago y Club de la pelea', () => {
  it('el que toca "yo" responde; si falla, −1 y queda bloqueado', () => {
    const c = ctx();
    let s = setupQuiz('relampago', c, { preguntas: 5 });
    s = reduceQuiz(s, { t: 'buzz' }, 'b', c);
    expect(viewQuiz(s, 'b').answer).toBeNull();
    expect(viewQuiz(s, 'a').answer).toBeTruthy();
    expect(reduceQuiz(s, { t: 'judge', ok: true }, 'b', c)).toBe(s);
    s = reduceQuiz(s, { t: 'judge', ok: false }, 'a', c);
    expect(s.points.b).toBe(-1);
    expect(reduceQuiz(s, { t: 'buzz' }, 'b', c)).toBe(s);
  });
  it('tablero de 5 categorías, comodín x2 duplica', () => {
    const c = ctx();
    let s = setupQuiz('pelea', c, { rondas: 1 });
    expect(s.boards[0].length).toBe(5);
    const who = chooser(s);
    s = reduceQuiz(s, { t: 'joker', kind: 'x2' }, who, c);
    s = reduceQuiz(s, { t: 'pick', c: 0, r: 2 }, who, c);
    s = reduceQuiz(s, { t: 'judge', ok: true }, 'host', c);
    expect(s.points[who]).toBe(600);
    s = reduceQuiz(s, { t: 'next' }, 'host', c);
    expect(s.boards[0][0].used[2]).toBe(true);
    expect(chooser(s)).not.toBe(who);
  });
});

describe('Conexiones', () => {
  it('arma 4 grupos de 4 y suma 4 por el primero', () => {
    const c = ctx();
    let s = setupConexiones(c, { tableros: 1, tiers: [1, 2] });
    const pz = s.puzzles[0];
    expect(pz.tiles.length).toBe(16);
    const g0 = pz.tiles.map((t, i) => ({ t, i })).filter((x) => x.t.g === 0).map((x) => x.i);
    s = reduceConexiones(s, { t: 'try', pick: g0 }, 'a', c);
    expect(s.points.a).toBe(4);
    expect(s.puzzles[0].found).toEqual([0]);
  });
});

describe('Química', () => {
  it('solo el que da la pista ve la aguja; puntos por cercanía para los dos', () => {
    expect(distPoints(4)).toBe(4);
    expect(distPoints(25)).toBe(1);
    const c = ctx();
    let s = setupQuimica(c, { vueltas: 1 });
    const t = s.turns[0];
    expect(viewQuimica(s, t.guesser).target).toBeNull();
    expect(viewQuimica(s, t.giver).target).toBe(t.target);
    s = reduceQuimica(s, { t: 'clue', text: 'Messi' }, t.giver, c);
    s = reduceQuimica(s, { t: 'guess', n: t.target }, t.guesser, c);
    expect(s.points[t.giver]).toBe(4);
    expect(s.points[t.guesser]).toBe(4);
  });
});

describe('Dibujo', () => {
  it('limpia dibujos que llegan por la red', () => {
    expect(sanitize([{ c: 99, w: 999, p: [-5, 9999, 10, 10] }])).toEqual([{ c: 5, w: 24, p: [0, 400, 10, 10] }]);
    expect(sanitize('nada')).toEqual([]);
  });
  it('teléfono: escribir, dibujar lo de otro y adivinar el dibujo de otro', () => {
    const c = ctx();
    let s = setupDibujo('telefono', c, {});
    for (const id of ['a', 'b', 'c']) s = reduceDibujo(s, { t: 'write', text: 'situación ' + id }, id, c);
    expect(s.phase).toBe('draw');
    expect(viewDibujo(s, 'b').toDraw).toBe('situación a');
    for (const id of ['a', 'b', 'c']) s = reduceDibujo(s, { t: 'draw', d: [{ c: 0, w: 4, p: [1, 1, 2, 2] }] }, id, c);
    expect(pendingDibujo(s).sort()).toEqual(['a', 'b', 'c']);
    for (const id of ['a', 'b', 'c']) s = reduceDibujo(s, { t: 'guess', text: 'algo' }, id, c);
    expect(s.phase).toBe('reveal');
    s = reduceDibujo(s, { t: 'toggleHit', pid: 'c' }, 'host', c);
    s = reduceDibujo(s, { t: 'next' }, 'host', c);
    expect(s.points.b).toBe(3);
    expect(s.points.c).toBe(3);
  });
  it('pinturillo: el que dibujó no ve los intentos ajenos hasta el final y acertar suma', () => {
    const c = ctx();
    let s = setupDibujo('pinturillo', c, { rondas: 1 });
    for (const id of ['a', 'b', 'c']) s = reduceDibujo(s, { t: 'draw', d: [] }, id, c);
    expect(s.phase).toBe('guess');
    const drawer = viewDibujo(s, 'a').drawer!;
    const prompt = s.rounds[0].prompts[drawer];
    const others = ['a', 'b', 'c'].filter((x) => x !== drawer);
    s = reduceDibujo(s, { t: 'guess', text: prompt }, others[0], c);
    s = reduceDibujo(s, { t: 'guess', text: 'nada que ver' }, others[1], c);
    expect(s.hits).toEqual([others[0]]);
    s = reduceDibujo(s, { t: 'next' }, 'host', c);
    expect(s.points[others[0]]).toBe(2);
    expect(s.points[drawer]).toBe(1);
  });
});

import { describe, it, expect } from 'vitest';
import { normalize, sameName } from '../src/data/normalize';
import { pickPlayers, type Player } from '../src/data/players';
import { makeRng } from '../src/core/rng';

describe('normalize', () => {
  it('quita tildes, mayúsculas y signos', () => {
    expect(normalize('Ñúñez  Álvarez')).toBe('nunez alvarez');
    expect(normalize("N'Golo Kanté")).toBe('n golo kante');
    expect(normalize('Ødegaard')).toBe('odegaard');
  });
});

describe('sameName', () => {
  it('acepta apellido solo y errores chicos', () => {
    expect(sameName('messi', 'Lionel Messi')).toBe(true);
    expect(sameName('Lionel Mesi', 'Lionel Messi')).toBe(true);
    expect(sameName('kante', "N'Golo Kanté")).toBe(true);
    expect(sameName('Ronaldo', 'Cristiano Ronaldo')).toBe(true);
  });
  it('rechaza otros nombres', () => {
    expect(sameName('Neymar', 'Lionel Messi')).toBe(false);
    expect(sameName('a', 'Lionel Messi')).toBe(false);
  });
});

const mk = (id: string, t: 1 | 2 | 3, ret = false): Player => ({ id, n: id, t, nat: 'X', pos: 'DEL', b: 1990, club: '', clubs: [], ret });

describe('pickPlayers', () => {
  const list = [mk('a', 1), mk('b', 1), mk('c', 2), mk('d', 2), mk('e', 3), mk('f', 3, true)];
  it('no repite y respeta el nivel', () => {
    const r = pickPlayers(list, 2, { tiers: [2] }, makeRng(1));
    expect(r.map((p) => p.t)).toEqual([2, 2]);
    expect(new Set(r.map((p) => p.id)).size).toBe(2);
  });
  it('si faltan del nivel, completa con el nivel vecino', () => {
    const r = pickPlayers(list, 3, { tiers: [3] }, makeRng(2));
    expect(r.length).toBe(3);
    expect(r.every((p) => p.t === 3 || p.t === 2)).toBe(true);
  });
  it('filtra por época', () => {
    const r = pickPlayers(list, 1, { tiers: [3], era: 'leyendas' }, makeRng(3));
    expect(r[0].id).toBe('f');
  });
});

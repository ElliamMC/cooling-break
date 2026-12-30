import type { Rng } from '../core/rng';

export type Tier = 1 | 2 | 3; // 1 muy conocidos, 2 medio, 3 poco conocidos
export type Pos = 'POR' | 'DEF' | 'MED' | 'DEL';

export interface Player {
  id: string;      // Wikidata Q
  n: string;       // nombre
  t: Tier;
  nat: string;     // país (selección o nacionalidad)
  pos: Pos | '';
  b: number;       // año de nacimiento (0 si no se sabe)
  club: string;    // club actual ('' si retirado o desconocido)
  clubs: string[]; // clubes de su carrera, en orden
  ret: boolean;    // retirado
}

export const TIER_LABEL: Record<Tier, string> = { 1: 'Muy conocidos', 2: 'Medio conocidos', 3: 'Poco conocidos' };

let cache: Promise<Player[]> | null = null;
export function loadPlayers(): Promise<Player[]> {
  if (!cache) {
    cache = fetch('/data/players.json')
      .then((r) => {
        if (!r.ok) throw new Error('No se pudo cargar la lista de jugadores');
        return r.json();
      })
      .catch((e) => {
        cache = null;
        throw e;
      });
  }
  return cache;
}

export interface PickOpts {
  tiers: Tier[];
  era?: 'todos' | 'actuales' | 'leyendas';
  exclude?: Set<string>;
  filter?: (p: Player) => boolean;
}

/** Elige n jugadores distintos respetando niveles; si faltan, completa con el nivel vecino. */
export function pickPlayers(list: Player[], n: number, o: PickOpts, rng: Rng): Player[] {
  const ok = (p: Player) =>
    !o.exclude?.has(p.id) &&
    (o.era === 'actuales' ? !p.ret : o.era === 'leyendas' ? p.ret : true) &&
    (!o.filter || o.filter(p));
  const tiers = o.tiers.length ? o.tiers : ([1] as Tier[]);
  let pool = list.filter((p) => tiers.includes(p.t) && ok(p));
  if (pool.length < n) {
    const near = new Set<Tier>();
    for (const t of tiers) {
      if (t > 1) near.add((t - 1) as Tier);
      if (t < 3) near.add((t + 1) as Tier);
    }
    const extra = list.filter((p) => near.has(p.t) && !tiers.includes(p.t) && ok(p));
    pool = pool.concat(extra);
  }
  if (pool.length < n) pool = list.filter(ok);
  return rng.sample(pool, Math.min(n, pool.length));
}

export function age(p: Player, year = new Date().getFullYear()): number | null {
  return p.b ? year - p.b : null;
}

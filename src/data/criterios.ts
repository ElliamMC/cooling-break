/** Categorías que se pueden comprobar con la base de jugadores (para Buscaminas, Tateti y Higher or Lower). */
import type { Player } from './players';
import { natOf } from './clues';

export interface Crit { id: string; label: string; short: string; test: (p: Player) => boolean }

export const CLUBES_TABLERO = ['Real Madrid', 'Barcelona', 'Manchester United', 'Manchester City', 'Liverpool', 'Chelsea', 'Arsenal',
  'Juventus', 'Milan', 'Inter', 'Bayern Múnich', 'PSG', 'Atlético de Madrid', 'Borussia Dortmund', 'Tottenham', 'Roma', 'Napoli',
  'Ajax', 'Benfica', 'Oporto', 'Boca Juniors', 'River Plate', 'Flamengo', 'Santos', 'Sevilla', 'Valencia', 'Lazio', 'Mónaco',
  'Olympique de Marsella', 'Olympique de Lyon', 'Everton', 'Aston Villa', 'Newcastle United', 'Villarreal', 'Alianza Lima',
  'Universitario', 'Sporting Cristal', 'Palmeiras', 'Corinthians', 'Sporting de Lisboa', 'Bayer Leverkusen', 'Schalke 04', 'Fiorentina'];

export const PAISES_TABLERO = ['Argentina', 'Brasil', 'Uruguay', 'Perú', 'Colombia', 'Chile', 'España', 'Italia', 'Alemania', 'Francia',
  'Inglaterra', 'Portugal', 'Países Bajos', 'Bélgica', 'Croacia', 'México', 'Estados Unidos', 'Nigeria', 'Senegal', 'Marruecos'];

export const clubCrit = (c: string): Crit => ({ id: 'c:' + c, label: `Jugó en ${c}`, short: c, test: (p) => p.clubs.includes(c) || p.club === c });
export const natCrit = (n: string): Crit => ({ id: 'n:' + n, label: `Es de ${n}`, short: n, test: (p) => natOf(p) === n });

export const EXTRA_CRITS: Crit[] = [
  { id: 'aw:bo', label: 'Ganó el Balón de Oro', short: 'Balón de Oro', test: (p) => !!p.aw?.some((a) => /Bal[oó]n de Oro/.test(a) && !/Copa/.test(a)) },
  { id: 'st:ng50', label: 'Hizo 50 goles o más con su selección', short: '50+ goles en selección', test: (p) => (p.st?.[3] ?? -1) >= 50 },
  { id: 'st:nm100', label: 'Jugó 100 partidos o más con su selección', short: '100+ partidos en selección', test: (p) => (p.st?.[2] ?? -1) >= 100 },
  { id: 'st:cg300', label: 'Hizo 300 goles o más en clubes', short: '300+ goles en clubes', test: (p) => (p.st?.[1] ?? -1) >= 300 },
  { id: 'pos:POR', label: 'Es o fue arquero', short: 'Arquero', test: (p) => p.pos === 'POR' },
  { id: 'b<80', label: 'Nació antes de 1980', short: 'Nació antes de 1980', test: (p) => !!p.b && p.b < 1980 },
  { id: 'b>=00', label: 'Nació en el 2000 o después', short: 'Nació desde el 2000', test: (p) => p.b >= 2000 },
];

/** Datos numéricos para Higher or Lower. */
export interface Stat { id: string; label: string; get: (p: Player) => number }
export const STATS: Stat[] = [
  { id: 'cg', label: 'goles en clubes', get: (p) => p.st?.[1] ?? -1 },
  { id: 'cm', label: 'partidos en clubes', get: (p) => p.st?.[0] ?? -1 },
  { id: 'nm', label: 'partidos con su selección', get: (p) => (p.st?.[2] ?? -1) },
  { id: 'ng', label: 'goles con su selección', get: (p) => ((p.st?.[2] ?? 0) > 0 ? p.st![3] : -1) },
  { id: 'cl', label: 'clubes en su carrera', get: (p) => p.clubs.length || -1 },
  { id: 'b', label: 'año de nacimiento', get: (p) => p.b || -1 },
];

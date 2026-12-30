import type { Player } from './players';

/** Algunos registros traen la región o el nombre de la federación en vez del país. */
const NAT_FIX: Record<string, string> = {
  'Chilena de Fútbol': 'Chile', 'Cataluña': 'España', 'Euskadi': 'España', 'Galicia': 'España',
  'Serbia y Montenegro': 'Serbia', 'Yugoslavia': 'Serbia', 'Unión Soviética': 'Rusia', 'Checoslovaquia': 'República Checa',
};
export const natOf = (p: Player) => NAT_FIX[p.nat] ?? p.nat;

const SUDAMERICA = ['Argentina', 'Brasil', 'Uruguay', 'Chile', 'Colombia', 'Perú', 'Ecuador', 'Paraguay', 'Bolivia', 'Venezuela'];
const NORTE = ['México', 'Estados Unidos', 'Canadá', 'Costa Rica', 'Panamá', 'Honduras', 'Jamaica', 'El Salvador', 'Guatemala', 'Haití',
  'Trinidad y Tobago', 'Curazao', 'Surinam', 'Cuba', 'Nicaragua'];
const AFRICA = ['Nigeria', 'Marruecos', 'Senegal', 'Costa de Marfil', 'Camerún', 'Ghana', 'Argelia', 'Túnez', 'República Democrática del Congo',
  'Malí', 'Egipto', 'Sudáfrica', 'Guinea', 'Burkina Faso', 'Cabo Verde', 'Gabón', 'Angola', 'Zambia', 'Togo', 'Benín', 'Congo',
  'Zimbabue', 'Gambia', 'Sierra Leona', 'Liberia', 'Guinea-Bisáu', 'Kenia', 'Uganda', 'Mozambique', 'Libia', 'Mauritania', 'Etiopía'];
const ASIA = ['Japón', 'Corea del Sur', 'Irán', 'Catar', 'Arabia Saudita', 'Israel', 'China', 'Australia', 'Irak', 'Jordania', 'Uzbekistán',
  'Emiratos Árabes Unidos', 'India', 'Tailandia', 'Indonesia', 'Siria', 'Líbano', 'Kuwait', 'Baréin', 'Omán', 'Vietnam', 'Corea del Norte'];

export function continentOf(nat: string): string {
  if (!nat) return '';
  if (SUDAMERICA.includes(nat)) return 'Sudamérica';
  if (NORTE.includes(nat)) return 'Norte o Centroamérica';
  if (AFRICA.includes(nat)) return 'África';
  if (ASIA.includes(nat)) return 'Asia u Oceanía';
  if (nat === 'Nueva Zelanda') return 'Asia u Oceanía';
  return 'Europa';
}

const POS: Record<string, string> = { POR: 'arquero', DEF: 'defensa', MED: 'mediocampista', DEL: 'delantero' };
export const posName = (p: Player) => POS[p.pos] ?? '';

export function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).map((w) => w[0].toUpperCase() + '.').join(' ');
}

/** Nueve pistas de la más vaga a la más clara. Si falta un dato, se usa otra pista. */
export function cluesFor(p: Player): string[] {
  const nat = natOf(p);
  const cont = continentOf(nat);
  const clubs = p.clubs ?? [];
  const last = p.club || clubs[clubs.length - 1] || '';
  const first = clubs[0] || '';
  const mid = clubs.slice(1, -1);
  const out: string[] = [];
  if (cont) out.push(`Su selección es de ${cont}.`);
  if (p.b) out.push(`Nació en la década de ${Math.floor(p.b / 10) * 10}.`);
  out.push(p.ret ? 'Ya se retiró.' : 'Sigue jugando.');
  if (posName(p)) out.push(`Juega o jugó de ${posName(p)}.`);
  if (clubs.length) out.push(clubs.length === 1 ? 'Jugó toda su carrera en un solo club.' : `Pasó por ${clubs.length} clubes.`);
  if (mid.length) out.push(`En algún momento jugó en ${mid[Math.floor(mid.length / 2)]}.`);
  if (first && first !== last) out.push(`Empezó en ${first}.`);
  if (nat) out.push(`Es de ${nat}.`);
  if (last) out.push(p.ret ? `Su último club fue ${last}.` : `Hoy juega en ${last}.`);
  const letters = p.n.replace(/[^\p{L}]/gu, '').length;
  const extra = [`Su nombre tiene ${letters} letras.`, `Su nombre empieza con ${p.n[0].toUpperCase()}.`];
  while (out.length < 9 && extra.length) out.splice(out.length - 1, 0, extra.shift()!);
  if (out.length > 9) out.splice(8, out.length - 9);
  out[out.length - 1] += ` Iniciales: ${initials(p.n)}`;
  return out.slice(0, 9);
}

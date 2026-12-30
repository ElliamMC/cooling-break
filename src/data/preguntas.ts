/**
 * Banco de preguntas de fútbol. Solo datos históricos que no cambian.
 * lvl 1 = fácil ... 5 = difícil. Las de jugadores se generan desde la base (ver genQuestions).
 */
import type { Rng } from '../core/rng';
import type { Player } from './players';
import { natOf } from './clues';

export interface Pregunta { q: string; a: string; cat: string; lvl: number }

const P = (cat: string, lvl: number, q: string, a: string): Pregunta => ({ cat, lvl, q, a });

export const BANCO: Pregunta[] = [
  // Mundiales
  P('Mundiales', 1, '¿Quién ganó el Mundial de Catar 2022?', 'Argentina'),
  P('Mundiales', 1, '¿Qué selección tiene más Mundiales?', 'Brasil (5)'),
  P('Mundiales', 2, '¿Quién ganó el Mundial de Rusia 2018?', 'Francia'),
  P('Mundiales', 2, '¿Quién ganó el Mundial de Brasil 2014?', 'Alemania'),
  P('Mundiales', 2, '¿Quién ganó el Mundial de Sudáfrica 2010?', 'España'),
  P('Mundiales', 2, '¿Quién hizo el gol de España en la final del Mundial 2010?', 'Andrés Iniesta'),
  P('Mundiales', 3, '¿Quién hizo el gol de Alemania en la final del Mundial 2014?', 'Mario Götze'),
  P('Mundiales', 3, '¿Quién ganó el Mundial de Alemania 2006?', 'Italia'),
  P('Mundiales', 3, '¿A quién le dio Zidane el cabezazo en la final de 2006?', 'Marco Materazzi'),
  P('Mundiales', 3, '¿Cuántos goles hizo Mbappé en la final de 2022?', '3'),
  P('Mundiales', 3, '¿Dónde se jugó el Mundial 2002?', 'Corea del Sur y Japón'),
  P('Mundiales', 4, '¿Quién es el máximo goleador en la historia de los Mundiales?', 'Miroslav Klose (16)'),
  P('Mundiales', 4, '¿Quién ganó el primer Mundial, en 1930?', 'Uruguay'),
  P('Mundiales', 4, '¿Contra quién hizo Maradona la "mano de Dios"?', 'Inglaterra'),
  P('Mundiales', 5, '¿Qué selección ganó el Mundial de 1966?', 'Inglaterra'),
  P('Mundiales', 5, '¿En qué Mundial hizo Uruguay el "Maracanazo"?', 'Brasil 1950'),
  // Champions
  P('Champions', 1, '¿Qué club tiene más Champions?', 'Real Madrid'),
  P('Champions', 2, '¿Contra quién ganó el Liverpool la final de Estambul 2005?', 'Milan'),
  P('Champions', 2, '¿Quién ganó la Champions 2023?', 'Manchester City'),
  P('Champions', 2, '¿Quién ganó la Champions 2019?', 'Liverpool'),
  P('Champions', 3, '¿Quién ganó la Champions 2021?', 'Chelsea'),
  P('Champions', 3, '¿Quién ganó la Champions 2020, en Lisboa?', 'Bayern Múnich'),
  P('Champions', 3, '¿Contra quién jugó el Real Madrid la final de la Champions 2024?', 'Borussia Dortmund'),
  P('Champions', 4, '¿Contra quién perdió el Inter la final de la Champions 2025?', 'PSG'),
  P('Champions', 4, '¿Qué club inglés ganó la Champions 2012 por penales en Múnich?', 'Chelsea'),
  P('Champions', 5, '¿Qué club portugués ganó la Champions 2004?', 'Oporto'),
  P('Champions', 5, '¿Qué delantero ganó el triplete con el Barcelona en 2009 y con el Inter en 2010?', 'Samuel Eto’o'),
  // Selecciones
  P('Copas de selecciones', 1, '¿Quién ganó la Eurocopa 2024?', 'España'),
  P('Copas de selecciones', 2, '¿Quién ganó la Copa América 2021, en el Maracaná?', 'Argentina'),
  P('Copas de selecciones', 2, '¿Quién ganó la Eurocopa 2016?', 'Portugal'),
  P('Copas de selecciones', 3, '¿Contra quién jugó Brasil la final de la Copa América 2019?', 'Perú'),
  P('Copas de selecciones', 3, '¿Quién ganó la Eurocopa 2020 (jugada en 2021)?', 'Italia'),
  P('Copas de selecciones', 4, '¿Qué selección sorprendió ganando la Eurocopa 2004?', 'Grecia'),
  P('Copas de selecciones', 4, '¿Qué selección ganó las Copas América 2015 y 2016?', 'Chile'),
  P('Copas de selecciones', 5, '¿En qué años ganó Perú la Copa América?', '1939 y 1975'),
  // Balón de Oro
  P('Balón de Oro', 1, '¿Quién tiene más Balones de Oro?', 'Lionel Messi (8)'),
  P('Balón de Oro', 2, '¿Cuántos Balones de Oro tiene Cristiano Ronaldo?', '5'),
  P('Balón de Oro', 2, '¿Quién ganó el Balón de Oro 2018, cortando la racha de Messi y Cristiano?', 'Luka Modric'),
  P('Balón de Oro', 3, '¿Quién ganó el Balón de Oro 2022?', 'Karim Benzema'),
  P('Balón de Oro', 3, '¿Quién ganó el Balón de Oro 2024?', 'Rodri'),
  P('Balón de Oro', 3, '¿Quién ganó el Balón de Oro 2025?', 'Ousmane Dembélé'),
  P('Balón de Oro', 4, '¿Qué brasileño ganó el Balón de Oro 2007?', 'Kaká'),
  P('Balón de Oro', 5, '¿Qué defensa italiano ganó el Balón de Oro 2006?', 'Fabio Cannavaro'),
  // Libertadores
  P('Libertadores', 2, '¿Dónde se jugó la final River contra Boca de 2018?', 'Madrid (Santiago Bernabéu)'),
  P('Libertadores', 2, '¿Quién ganó la Libertadores 2023?', 'Fluminense'),
  P('Libertadores', 3, '¿Quién ganó la Libertadores 2024?', 'Botafogo'),
  P('Libertadores', 3, '¿Qué club ganó las Libertadores 2020 y 2021?', 'Palmeiras'),
  P('Libertadores', 4, '¿Contra quién ganó Flamengo la final de la Libertadores 2019?', 'River Plate'),
  P('Libertadores', 5, '¿Qué club argentino tiene más Libertadores?', 'Independiente (7)'),
  // Estadios y clásicos
  P('Estadios y clásicos', 1, '¿Cómo se llama el estadio de Boca Juniors?', 'La Bombonera'),
  P('Estadios y clásicos', 1, '¿Cómo se llama el estadio del Real Madrid?', 'Santiago Bernabéu'),
  P('Estadios y clásicos', 2, '¿Cómo se llama el estadio del Manchester United?', 'Old Trafford'),
  P('Estadios y clásicos', 2, '¿Cómo se llama el estadio del Liverpool?', 'Anfield'),
  P('Estadios y clásicos', 2, '¿Qué equipos juegan el clásico del fútbol peruano?', 'Alianza Lima y Universitario'),
  P('Estadios y clásicos', 3, '¿Cómo se le dice al estadio de Alianza Lima?', 'Matute'),
  P('Estadios y clásicos', 3, '¿Qué clubes juegan el "Derby della Madonnina"?', 'Milan e Inter'),
  P('Estadios y clásicos', 4, '¿Qué clubes juegan el "Old Firm"?', 'Celtic y Rangers'),
  P('Estadios y clásicos', 5, '¿En qué ciudad juegan el clásico Fenerbahçe y Galatasaray?', 'Estambul'),
  // Perú
  P('Perú', 1, '¿Quién es el máximo goleador de la selección peruana?', 'Paolo Guerrero'),
  P('Perú', 2, '¿En qué Mundial volvió a jugar Perú después de 36 años?', 'Rusia 2018'),
  P('Perú', 3, '¿Cuántos goles hizo Teófilo Cubillas en Mundiales?', '10'),
  P('Perú', 3, '¿Contra qué selección le ganó Perú el repechaje para Rusia 2018?', 'Nueva Zelanda'),
  P('Perú', 4, '¿Qué peruano fue durante años el extranjero con más goles en la historia de la Bundesliga?', 'Claudio Pizarro'),
  P('Perú', 5, '¿Quién era el técnico de Perú en el Mundial 2018?', 'Ricardo Gareca'),
  // Números
  P('Camisetas', 1, '¿Qué número usó Cristiano Ronaldo en el Real Madrid?', '7'),
  P('Camisetas', 2, '¿Qué número usaba Messi en el Barcelona?', '10 (antes el 30 y el 19)'),
  P('Camisetas', 3, '¿Qué número usó Ronaldinho en el Milan?', '80'),
  P('Camisetas', 4, '¿Qué número usó Zlatan en el Manchester United?', '9 y luego el 10'),
  // Qué tienen en común
  P('¿Qué tienen en común?', 2, '¿Qué tienen en común Messi y Neymar, además de ser amigos?', 'Jugaron en el Barcelona y en el PSG'),
  P('¿Qué tienen en común?', 3, '¿Qué tienen en común Figo y Ronaldo Nazário?', 'Jugaron en el Barcelona y en el Real Madrid'),
  P('¿Qué tienen en común?', 3, '¿Qué tienen en común Zlatan y Ronaldinho?', 'Jugaron en Barcelona, Milan y PSG'),
  P('¿Qué tienen en común?', 4, '¿Qué tienen en común Cafú y Cannavaro?', 'Levantaron la Copa del Mundo como capitanes'),
  P('¿Qué tienen en común?', 4, '¿Qué tienen en común Pirlo y Seedorf?', 'Ganaron la Champions con Milan (y Seedorf también con Ajax y Real Madrid)'),
];

/** Preguntas armadas desde la base de jugadores. El nivel sale de qué tan conocido es. */
export function genQuestions(list: Player[], rng: Rng, n: number): Pregunta[] {
  const out: Pregunta[] = [];
  const pool = rng.sample(list.filter((p) => p.t <= 2 && p.clubs.length >= 2), n * 3);
  for (const p of pool) {
    if (out.length >= n) break;
    const nat = natOf(p);
    const kind = rng.int(0, 3);
    if (kind === 0 && nat) out.push(P('¿De dónde es?', p.t === 1 ? 1 : 3, `¿De qué país es ${p.n}?`, nat));
    else if (kind === 1) out.push(P('¿Dónde empezó?', p.t === 1 ? 3 : 5, `¿En qué club empezó ${p.n}?`, p.clubs[0]));
    else if (kind === 2 && p.b) out.push(P('¿Cuándo nació?', p.t === 1 ? 2 : 4, `¿En qué año nació ${p.n}?`, String(p.b)));
    else if (p.clubs.length >= 3) out.push(P('Trayectoria', p.t === 1 ? 2 : 4, `¿En qué jugador piensas? Pasó por ${p.clubs.slice(0, 3).join(', ')}.`, p.n));
  }
  return out;
}

/** Preguntas de aproximación para Pizarra (respuesta numérica). Datos de Wikidata. */
export function genNumeric(list: Player[], rng: Rng, n: number): { q: string; a: number }[] {
  const out: { q: string; a: number }[] = [];
  const fixed = [
    { q: '¿En qué año se jugó el primer Mundial?', a: 1930 },
    { q: '¿Cuántas Champions tiene el Real Madrid?', a: 15 },
    { q: '¿Cuántos goles hizo Klose en Mundiales?', a: 16 },
    { q: '¿Cuántos Balones de Oro tiene Messi?', a: 8 },
    { q: '¿Cuántas selecciones juegan el Mundial 2026?', a: 48 },
    { q: '¿En qué año ganó Perú su última Copa América?', a: 1975 },
    { q: '¿Cuántos goles hizo Teófilo Cubillas en Mundiales?', a: 10 },
    { q: '¿Cuántos goles hizo Just Fontaine en el Mundial 1958?', a: 13 },
  ];
  out.push(...rng.sample(fixed, Math.min(fixed.length, Math.ceil(n / 3))));
  const pool = rng.shuffle(list.filter((p) => p.t === 1 && p.st));
  for (const p of pool) {
    if (out.length >= n) break;
    const [cm, cg, nm, ng] = p.st!;
    const k = rng.int(0, 3);
    if (k === 0 && cg >= 20) out.push({ q: `¿Cuántos goles hizo ${p.n} en clubes?`, a: cg });
    else if (k === 1 && nm >= 20) out.push({ q: `¿Cuántos partidos jugó ${p.n} con ${natOf(p) || 'su selección'}?`, a: nm });
    else if (k === 2 && ng >= 10) out.push({ q: `¿Cuántos goles hizo ${p.n} con ${natOf(p) || 'su selección'}?`, a: ng });
    else if (cm >= 100) out.push({ q: `¿Cuántos partidos jugó ${p.n} en clubes?`, a: cm });
  }
  return rng.shuffle(out).slice(0, n);
}

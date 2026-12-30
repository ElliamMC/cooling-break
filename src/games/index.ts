import type { GameDef, GroupId, OptionDef } from '../core/types';
import { setupDeduccion, reduceDeduccion, viewDeduccion, pendingDeduccion, type Variant } from './deduccion';
import { DeduccionUI } from './DeduccionUI';
import { setupJuzgado, reduceJuzgado, viewJuzgado, pendingJuzgado } from './juzgado';
import { JuzgadoUI } from './JuzgadoUI';
import { setupAdivinanza, reduceAdivinanza, viewAdivinanza, pendingAdivinanza } from './adivinanza';
import { AdivinanzaUI } from './AdivinanzaUI';
import { setupMision, reduceMision, viewMision, pendingMision } from './mision';
import { MisionUI } from './MisionUI';
import { setupFrente, reduceFrente, viewFrente, pendingFrente, type FVariant } from './frente';
import { FrenteUI } from './FrenteUI';
import { setupPistas, reducePistas, viewPistas, pendingPistas } from './pistas';
import { PistasUI } from './PistasUI';
import { setupMimica, reduceMimica, viewMimica, pendingMimica } from './mimica';
import { MimicaUI } from './MimicaUI';

const tiers = (def: (1 | 2 | 3)[] = [1, 2]): OptionDef => ({ key: 'tiers', label: 'Nivel de los jugadores', type: 'tiers', default: def });
const partidas: OptionDef = { key: 'partidas', label: 'Partidas', type: 'number', min: 1, max: 15, default: 5 };
const malos = (label: string): OptionDef => ({ key: 'malos', label, type: 'number', min: 1, max: 2, default: 1 });
const tema: OptionDef = {
  key: 'tema', label: 'Qué sale en las cartas', type: 'select', default: 'todos',
  choices: [
    { v: 'todos', label: 'Jugadores' }, { v: 'actuales', label: 'Solo actuales' }, { v: 'leyendas', label: 'Solo leyendas' },
    { v: 'clubes', label: 'Clubes' }, { v: 'selecciones', label: 'Selecciones' },
  ],
};

const era: OptionDef = {
  key: 'era', label: 'Época', type: 'select', default: 'todos',
  choices: [{ v: 'todos', label: 'Todos' }, { v: 'actuales', label: 'Solo actuales' }, { v: 'leyendas', label: 'Solo retirados' }],
};
const rondas = (d = 10): OptionDef => ({ key: 'rondas', label: 'Rondas máximas', type: 'number', min: 3, max: 30, default: d });
const fin: OptionDef = {
  key: 'fin', label: 'Termina cuando', type: 'select', default: 'todos',
  choices: [{ v: 'todos', label: 'Adivinen todos menos uno' }, { v: 'primero', label: 'Adivine el primero' }],
};

function frente(variant: FVariant, meta: Pick<GameDef, 'id' | 'name' | 'short' | 'rules' | 'options'> & { needsPlayers?: boolean }): GameDef {
  return {
    ...meta, group: 'adivinar', min: 2, max: 10,
    setup: (c, o) => setupFrente(variant, c, o), reduce: reduceFrente, view: viewFrente, pending: pendingFrente,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: FrenteUI,
  };
}

function deduccion(variant: Variant, meta: Pick<GameDef, 'id' | 'name' | 'short' | 'rules' | 'options' | 'min'>): GameDef {
  return {
    ...meta,
    group: 'engano',
    max: 12,
    needsPlayers: variant !== 'infiltrado',
    setup: (ctx, o) => setupDeduccion(variant, ctx, o),
    reduce: reduceDeduccion,
    view: viewDeduccion,
    pending: pendingDeduccion,
    scores: (s) => s.points,
    over: (s) => s.phase === 'end',
    UI: DeduccionUI,
  };
}

export const GAMES: GameDef[] = [
  deduccion('impostor', {
    id: 'impostor', name: 'Impostor', min: 3,
    short: 'Todos tienen el mismo jugador menos uno.',
    rules: [
      'Todos reciben el mismo jugador, menos el impostor.',
      'Por turnos, cada uno dice una palabra relacionada sin decir el nombre.',
      'Debaten y votan. Si sacan al impostor, gana el grupo (+1 cada uno). Si el impostor aguanta hasta el final, gana él (+3).',
    ],
    options: [tiers(), tema, partidas, malos('Impostores'), { key: 'pista', label: 'El impostor recibe una pista (país y posición)', type: 'toggle', default: false }],
  }),
  deduccion('infiltrado', {
    id: 'infiltrado', name: 'Infiltrado', min: 3,
    short: 'Uno tiene otra categoría y ni él lo sabe.',
    rules: [
      'Casi todos tienen la misma categoría (ej. "ganó la Champions"). Uno tiene una parecida (ej. "ganó la Europa League").',
      'El infiltrado no sabe que lo es. Por turnos, cada uno dice un jugador que cumpla su categoría.',
      'Debaten y votan hasta descubrirlo.',
    ],
    options: [partidas, malos('Infiltrados')],
  }),
  deduccion('mezcla', {
    id: 'impostor-infiltrado', name: 'Impostor + Infiltrado', min: 3,
    short: 'Cada partida es sorpresa: impostor o infiltrado.',
    rules: ['En cada partida sale al azar si se juega Impostor o Infiltrado.', 'Las reglas de cada uno son las de siempre.'],
    options: [tiers(), tema, partidas, malos('Impostores o infiltrados')],
  }),
  deduccion('detective', {
    id: 'impostor-detective', name: 'Impostor detective', min: 3,
    short: 'El impostor, pero con preguntas de sí o no.',
    rules: [
      'Igual que el Impostor, pero en vez de decir una palabra, cada uno le hace al siguiente una pregunta de sí o no sobre el jugador ("¿ganó el Mundial?").',
      'Se puede responder mal a propósito, pero después hay que defenderse.',
    ],
    options: [tiers(), tema, partidas, malos('Impostores')],
  }),
  {
    id: 'juzgado', name: 'Juzgado futbolero', group: 'engano', min: 3, max: 10, needsPlayers: true,
    short: 'Defiende a tu jugador sin saber contra quién.',
    rules: [
      'Cada uno recibe un jugador secreto y no sabe los de los demás.',
      'Escribe dos frases: una objetiva ("el que más títulos tiene") y una subjetiva ("el más lindo de la mesa").',
      'Se destapan todos y se juzga cada frase. El punto es para el dueño del jugador que mejor la cumple.',
    ],
    options: [tiers([1]), { key: 'rondas', label: 'Rondas', type: 'number', min: 1, max: 5, default: 2 }],
    setup: setupJuzgado, reduce: reduceJuzgado, view: viewJuzgado, pending: pendingJuzgado,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: JuzgadoUI,
  },
  {
    id: 'mentalista', name: 'Mentalista', group: 'engano', min: 3, max: 10,
    short: 'Adivina en qué jugador pensó el otro.',
    rules: [
      'Por turnos, uno es el mentalista: recibe una categoría y escribe en secreto un jugador.',
      'Los demás escriben en quién creen que pensó.',
      'Cada acierto: +2 para el que adivinó y +1 para el mentalista.',
    ],
    options: [{ key: 'vueltas', label: 'Vueltas', type: 'number', min: 1, max: 3, default: 1 }],
    setup: (c, o) => setupAdivinanza('mentalista', c, o), reduce: reduceAdivinanza, view: viewAdivinanza, pending: pendingAdivinanza,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: AdivinanzaUI,
  },
  {
    id: 'conoce', name: '¿Quién conoce más al otro?', group: 'engano', min: 3, max: 10,
    short: 'Primero respondes tú. Luego adivinan los demás.',
    rules: [
      'Cada uno responde en secreto unas preguntas de gustos ("¿el jugador menos lindo del mundo?").',
      'Después, para cada respuesta, los demás escriben qué creen que puso.',
      'Cada acierto vale 1 punto. Gana el que más conoce al grupo.',
    ],
    options: [{ key: 'preguntas', label: 'Preguntas por persona', type: 'number', min: 1, max: 5, default: 3 }],
    setup: (c, o) => setupAdivinanza('conoce', c, o), reduce: reduceAdivinanza, view: viewAdivinanza, pending: pendingAdivinanza,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: AdivinanzaUI,
  },
  {
    id: 'mision', name: 'Misión imposible', group: 'engano', min: 3, max: 8, needsPlayers: true,
    short: 'Subasta con una misión secreta para cada uno.',
    rules: [
      'Cada uno tiene una misión secreta (ej. "comprar 4 brasileños") y 1000 millones.',
      'Se subastan jugadores uno por uno, con pujas de 5 en 5 millones.',
      'Gana el primero que cumple su misión. Si adivinas la misión de otro, queda fuera; si fallas, quedas fuera tú.',
      'Los precios son un valor estimado de Cooling Break, no el valor real de mercado.',
    ],
    options: [tiers(), { key: 'presupuesto', label: 'Presupuesto', type: 'number', min: 300, max: 2000, step: 100, default: 1000, unit: 'M' }],
    setup: setupMision, reduce: reduceMision, view: viewMision, pending: pendingMision,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: MisionUI,
  },

  frente('quien', {
    id: 'quien-soy', name: '¿Quién soy?', needsPlayers: true,
    short: 'Todos ven tu jugador menos tú.',
    rules: [
      'Cada uno tiene un jugador (o club) que ven todos menos él.',
      'En tu turno haces una pregunta de sí o no sobre tu carta y los demás responden.',
      'Cuando creas saberlo, arriésgalo. El primero en acertar suma 3, el segundo 2, el resto 1.',
    ],
    options: [tiers(), era, { key: 'tema', label: 'Qué sale en las cartas', type: 'select', default: 'jugadores', choices: [{ v: 'jugadores', label: 'Jugadores' }, { v: 'clubes', label: 'Clubes' }] }, rondas(), fin],
  }),
  frente('numero', {
    id: 'que-numero', name: '¿Qué número soy?',
    short: 'Adivina tu número con preguntas futboleras.',
    rules: [
      'Cada uno tiene un número que ven todos menos él.',
      'Solo se pregunta con referencias del fútbol: "¿mi número es menor que el dorsal de Haaland?", "¿es el dorsal de Pirlo?". No vale "¿es par?".',
      'Una pregunta por turno. Arriesga cuando quieras.',
    ],
    options: [{ key: 'maximo', label: 'Números del 1 al', type: 'number', min: 20, max: 99, default: 50 }, rondas(), fin],
  }),
  frente('categoria', {
    id: 'adivina-categoria', name: 'Adivina la categoría',
    short: 'Descubre qué categoría tienes en la frente.',
    rules: [
      'Cada uno tiene una categoría de opinión ("jugador fachero", "jugador pecho frío") que ven todos menos él.',
      'En tu turno preguntas si un jugador entra: "¿Griezmann entra en mi categoría?". Los demás dicen sí o no.',
      'Cuando creas saberla, arriésgala. Los demás deciden si acertaste.',
    ],
    options: [rondas(12), fin],
  }),
  frente('torres', {
    id: 'torres', name: 'Torres futboleras',
    short: 'Duelo de categorías ocultas.',
    rules: [
      'Cada uno tiene una categoría que se puede comprobar ("jugó en Boca", "ganó la Champions") y que ven todos menos él.',
      'En tu turno preguntas si un jugador entra: "¿Riquelme entra?". Los demás dicen sí o no.',
      'Se juega de a dos o en grupo. Gana el que descubre su categoría primero.',
    ],
    options: [rondas(12), fin],
  }),
  {
    id: 'nueve-pistas', name: '9 pistas', group: 'adivinar', min: 2, max: 12, needsPlayers: true,
    short: 'De la pista más vaga a la más clara.',
    rules: [
      'Hay un jugador escondido. Se destapa una pista a la vez, de la más vaga a la más clara.',
      'El que lo sabe responde. Con 1 a 3 pistas vale 3 puntos, con 4 a 6 vale 2, con 7 a 9 vale 1.',
      'Si fallas, pierdes 1 punto y no puedes volver a intentar con ese jugador.',
    ],
    options: [tiers(), era, { key: 'jugadores', label: 'Jugadores a adivinar', type: 'number', min: 1, max: 20, default: 6 }],
    setup: (c, o) => setupPistas('pistas', c, o), reduce: reducePistas, view: viewPistas, pending: pendingPistas,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: PistasUI,
  },
  {
    id: 'ahorcado', name: 'Ahorcado', group: 'adivinar', min: 2, max: 10, needsPlayers: true,
    short: 'Letras, pistas y un jugador escondido.',
    rules: [
      'Se ve el nombre de un jugador con rayitas, una por letra.',
      'Por turnos se pide una letra. Si está, sigues. Si no, pasa el turno y sale una pista nueva.',
      'Puedes arriesgar el nombre cuando quieras: acertar vale 2 puntos. Completar la última letra vale 1. Con 7 errores se pierde el jugador.',
    ],
    options: [tiers(), era, { key: 'jugadores', label: 'Jugadores a adivinar', type: 'number', min: 1, max: 20, default: 5 }],
    setup: (c, o) => setupPistas('ahorcado', c, o), reduce: reducePistas, view: viewPistas, pending: pendingPistas,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: PistasUI,
  },
  {
    id: 'mimica', name: 'Mímica', group: 'adivinar', min: 3, max: 12, needsPlayers: true,
    short: 'Imítalo sin hablar.',
    rules: [
      'Por turnos, uno ve un jugador en secreto y tiene un minuto para imitarlo sin hablar.',
      'Si alguien lo adivina, suma 1 y el que actuó suma 2.',
    ],
    options: [tiers([1]), era, { key: 'vueltas', label: 'Vueltas', type: 'number', min: 1, max: 5, default: 2 },
      { key: 'segundos', label: 'Tiempo para actuar', type: 'number', min: 30, max: 120, step: 15, default: 60, unit: 's' }],
    setup: setupMimica, reduce: reduceMimica, view: viewMimica, pending: pendingMimica,
    scores: (s) => s.points, over: (s) => s.phase === 'end', UI: MimicaUI,
  },
];

/** Los juegos de las próximas tandas, para mostrarlos en la portada. */
export const SOON: { name: string; group: GroupId; short: string }[] = [
  ['Rosco', 'rapidez', 'De la A a la Z, contra el reloj.'],
  ['Tutti frutti', 'rapidez', 'Una letra, siete categorías.'],
  ['Tutti factos', 'rapidez', 'El tutti frutti que se debate.'],
  ['Basta', 'rapidez', 'Baja una letra antes que tu rival.'],
  ['Formidable', 'rapidez', 'Mientras más rebuscado, más puntos.'],
  ['Último en pie', 'rapidez', 'Nombra uno o quedas afuera.'],
  ['Bomba', 'rapidez', 'Cinco segundos y la bomba pasa.'],
  ['Mentiroso', 'rapidez', '"Yo nombro diez." "¡Mentiroso!"'],
  ['Conectados', 'rapidez', 'Encadena jugadores y clubes.'],
  ['Buscaminas', 'rapidez', 'Doce correctos, cuatro bombas.'],
  ['Tateti', 'rapidez', 'Tres en raya con jugadores.'],
  ['Higher or Lower', 'rapidez', '¿Más o menos que el otro?'],
  ['Conexiones', 'preguntas', 'Cuatro grupos de cuatro.'],
  ['Pizarra', 'preguntas', 'El que más se acerca al número.'],
  ['Club de la pelea', 'preguntas', 'Tablero de 100 a 500 con comodines.'],
  ['Preguntas relámpago', 'preguntas', 'El primero en decir "¡yo!".'],
  ['Química', 'preguntas', 'En parejas, en la misma onda.'],
  ['Pinturillo', 'dibujo', 'Dibuja escudos, jugadas y caras.'],
  ['Teléfono descompuesto', 'dibujo', 'Escribe, dibuja, adivina.'],
  ['Subasta futbolera', 'equipo', 'Arma el mejor once con tu presupuesto.'],
  ['Abecedario', 'equipo', 'Una letra, una categoría, un jugador.'],
  ['Ruleta mágica', 'equipo', 'La ruleta decide tu once.'],
  ['Castigo futbolero', 'equipo', 'Equipo, categoría o castigo.'],
  ['11 consignas', 'equipo', 'Once papelitos, un once ideal.'],
  ['Monopoly futbolero', 'equipo', 'Compra jugadores y gana el triplete.'],
  ['Ruleta futbolera', 'formatos', 'La ruleta elige el minijuego.'],
  ['Gran Hermano futbolero', 'formatos', 'Nominaciones y eliminados.'],
  ['Gana o castigo', 'formatos', 'El último de cada juego paga.'],
  ['Copa Cooling Break', 'formatos', 'La tabla de todo el año.'],
].map(([name, group, short]) => ({ name, group: group as GroupId, short }));

export const gameById = (id: string | null | undefined) => GAMES.find((g) => g.id === id) ?? null;

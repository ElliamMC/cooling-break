import type { GameDef, GroupId, OptionDef } from '../core/types';
import { setupDeduccion, reduceDeduccion, viewDeduccion, pendingDeduccion, type Variant } from './deduccion';
import { DeduccionUI } from './DeduccionUI';
import { setupJuzgado, reduceJuzgado, viewJuzgado, pendingJuzgado } from './juzgado';
import { JuzgadoUI } from './JuzgadoUI';
import { setupAdivinanza, reduceAdivinanza, viewAdivinanza, pendingAdivinanza } from './adivinanza';
import { AdivinanzaUI } from './AdivinanzaUI';
import { setupMision, reduceMision, viewMision, pendingMision } from './mision';
import { MisionUI } from './MisionUI';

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
];

/** Los juegos de las próximas tandas, para mostrarlos en la portada. */
export const SOON: { name: string; group: GroupId; short: string }[] = [
  ['¿Quién soy?', 'adivinar', 'Todos ven tu jugador menos tú.'],
  ['¿Qué número soy?', 'adivinar', 'Adivina tu número con preguntas futboleras.'],
  ['Adivina la categoría', 'adivinar', 'Descubre qué categoría tienes en la frente.'],
  ['Torres futboleras', 'adivinar', 'Duelo de categorías ocultas.'],
  ['9 pistas', 'adivinar', 'De la pista más vaga a la más clara.'],
  ['Ahorcado', 'adivinar', 'Letras, pistas y un jugador escondido.'],
  ['Mímica', 'adivinar', 'Imítalo sin hablar.'],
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

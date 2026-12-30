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
import { setupCadena, reduceCadena, viewCadena, pendingCadena, type CVariant } from './cadena';
import { CadenaUI } from './CadenaUI';
import { setupMentiroso, reduceMentiroso, viewMentiroso, pendingMentiroso } from './mentiroso';
import { MentirosoUI } from './MentirosoUI';
import { setupTutti, reduceTutti, viewTutti, pendingTutti } from './tutti';
import { TuttiUI } from './TuttiUI';
import { setupRosco, reduceRosco, viewRosco, pendingRosco } from './rosco';
import { RoscoUI } from './RoscoUI';
import { setupBuscaminas, reduceBuscaminas, viewBuscaminas, pendingBuscaminas } from './buscaminas';
import { BuscaminasUI } from './BuscaminasUI';
import { setupTateti, reduceTateti, viewTateti, pendingTateti } from './tateti';
import { TatetiUI } from './TatetiUI';
import { setupHol, reduceHol, viewHol, pendingHol } from './hol';
import { HolUI } from './HolUI';
import { setupPizarra, reducePizarra, viewPizarra, pendingPizarra } from './pizarra';
import { PizarraUI } from './PizarraUI';
import { setupQuiz, reduceQuiz, viewQuiz, pendingQuiz } from './quiz';
import { QuizUI } from './QuizUI';
import { setupConexiones, reduceConexiones, viewConexiones, pendingConexiones } from './conexiones';
import { ConexionesUI } from './ConexionesUI';
import { setupQuimica, reduceQuimica, viewQuimica, pendingQuimica } from './quimica';
import { QuimicaUI } from './QuimicaUI';
import { setupDibujo, reduceDibujo, viewDibujo, pendingDibujo } from './dibujo';
import { DibujoUI } from './DibujoUI';
import { setupOnce, reduceOnce, viewOnce, pendingOnce, type OVariant } from './once';
import { OnceUI } from './OnceUI';
import { setupSubasta, reduceSubasta, viewSubasta, pendingSubasta } from './subasta';
import { SubastaUI } from './SubastaUI';
import { setupMonopoly, reduceMonopoly, viewMonopoly, pendingMonopoly } from './monopoly';
import { MonopolyUI } from './MonopolyUI';
import { setupNoche, reduceNoche, viewNoche, pendingNoche, setRegistry, type NVariant } from './noche';
import { NocheUI } from './NocheUI';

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

const std = { scores: (s: any) => s.points, over: (s: any) => s.phase === 'end' };
const seg = (d: number, min = 3, max = 30): OptionDef => ({ key: 'segundos', label: 'Segundos por turno', type: 'number', min, max, default: d, unit: 's' });
const nrondas = (d = 3): OptionDef => ({ key: 'rondas', label: 'Rondas', type: 'number', min: 1, max: 10, default: d });

function cadena(variant: CVariant, meta: Pick<GameDef, 'id' | 'name' | 'short' | 'rules' | 'options' | 'min'> & { needsPlayers?: boolean }): GameDef {
  return {
    ...meta, group: 'rapidez', max: 12,
    setup: (c, o) => setupCadena(variant, c, o), reduce: reduceCadena, view: viewCadena, pending: pendingCadena, ...std, UI: CadenaUI,
  };
}

function once(variant: OVariant, meta: Pick<GameDef, 'id' | 'name' | 'short' | 'rules'> & { options?: OptionDef[] }): GameDef {
  return {
    options: [], ...meta, group: 'equipo', min: 2, max: 8, needsPlayers: true,
    setup: (c, o) => setupOnce(variant, c, o), reduce: reduceOnce, view: viewOnce, pending: pendingOnce, ...std, UI: OnceUI,
  };
}

function noche(variant: NVariant, meta: Pick<GameDef, 'id' | 'name' | 'short' | 'rules'> & { options?: OptionDef[]; min?: number }): GameDef {
  return {
    options: [], min: 3, ...meta, group: 'formatos', max: 12, needsPlayers: true,
    setup: (c, o) => setupNoche(variant, c, o), reduce: reduceNoche, view: viewNoche, pending: pendingNoche,
    scores: (s) => s.table, over: (s) => s.phase === 'end', UI: NocheUI,
  };
}
const juegos: OptionDef = { key: 'juegos', label: 'Juegos en la noche', type: 'number', min: 2, max: 10, default: 4 };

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

  {
    id: 'rosco', name: 'Rosco', group: 'rapidez', min: 2, max: 8, needsPlayers: true,
    short: 'De la A a la Z, contra el reloj.',
    rules: [
      'Cada uno tiene su rosco: una definición por letra ("Empieza con M: delantero de Argentina que juega en Inter Miami").',
      'Te lee el siguiente jugador, que ve la respuesta. "Pasapalabra" deja la letra para la próxima vuelta.',
      'Cuando se acaba tu tiempo o terminas, le toca al siguiente. Gana el que más acierta.',
    ],
    options: [tiers(), { key: 'segundos', label: 'Tiempo por rosco', type: 'number', min: 60, max: 300, step: 30, default: 150, unit: 's' }],
    setup: setupRosco, reduce: reduceRosco, view: viewRosco, pending: pendingRosco, ...std, UI: RoscoUI,
  },
  {
    id: 'tutti-frutti', name: 'Tutti frutti', group: 'rapidez', min: 2, max: 12,
    short: 'Una letra, siete categorías.',
    rules: [
      'Sale una letra. Cada uno completa en secreto: jugador, equipo, entrenador, selección, campeón de Champions, campeón del Mundo y jugador sudamericano.',
      'Respuesta única 10 puntos, repetida 5, vacía 0. El grupo puede anular las que no valen.',
    ],
    options: [{ key: 'letras', label: 'Letras', type: 'number', min: 1, max: 10, default: 3 }, { key: 'segundos', label: 'Tiempo por letra', type: 'number', min: 30, max: 240, step: 15, default: 90, unit: 's' }],
    setup: (c, o) => setupTutti('frutti', c, o), reduce: reduceTutti, view: viewTutti, pending: pendingTutti, ...std, UI: TuttiUI,
  },
  {
    id: 'tutti-factos', name: 'Tutti factos', group: 'rapidez', min: 2, max: 12,
    short: 'El tutti frutti que se debate.',
    rules: [
      'Como el Tutti frutti, pero varias categorías son de opinión: club más grande, jugador más lindo, mejor prime, mejor fichaje, mejor entrenador, más aura.',
      'En esas, el grupo elige la mejor respuesta: vale 20. Las demás válidas 10, repetidas 5.',
    ],
    options: [{ key: 'letras', label: 'Letras', type: 'number', min: 1, max: 10, default: 3 }, { key: 'segundos', label: 'Tiempo por letra', type: 'number', min: 30, max: 240, step: 15, default: 120, unit: 's' }],
    setup: (c, o) => setupTutti('factos', c, o), reduce: reduceTutti, view: viewTutti, pending: pendingTutti, ...std, UI: TuttiUI,
  },
  cadena('basta', {
    id: 'basta', name: 'Basta', min: 2,
    short: 'Baja una letra antes que tu rival.',
    rules: [
      'Sale una categoría y el abecedario completo.',
      'Por turnos dices algo de la categoría y "bajas" su letra inicial. Cada letra se usa una sola vez.',
      'Si te quedas sin respuesta a tiempo, quedas fuera. El último en pie gana.',
    ],
    options: [nrondas(), seg(10)],
  }),
  cadena('formidable', {
    id: 'formidable', name: 'Formidable', min: 2, needsPlayers: true,
    short: 'Mientras más rebuscado, más puntos.',
    rules: [
      'Sale una categoría. Por turnos dices un jugador que la cumpla.',
      'La web mira qué tan conocido es: muy conocido 1 punto, medio 3, rebuscado 5 ("¡formidable!").',
      'Si alguien protesta y el grupo le da la razón, la respuesta no vale.',
    ],
    options: [nrondas(), { key: 'vueltas', label: 'Vueltas por categoría', type: 'number', min: 1, max: 6, default: 3 }, seg(5)],
  }),
  cadena('ultimo', {
    id: 'ultimo-en-pie', name: 'Último en pie', min: 2,
    short: 'Nombra uno o quedas afuera.',
    rules: [
      'Sale una categoría ("traspasos de más de 50 millones"). Por turnos, con pocos segundos, dices una respuesta válida.',
      'Si te quedas en blanco, repites o dices una que no vale, quedas fuera.',
      'El último en pie suma 3. El segundo, 1.',
    ],
    options: [nrondas(), seg(5)],
  }),
  cadena('bomba', {
    id: 'bomba', name: 'Bomba', min: 3,
    short: 'La bomba pasa. No te puede explotar a ti.',
    rules: [
      'Hay una categoría y una bomba con mecha secreta. El que la tiene dice una respuesta válida y la pasa.',
      'Si te explota en la mano, quedas fuera. Si alguien desconfía de tu respuesta y tiene razón, también.',
      'El último en pie suma 3.',
    ],
    options: [nrondas()],
  }),
  {
    id: 'mentiroso', name: 'Mentiroso', group: 'rapidez', min: 2, max: 10,
    short: '"Yo nombro diez." "¡Mentiroso!"',
    rules: [
      'Duelo de a dos con una categoría. Se apuesta subiendo: "yo nombro 5", "yo 7"...',
      'Cuando uno no cree al otro, grita "¡mentiroso!". El que apostó tiene que nombrar esa cantidad a tiempo.',
      'Si lo logra, gana él. Si no, gana el que lo acusó. El ganador suma 3.',
    ],
    options: [{ key: 'duelos', label: 'Duelos', type: 'number', min: 1, max: 20, default: 6 }, { key: 'segundos', label: 'Tiempo para nombrarlos', type: 'number', min: 20, max: 120, step: 5, default: 45, unit: 's' }],
    setup: setupMentiroso, reduce: reduceMentiroso, view: viewMentiroso, pending: pendingMentiroso, ...std, UI: MentirosoUI,
  },
  cadena('conectados', {
    id: 'conectados', name: 'Conectados', min: 2,
    short: 'Encadena jugadores y clubes.',
    rules: [
      'Uno dice un jugador. El siguiente dice algo que lo conecte: un club por el que pasó o un título ("Eurocopa").',
      'El siguiente dice otro jugador que tenga eso ("Rodri"), luego otro enlace ("Manchester City"), y así.',
      'No valen países ni repetir. Si fallas, quedas fuera.',
    ],
    options: [nrondas(), seg(8)],
  }),
  {
    id: 'buscaminas', name: 'Buscaminas', group: 'rapidez', min: 2, max: 8, needsPlayers: true,
    short: 'Doce correctos, cuatro bombas.',
    rules: [
      'Hay 16 jugadores para una categoría ("jugó en el Milan"). 12 la cumplen y 4 son bombas.',
      'Por turnos destapas uno: si la cumple, +2 y sigues. Si es bomba, pasa el turno.',
    ],
    options: [tiers(), { key: 'tableros', label: 'Tableros', type: 'number', min: 1, max: 8, default: 3 }],
    setup: setupBuscaminas, reduce: reduceBuscaminas, view: viewBuscaminas, pending: pendingBuscaminas, ...std, UI: BuscaminasUI,
  },
  {
    id: 'tateti', name: 'Tateti', group: 'rapidez', min: 2, max: 12, needsPlayers: true,
    short: 'Tres en raya con jugadores.',
    rules: [
      'Tablero de 3 por 3 con un club o país en cada fila y columna. Se juega en dos equipos.',
      'Para marcar una casilla dices un jugador que cumpla las dos cosas. Si fallas, pierdes el turno.',
      'Tres en línea gana: +3 a cada uno del equipo. Empate: +1 para todos.',
    ],
    options: [{ key: 'partidas', label: 'Partidas', type: 'number', min: 1, max: 9, default: 3 }],
    setup: setupTateti, reduce: reduceTateti, view: viewTateti, pending: pendingTateti, ...std, UI: TatetiUI,
  },
  {
    id: 'higher-lower', name: 'Higher or Lower', group: 'rapidez', min: 1, max: 12, needsPlayers: true,
    short: '¿Más o menos que el otro?',
    rules: [
      'Ves un jugador con su dato (goles, partidos...). Dices si el siguiente tiene más o menos.',
      'Sigues mientras aciertes: cada acierto vale 1. Cuando fallas, le toca al siguiente.',
    ],
    options: [tiers([1]), {
      key: 'dato', label: 'Dato', type: 'select', default: 'azar',
      choices: [{ v: 'azar', label: 'Al azar' }, { v: 'cg', label: 'Goles en clubes' }, { v: 'cm', label: 'Partidos en clubes' }, { v: 'nm', label: 'Partidos con la selección' }, { v: 'ng', label: 'Goles con la selección' }, { v: 'b', label: 'Año de nacimiento' }],
    }, { key: 'turnos', label: 'Rachas por persona', type: 'number', min: 1, max: 5, default: 2 }],
    setup: setupHol, reduce: reduceHol, view: viewHol, pending: pendingHol, ...std, UI: HolUI,
  },

  {
    id: 'conexiones', name: 'Conexiones', group: 'preguntas', min: 1, max: 10, needsPlayers: true,
    short: 'Cuatro grupos de cuatro.',
    rules: [
      'Hay 16 jugadores que forman 4 grupos de 4 con algo en común (mismo club, mismo país, mismo premio...).',
      'Por turnos eliges 4. Si son un grupo, explicas por qué y sumas: el primero 4, luego 3, 2 y 1.',
      'Si te equivocas, pasa el turno.',
    ],
    options: [tiers(), { key: 'tableros', label: 'Tableros', type: 'number', min: 1, max: 8, default: 3 }],
    setup: setupConexiones, reduce: reduceConexiones, view: viewConexiones, pending: pendingConexiones, ...std, UI: ConexionesUI,
  },
  {
    id: 'pizarra', name: 'Pizarra', group: 'preguntas', min: 2, max: 12, needsPlayers: true,
    short: 'El que más se acerca al número.',
    rules: [
      'Sale una pregunta con respuesta en número ("¿cuántos goles hizo Suárez con Uruguay?").',
      'Cada uno escribe su número en secreto. El más cercano suma 5, el siguiente 4, y así. El más lejano, 0.',
    ],
    options: [{ key: 'preguntas', label: 'Preguntas', type: 'number', min: 3, max: 25, default: 10 }],
    setup: setupPizarra, reduce: reducePizarra, view: viewPizarra, pending: pendingPizarra, ...std, UI: PizarraUI,
  },
  {
    id: 'club-de-la-pelea', name: 'Club de la pelea', group: 'preguntas', min: 2, max: 8, needsPlayers: true,
    short: 'Tablero de 100 a 500 con comodines.',
    rules: [
      'Hay un tablero de 5 categorías con preguntas de 100 a 500. Más puntos, más difícil.',
      'Por turnos eliges una casilla y respondes en voz alta. Los demás deciden si acertaste.',
      'Cada uno tiene tres comodines de un solo uso: x2, x3 y restarle 500 a un rival.',
    ],
    options: [{ key: 'rondas', label: 'Tableros', type: 'number', min: 1, max: 2, default: 1 }],
    setup: (c, o) => setupQuiz('pelea', c, o), reduce: reduceQuiz, view: viewQuiz, pending: pendingQuiz, ...std, UI: QuizUI,
  },
  {
    id: 'relampago', name: 'Preguntas relámpago', group: 'preguntas', min: 2, max: 12, needsPlayers: true,
    short: 'El primero en decir "¡yo!".',
    rules: [
      'Se lee una pregunta. El primero que dice "¡yo!" responde.',
      'Si acierta, +1. Si falla, −1 y pueden responder los demás.',
    ],
    options: [{ key: 'preguntas', label: 'Preguntas', type: 'number', min: 5, max: 40, default: 20 }],
    setup: (c, o) => setupQuiz('relampago', c, o), reduce: reduceQuiz, view: viewQuiz, pending: pendingQuiz, ...std, UI: QuizUI,
  },
  {
    id: 'quimica', name: 'Química', group: 'preguntas', min: 2, max: 12,
    short: 'En parejas, en la misma onda.',
    rules: [
      'Hay una escala, por ejemplo de "feo" a "facha", y una aguja escondida.',
      'El que da la pista ve la aguja y dice un jugador que para él caiga ahí. Su compañero marca dónde cree que está.',
      'Muy cerca: 4 puntos para los dos. Cerca: 3. Más o menos: 2. Lejos: 1 o 0.',
    ],
    options: [{ key: 'vueltas', label: 'Vueltas', type: 'number', min: 1, max: 4, default: 2 }],
    setup: setupQuimica, reduce: reduceQuimica, view: viewQuimica, pending: pendingQuimica, ...std, UI: QuimicaUI,
  },
  {
    id: 'pinturillo', name: 'Pinturillo', group: 'dibujo', min: 2, max: 10,
    short: 'Dibuja escudos, jugadas y caras.',
    rules: [
      'Todos dibujan a la vez algo distinto de la misma categoría (escudos, jugadas famosas, jugadores...).',
      'Después se muestra cada dibujo y los demás tienen un solo intento para adivinarlo.',
      'Cada acierto: +2 al que adivina y +1 al que dibujó.',
    ],
    options: [{ key: 'rondas', label: 'Rondas', type: 'number', min: 1, max: 6, default: 3 }, { key: 'segundos', label: 'Tiempo para dibujar', type: 'number', min: 30, max: 180, step: 15, default: 90, unit: 's' }],
    setup: (c, o) => setupDibujo('pinturillo', c, o), reduce: reduceDibujo, view: viewDibujo, pending: pendingDibujo, ...std, UI: DibujoUI,
  },
  {
    id: 'telefono', name: 'Teléfono descompuesto', group: 'dibujo', min: 3, max: 12,
    short: 'Escribe, dibuja, adivina.',
    rules: [
      'Cada uno escribe una situación futbolera, real o inventada.',
      'Se mezclan: cada uno dibuja la de otro. Luego otro adivina qué era el dibujo.',
      'Si el mensaje llegó bien, +3 para el que dibujó y +3 para el que adivinó.',
    ],
    options: [{ key: 'segundos', label: 'Tiempo para dibujar', type: 'number', min: 30, max: 180, step: 15, default: 90, unit: 's' }],
    setup: (c, o) => setupDibujo('telefono', c, o), reduce: reduceDibujo, view: viewDibujo, pending: pendingDibujo, ...std, UI: DibujoUI,
  },

  {
    id: 'subasta', name: 'Subasta futbolera', group: 'equipo', min: 2, max: 8, needsPlayers: true,
    short: 'Arma el mejor once con tu presupuesto.',
    rules: [
      'Todos arman un 4-3-3 con el mismo presupuesto. Los jugadores salen tapados: solo ves el puesto y un valor estimado.',
      'Se puja de 5 en 5. El anfitrión dice "a la una, a las dos... ¡vendido!" y se destapa quién era.',
      'Al final se muestran los onces y cada uno vota el mejor (no vale el suyo).',
      'Los precios son un valor estimado de Cooling Break, no el valor real de mercado.',
    ],
    options: [tiers(), { key: 'presupuesto', label: 'Presupuesto', type: 'number', min: 300, max: 2000, step: 100, default: 1000, unit: 'M' },
      { key: 'precio', label: 'Precio de salida', type: 'select', default: 'fijo', choices: [{ v: 'fijo', label: 'Por puesto (30, 50, 70)' }, { v: 'valor', label: 'El valor estimado' }] },
      { key: 'pista', label: 'Mostrar su país como pista', type: 'toggle', default: true },
      { key: 'secreta', label: 'Puja secreta (cada uno sin saber lo del otro)', type: 'toggle', default: false }],
    setup: setupSubasta, reduce: reduceSubasta, view: viewSubasta, pending: pendingSubasta, ...std, UI: SubastaUI,
  },
  once('abecedario', {
    id: 'abecedario', name: 'Abecedario',
    short: 'Una letra, una categoría, un jugador.',
    rules: [
      'Armas un 4-3-3. En tu turno sale una categoría y una letra ("jugó en el Milan" con la R).',
      'Dices un jugador que cumpla y cuyo nombre o apellido empiece con esa letra, y lo pones en un puesto libre.',
      'La web lo revisa con la base; si no lo encuentra, deciden los demás. Al final se vota el mejor once.',
    ],
  }),
  once('ruleta', {
    id: 'ruleta-magica', name: 'Ruleta mágica',
    short: 'La ruleta decide tu once.',
    rules: [
      'En tu turno giras la ruleta: leyenda, Balón de Oro, juega en tal liga, campeón del mundo, te lo elige otro...',
      'Pones en tu 4-3-3 un jugador que cumpla. Al final se vota el mejor once.',
    ],
  }),
  once('castigo', {
    id: 'castigo', name: 'Castigo futbolero',
    short: 'Equipo, categoría o castigo.',
    rules: [
      'Armas un 4-3-3 solo con jugadores en actividad. La ruleta da: equipo, selección, categoría, equipo más selección... o castigo.',
      'Si sale castigo, lo cumples y ese turno no sumas jugador.',
      'Al final se vota el mejor once.',
    ],
  }),
  once('consignas', {
    id: 'once-consignas', name: '11 consignas',
    short: 'Once papelitos, un once ideal.',
    rules: [
      'Hay papelitos tapados con consignas ("jugó en el Inter", "es de Uruguay"). En tu turno sacas uno.',
      'Pones un jugador que la cumpla. No vale repetir jugador de otro equipo ni repetir club en tu once.',
      'Al final se vota el mejor once.',
    ],
  }),
  {
    id: 'monopoly', name: 'Monopoly futbolero', group: 'equipo', min: 2, max: 6, needsPlayers: true,
    short: 'Compra jugadores y gana el triplete.',
    rules: [
      'Tiras el dado y avanzas. Si caes en un jugador libre, lo puedes comprar; si es de otro, le pagas.',
      'Cada jugador da puntos: Copa de la Liga a los 20, Liga a los 40 y Champions a los 60. El primero en el triplete gana.',
      'Hay casillas de desafío (si lo cumples, cobras), de suerte y la cárcel. Al pasar por la salida cobras 100.',
    ],
    options: [tiers(), { key: 'plata', label: 'Plata inicial', type: 'number', min: 200, max: 1500, step: 100, default: 500, unit: 'M' }],
    setup: setupMonopoly, reduce: reduceMonopoly, view: viewMonopoly, pending: pendingMonopoly, scores: (s) => s.points, over: (s) => s.phase === 'end', UI: MonopolyUI,
  },
  noche('ruleta', {
    id: 'ruleta-futbolera', name: 'Ruleta futbolera',
    short: 'La ruleta elige el minijuego.',
    rules: ['La ruleta tiene ocho juegos cortos de la web. Se gira, se juega lo que sale y se suma a la tabla de la noche.'],
    options: [juegos],
  }),
  noche('gh', {
    id: 'gran-hermano', name: 'Gran Hermano futbolero', min: 4,
    short: 'Nominaciones y eliminados.',
    rules: [
      'Se juega un juego corto. Después, cada uno nomina en secreto a dos: 2 puntos al primero, 1 al segundo.',
      'Los dos más nominados van a placa y los demás votan a quién sacar de la casa.',
      'Cuando quedan dos, los eliminados votan al ganador.',
    ],
  }),
  noche('castigo', {
    id: 'gana-o-castigo', name: 'Gana o castigo',
    short: 'El último de cada juego paga.',
    rules: ['Se juegan varios juegos cortos seguidos. El último de cada juego recibe un castigo (nada peligroso; el grupo lo puede cambiar).'],
    options: [juegos],
  }),
  noche('copa', {
    id: 'copa', name: 'Copa Cooling Break',
    short: 'La tabla de todo el año.',
    rules: [
      'Cada noche es una fecha de la Copa: se juegan varios juegos cortos.',
      'Al final, el primero suma 3 puntos de Copa, el segundo 2 y el tercero 1. La tabla se guarda en el celular del anfitrión, por nombre.',
    ],
    options: [juegos],
  }),
];

setRegistry(() => GAMES);

/** Los juegos de las próximas tandas, para mostrarlos en la portada. */
export const SOON: { name: string; group: GroupId; short: string }[] = [];

export const gameById = (id: string | null | undefined) => GAMES.find((g) => g.id === id) ?? null;

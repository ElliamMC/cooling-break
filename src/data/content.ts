import type { Tier } from './players';

/** Clubes para el Impostor de clubes. t = qué tan conocido es. */
export const CLUBS: { n: string; t: Tier; pais: string }[] = [
  // Muy conocidos
  ...['Real Madrid', 'Barcelona', 'Manchester United', 'Manchester City', 'Liverpool', 'Chelsea', 'Arsenal', 'Bayern Múnich',
    'Juventus', 'Milan', 'Inter de Milán', 'PSG', 'Boca Juniors', 'River Plate', 'Atlético de Madrid', 'Borussia Dortmund',
    'Tottenham', 'Flamengo', 'Napoli', 'Ajax', 'Benfica', 'Porto', 'Al Nassr', 'Inter Miami', 'Santos', 'Roma',
    'Alianza Lima', 'Universitario', 'Sporting Cristal', 'Palmeiras', 'Corinthians', 'Sevilla', 'Celtic', 'Galatasaray']
    .map((n) => ({ n, t: 1 as Tier, pais: '' })),
  // Medio conocidos
  ...['Villarreal', 'Real Sociedad', 'Valencia', 'Athletic Club', 'Real Betis', 'Newcastle', 'Aston Villa', 'West Ham', 'Everton',
    'Leeds United', 'Lazio', 'Atalanta', 'Fiorentina', 'Bayer Leverkusen', 'RB Leipzig', 'Schalke 04', 'Olympique de Marsella',
    'Olympique de Lyon', 'Mónaco', 'Lille', 'Sporting de Lisboa', 'PSV', 'Feyenoord', 'Rangers', 'Fenerbahçe', 'Beşiktaş',
    'Shakhtar Donetsk', 'Zenit', 'Racing Club', 'Independiente', 'San Lorenzo', 'Estudiantes', 'Vélez Sarsfield',
    'Peñarol', 'Nacional', 'Colo-Colo', 'São Paulo', 'Grêmio', 'Internacional', 'Fluminense', 'Vasco da Gama', 'América',
    'Chivas', 'Cruz Azul', 'Tigres', 'Monterrey', 'LA Galaxy', 'Al Hilal', 'Al Ittihad', 'Nottingham Forest', 'Leicester City',
    'Melgar', 'Cienciano', 'Atlético Nacional', 'Millonarios', 'Barcelona de Guayaquil', 'LDU Quito', 'Olimpia', 'Cerro Porteño']
    .map((n) => ({ n, t: 2 as Tier, pais: '' })),
  // Poco conocidos
  ...['Getafe', 'Osasuna', 'Celta de Vigo', 'Rayo Vallecano', 'Mallorca', 'Girona', 'Brighton', 'Brentford', 'Fulham',
    'Crystal Palace', 'Wolverhampton', 'Bournemouth', 'Sassuolo', 'Udinese', 'Torino', 'Bologna', 'Genoa', 'Sampdoria',
    'Freiburg', 'Wolfsburg', 'Eintracht Fráncfort', 'Union Berlin', 'Stuttgart', 'Borussia Mönchengladbach', 'Niza', 'Rennes',
    'Lens', 'Brujas', 'Anderlecht', 'Braga', 'AZ Alkmaar', 'Basilea', 'Dinamo Zagreb', 'Estrella Roja', 'Red Bull Salzburgo',
    'Copenhague', 'Olympiacos', 'Lanús', 'Talleres', 'Argentinos Juniors', 'Rosario Central', "Newell's Old Boys",
    'Defensor Sporting', 'Universidad de Chile', 'Universidad Católica', 'Botafogo', 'Atlético Mineiro', 'Cruzeiro',
    'Pumas UNAM', 'Toluca', 'Seattle Sounders', 'Independiente del Valle', 'Deportivo Cali', 'Bolívar', 'The Strongest',
    'Cusco FC', 'ADT de Tarma', 'Sport Huancayo', 'Deportivo Municipal']
    .map((n) => ({ n, t: 3 as Tier, pais: '' })),
];

export const SELECCIONES: { n: string; t: Tier }[] = [
  ...['Argentina', 'Brasil', 'Francia', 'Alemania', 'España', 'Inglaterra', 'Italia', 'Portugal', 'Países Bajos', 'Uruguay',
    'Perú', 'México', 'Croacia', 'Bélgica', 'Colombia', 'Estados Unidos'].map((n) => ({ n, t: 1 as Tier })),
  ...['Chile', 'Ecuador', 'Paraguay', 'Japón', 'Corea del Sur', 'Marruecos', 'Senegal', 'Nigeria', 'Camerún', 'Suiza', 'Dinamarca',
    'Suecia', 'Polonia', 'Serbia', 'Turquía', 'Escocia', 'Gales', 'Austria', 'Noruega', 'Venezuela', 'Bolivia', 'Costa Rica',
    'Ghana', 'Egipto', 'Australia', 'Arabia Saudita', 'Irán', 'Canadá', 'Grecia', 'Rusia', 'Ucrania', 'República Checa',
    'Irlanda', 'Costa de Marfil', 'Argelia', 'Túnez', 'Honduras', 'Panamá', 'Jamaica', 'Catar'].map((n) => ({ n, t: 2 as Tier })),
  ...['Islandia', 'Eslovaquia', 'Eslovenia', 'Hungría', 'Rumania', 'Bulgaria', 'Finlandia', 'Albania', 'Georgia', 'Bosnia',
    'Macedonia del Norte', 'Montenegro', 'Irlanda del Norte', 'Nueva Zelanda', 'Malí', 'Burkina Faso', 'Cabo Verde', 'Sudáfrica',
    'Haití', 'El Salvador', 'Guatemala', 'Trinidad y Tobago', 'Curazao', 'Uzbekistán', 'Irak', 'Jordania', 'China', 'India',
    'Islas Feroe', 'Luxemburgo', 'Andorra', 'San Marino', 'Gibraltar', 'Kosovo', 'Armenia'].map((n) => ({ n, t: 3 as Tier })),
];

/** Infiltrado: [categoría del grupo, categoría parecida del infiltrado]. Se dice un jugador que la cumpla. */
export const INFILTRADO_PARES: [string, string][] = [
  ['Ganó la Champions League', 'Ganó la Europa League'],
  ['Ganó el Mundial', 'Perdió una final del Mundial'],
  ['Ganó la Copa Libertadores', 'Ganó la Copa Sudamericana'],
  ['Jugó en el Real Madrid', 'Jugó en el Barcelona'],
  ['Jugó en el Manchester United', 'Jugó en el Manchester City'],
  ['Jugó en Boca Juniors', 'Jugó en River Plate'],
  ['Jugó en el Milan', 'Jugó en el Inter'],
  ['Jugó en el Liverpool', 'Jugó en el Everton'],
  ['Jugó en el Arsenal', 'Jugó en el Tottenham'],
  ['Jugó en Alianza Lima', 'Jugó en Universitario'],
  ['Jugó en la Juventus', 'Jugó en el Napoli'],
  ['Jugó en el PSG', 'Jugó en el Mónaco'],
  ['Jugó en el Chelsea', 'Jugó en el West Ham'],
  ['Jugó en el Bayern Múnich', 'Jugó en el Borussia Dortmund'],
  ['Jugó en el Atlético de Madrid', 'Jugó en el Sevilla'],
  ['Jugó en la MLS', 'Jugó en Arabia Saudita'],
  ['Jugó en la Premier League', 'Jugó en la Championship (segunda inglesa)'],
  ['Arquero', 'Defensa central'],
  ['Lateral derecho', 'Lateral izquierdo'],
  ['Delantero centro', 'Extremo'],
  ['Mediocampista defensivo', 'Mediapunta / enganche'],
  ['Brasileño', 'Portugués'],
  ['Argentino', 'Uruguayo'],
  ['Peruano', 'Chileno'],
  ['Colombiano', 'Ecuatoriano'],
  ['Francés', 'Belga'],
  ['Alemán', 'Austriaco'],
  ['Español', 'Italiano'],
  ['Inglés', 'Escocés'],
  ['Neerlandés', 'Danés'],
  ['Mexicano', 'Estadounidense'],
  ['Africano', 'Asiático'],
  ['Ganó el Balón de Oro', 'Quedó segundo en el Balón de Oro'],
  ['Zurdo', 'Diestro que juega a pierna cambiada'],
  ['Usó la 10', 'Usó la 7'],
  ['Usó la 9', 'Usó la 11'],
  ['Pelado', 'Con pelo largo'],
  ['Mide más de 1,90', 'Mide menos de 1,70'],
  ['Jugó más de 100 partidos con su selección', 'Nunca jugó con su selección mayor'],
  ['Se retiró en el club donde empezó', 'Jugó en más de 8 clubes'],
  ['Fue técnico después de retirarse', 'Es comentarista o streamer'],
  ['Hizo un gol en una final de Champions', 'Hizo un gol en una final del Mundial'],
  ['Falló un penal importante', 'Atajó un penal importante'],
  ['Lo expulsaron en un Mundial', 'Le hicieron un gol en contra en un Mundial'],
  ['Fichaje de más de 100 millones', 'Llegó gratis a un club grande'],
  ['Jugó con Messi', 'Jugó con Cristiano Ronaldo'],
  ['Jugó con Neymar', 'Jugó con Mbappé'],
  ['Lo dirigió Guardiola', 'Lo dirigió Mourinho'],
  ['Lo dirigió Ancelotti', 'Lo dirigió Klopp'],
  ['Jugó la Copa América', 'Jugó la Eurocopa'],
  ['Campeón de la Eurocopa', 'Campeón de la Copa América'],
  ['Campeón de la Premier League', 'Campeón de LaLiga'],
  ['Campeón de la Serie A', 'Campeón de la Bundesliga'],
  ['Campeón de la Liga 1 de Perú', 'Campeón del fútbol argentino'],
  ['Jugador actual de menos de 23 años', 'Jugador actual de más de 34 años'],
  ['Leyenda retirada antes de 2000', 'Leyenda retirada después de 2015'],
  ['Hermano de otro futbolista', 'Hijo de otro futbolista'],
  ['Jugó en Turquía', 'Jugó en Grecia'],
  ['Jugó en Portugal', 'Jugó en Países Bajos'],
  ['Jugó en México', 'Jugó en Brasil'],
  ['Mundialista con Perú', 'Mundialista con Colombia'],
  ['Mundialista con Argentina 2022', 'Mundialista con Francia 2022'],
];

/** Preguntas subjetivas para "¿Quién conoce más al otro?". */
export const PREGUNTAS_CONOCE: string[] = [
  '¿Cuál es el jugador menos lindo del mundo?',
  '¿Cuál es el mejor jugador de la historia?',
  '¿Cuál es el club más grande del mundo?',
  '¿Qué jugador te cae peor?',
  '¿Cuál es el mejor gol que viste en tu vida?',
  '¿Qué camiseta te comprarías hoy?',
  '¿Cuál es el jugador más sobrevalorado?',
  '¿Cuál es el jugador más infravalorado?',
  '¿Qué técnico te gustaría para tu equipo?',
  '¿Cuál es tu jugador favorito de todos los tiempos?',
  '¿Qué selección te gusta ver jugar aparte de la tuya?',
  '¿Quién ganará el próximo Balón de Oro?',
  '¿Cuál es el mejor 9 de la historia?',
  '¿Cuál es el estadio que más quieres conocer?',
  '¿Qué jugador tiene más "aura"?',
  '¿Cuál fue la final más triste que viste?',
  '¿Qué jugador tenías en tu álbum de figuritas y amabas?',
  '¿Qué jugador fichaste siempre en el FIFA o PES?',
  '¿Qué jugador elegirías para que patee el penal de tu vida?',
  '¿Cuál es el clásico más picante del mundo?',
  '¿Qué jugador se retiró demasiado pronto?',
  '¿Qué club odias aunque no sea tu rival?',
  '¿Cuál es el mejor arquero de la historia?',
  '¿Cuál fue el peor fichaje de la historia?',
  '¿Qué jugador actual dejaría todo por tu club?',
  '¿Cuál es el mejor festejo de gol?',
  '¿Qué liga ves más aparte de la de tu país?',
  '¿Qué jugador te gustaría que sea tu amigo?',
  '¿Cuál es el mejor uniforme de la historia?',
  '¿Qué jugador es el más "pecho frío"?',
];

/** Categorías para el Mentalista (se piensa un jugador que la cumpla). */
export const MENTALISTA_CATS: string[] = [
  'Jugador actual del Real Madrid', 'Jugador actual del Barcelona', 'Jugador actual del Manchester City',
  'Jugador actual del Bayern Múnich', 'Jugador actual del Liverpool', 'Jugador actual del Arsenal',
  'Jugador actual de la selección peruana', 'Jugador actual de la selección argentina', 'Jugador actual de la selección brasileña',
  'Jugador de Alianza Lima (cualquier época)', 'Jugador de Universitario (cualquier época)', 'Campeón del Mundo 2022 con Argentina',
  'Campeón del Mundo 2014 con Alemania', 'Campeón del Mundo 2010 con España', 'Ganador del Balón de Oro',
  'Arquero de la historia', 'Delantero brasileño de la historia', 'Defensa italiano de la historia', 'Mediocampista español',
  'Jugador que jugó en el Chelsea', 'Jugador que jugó en el Milan', 'Jugador que jugó en Boca', 'Jugador que jugó en River',
  'Jugador que jugó en la MLS', 'Jugador que jugó en Arabia Saudita', 'Jugador francés actual', 'Jugador inglés actual',
  'Jugador africano de la historia', 'Jugador con la 10 en su espalda', 'Jugador que se retiró en 2020 o después',
  'Técnico campeón de Champions', 'Jugador pelado', 'Jugador zurdo', 'Jugador más alto de 1,90',
];

/** Misiones secretas para Misión imposible (se comprueban con la base de jugadores). */
export interface Mision { id: string; text: string; need: { kind: string; value?: string; n: number }[] }
export const MISIONES: Mision[] = [
  { id: 'bra4', text: 'Comprar 4 brasileños', need: [{ kind: 'nat', value: 'Brasil', n: 4 }] },
  { id: 'arg4', text: 'Comprar 4 argentinos', need: [{ kind: 'nat', value: 'Argentina', n: 4 }] },
  { id: 'fra4', text: 'Comprar 4 franceses', need: [{ kind: 'nat', value: 'Francia', n: 4 }] },
  { id: 'esp4', text: 'Comprar 4 españoles', need: [{ kind: 'nat', value: 'España', n: 4 }] },
  { id: 'ing4', text: 'Comprar 4 ingleses', need: [{ kind: 'nat', value: 'Inglaterra', n: 4 }] },
  { id: 'ale4', text: 'Comprar 4 alemanes', need: [{ kind: 'nat', value: 'Alemania', n: 4 }] },
  { id: 'por2', text: 'Comprar 2 arqueros', need: [{ kind: 'pos', value: 'POR', n: 2 }] },
  { id: 'def5', text: 'Comprar 5 defensas', need: [{ kind: 'pos', value: 'DEF', n: 5 }] },
  { id: 'del5', text: 'Comprar 5 delanteros', need: [{ kind: 'pos', value: 'DEL', n: 5 }] },
  { id: 'med5', text: 'Comprar 5 mediocampistas', need: [{ kind: 'pos', value: 'MED', n: 5 }] },
  { id: 'old3', text: 'Comprar 3 jugadores de 33 años o más', need: [{ kind: 'age+', value: '33', n: 3 }] },
  { id: 'young3', text: 'Comprar 3 jugadores de 21 años o menos', need: [{ kind: 'age-', value: '21', n: 3 }] },
  { id: 'leg3', text: 'Comprar 3 leyendas retiradas', need: [{ kind: 'ret', n: 3 }] },
  { id: 'cheap5', text: 'Comprar 5 jugadores sin pasar de 300 millones en total', need: [{ kind: 'count', n: 5 }, { kind: 'spent-', value: '300', n: 1 }] },
  { id: 'big', text: 'Gastar 700 millones o más en solo 3 jugadores', need: [{ kind: 'count-exact', n: 3 }, { kind: 'spent+', value: '700', n: 1 }] },
  { id: 'mix', text: 'Comprar 2 argentinos y 2 brasileños', need: [{ kind: 'nat', value: 'Argentina', n: 2 }, { kind: 'nat', value: 'Brasil', n: 2 }] },
  { id: 'eu', text: 'Comprar 1 arquero, 2 defensas y 1 delantero', need: [{ kind: 'pos', value: 'POR', n: 1 }, { kind: 'pos', value: 'DEF', n: 2 }, { kind: 'pos', value: 'DEL', n: 1 }] },
  { id: 'clubmate', text: 'Comprar 3 jugadores que hayan jugado en el mismo club', need: [{ kind: 'sameclub', n: 3 }] },
  { id: 'tier3', text: 'Comprar 3 jugadores poco conocidos', need: [{ kind: 'tier', value: '3', n: 3 }] },
  { id: 'six', text: 'Comprar 6 jugadores de 6 países distintos', need: [{ kind: 'countries', n: 6 }] },
];

/** Adivina la categoría: categorías de opinión. Los demás responden si un jugador "entra". */
export const CATS_SUBJETIVAS: string[] = [
  'Jugador fachero', 'Jugador feo', 'Jugador que sería buen padre', 'Jugador con el que saldrías de fiesta', 'Jugador más odiado',
  'Jugador sobrevalorado', 'Jugador infravalorado', 'Jugador que fingía mucho', 'Jugador más pecho frío', 'Jugador con más garra',
  'Jugador que llevarías a una guerra', 'Jugador con el mejor peinado', 'Jugador con peor peinado', 'Jugador más simpático',
  'Jugador más creído', 'Jugador que sería buen presidente', 'Jugador que sería mal entrenador', 'Jugador con cara de malo',
  'Jugador con cara de bueno', 'Jugador que te cae mal sin razón', 'Jugador con el mejor festejo', 'Jugador más vago',
  'Jugador más elegante con la pelota', 'Jugador más divertido de ver', 'Jugador que hubiera triunfado en otro deporte',
  'Jugador más leal a su club', 'Jugador más mercenario', 'Jugador que llorarías si se retira', 'Jugador más caliente (se calienta fácil)',
  'Jugador al que le pedirías una foto', 'Jugador que sería buen actor', 'Jugador que parece mayor de lo que es',
  'Jugador que parece más joven de lo que es', 'Jugador con los mejores tatuajes', 'Jugador más tímido', 'Jugador con peor suerte',
  'Jugador que la rompería en el fútbol de barrio', 'Jugador más odiado por los árbitros', 'Jugador que merecía un Balón de Oro',
  'Jugador con el que no compartirías vestuario',
];

/** Torres futboleras: categorías que se pueden comprobar. Los demás responden si un jugador "entra". */
export const CATS_OBJETIVAS: string[] = [
  'Jugó en Boca Juniors', 'Jugó en River Plate', 'Jugó en el Real Madrid', 'Jugó en el Barcelona', 'Jugó en el Manchester United',
  'Jugó en la Juventus', 'Jugó en el Milan', 'Jugó en el Inter', 'Jugó en el Bayern', 'Jugó en el PSG', 'Jugó en el Chelsea',
  'Jugó en el Liverpool', 'Jugó en el Arsenal', 'Jugó en el Atlético de Madrid', 'Jugó en Arabia Saudita', 'Jugó en la MLS',
  'Jugó en la liga peruana', 'Jugó en la liga brasileña', 'Jugó en la liga mexicana', 'Jugó en Turquía',
  'Ganó un Mundial', 'Ganó la Champions', 'Ganó la Libertadores', 'Ganó la Copa América', 'Ganó la Eurocopa', 'Ganó el Balón de Oro',
  'Jugó un Mundial', 'Jugó una final de Champions', 'Es arquero', 'Es zurdo', 'Usó la 10 en su selección', 'Usó la 9 en su selección',
  'Es brasileño', 'Es argentino', 'Es uruguayo', 'Es peruano', 'Es francés', 'Es español', 'Es inglés', 'Es africano',
  'Nació antes de 1985', 'Nació después de 1998', 'Ya se retiró', 'Fue entrenador', 'Jugó en Italia y en España',
  'Jugó en Inglaterra y en Alemania', 'Fue capitán de su selección', 'Fue goleador de un Mundial', 'Jugó en un solo club',
  'Lo vendieron por más de 80 millones',
];

/** Categorías para nombrar en ronda (Último en pie, Bomba, Formidable, Mentiroso, Basta). */
export const CATS_RONDA: string[] = [
  'Jugadores que pasaron por el Real Madrid', 'Jugadores que pasaron por el Barcelona', 'Jugadores que jugaron en Boca y en River',
  'Brasileños que jugaron en Europa', 'Argentinos campeones de Champions', 'Campeones del Mundo 2022', 'Campeones del Mundo 2014',
  'Campeones del Mundo 2010', 'Campeones de la Copa América 2021', 'Jugadores peruanos que jugaron en Europa', 'Delanteros del Manchester United',
  'Arqueros que jugaron un Mundial', 'Franceses que jugaron en el Real Madrid', 'Ingleses que jugaron fuera de Inglaterra',
  'Traspasos de más de 50 millones', 'Jugadores que jugaron en la MLS', 'Jugadores que jugaron en Arabia Saudita',
  'Ganadores del Balón de Oro', 'Jugadores con la 10 del Barcelona', 'Jugadores con la 7 del Manchester United',
  'Técnicos que dirigieron al Real Madrid', 'Técnicos que dirigieron a la selección argentina', 'Técnicos campeones de Champions',
  'Equipos de la Premier League', 'Equipos de LaLiga', 'Equipos de la Serie A', 'Equipos de la Bundesliga', 'Equipos de la liga peruana',
  'Equipos argentinos', 'Equipos brasileños', 'Selecciones que jugaron un Mundial', 'Estadios de fútbol', 'Jugadores uruguayos',
  'Colombianos que jugaron en Europa', 'Mexicanos que jugaron en Europa', 'Jugadores del Milan de los 2000', 'Jugadores del Chelsea de Mourinho',
  'Jugadores del Barcelona de Guardiola', 'Jugadores del Liverpool de Klopp', 'Laterales derechos', 'Centrales argentinos',
  'Volantes brasileños', 'Jugadores que jugaron en la Juventus', 'Jugadores que jugaron en el PSG', 'Jugadores que jugaron en el Inter',
  'Jugadores africanos de la Premier', 'Jugadores que se retiraron en su club de origen', 'Jugadores que fueron capitanes de su selección',
  'Jugadores con más de 100 partidos en su selección', 'Goleadores de la Champions', 'Jugadores que ganaron la Libertadores',
  'Jugadores que pasaron por Alianza Lima', 'Jugadores que pasaron por Universitario', 'Jugadores nacidos en 1987',
  'Jugadores zurdos', 'Jugadores calvos', 'Jugadores con apodo', 'Jugadores holandeses',
];

/** Tutti frutti: categorías clásicas. */
export const TUTTI_CATS = ['Jugador', 'Equipo', 'Entrenador', 'Selección', 'Campeón de Champions', 'Campeón del Mundo', 'Jugador sudamericano'];
/** Tutti factos: las de opinión se votan. */
export const FACTOS_CATS: { n: string; sub: boolean }[] = [
  { n: 'Jugador', sub: false }, { n: 'Selección', sub: false }, { n: 'Club más grande', sub: true }, { n: 'Jugador más lindo', sub: true },
  { n: 'Mejor prime', sub: true }, { n: 'Mejor fichaje', sub: true }, { n: 'Mejor entrenador', sub: true }, { n: 'Más aura', sub: true },
];
/** Letras que dan juego (sin K, Ñ, Q, W, X, Y, Z). */
export const LETRAS_FACILES = 'ABCDEFGHIJLMNOPRSTUV'.split('');

/** Química: escalas de 0 a 100. El que da la pista dice un jugador que caiga donde marca la aguja. */
export const ESCALAS: [string, string][] = [
  ['Feo', 'Facha'], ['Pecho frío', 'Pura garra'], ['Tronco', 'Crack'], ['Olvidado', 'Leyenda'], ['Tosco', 'Elegante'],
  ['Barato', 'Carísimo'], ['Tímido', 'Polémico'], ['Lento', 'Rapidísimo'], ['Bajito', 'Altísimo'], ['Mercenario', 'Fiel a su club'],
  ['Sobrevalorado', 'Infravalorado'], ['Serio', 'Payaso'], ['Juega limpio', 'Carnicero'], ['Mal cabeceador', 'Rey del cabezazo'],
  ['Mal capitán', 'Capitán ideal'], ['Sin títulos', 'Lleno de títulos'], ['Odiado', 'Querido por todos'], ['Sin aura', 'Pura aura'],
];

/** Pinturillo: qué se dibuja, por categoría. */
export const DIBUJOS: { cat: string; items: string[] }[] = [
  { cat: 'Escudos', items: ['Barcelona', 'Real Madrid', 'Boca Juniors', 'River Plate', 'Juventus', 'Manchester United', 'Arsenal', 'Chelsea', 'Bayern Múnich', 'PSG', 'Liverpool', 'Alianza Lima', 'Universitario', 'Sporting Cristal', 'Milan', 'Inter', 'Atlético de Madrid', 'Borussia Dortmund'] },
  { cat: 'Jugadas famosas', items: ['La mano de Dios', 'El gol del siglo de Maradona', 'El cabezazo de Zidane', 'La chilena de Cristiano a la Juventus', 'El gol de Iniesta en la final de 2010', 'La Panenka', 'El festejo del bebé de Bebeto', 'El "siuuu" de Cristiano', 'El gol de Götze en 2014', 'El escorpión de Higuita'] },
  { cat: 'Jugadores', items: ['Messi', 'Cristiano Ronaldo', 'Neymar', 'Haaland', 'Mbappé', 'Zlatan', 'Ronaldinho', 'Pelé', 'Maradona', 'Paolo Guerrero', 'Valderrama', 'Lamine Yamal', 'Vinicius', 'Buffon'] },
  { cat: 'Cosas del fútbol', items: ['La Copa del Mundo', 'La Champions (la orejona)', 'Un árbitro sacando tarjeta roja', 'El VAR', 'Un tiro libre con barrera', 'Un saque de esquina', 'Un estadio lleno', 'Un hincha llorando', 'El Balón de Oro', 'Un DT gritando en la banda'] },
];

/** Castigos para Castigo futbolero y Gana o castigo. Nada peligroso: el grupo puede cambiarlos. */
export const CASTIGOS: string[] = [
  'Imita el festejo de Cristiano delante de todos.', 'Narra un gol inventado como relator, con todo.', 'Canta el himno de tu club.',
  'Haz 10 sentadillas.', 'Habla como un técnico en conferencia de prensa durante 1 minuto.', 'Di 5 jugadores calvos en 10 segundos.',
  'Pon tu foto de perfil con la camiseta del rival por un día.', 'Defiende al peor fichaje de la historia durante 30 segundos.',
  'Imita a un jugador fingiendo una falta.', 'Los demás eligen qué tienes que decir en tu próximo mensaje al grupo.',
  'Haz 5 dominadas con un papel hecho bola (o cuenta cuántas te salen).', 'Recita el once titular de la última final del Mundial.',
  'Habla en tercera persona hasta la próxima ronda, como Zlatan.', 'Manda un audio al grupo diciendo "el fútbol es lo más lindo que hay".',
];

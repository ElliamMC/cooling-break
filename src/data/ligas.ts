/** Clubes por liga, para saber dónde juega alguien hoy (según el club actual de la base). */
import type { Player } from './players';

const L = (exact: string[], re: RegExp) => (club: string) => exact.includes(club) || re.test(club);

export const LIGAS: Record<string, (club: string) => boolean> = {
  'la Premier League': L(['Arsenal', 'Chelsea', 'Liverpool', 'Everton', 'Fulham', 'Burnley', 'Brentford'],
    /^(Aston Villa|AFC Bournemouth|Bournemouth|Brighton|Crystal Palace|Leeds United|Manchester (City|United)|Newcastle United|Nottingham Forest|Sunderland|Tottenham|West Ham|Wolverhampton)/),
  'LaLiga': L(['Real Madrid', 'Barcelona', 'Atlético de Madrid', 'Athletic Club', 'Real Sociedad', 'Betis', 'Villarreal', 'Valencia', 'Sevilla', 'Girona', 'Osasuna', 'Getafe', 'Mallorca', 'Espanyol', 'Real Oviedo', 'Rayo Vallecano'],
    /^(Real Club Celta|Celta|Deportivo Alavés|Elche|Levante)/),
  'la Serie A': L(['Inter', 'Milan', 'Juventus', 'Napoli', 'Roma', 'Lazio', 'Fiorentina', 'Torino', 'Genoa', 'Udinese', 'Cagliari', 'Sassuolo', 'Hellas Verona', 'Calcio Como', 'Parma Calcio'],
    /^(Atalanta|Bologna|Lecce|Pisa|Cremonese)/),
  'la Bundesliga': L(['Bayern Múnich', 'Borussia Dortmund', 'Bayer Leverkusen', 'RB Leipzig', 'Eintracht Frankfurt', 'Stuttgart', 'Friburgo', '1899 Hoffenheim', 'Werder Bremen', 'Wolfsburgo', 'Borussia Mönchengladbach', 'Unión Berlín', 'Augsburgo', 'Colonia'],
    /^(Hamburgo|Mainz|Heidenheim|St\. Pauli)/),
  'la Ligue 1': L(['PSG', 'Mónaco', 'Olympique de Marsella', 'Olympique de Lyon', 'Lille', 'OGC Niza', 'Racing Club de Lens', 'Stade Rennais', 'Nantes', 'Toulouse', 'Racing Estrasburgo', 'Paris'],
    /^(Brest|Auxerre|Angers|Le Havre|Lorient|Metz)/),
};

export const juegaEn = (liga: string) => (p: Player) => !p.ret && !!p.club && !!LIGAS[liga]?.(p.club);

export const CAMPEONES_MUNDO = ['Brasil', 'Alemania', 'Italia', 'Argentina', 'Francia', 'Uruguay', 'Inglaterra', 'España'];
export const SUDAMERICA = ['Argentina', 'Brasil', 'Uruguay', 'Chile', 'Colombia', 'Perú', 'Ecuador', 'Paraguay', 'Bolivia', 'Venezuela'];

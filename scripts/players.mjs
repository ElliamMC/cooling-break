// Descarga los futbolistas de Wikidata y arma public/data/players.json.
// Se corre al publicar (npm run build) para que la lista se mantenga al día.
import { writeFileSync, existsSync, mkdirSync } from 'node:fs';

const OUT = 'public/data/players.json';
const UA = { 'User-Agent': 'CoolingBreak/1.0 (web de juegos futboleros)', Accept: 'application/sparql-results+json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const qid = (u) => u.slice(u.lastIndexOf('/') + 1);

async function sparql(query) {
  for (let t = 0; t < 6; t++) {
    try {
      const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'query=' + encodeURIComponent(query) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const txt = await r.text();
      return JSON.parse(txt.replace(/[\u0000-\u001f]/g, ' ')).results.bindings;
    } catch (e) {
      console.warn('  reintento', t + 1, e.message);
      await sleep(4000 + t * 8000);
    }
  }
  throw new Error('Wikidata no respondió');
}

const BANDS = [[60, 3000], [50, 59], [45, 49], [40, 44], [35, 39], [30, 34], [27, 29], [25, 26], [23, 24], [20, 22]];
const base = new Map();
async function loadBase() {
  for (const [a, b] of BANDS) {
    const rows = await sparql(`SELECT ?p ?pLabel ?sl ?born ?died ?g ?natLabel ?posLabel WHERE {
      ?p wdt:P106 wd:Q937857; wikibase:sitelinks ?sl . FILTER(?sl >= ${a} && ?sl <= ${b})
      OPTIONAL { ?p wdt:P569 ?born } OPTIONAL { ?p wdt:P570 ?died } OPTIONAL { ?p wdt:P21 ?g }
      OPTIONAL { ?p wdt:P1532 ?nat } OPTIONAL { ?p wdt:P413 ?pos }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en,pt,fr,it,de". } }`);
    for (const x of rows) {
      const q = qid(x.p.value);
      let r = base.get(q);
      if (!r) base.set(q, (r = { id: q, name: x.pLabel.value, sl: +x.sl.value, born: null, died: null, g: null, nat: new Set(), pos: new Set() }));
      if (x.born) r.born = x.born.value.slice(0, 4);
      if (x.died) r.died = x.died.value.slice(0, 4);
      if (x.g) r.g = qid(x.g.value);
      if (x.natLabel) r.nat.add(x.natLabel.value);
      if (x.posLabel) r.pos.add(x.posLabel.value);
    }
    console.log(`banda ${a}-${b}: ${rows.length} filas, total ${base.size}`);
  }
}

const teams = new Map(), occ = new Map(), awards = new Map(), labels = new Map();
const push = (m, k, v) => { if (!m.has(k)) m.set(k, []); m.get(k).push(v); };
const year = (v) => { const n = parseInt(String(v).slice(0, 4), 10); return Number.isFinite(n) ? n : null; };
async function loadDetails() {
  const ids = [...base.keys()];
  for (let i = 0; i < ids.length; i += 250) {
    const v = ids.slice(i, i + 250).map((x) => 'wd:' + x).join(' ');
    const t = await sparql(`SELECT ?p ?team ?teamLabel ?nt ?start ?end ?m WHERE { VALUES ?p {${v}}
      ?p p:P54 ?st . ?st ps:P54 ?team . OPTIONAL{?st pq:P580 ?start} OPTIONAL{?st pq:P582 ?end} OPTIONAL{?st pq:P1350 ?m}
      BIND(EXISTS{?team wdt:P31/wdt:P279* wd:Q6979593} AS ?nt)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`);
    for (const r of t) push(teams, qid(r.p.value), {
      lab: r.teamLabel.value, nt: r.nt.value === 'true', s: r.start ? year(r.start.value) : null, e: r.end ? year(r.end.value) : null,
      m: r.m && /^\d+(\.\d+)?$/.test(r.m.value) ? Math.round(+r.m.value) : null,
    });
    const o = await sparql(`SELECT ?p ?pLabel ?occ ?awLabel WHERE { VALUES ?p {${v}}
      OPTIONAL{?p wdt:P106 ?occ} OPTIONAL{?p wdt:P166 ?aw}
      SERVICE wikibase:label { bd:serviceParam wikibase:language "es,mul,en". } }`);
    for (const r of o) {
      const q = qid(r.p.value);
      if (r.pLabel) labels.set(q, r.pLabel.value);
      if (r.occ) push(occ, q, qid(r.occ.value));
      if (r.awLabel) push(awards, q, r.awLabel.value);
    }
    console.log(`detalles ${Math.min(i + 250, ids.length)}/${ids.length}`);
  }
}

// ---------- limpieza (la misma que se revisó a mano) ----------
const NONFOOT = new Set('Q33999 Q36180 Q169470 Q4964182 Q177220 Q639669 Q10800557 Q2526255 Q1930187 Q482980 Q6625963 Q49757 Q10798782 Q3282637 Q28389 Q1622272 Q901 Q170790 Q1028181 Q11063 Q593644 Q39631 Q2405480 Q131524 Q81096 Q205375 Q42973 Q11774891 Q10833314 Q13141064 Q19204627'.split(' '));
const YOUTH = /(sub-?\s?\d|\bU-?\d\d|juvenil|youth|reserv|\bB\b$|\bII\b$|academ|cantera|olímpic|olimpic|under|promesas|\bjunior(es)?\b(?! de)|amateur|primavera|castilla$|atl[eè]tic$|"[A-C]"|\bjong\b|\bsub\b)/i;
const FIX = {
  'Fútbol Club Barcelona': 'Barcelona', 'Real Madrid Club de Fútbol': 'Real Madrid', 'Manchester United Football Club': 'Manchester United',
  'Manchester City Football Club': 'Manchester City', 'Liverpool Fútbol Club': 'Liverpool', 'Arsenal Fútbol Club': 'Arsenal', 'Chelsea Football Club': 'Chelsea',
  'A.C. Milan': 'Milan', 'Inter de Milán': 'Inter', 'F. C. Bayern Múnich': 'Bayern Múnich', 'Paris Saint-Germain FC': 'PSG', 'Club Atlético River Plate': 'River Plate',
  'Club Atlético Boca Juniors': 'Boca Juniors', 'Sport Lisboa e Benfica': 'Benfica', 'Clube de Regatas do Flamengo': 'Flamengo', 'Tottenham Hotspur Football Club': 'Tottenham',
  'Valencia Club de Fútbol': 'Valencia', 'Sevilla Fútbol Club': 'Sevilla', 'Real Club Deportivo Espanyol de Barcelona': 'Espanyol', 'Everton F.C.': 'Everton',
  'A.S. Roma': 'Roma', 'ACF Fiorentina': 'Fiorentina', 'Juventus Football Club': 'Juventus', 'Ajax de Ámsterdam': 'Ajax', 'A.S. Monaco F.C.': 'Mónaco',
  'Club Alianza Lima': 'Alianza Lima', 'Club Universitario de Deportes': 'Universitario', 'Club Sporting Cristal': 'Sporting Cristal', 'Società Sportiva Calcio Napoli': 'Napoli',
  'Società Sportiva Lazio': 'Lazio', 'Futebol Clube do Porto': 'Porto', 'Sporting Clube de Portugal': 'Sporting de Lisboa', 'Club de Fútbol América': 'América',
  'Genoa Cricket & Football Club': 'Genoa', 'São Paulo Futebol Clube': 'São Paulo', 'Santos Futebol Clube': 'Santos', 'Sport Club Corinthians Paulista': 'Corinthians',
  'Sociedade Esportiva Palmeiras': 'Palmeiras', 'Galatasaray Spor Kulübü': 'Galatasaray', 'Fenerbahçe Spor Kulübü': 'Fenerbahçe', 'Beşiktaş Jimnastik Kulübü': 'Beşiktaş',
  'Real Sociedad de Fútbol': 'Real Sociedad', 'Feyenoord Rotterdam': 'Feyenoord', 'Lille Olympique Sporting Club': 'Lille', 'Leeds United Association': 'Leeds United',
  'Bayer 04 Leverkusen': 'Bayer Leverkusen', 'Real Betis Balompié': 'Betis', 'Atalanta Bergamasca': 'Atalanta', 'Unione Calcio Sampdoria': 'Sampdoria', 'Parma Calcio': 'Parma',
  'Royal Sporting Club Anderlecht': 'Anderlecht', 'Swansea City Association': 'Swansea City', 'Real Club Deportivo de A Coruña': 'Deportivo La Coruña',
  'Real Club Deportivo Mallorca': 'Mallorca', 'Sociedad Deportiva Eibar': 'Eibar', 'Sport Club Internacional': 'Internacional', 'Clube Atlético Mineiro': 'Atlético Mineiro',
  'Botafogo de Futebol e Regatas': 'Botafogo', 'GNK Dinamo Zagreb': 'Dinamo Zagreb', 'PFC CSKA Moscú': 'CSKA Moscú', 'Al-Sadd Sports Club': 'Al-Sadd', 'Hamburgo S.V': 'Hamburgo',
  'Newell’s Old Boys': "Newell's Old Boys", 'Liga Deportiva Universitaria de Quito': 'LDU Quito', 'Universidad César Vallejo': 'César Vallejo', 'Calcio Como': 'Como',
};
function cleanClub(s) {
  s = s.trim();
  if (FIX[s]) return FIX[s];
  s = s.replace(/^(Fútbol Club|Football Club|Futebol Clube|Club de Fútbol|Club Atlético|Club Deportivo|Club|Associazione Calcio|Società Sportiva|Unione Sportiva|A\.?C\.?F?|S\.?S\.?C?\.?|U\.?S\.?|F\.? ?C\.?|C\.?D\.?|R\.?C\.?D\.?|S\.?C\.?|CA|SE|SC|CR|EC|AS|SV|VfB|VfL|TSG|SG|1\.)\s+/, '');
  s = s.replace(/\s+(Football Club|Fútbol Club|Futebol Clube|Club de Fútbol|F\.? ?C\.?|C\.?F\.?|A\.?F\.?C\.?|S\.?C\.?|S\.?A\.?D\.?|Calcio|FK|SK|AC|CF|SAD|1893|1899|1900|1904|1907|1909|1913)$/, '');
  return s.replace(/^[ .]+|[ .]+$/g, '');
}
function natFrom(lab) {
  const m = lab.match(/^[Ss]elecci[oó]n (de fútbol |nacional de fútbol )?(masculina )?(de |del )?(.+)$/);
  if (!m || YOUTH.test(lab) || /sub/i.test(lab)) return null;
  const c = m[4].trim().replace(/^(los|las|la|el) /, '');
  return c[0].toUpperCase() + c.slice(1);
}
const POS = { guardameta: 'POR', portero: 'POR', defensa: 'DEF', 'defensor central': 'DEF', lateral: 'DEF', 'líbero': 'DEF', carrilero: 'DEF', 'lateral derecho': 'DEF',
  'lateral izquierdo': 'DEF', 'ala trasera': 'DEF', centerhalf: 'DEF', centrocampista: 'MED', 'mediocampista defensivo': 'MED', 'attacking midfielder': 'MED',
  'mediocentro organizador': 'MED', 'media punta': 'MED', volante: 'MED', creador: 'MED', 'Mediocampista izquierdo': 'MED', interior: 'MED', pivote: 'MED',
  delantero: 'DEL', 'extremo izquierdo': 'DEL', extremo: 'DEL', 'delantero centro': 'DEL', 'extremo derecho': 'DEL', atacante: 'DEL', 'segundo delantero': 'DEL', alero: 'DEL' };
const ORDER = { POR: 0, DEF: 1, MED: 2, DEL: 3 };
const KEEP_AW = new Set(['Balón de Oro', 'FIFA Balón de Oro', 'Bota de Oro', 'Premio Golden Boy', 'Premio The Best FIFA al mejor jugador', 'Premio Puskás', 'Trofeo Kopa', 'Jugador Mundial de la FIFA', 'Balón de oro de la Copa del mundo', 'Trofeo Yashin']);
const ELITE = new Set(['Barcelona','Real Madrid','Chelsea','Inter','Milan','Manchester United','Juventus','Bayern Múnich','Arsenal','Liverpool','Manchester City','Roma','PSG','Tottenham','Mónaco','Atlético de Madrid','Ajax','Olympique de Marsella','Borussia Dortmund','Everton','Sevilla','Fiorentina','West Ham United','Napoli','Aston Villa','Benfica','Valencia','Lazio','Oporto','Bayer Leverkusen','Lille','PSV Eindhoven','Schalke 04','Olympique de Lyon','Boca Juniors','Flamengo','River Plate','Sporting de Lisboa','Corinthians','Newcastle United','Leicester City','São Paulo','Palmeiras','Santos','Villarreal','Real Sociedad','Feyenoord','Atalanta','Athletic Club','Betis','Alianza Lima','Universitario','Sporting Cristal','Nottingham Forest','Leeds United','Brighton & Hove Albion','RB Leipzig','Eintracht Frankfurt','Stuttgart','Wolfsburgo','Southampton','Sampdoria','Parma','Udinese','Torino','Genoa','Werder Bremen','Hamburgo','Borussia Mönchengladbach','Deportivo La Coruña','Espanyol','Real Zaragoza','Málaga','Girondins de Burdeos','Stade Rennais','OGC Niza','Racing Club','Independiente','San Lorenzo','Estudiantes de La Plata','Peñarol','Nacional','Colo-Colo','Grêmio','Internacional','Fluminense','Atlético Mineiro','Botafogo','Cruzeiro','América']);
const POWER = new Set(['Argentina','Brasil','Uruguay','Perú','Colombia','Chile','Ecuador','Paraguay','España','Italia','Alemania','Francia','Inglaterra','Portugal','Países Bajos','Bélgica','Croacia','México','Estados Unidos']);
const PERU = /(Alianza Lima|Universitario|Sporting Cristal|Melgar|Cienciano|Sport Boys|Juan Aurich|Deportivo Municipal|Universidad San Martín|Cusco|Sport Huancayo|ADT|Binacional|Ayacucho|Atlético Grau|Mannucci|César Vallejo|Unión Comercio|Real Garcilaso|Alianza Atlético|León de Huánuco|Cantolao|Los Chankas|Comerciantes Unidos|UTC|Deportivo Garcilaso)/i;

function build() {
  const NOW = new Date().getFullYear();
  const tmp = [], clubSl = new Map();
  for (const [q, b] of base) {
    if (b.g && b.g !== 'Q6581097') continue;
    const ts = teams.get(q) ?? [];
    const clubs = ts.filter((t) => !t.nt && !YOUTH.test(t.lab) && !/^Q\d+$/.test(t.lab));
    if ((occ.get(q) ?? []).some((o) => NONFOOT.has(o)) && clubs.length < 4) continue;
    if (!clubs.length && !ts.some((t) => t.nt)) continue;
    let name = labels.get(q) || b.name;
    if (/^Q\d+$/.test(name)) continue;
    name = name.replace(/\s*\(.*?\)$/, '');
    const nts = ts.filter((t) => t.nt && natFrom(t.lab)).sort((x, y) => (y.m ?? 0) - (x.m ?? 0));
    const nat = nts.length ? natFrom(nts[0].lab) : b.nat.size ? [...b.nat][0].replace(/^(los|las|la|el) /, '') : '';
    const pos = [...new Set([...b.pos].map((p) => POS[p]).filter(Boolean))].sort((x, y) => ORDER[x] - ORDER[y]);
    clubs.sort((x, y) => (x.s ?? 9999) - (y.s ?? 9999) || (x.e ?? 9999) - (y.e ?? 9999));
    const seen = [];
    for (const t of clubs) { const c = cleanClub(t.lab); if (c && !seen.includes(c)) seen.push(c); }
    const born = b.born && /^-?\d+$/.test(b.born) ? +b.born : 0;
    const open = clubs.filter((t) => t.e === null && (t.s ?? 0) >= NOW - 10);
    const ret = !!b.died || !open.length || (born && born < NOW - 42);
    const club = !ret && open.length ? cleanClub(open.reduce((a, c) => ((c.s ?? 0) > (a.s ?? 0) ? c : a)).lab) : '';
    const aw = [...new Set(awards.get(q) ?? [])].filter((a) => KEEP_AW.has(a)).sort();
    tmp.push({ id: q, n: name, sl: b.sl, nat, pos: pos[0] ?? '', b: born, club, clubs: seen.slice(0, 14), ret, aw });
    for (const c of seen) { if (!clubSl.has(c)) clubSl.set(c, []); clubSl.get(c).push(b.sl); }
  }
  const big = new Set([...clubSl].filter(([, v]) => v.filter((x) => x >= 45).length >= 6).map(([k]) => k));
  const out = [];
  for (const r of tmp) {
    const by = r.b || 1980;
    const [t1, t2] = by < 1960 ? [66, 42] : by < 1975 ? [58, 38] : by < 1988 ? [55, 35] : by < 1996 ? [45, 28] : [38, 24];
    let t = r.sl >= t1 ? 1 : r.sl >= t2 ? 2 : 3;
    if (!POWER.has(r.nat) && !r.clubs.some((c) => ELITE.has(c))) t++;
    const rel = r.clubs.some((c) => big.has(c)) || r.nat === 'Perú' || r.clubs.some((c) => PERU.test(c));
    if (!rel) t++;
    if (r.nat === 'Perú' && t > 1) t--; // la web la juegan sobre todo en Perú
    if (t > 3) continue;
    const o = { id: r.id, n: r.n, t, nat: r.nat, pos: r.pos, b: r.b, club: r.club, clubs: r.clubs, ret: r.ret };
    if (r.aw.length) o.aw = r.aw;
    out.push(o);
  }
  return out;
}

const keep = process.argv.includes('--if-missing') && existsSync(OUT);
if (keep) {
  console.log('players.json ya existe, no se descarga de nuevo');
} else {
  try {
    await loadBase();
    await loadDetails();
    const out = build();
    if (out.length < 3000) throw new Error('Muy pocos jugadores: ' + out.length);
    mkdirSync('public/data', { recursive: true });
    writeFileSync(OUT, JSON.stringify(out));
    console.log('jugadores guardados:', out.length, [1, 2, 3].map((t) => out.filter((p) => p.t === t).length).join(' / '));
  } catch (e) {
    console.error('No se pudo armar la lista de jugadores:', e.message);
    process.exit(1);
  }
}

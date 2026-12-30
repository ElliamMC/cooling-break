import { store } from '../net/store';
import { useState } from 'preact/hooks';
import { GROUPS } from '../core/types';
import { GAMES, SOON } from '../games';
import { Brand, Cancha } from './Logo';
import { getMe, newCode, setMe } from '../net/room';

const GROUP_COLOR: Record<string, string> = {
  engano: 'var(--rojo)', adivinar: 'var(--azul)', rapidez: 'var(--amarillo)', preguntas: '#7fc29b',
  dibujo: '#e39bd0', equipo: '#f29a4c', formatos: 'var(--tiza)',
};
const TRAZOS = [
  'M2 20 C 14 4, 30 4, 40 14 L 52 6 M 52 6 L 44 4 M 52 6 L 50 14',
  'M2 8 C 18 24, 34 24, 46 10 M 46 10 L 38 9 M 46 10 L 45 18',
  'M2 14 L 20 14 C 30 14, 34 4, 50 6 M 50 6 L 43 2 M 50 6 L 45 12',
];

export function Home() {
  const [pick, setPick] = useState<string | null>(null);
  const [join, setJoin] = useState(false);
  const game = GAMES.find((g) => g.id === pick) ?? null;

  return (
    <div class="entra">
      <header class="top wrap"><Brand /><a class="btn tiza chico" href="#/unirse" onClick={(e) => { e.preventDefault(); setJoin(true); }}>Tengo un código</a></header>
      <section class="hero wrap">
        <div class="hero-grid">
          <div>
            <h1><span class="l1" style={{ display: 'block' }}>Cooling</span><span class="l2">Break</span></h1>
            <p class="lede">Los juegos futboleros de la mesa, para jugar con tus amigos. En un solo celular o cada uno en el suyo.</p>
            <div class="btn-row">
              <a class="btn" href="#/online">Crear sala online</a>
              <a class="btn tiza" href="#/local">Jugar en un celular</a>
            </div>
          </div>
          <Cancha />
        </div>
      </section>

      <main class="wrap">
        {GROUPS.map((gr) => {
          const ready = GAMES.filter((g) => g.group === gr.id);
          const soon = SOON.filter((g) => g.group === gr.id);
          return (
            <section class="grupo" style={{ ['--c' as any]: GROUP_COLOR[gr.id] }}>
              <div class="grupo-head">
                <h2>{gr.name}<svg class="subraya" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 40 3, 80 11, 120 6 S 180 4, 198 7" /></svg></h2>
                <p>{gr.blurb}</p>
              </div>
              {ready.length > 0 && <div class="jugadas">
                {ready.map((g, i) => (
                  <button type="button" class={'jugada' + (i === 0 ? ' estrella' : '')} style={{ ['--tilt' as any]: `${((i * 37) % 7 - 3) * 0.25}deg` }} onClick={() => setPick(g.id)}>
                    <span class="iman" />
                    <span class="gente">{g.min}-{g.max}</span>
                    <h3>{g.name}</h3>
                    <p>{i === 0 ? g.rules[0] + ' ' + (g.rules[1] ?? '') : g.short}</p>
                    <svg class="trazo" viewBox="0 0 54 26" aria-hidden="true"><path d={TRAZOS[i % TRAZOS.length]} /></svg>
                  </button>
                ))}
              </div>}
              {soon.length > 0 && (
                <p class="proxima">{ready.length ? 'Llegan en la próxima tanda: ' : 'Llegan pronto: '}{soon.map((g) => g.name).join(', ')}.</p>
              )}
            </section>
          );
        })}
      </main>

      <footer class="pie wrap">
        <p>Cooling Break es un homenaje de hinchas a los juegos de mesa futboleros de los streams. Datos de jugadores: Wikidata. Los precios de las subastas son estimados, no valores reales.</p>
      </footer>

      {game && (
        <div class="modal-back" onClick={(e) => { if (e.target === e.currentTarget) setPick(null); }}>
          <div class="modal panel stack" role="dialog" aria-label={game.name}>
            <h2>{game.name}</h2>
            <ol style={{ paddingLeft: '20px', margin: 0 }}>{game.rules.map((r) => <li style={{ marginBottom: '6px' }}>{r}</li>)}</ol>
            <p class="small muted">De {game.min} a {game.max} jugadores.</p>
            <div class="btn-row">
              <a class="btn" href={`#/online?juego=${game.id}`}>Sala online</a>
              <a class="btn tiza" href={`#/local?juego=${game.id}`}>En un celular</a>
            </div>
            <button class="btn tiza chico" onClick={() => setPick(null)}>Cerrar</button>
          </div>
        </div>
      )}
      {join && <JoinModal onClose={() => setJoin(false)} />}
    </div>
  );
}

export function JoinModal({ onClose }: { onClose: () => void }) {
  const [code, setCode] = useState('');
  return (
    <div class="modal-back" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form class="modal panel stack" onSubmit={(e) => { e.preventDefault(); if (code.length === 4) location.hash = `#/sala/${code}`; }}>
        <h2>Entrar a una sala</h2>
        <input class="in code" maxLength={4} value={code} placeholder="ABCD" autoFocus onInput={(e) => setCode((e.target as HTMLInputElement).value.toUpperCase().replace(/[^A-Z]/g, ''))} />
        <button class="btn ancho" disabled={code.length !== 4}>Entrar</button>
        <button type="button" class="btn tiza chico" onClick={onClose}>Cancelar</button>
      </form>
    </div>
  );
}

/** Pide el nombre (una vez) y crea una sala nueva. */
export function CreateRoom({ game }: { game: string | null }) {
  const [name, setName] = useState(getMe()?.name ?? '');
  return (
    <div class="narrow screen">
      <form class="stack" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return;
        setMe(name);
        const code = newCode();
        try { store.setItem('cb:hostof:' + code, '1'); } catch { /* ok */ }
        location.hash = `#/sala/${code}${game ? `?juego=${game}` : ''}`;
      }}>
        <h2 class="phase-title">Sala online</h2>
        <p class="muted">Tú creas la sala y los demás entran con el código desde su celular. Hablen por la llamada que usen.</p>
        <div class="field"><label>Tu nombre</label><input class="in" value={name} maxLength={18} autoFocus onInput={(e) => setName((e.target as HTMLInputElement).value)} /></div>
        <button class="btn ancho" disabled={!name.trim()}>Crear sala</button>
      </form>
    </div>
  );
}

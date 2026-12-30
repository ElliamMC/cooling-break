import { useEffect, useMemo, useState } from 'preact/hooks';
import type { GameDef, Opts, PID, Seat } from '../core/types';
import { gameById, GAMES } from '../games';
import { addScores, ensureDb, makeCtx } from '../core/engine';
import { GamePicker, OptionsForm, Rules, defaultOpts } from './Setup';
import { Points, nameOf } from './kit';

const KEY = 'cb:local';

interface Saved { seats: Seat[]; table: Record<PID, number>; game: string | null; opts: Opts; state: any }

function load(): Saved | null {
  try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { return null; }
}

export function Local({ initialGame }: { initialGame: string | null }) {
  const saved = useMemo(load, []);
  const [seats, setSeats] = useState<Seat[]>(saved?.seats ?? []);
  const [table, setTable] = useState<Record<PID, number>>(saved?.table ?? {});
  const [gameId, setGameId] = useState<string | null>(initialGame ?? saved?.game ?? null);
  const game = gameById(gameId);
  const [opts, setOpts] = useState<Opts>(saved?.opts && saved.game === gameId ? saved.opts : game ? defaultOpts(game) : {});
  const [state, setState] = useState<any>(saved?.state && saved.game === gameId ? saved.state : null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ seats, table, game: gameId, opts, state })); } catch { /* ok */ }
  }, [seats, table, gameId, opts, state]);

  const pickGame = (id: string) => { setGameId(id); const g = gameById(id)!; setOpts(defaultOpts(g)); };

  const addSeat = (e: Event) => {
    e.preventDefault();
    const n = name.trim();
    if (!n || seats.length >= 12) return;
    if (seats.some((s) => s.name.toLowerCase() === n.toLowerCase())) { setErr('Ya hay alguien con ese nombre.'); return; }
    setErr(null);
    setSeats([...seats, { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: n }]);
    setName('');
  };

  const start = async () => {
    if (!game) return;
    setLoading(true); setErr(null);
    try {
      await ensureDb(game);
      setState(game.setup(makeCtx(seats, 'local'), opts));
    } catch (e: any) {
      setErr(e?.message || 'No se pudo empezar.');
    } finally { setLoading(false); }
  };

  if (game && state) {
    return <LocalGame game={game} seats={seats} state={state} setState={setState} onExit={(pts) => {
      if (pts) setTable(addScores(table, pts));
      setState(null);
    }} />;
  }

  const enough = game ? seats.length >= game.min && seats.length <= game.max : false;
  return (
    <div class="narrow screen stack">
      <h2 class="phase-title">Un solo celular</h2>
      <p class="muted">El celular se pasa de mano en mano. Cuando sea secreto, la pantalla avisa a quién dárselo.</p>
      <div class="panel stack">
        <h3>Jugadores</h3>
        <form class="row" onSubmit={addSeat}>
          <input class="in grow" placeholder="Nombre" value={name} maxLength={18} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          <button class="btn chico" disabled={!name.trim()}>Agregar</button>
        </form>
        {err && <p class="small" style={{ color: 'var(--rojo)' }}>{err}</p>}
        <div class="orden">
          {seats.map((s) => (
            <span class="paso">{s.name} <button type="button" aria-label={`Quitar a ${s.name}`} style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--tiza-suave)' }} onClick={() => setSeats(seats.filter((x) => x.id !== s.id))}>×</button></span>
          ))}
          {!seats.length && <span class="muted small">Agrega a todos los que juegan, en el orden en que están sentados.</span>}
        </div>
      </div>
      <div class="panel stack">
        <h3>Juego</h3>
        <GamePicker value={gameId} onPick={pickGame} />
      </div>
      {game && (
        <>
          <Rules game={game} />
          <div class="panel"><OptionsForm game={game} opts={opts} setOpts={setOpts} /></div>
          {!enough && <p class="muted small">{game.name} se juega de {game.min} a {game.max}. Ahora son {seats.length}.</p>}
          <button class="btn ancho" disabled={!enough || loading} onClick={start}>{loading ? 'Preparando…' : `Jugar ${game.name}`}</button>
        </>
      )}
      {Object.keys(table).length > 0 && (
        <>
          <Points seats={seats} points={Object.fromEntries(seats.map((s) => [s.id, table[s.id] ?? 0]))} title="Tabla de la noche" />
          <button class="btn tiza chico" onClick={() => setTable({})}>Reiniciar la tabla</button>
        </>
      )}
      {!game && <p class="muted small">Hay {GAMES.length} juegos listos. Los demás llegan en las próximas tandas.</p>}
    </div>
  );
}

function LocalGame({ game, seats, state, setState, onExit }: {
  game: GameDef; seats: Seat[]; state: any; setState: (s: any) => void; onExit: (pts: Record<PID, number> | null) => void;
}) {
  const ctx = useMemo(() => makeCtx(seats, 'local'), [seats]);
  const [holder, setHolder] = useState<PID | null>(null);
  useEffect(() => { ensureDb(game).catch(() => {}); }, [game]);
  const pending = game.pending(state);
  const next = pending[0] ?? null;

  // Si el que tiene el celular ya no debe hacer nada, vuelve la pantalla compartida / la puerta.
  useEffect(() => { if (holder && !pending.includes(holder)) setHolder(null); }, [state]);

  const act = (by: PID | 'host') => (a: any) => setState(game.reduce(state, a, by, ctx));
  const over = game.over(state);

  let body;
  if (next && holder !== next) {
    body = (
      <div class="gate">
        <p class="muted">Pásale el celular a</p>
        <div class="quien">{nameOf(seats, next)}</div>
        <p class="muted small">Que nadie más mire la pantalla.</p>
        <button class="btn" onClick={() => setHolder(next)}>Soy {nameOf(seats, next)}</button>
      </div>
    );
  } else {
    const me = holder && pending.includes(holder) ? holder : null;
    const UI = game.UI;
    body = <UI view={game.view(state, me)} me={me} seats={seats} mode="local" act={me ? act(me) : () => {}} hostAct={act('host')} isHost />;
  }

  return (
    <div class="narrow screen">
      {body}
      <div class="row between" style={{ marginTop: '26px' }}>
        {over ? (
          <button class="btn ancho" onClick={() => onExit(game.scores(state))}>Sumar a la tabla y volver</button>
        ) : (
          <button class="btn tiza chico" onClick={() => { if (confirm('¿Salir de la partida? Se pierde lo jugado.')) onExit(null); }}>Salir de la partida</button>
        )}
      </div>
    </div>
  );
}

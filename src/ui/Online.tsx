import { store } from '../net/store';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Opts, PID, Seat } from '../core/types';
import { gameById } from '../games';
import { addScores, ensureDb, makeCtx } from '../core/engine';
import { Room, getMe, setMe, loadHost, saveHost, type Lobby, type Me, type Peer } from '../net/room';
import { GamePicker, OptionsForm, Rules, defaultOpts } from './Setup';
import { Points, SeatPick, Toast } from './kit';

export function OnlineRoom({ code, initialGame }: { code: string; initialGame: string | null }) {
  const [me, setMeState] = useState<Me | null>(getMe());
  const [name, setName] = useState(me?.name ?? '');
  if (!me?.name) {
    return (
      <div class="narrow screen">
        <form class="stack" onSubmit={(e) => { e.preventDefault(); if (name.trim()) setMeState(setMe(name)); }}>
          <p class="kicker">Sala {code}</p>
          <h2 class="phase-title">¿Cómo te llamas?</h2>
          <div class="field"><label>Tu nombre</label><input class="in" value={name} maxLength={18} autoFocus onInput={(e) => setName((e.target as HTMLInputElement).value)} /></div>
          <button class="btn ancho" disabled={!name.trim()}>Entrar</button>
        </form>
      </div>
    );
  }
  const isHost = (() => { try { return !!store.getItem('cb:hostof:' + code); } catch { return false; } })();
  return isHost ? <HostRoom code={code} me={me} initialGame={initialGame} /> : <GuestRoom code={code} me={me} />;
}

function useRoom(code: string, me: Me, isHost: boolean) {
  const [room, setRoom] = useState<Room | null>(null);
  const [peers, setPeers] = useState<Peer[]>([]);
  const [status, setStatus] = useState<Room['status']>('connecting');
  useEffect(() => {
    let r: Room | null = null;
    let dead = false;
    Room.open(code, me, isHost).then((x) => {
      if (dead) { x.leave(); return; }
      r = x;
      x.onPeers(setPeers);
      x.onStatus(setStatus);
      setStatus(x.status);
      setRoom(x);
    });
    return () => { dead = true; r?.leave(); };
  }, [code, me.id]);
  return { room, peers, status };
}

function ShareBox({ code }: { code: string }) {
  const [t, setT] = useState<string | null>(null);
  const url = `${location.origin}/#/sala/${code}`;
  return (
    <div class="panel stack" style={{ textAlign: 'center' }}>
      <p class="muted small">Código de la sala</p>
      <div class="code-big">{code}</div>
      <div class="btn-row" style={{ justifyContent: 'center' }}>
        <button class="btn chico" onClick={async () => { try { await navigator.clipboard.writeText(url); setT('Enlace copiado'); } catch { setT(url); } setTimeout(() => setT(null), 2200); }}>Copiar enlace</button>
        <a class="btn tiza chico" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent('Entra a mi sala de Cooling Break: ' + url)}`}>Mandar por WhatsApp</a>
      </div>
      <Toast text={t} />
    </div>
  );
}

// ------------------------------------------------------------ anfitrión
function HostRoom({ code, me, initialGame }: { code: string; me: Me; initialGame: string | null }) {
  const { room, peers, status } = useRoom(code, me, true);
  const saved = useMemo(() => loadHost(code), [code]);
  const [order, setOrder] = useState<Seat[]>(saved?.lobby.seats ?? [{ id: me.id, name: me.name }]);
  const [gameId, setGameId] = useState<string | null>(saved?.lobby.game ?? initialGame);
  const game = gameById(gameId);
  const [opts, setOpts] = useState<Opts>(saved?.lobby.opts ?? (game ? defaultOpts(game) : {}));
  const [state, setState] = useState<any>(saved?.state ?? null);
  const [started, setStarted] = useState<boolean>(saved?.lobby.started ?? false);
  const [match, setMatch] = useState<number>(saved?.lobby.match ?? 0);
  const [table, setTable] = useState<Record<PID, number>>((saved as any)?.table ?? {});
  const [players, setPlayers] = useState<Seat[]>(saved?.lobby.started ? saved.lobby.seats : []);
  const [err, setErr] = useState<string | null>(null);
  const stRef = useRef(state);
  stRef.current = state;

  // Mantener la lista de la sala con quien está conectado (en el lobby).
  useEffect(() => {
    if (started) return;
    const online = new Map(peers.map((p) => [p.id, p]));
    online.set(me.id, { id: me.id, name: me.name, pub: {}, host: true });
    const kept = order.filter((s) => online.has(s.id)).map((s) => ({ id: s.id, name: online.get(s.id)!.name }));
    for (const p of peers) if (!kept.some((s) => s.id === p.id)) kept.push({ id: p.id, name: p.name });
    if (JSON.stringify(kept) !== JSON.stringify(order)) setOrder(kept);
  }, [peers, started]);

  const seats = started ? players : order;
  const ctx = useMemo(() => makeCtx(seats, 'online'), [seats]);
  useEffect(() => { if (game) ensureDb(game).catch(() => {}); }, [gameId]);

  const lobby: Lobby = { code, hostId: me.id, seats, game: gameId, opts, started, match };
  const lobbyRef = useRef(lobby);
  lobbyRef.current = lobby;
  const latest = useRef<{ viewFor: (p: PID) => any; reduce: (from: PID, a: any) => void }>(null as any);

  // Publicar lobby y vistas cuando algo cambia.
  useEffect(() => {
    if (!room) return;
    room.publishLobby(lobby);
    saveHost(code, { lobby, state, table } as any);
    if (started && game && state) for (const p of peers) room.sendView(p.id, match, viewFor(p.id));
  }, [room, state, started, gameId, JSON.stringify(opts), JSON.stringify(order), match, peers.length]);

  const viewFor = (pid: PID) => {
    if (!game || !stRef.current) return null;
    if (!players.some((s) => s.id === pid)) return { spectator: true, table };
    return { v: game.view(stRef.current, pid), over: game.over(stRef.current) };
  };

  latest.current = {
    viewFor,
    reduce: (from, a) => setState((s: any) => (s && game && players.some((p) => p.id === from) ? game.reduce(s, a, from, ctx) : s)),
  };
  useEffect(() => {
    if (!room) return;
    room.onAction((from, a) => latest.current.reduce(from, a));
    room.onSyncRequest((from) => {
      const l = lobbyRef.current;
      room.publishLobby(l);
      if (l.started) room.sendView(from, l.match, latest.current.viewFor(from));
    });
  }, [room]);

  const start = async () => {
    if (!game) return;
    setErr(null);
    try {
      await ensureDb(game);
      const s = game.setup(makeCtx(order, 'online'), opts);
      setPlayers(order);
      setState(s);
      setMatch(match + 1);
      setStarted(true);
    } catch (e: any) { setErr(e?.message || 'No se pudo empezar.'); }
  };
  const finish = (add: boolean) => {
    if (add && game && state) setTable(addScores(table, game.scores(state)));
    setStarted(false);
    setState(null);
  };

  const enough = game ? order.length >= game.min && order.length <= game.max : false;

  if (started && game && state) {
    const UI = game.UI;
    const hostAct = (a: any) => setState((s: any) => game.reduce(s, a, 'host', ctx));
    const act = (a: any) => setState((s: any) => game.reduce(s, a, me.id, ctx));
    const offline = players.filter((p) => p.id !== me.id && !peers.some((x) => x.id === p.id));
    return (
      <div class="narrow screen">
        {status !== 'live' && <div class="banner rojo">Se cortó la conexión. Reintentando…</div>}
        {offline.length > 0 && <div class="banner amarillo small">Desconectados: {offline.map((o) => o.name).join(', ')}. Pueden volver a entrar con el mismo enlace.</div>}
        <UI view={game.view(state, me.id)} me={me.id} seats={players} mode="online" act={act} hostAct={hostAct} isHost />
        <div style={{ marginTop: '26px' }}>
          {game.over(state)
            ? <button class="btn ancho" onClick={() => finish(true)}>Sumar a la tabla y volver a la sala</button>
            : <button class="btn tiza chico" onClick={() => { if (confirm('¿Terminar la partida para todos?')) finish(false); }}>Terminar partida</button>}
        </div>
      </div>
    );
  }

  return (
    <div class="narrow screen stack">
      <ShareBox code={code} />
      {status === 'lost' && <div class="banner rojo">No se pudo conectar. Revisa tu internet y recarga.</div>}
      <div class="panel stack">
        <h3>En la sala ({order.length})</h3>
        <SeatPick seats={order} />
        <p class="small muted">Se ordena por llegada. Ese es el orden de los turnos.</p>
      </div>
      <div class="panel stack">
        <h3>Juego</h3>
        <GamePicker value={gameId} onPick={(id) => { setGameId(id); setOpts(defaultOpts(gameById(id)!)); }} />
      </div>
      {game && (
        <>
          <Rules game={game} />
          <div class="panel"><OptionsForm game={game} opts={opts} setOpts={setOpts} /></div>
          {!enough && <p class="muted small">{game.name} se juega de {game.min} a {game.max}. Ahora hay {order.length} en la sala.</p>}
          {err && <p class="small" style={{ color: 'var(--rojo)' }}>{err}</p>}
          <button class="btn ancho" disabled={!enough || !room} onClick={start}>Empezar {game.name}</button>
        </>
      )}
      {Object.keys(table).length > 0 && <Points seats={order} points={Object.fromEntries(order.map((s) => [s.id, table[s.id] ?? 0]))} title="Tabla de la noche" />}
    </div>
  );
}

// ------------------------------------------------------------ invitado
function GuestRoom({ code, me }: { code: string; me: Me }) {
  const { room, peers, status } = useRoom(code, me, false);
  const [lobby, setLobby] = useState<Lobby | null>(null);
  const [data, setData] = useState<{ match: number; view: any } | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!room) return;
    room.onLobby(setLobby);
    room.onView(setData);
    const t = setTimeout(() => setMissing(true), 9000);
    const again = setInterval(() => room.requestSync(), 5000);
    return () => { clearTimeout(t); clearInterval(again); };
  }, [room]);
  useEffect(() => { if (lobby) setMissing(false); }, [lobby]);

  const hostOnline = lobby ? peers.some((p) => p.id === lobby.hostId) : false;
  const game = gameById(lobby?.game);

  if (!lobby) {
    return (
      <div class="narrow screen stack">
        <p class="kicker">Sala {code}</p>
        <h2 class="phase-title">{missing ? 'No encontramos la sala' : 'Entrando…'}</h2>
        {missing && <p class="muted">Revisa el código o pídele al anfitrión que tenga la sala abierta.</p>}
        {status === 'lost' && <div class="banner rojo">No se pudo conectar. Revisa tu internet.</div>}
      </div>
    );
  }

  const banner = !hostOnline && <div class="banner amarillo">El anfitrión se desconectó. Todo sigue cuando vuelva.</div>;

  if (lobby.started && game) {
    const cur = data && data.match === lobby.match ? data.view : null;
    if (!cur) return <div class="narrow screen">{banner}<p class="muted">Cargando la partida…</p></div>;
    if (cur.spectator) return <div class="narrow screen stack">{banner}<h2 class="phase-title">Estás mirando</h2><p class="muted">La partida ya empezó. Entras en la próxima.</p></div>;
    const UI = game.UI;
    return (
      <div class="narrow screen">
        {banner}
        <UI view={cur.v} me={me.id} seats={lobby.seats} mode="online" act={(a: any) => room?.sendAction(a)} hostAct={() => {}} isHost={false} />
        {cur.over && <p class="muted small" style={{ marginTop: '20px' }}>El anfitrión vuelve a la sala para el siguiente juego.</p>}
      </div>
    );
  }

  return (
    <div class="narrow screen stack">
      {banner}
      <p class="kicker">Sala {code}</p>
      <h2 class="phase-title">Ya estás dentro</h2>
      <div class="panel stack"><h3>En la sala ({lobby.seats.length})</h3><SeatPick seats={lobby.seats} /></div>
      {game ? (<><p>El anfitrión eligió <b>{game.name}</b>. Esperando a que empiece.</p><Rules game={game} /></>) : <p class="muted">El anfitrión está eligiendo el juego.</p>}
    </div>
  );
}

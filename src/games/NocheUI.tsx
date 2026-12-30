import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps, PID } from '../core/types';
import type { NAction, NView } from './noche';
import { subGame } from './noche';
import { Kicker, Points, SeatPick, Waiting, nameOf } from '../ui/kit';

const TITLE = { ruleta: 'Ruleta futbolera', castigo: 'Gana o castigo', gh: 'Gran Hermano futbolero', copa: 'Copa Cooling Break' };
const COPA_KEY = 'cb:copa';

interface Copa { players: Record<string, { pts: number; fechas: number; ganadas: number }>; applied: string[] }
function loadCopa(): Copa { try { return JSON.parse(localStorage.getItem(COPA_KEY) || '') as Copa; } catch { return { players: {}, applied: [] }; } }

/** Guarda la fecha en la tabla de la Copa (en este aparato). Puntos de liga: 3 al primero, 2 al segundo, 1 al tercero. */
function useCopa(v: NView, seats: GameUIProps['seats'], save: boolean) {
  const [copa, setCopa] = useState<Copa>(loadCopa);
  useEffect(() => {
    if (!save || v.phase !== 'end') return;
    const c = loadCopa();
    if (c.applied.includes(v.id)) { setCopa(c); return; }
    const order = [...v.ids].sort((a, b) => (v.table[b] ?? 0) - (v.table[a] ?? 0));
    order.forEach((id, i) => {
      const n = nameOf(seats, id);
      const row = c.players[n] ?? { pts: 0, fechas: 0, ganadas: 0 };
      c.players[n] = { pts: row.pts + Math.max(0, 3 - i), fechas: row.fechas + 1, ganadas: row.ganadas + (i === 0 ? 1 : 0) };
    });
    c.applied = [...c.applied, v.id].slice(-200);
    try { localStorage.setItem(COPA_KEY, JSON.stringify(c)); } catch { /* sin espacio */ }
    setCopa(c);
  }, [v.phase, v.id, save]);
  return copa;
}

function TwoPick({ seats, ids, onDone }: { seats: GameUIProps['seats']; ids: PID[]; onDone: (a: PID, b: PID) => void }) {
  const [a, setA] = useState<PID | null>(null);
  return (
    <div class="stack">
      <p>{a ? `Primera nominación: ${nameOf(seats, a)} (2 puntos). Ahora la segunda (1 punto):` : 'Primera nominación (2 puntos):'}</p>
      <SeatPick seats={seats} ids={ids.filter((x) => x !== a)} onPick={(id) => (a ? onDone(a, id) : setA(id))} />
      {a && <button class="btn tiza chico" onClick={() => setA(null)}>Cambiar la primera</button>}
    </div>
  );
}

export function NocheUI(props: GameUIProps<NView, NAction>) {
  const { view: v, me, seats, mode, act, hostAct, isHost } = props;
  const local = mode === 'local';
  const title = TITLE[v.variant];
  const copa = useCopa(v, seats, v.variant === 'copa' && isHost);
  const head = <Kicker>{title}{v.variant !== 'gh' ? `, juego ${Math.max(1, v.round)} de ${v.rounds}` : `, quedan ${v.alive.length}`}</Kicker>;
  const tabla = <Points seats={seats} points={v.variant === 'gh' ? Object.fromEntries(v.alive.map((i) => [i, v.table[i] ?? 0])) : v.table} title={v.variant === 'gh' ? 'Siguen en la casa' : 'Tabla de la noche'} />;

  if (v.phase === 'play' && v.subView) {
    const g = subGame(v.subId)!;
    const Sub = g.UI;
    const subSeats = seats.filter((s) => v.alive.includes(s.id));
    return (
      <div class="stack">
        {head}
        <div class="banner">Ahora: <b>{v.subName}</b></div>
        <Sub view={v.subView} me={me} seats={subSeats} mode={mode} act={(a: any) => act({ t: 'sub', a })} hostAct={(a: any) => hostAct({ t: 'sub', a })} isHost={isHost} />
        {isHost && (v.subOver
          ? <button class="btn ancho" onClick={() => hostAct({ t: 'finish' })}>Sumar y seguir con la noche</button>
          : <button class="btn tiza chico" onClick={() => { if (confirm('¿Cortar este juego? No suma puntos.')) hostAct({ t: 'finish' }); }}>Cortar este juego</button>)}
      </div>
    );
  }

  if (v.phase === 'spin') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{v.variant === 'ruleta' ? 'Gira la ruleta' : 'Siguiente juego'}</h2>
        <div class="ruleta">{v.wheel.map((w) => <span class="tajada">{w}</span>)}</div>
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'spin' })}>{v.variant === 'ruleta' ? 'Girar' : 'Sortear el juego'}</button> : <p class="muted small">El anfitrión gira.</p>}
        {v.round > 0 && tabla}
      </div>
    );
  }

  if (v.phase === 'after') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Terminó {v.subName}</h2>
        {v.castigo && (
          <div class="panel error">
            <p class="small muted">Castigo para {v.castigo.pids.map((p) => nameOf(seats, p)).join(' y ')}</p>
            <h3>{v.castigo.text}</h3>
          </div>
        )}
        {tabla}
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.round >= v.rounds ? 'Ver el final' : 'Siguiente juego'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }

  if (v.phase === 'nominate') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Nominaciones</h2>
        {me && v.alive.includes(me) && !v.myNom ? (
          <TwoPick seats={seats} ids={v.alive.filter((x) => x !== me)} onDone={(a, b) => act({ t: 'nominate', first: a, second: b })} />
        ) : <Waiting seats={seats} pending={v.pending} label="Falta que nominen" />}
        {tabla}
      </div>
    );
  }

  if (v.phase === 'placa' || v.phase === 'final') {
    const fin = v.phase === 'final';
    const options = fin ? v.alive : v.placa;
    const iVote = me && v.pending.includes(me);
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{fin ? 'La final' : `En placa: ${v.placa.map((p) => nameOf(seats, p)).join(' y ')}`}</h2>
        <p>{fin ? `Quedan ${options.map((p) => nameOf(seats, p)).join(' y ')}. ${v.out.length ? 'Los eliminados votan quién gana.' : 'Voten quién gana.'}` : 'Los que no están en placa votan a quién sacar de la casa.'}</p>
        {iVote && !v.myVote ? (
          <SeatPick seats={seats} ids={options.filter((x) => x !== me)} onPick={(id) => act({ t: 'vote', target: id })} />
        ) : <Waiting seats={seats} pending={v.pending} label="Falta que voten" />}
        {v.out.length > 0 && <p class="small muted">Eliminados: {v.out.map((p) => nameOf(seats, p)).join(', ')}</p>}
      </div>
    );
  }

  // Final
  const copaRows = Object.entries(copa.players).sort((a, b) => b[1].pts - a[1].pts);
  return (
    <div class="stack">
      <Kicker>{title}</Kicker>
      <h2 class="phase-title">{v.winner ? `Ganó ${nameOf(seats, v.winner)}` : 'Fin de la noche'}</h2>
      <Points seats={seats} points={v.table} title="Resultado final" />
      {v.variant === 'copa' && (
        <div class="panel">
          <h3 style={{ marginBottom: '6px' }}>Tabla de la Copa</h3>
          {isHost ? (
            <>
              <table class="tabla"><tbody>
                {copaRows.map(([n, r]) => <tr><td>{n}</td><td class="small">{r.fechas} fechas, {r.ganadas} ganadas</td><td class="pts">{r.pts}</td></tr>)}
              </tbody></table>
              <p class="small muted">Cada fecha: 3 puntos al primero, 2 al segundo, 1 al tercero. Se guarda en este aparato y se junta por nombre.</p>
              <button class="btn tiza chico" onClick={() => { if (confirm('¿Empezar una Copa nueva? Se borra la tabla.')) { localStorage.removeItem(COPA_KEY); location.reload(); } }}>Empezar Copa nueva</button>
            </>
          ) : <p class="muted small">La tabla de la Copa queda guardada en el celular del anfitrión.</p>}
        </div>
      )}
    </div>
  );
}

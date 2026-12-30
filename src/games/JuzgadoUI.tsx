import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { JAction, JView } from './juzgado';
import { Kicker, Points, SeatPick, Sobre, Waiting, nameOf } from '../ui/kit';

const POS: Record<string, string> = { POR: 'Arquero', DEF: 'Defensa', MED: 'Mediocampista', DEL: 'Delantero' };

export function JuzgadoUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<JView, JAction>) {
  const [obj, setObj] = useState('');
  const [sub, setSub] = useState('');
  const head = <Kicker>Juzgado futbolero, ronda {v.ronda} de {v.total}</Kicker>;

  if (v.phase === 'write') {
    if (me && v.myCard && !v.sent) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Tu jugador</h2>
          <Sobre que="Solo tú lo ves" texto={v.myCard.n} pista={[v.myCard.nat, POS[v.myCard.pos] ?? ''].filter(Boolean).join(', ')} startOpen={mode === 'local'} />
          <p>No sabes qué jugadores tienen los demás. Escribe dos frases comparando el tuyo con los de la mesa y juégatela.</p>
          <form class="stack" onSubmit={(e) => { e.preventDefault(); act({ t: 'claims', obj, sub }); setObj(''); setSub(''); }}>
            <div class="field">
              <label>Una frase objetiva (se puede comprobar)</label>
              <input class="in" value={obj} maxLength={140} placeholder="Mi jugador es el que más títulos tiene" onInput={(e) => setObj((e.target as HTMLInputElement).value)} />
            </div>
            <div class="field">
              <label>Una frase subjetiva (se debate)</label>
              <input class="in" value={sub} maxLength={140} placeholder="Mi jugador es el más lindo de la mesa" onInput={(e) => setSub((e.target as HTMLInputElement).value)} />
            </div>
            <button class="btn ancho" disabled={!obj.trim() || !sub.trim()}>Enviar mis frases</button>
          </form>
        </div>
      );
    }
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Escribiendo frases</h2>
        <Waiting seats={seats} pending={v.pending} label="Falta que escriban" />
      </div>
    );
  }

  const cards = v.cards!;
  const table = (
    <div class="seats">
      {seats.filter((s) => cards[s.id]).map((s) => (
        <div class="seat" style={{ cursor: 'default' }}>
          <span class="grow"><span class="small muted">{s.name}</span><br /><b>{cards[s.id].n}</b></span>
        </div>
      ))}
    </div>
  );

  if (v.phase === 'judge' && v.claim) {
    const c = v.claim;
    return (
      <div class="stack">
        {head}
        <p class="muted">Frase {v.idx + 1} de {v.nClaims}</p>
        <div class="panel">
          <p class="small muted">{nameOf(seats, c.by)} dijo ({c.kind}):</p>
          <h2 style={{ fontSize: '34px' }}>"{c.text}"</h2>
        </div>
        <p>Estos son los jugadores de la mesa:</p>
        {table}
        {mode === 'local' ? (
          <>
            <p>Debatan. ¿Qué jugador cumple mejor esa frase? Toca a su dueño.</p>
            <SeatPick seats={seats} onPick={(id) => hostAct({ t: 'decide', target: id })} />
          </>
        ) : v.myVote ? (
          <div class="banner">Votaste por el jugador de <b>{nameOf(seats, v.myVote)}</b>.</div>
        ) : (
          <>
            <p>¿Qué jugador cumple mejor esa frase? Vota por su dueño (puedes votarte).</p>
            <SeatPick seats={seats} onPick={(id) => act({ t: 'vote', target: id })} />
          </>
        )}
        {mode === 'online' && <Waiting seats={seats} pending={v.pending} label="Falta votar" />}
        {mode === 'online' && isHost && <details><summary class="small muted">Decidir yo (si alguien se desconectó)</summary><SeatPick seats={seats} onPick={(id) => hostAct({ t: 'decide', target: id })} /></details>}
      </div>
    );
  }

  if (v.phase === 'claimResult') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Punto para {nameOf(seats, v.lastWinner)}</h2>
        <p class="muted">Su jugador, {cards[v.lastWinner!]?.n}, es el que mejor cumple la frase.</p>
        <Points seats={seats} points={v.points} />
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }
  return <Points seats={seats} points={v.points} title="Resultado final" />;
}

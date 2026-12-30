import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { DAction, DView } from './deduccion';
import { Kicker, Orden, Points, Reloj, SeatPick, Sobre, Waiting, nameOf } from '../ui/kit';

export function DeduccionUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<DView, DAction>) {
  const malo = v.kind === 'infiltrado' ? 'infiltrado' : 'impostor';
  const malos = v.nBad > 1 ? (v.kind === 'infiltrado' ? 'infiltrados' : 'impostores') : malo;
  const amAlive = !!me && v.alive.includes(me);
  const [peekPick, setPeekPick] = useState(false);

  const head = (
    <Kicker>
      {v.kind === 'infiltrado' ? 'Infiltrado' : v.variant === 'detective' ? 'Impostor detective' : 'Impostor'}, partida {v.partida} de {v.total}
    </Kicker>
  );

  const myCard = v.myCard && (
    <Sobre
      que={v.myCard.kind === 'category' ? 'Tu categoría' : v.myCard.kind === 'impostor' ? 'Tu papel' : 'Tu jugador'}
      texto={v.myCard.text}
      pista={v.myCard.hint}
      malo={v.myCard.kind === 'impostor'}
      startOpen={mode === 'local'}
    />
  );

  if (v.phase === 'reveal' || (me && v.pending.includes(me) && v.phase !== 'vote')) {
    const mine = me && v.pending.includes(me);
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{mine ? 'Tu carta' : 'Repartiendo cartas'}</h2>
        {mine ? (
          <>
            {v.kind === 'infiltrado' && <p class="muted">Uno de ustedes tiene una categoría distinta y no lo sabe. ¿Serás tú?</p>}
            {myCard}
            <button class="btn ancho" onClick={() => act({ t: 'seen' })}>Ya la vi</button>
          </>
        ) : (
          <>
            {me && myCard}
            <Waiting seats={seats} pending={v.pending} label="Falta que miren su carta" />
          </>
        )}
      </div>
    );
  }

  if (v.phase === 'talk') {
    const how =
      v.kind === 'infiltrado'
        ? 'Por turnos, cada uno dice un jugador que cumpla su categoría. Sin repetir.'
        : v.variant === 'detective'
          ? 'Por turnos, cada uno le hace una pregunta de sí o no al siguiente. Se puede mentir, pero después hay que defenderse.'
          : 'Por turnos, cada uno dice una palabra relacionada con el jugador. Sin decir el nombre.';
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Vuelta {v.vuelta}</h2>
        {v.tie && <div class="banner amarillo">Empate en la votación. Nadie sale: otra vuelta.</div>}
        <p>{how}</p>
        <Orden seats={seats} order={v.order} />
        <p class="muted small">Hay {v.nBad} {malos} en la mesa.</p>
        <Reloj seconds={120} runKey={`${v.partida}-${v.vuelta}`} />
        {mode === 'online' && amAlive && myCard}
        {mode === 'local' && (
          peekPick ? (
            <div class="panel stack">
              <p>¿Quién quiere ver su carta otra vez?</p>
              <SeatPick seats={seats} ids={v.alive} onPick={(id) => { setPeekPick(false); hostAct({ t: 'peek', pid: id }); }} />
              <button class="btn tiza chico" onClick={() => setPeekPick(false)}>Cancelar</button>
            </div>
          ) : (
            <button class="btn tiza chico" onClick={() => setPeekPick(true)}>Alguien olvidó su carta</button>
          )
        )}
        {isHost && <button class="btn ancho" onClick={() => hostAct({ t: 'toVote' })}>Pasar a la votación</button>}
        {!isHost && <p class="muted small">El anfitrión pasa a la votación cuando terminen de hablar.</p>}
      </div>
    );
  }

  if (v.phase === 'vote') {
    if (mode === 'local') {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">¿A quién sacan?</h2>
          <p>Debatan y voten en voz alta. Marquen al más votado.</p>
          <SeatPick seats={seats} ids={v.alive} onPick={(id) => hostAct({ t: 'eliminate', target: id })} />
          <button class="btn tiza" onClick={() => hostAct({ t: 'eliminate', target: null })}>Empate: otra vuelta</button>
        </div>
      );
    }
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Votación</h2>
        {amAlive ? (
          v.myVote ? (
            <div class="banner">Votaste a <b>{nameOf(seats, v.myVote)}</b>.</div>
          ) : (
            <>
              <p>¿Quién es el {malo}? Toca a uno.</p>
              <SeatPick seats={seats} ids={v.alive.filter((x) => x !== me)} onPick={(id) => act({ t: 'vote', target: id })} />
            </>
          )
        ) : (
          <p class="muted">Ya saliste. Mira cómo votan los demás.</p>
        )}
        <Waiting seats={seats} pending={v.pending} label="Falta votar" />
        {isHost && v.voted.length > 0 && (
          <details>
            <summary class="muted small">¿Alguien se desconectó?</summary>
            <p class="small muted">Marca tú al más votado para seguir.</p>
            <SeatPick seats={seats} ids={v.alive} onPick={(id) => hostAct({ t: 'eliminate', target: id })} />
          </details>
        )}
      </div>
    );
  }

  if (v.phase === 'out' && v.lastOut) {
    return (
      <div class="stack" style={{ textAlign: 'center' }}>
        {head}
        <p class="muted">Sale {nameOf(seats, v.lastOut.pid)}...</p>
        <h2 class="phase-title" style={{ color: v.lastOut.wasBad ? 'var(--amarillo)' : 'var(--rojo)' }}>
          {v.lastOut.wasBad ? `¡Era el ${malo}!` : `No era el ${malo}`}
        </h2>
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'afterOut' })}>Seguir</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }

  if ((v.phase === 'result' || v.phase === 'end') && v.reveal) {
    const crewWon = v.winner === 'crew';
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{crewWon ? 'Ganó el grupo' : v.nBad > 1 ? `Ganaron los ${malos}` : `Ganó el ${malo}`}</h2>
        <div class="panel stack">
          <p>
            {v.nBad > 1 ? `Los ${malos} eran` : `El ${malo} era`}{' '}
            <b>{v.reveal.bad.map((b) => nameOf(seats, b)).join(' y ')}</b>.
          </p>
          <p>
            {v.kind === 'infiltrado' ? 'La categoría del grupo era ' : 'La carta era '}
            <b>{v.reveal.crewText}</b>
            {v.kind === 'infiltrado' && <> y la del infiltrado, <b>{v.reveal.badText}</b></>}.
          </p>
        </div>
        <Points seats={seats} points={v.points} />
        {v.phase === 'result' && (isHost ? (
          <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>
            {v.partida >= v.total ? 'Ver el resultado final' : `Siguiente partida (${v.partida + 1} de ${v.total})`}
          </button>
        ) : <p class="muted small">El anfitrión arranca la siguiente.</p>)}
      </div>
    );
  }
  return <Points seats={seats} points={v.points} title="Resultado final" />;
}

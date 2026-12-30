import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { LAction, LView } from './mentiroso';
import { Kicker, Points, Reloj, nameOf } from '../ui/kit';

export function MentirosoUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<LView, LAction>) {
  const local = mode === 'local';
  const [n, setN] = useState(1);
  if (v.phase === 'end' || !v.duel) return <Points seats={seats} points={v.points} title="Resultado final" />;
  const d = v.duel;
  const send = local ? hostAct : act;
  const head = <Kicker>Mentiroso, duelo {v.idx + 1} de {v.total}: {nameOf(seats, d.a)} contra {nameOf(seats, d.b)}</Kicker>;
  const cat = <div class="panel"><p class="small muted">Categoría</p><h3>{d.cat}</h3></div>;
  const min = (v.bid?.n ?? 0) + 1;
  const mine = local ? true : me === v.turn;

  if (v.phase === 'bid') {
    return (
      <div class="stack">
        {head}
        {cat}
        {v.bid ? <h2 class="phase-title">{nameOf(seats, v.bid.by)} dice que nombra {v.bid.n}</h2> : <h2 class="phase-title">Empieza {nameOf(seats, v.turn)}</h2>}
        {mine ? (
          <>
            <p>{local ? `${nameOf(seats, v.turn)}: ` : ''}{v.bid ? '¿Subes la apuesta o lo acusas?' : '¿Cuántos puedes nombrar?'}</p>
            <div class="row">
              <button class="btn tiza chico" onClick={() => setN(Math.max(min, n - 1))} aria-label="Menos">−</button>
              <span class="reloj">{Math.max(n, min)}</span>
              <button class="btn tiza chico" onClick={() => setN(Math.max(min, n) + 1)} aria-label="Más">+</button>
            </div>
            <div class="btn-row">
              <button class="btn" onClick={() => send({ t: 'bid', n: Math.max(n, min) })}>Yo nombro {Math.max(n, min)}</button>
              {v.bid && <button class="btn rojo" onClick={() => send({ t: 'liar' })}>¡Mentiroso!</button>}
            </div>
          </>
        ) : <p class="muted">Le toca a {nameOf(seats, v.turn)}.</p>}
      </div>
    );
  }

  if (v.phase === 'prove' && v.bid) {
    return (
      <div class="stack">
        {head}
        {cat}
        <h2 class="phase-title">{nameOf(seats, v.bid.by)} tiene que nombrar {v.bid.n}</h2>
        <Reloj seconds={v.seconds} runKey={v.idx} />
        <p class="muted">Que los diga en voz alta. Los demás cuentan y revisan que valgan.</p>
        {isHost ? (
          <div class="btn-row">
            <button class="btn" onClick={() => hostAct({ t: 'proved', ok: true })}>Los nombró</button>
            <button class="btn rojo" onClick={() => hostAct({ t: 'proved', ok: false })}>No llegó</button>
          </div>
        ) : <p class="small muted">El anfitrión marca el resultado.</p>}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <h2 class="phase-title">Gana {nameOf(seats, v.winner)}</h2>
      <p>+3 puntos.</p>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente duelo'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

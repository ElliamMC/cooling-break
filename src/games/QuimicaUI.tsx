import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { KAction, KView } from './quimica';
import { Kicker, Points, TextAnswer, nameOf } from '../ui/kit';

function Escala({ v, mark, guess }: { v: KView; mark?: number | null; guess?: number | null }) {
  return (
    <div class="escala">
      <div class="escala-barra">
        {mark != null && <span class="aguja objetivo" style={{ left: `${mark}%` }} title="Aguja" />}
        {guess != null && <span class="aguja intento" style={{ left: `${guess}%` }} title="Lo que marcó" />}
      </div>
      <div class="row between small"><span>{v.scale[0]} (0)</span><span>{v.scale[1]} (100)</span></div>
    </div>
  );
}

export function QuimicaUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<KView, KAction>) {
  const local = mode === 'local';
  const [n, setN] = useState(50);
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const giver = nameOf(seats, v.giver), guesser = nameOf(seats, v.guesser);
  const head = <Kicker>Química, turno {v.idx + 1} de {v.total}: {giver} y {guesser}</Kicker>;

  if (v.phase === 'clue') {
    if (me === v.giver) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Das la pista</h2>
          <Escala v={v} mark={v.target} />
          <p>La aguja está en <b>{v.target}</b>. Di un jugador que, para ti, esté ahí entre "{v.scale[0]}" y "{v.scale[1]}".</p>
          <TextAnswer label="Tu jugador" onSend={(t) => act({ t: 'clue', text: t })} />
        </div>
      );
    }
    return <div class="stack">{head}<h2 class="phase-title">{giver} está pensando la pista</h2><Escala v={v} /></div>;
  }

  if (v.phase === 'guess') {
    const mine = local || me === v.guesser;
    return (
      <div class="stack">
        {head}
        <div class="panel"><p class="small muted">Pista de {giver}</p><h3>{v.clue}</h3></div>
        <Escala v={v} guess={mine ? n : null} />
        {mine ? (
          <>
            <p>{guesser}: ¿dónde está {v.clue} entre "{v.scale[0]}" y "{v.scale[1]}"?</p>
            <input type="range" min={0} max={100} value={n} class="rango" onInput={(e) => setN(+(e.target as HTMLInputElement).value)} aria-label="Dónde crees que está" />
            <p class="hol-num" style={{ textAlign: 'center' }}>{n}</p>
            <button class="btn ancho" onClick={() => (local ? hostAct : act)({ t: 'guess', n })}>Marcar aquí</button>
          </>
        ) : <p class="muted">{guesser} está marcando.</p>}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <div class="panel"><p class="small muted">Pista</p><h3>{v.clue}</h3></div>
      <Escala v={v} mark={v.target} guess={v.guess} />
      <p>La aguja estaba en <b>{v.target}</b> y {guesser} marcó <b>{v.guess}</b>. +{v.gained} para cada uno.</p>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

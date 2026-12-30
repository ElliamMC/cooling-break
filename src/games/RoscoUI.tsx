import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { RAction, RView } from './rosco';
import { Kicker, Points, Reloj, nameOf } from '../ui/kit';

export function RoscoUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<RView, RAction>) {
  const local = mode === 'local';
  const [peek, setPeek] = useState(false);
  const who = nameOf(seats, v.who);
  const reader = nameOf(seats, v.reader);
  const head = <Kicker>Rosco de {who}, {v.idx + 1} de {v.total}</Kicker>;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const canMark = local || me === v.reader || isHost;
  const send = local || me !== v.reader ? hostAct : act;

  const ring = (
    <div class="rosco" aria-label="Letras del rosco">
      {v.letters.map((l, i) => <span class={'rl ' + l.st + (i === v.pos && v.phase === 'play' ? ' actual' : '')}>{l.L}</span>)}
    </div>
  );

  if (v.phase === 'done') {
    return (
      <div class="stack">
        {head}
        {ring}
        <h2 class="phase-title">{who}: {v.letters.filter((l) => l.st === 'ok').length} aciertos</h2>
        {v.missed.length > 0 && <div class="panel"><p class="small muted">Las que faltaron</p><p>{v.missed.join('. ')}</p></div>}
        <Points seats={seats} points={v.points} />
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente rosco'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      {ring}
      <Reloj seconds={v.seconds} runKey={v.idx} onEnd={() => canMark && send({ t: 'timeup' })} />
      <p class="muted">{local ? `Lee alguien que no sea ${who}.` : me === v.reader ? `Tú lees. ${who} responde en voz alta.` : me === v.who ? `${reader} te lee las definiciones.` : `${reader} lee, ${who} responde.`}</p>
      <div class="panel"><h3>{v.clue}</h3></div>
      {v.answer && (local ? (
        <button class="btn tiza chico" onClick={() => setPeek(!peek)}>{peek ? `Respuesta: ${v.answer}` : `Ver respuesta (que ${who} no mire)`}</button>
      ) : <p>Respuesta: <b>{v.answer}</b></p>)}
      {canMark && (
        <div class="btn-row">
          <button class="btn" onClick={() => { setPeek(false); send({ t: 'mark', r: 'ok' }); }}>Acertó</button>
          <button class="btn rojo" onClick={() => { setPeek(false); send({ t: 'mark', r: 'bad' }); }}>Falló</button>
          <button class="btn azul" onClick={() => { setPeek(false); send({ t: 'mark', r: 'pasa' }); }}>Pasapalabra</button>
        </div>
      )}
      <Points seats={seats} points={v.points} />
    </div>
  );
}

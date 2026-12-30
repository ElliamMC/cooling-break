import type { GameUIProps } from '../core/types';
import type { PAction, PView } from './pistas';
import { MAX_ERRORS } from './pistas';
import { Kicker, Points, SeatPick, TextAnswer, nameOf } from '../ui/kit';
import { useState } from 'preact/hooks';

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

function Clues({ v }: { v: PView }) {
  return (
    <ol class="pistas-lista">
      {v.clues.map((c, i) => <li class={i === v.clues.length - 1 && v.phase === 'play' ? 'nueva' : ''}>{c}</li>)}
    </ol>
  );
}

function Reveal({ v, seats, isHost, hostAct }: { v: PView; seats: GameUIProps['seats']; isHost: boolean; hostAct: (a: PAction) => void }) {
  return (
    <>
      <div class="panel">
        <p class="small muted">Era</p>
        <h2 style={{ fontSize: '44px' }}>{v.answer}</h2>
        <p>{v.winner ? `Lo sacó ${nameOf(seats, v.winner)}.` : 'Nadie lo sacó.'}</p>
      </div>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente jugador'}</button>
        : <p class="muted small">Esperando al anfitrión.</p>}
    </>
  );
}

export function PistasUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<PView, PAction>) {
  const local = mode === 'local';
  const [yo, setYo] = useState<string | null>(null);
  const isP = v.variant === 'pistas';
  const head = <Kicker>{isP ? '9 pistas' : 'Ahorcado'}, jugador {v.idx + 1} de {v.total}</Kicker>;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;

  if (isP) {
    if (v.phase === 'reveal') return <div class="stack">{head}<Clues v={v} /><Reveal v={v} seats={seats} isHost={isHost} hostAct={hostAct} /></div>;
    const tried = Object.keys(v.tried);
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">¿Quién es?</h2>
        <p class="muted">Pista {v.clues.length} de {v.nClues}. Si aciertas ahora: +{v.nextPts}. Si fallas: −1 y no puedes volver a intentar con este jugador.</p>
        <Clues v={v} />
        {local ? (
          <div class="panel">
            <p>El que lo sabe grita "¡yo!" y lo dice en voz alta. Toca quién fue:</p>
            <SeatPick seats={seats} value={yo} onPick={setYo} out={tried} />
            {yo && (
              <div class="btn-row" style={{ marginTop: '12px' }}>
                <button class="btn" onClick={() => { hostAct({ t: 'mark', pid: yo, ok: true }); setYo(null); }}>Acertó</button>
                <button class="btn tiza" onClick={() => { hostAct({ t: 'mark', pid: yo, ok: false }); setYo(null); }}>Falló</button>
              </div>
            )}
          </div>
        ) : me && !v.tried[me] ? (
          <TextAnswer key={v.idx} label="Tu respuesta (el primero que acierta gana)" onSend={(t) => act({ t: 'guess', text: t })} />
        ) : me ? <div class="banner rojo">Fallaste con "{v.tried[me]}". Espera al siguiente jugador.</div> : null}
        {tried.length > 0 && <p class="small muted">Ya fallaron: {tried.map((p) => nameOf(seats, p)).join(', ')}</p>}
        {isHost && (
          <div class="btn-row">
            <button class="btn azul" onClick={() => hostAct({ t: 'clue' })}>{v.clues.length >= v.nClues ? 'Nadie lo sabe, destapar' : 'Siguiente pista'}</button>
            <button class="btn tiza chico" onClick={() => hostAct({ t: 'giveup' })}>Rendirse</button>
          </div>
        )}
        <Points seats={seats} points={v.points} />
      </div>
    );
  }

  // Ahorcado
  const turnName = nameOf(seats, v.turn);
  const mine = local || me === v.turn;
  const send = local ? hostAct : act;
  return (
    <div class="stack">
      {head}
      <div class="ahorcado" aria-label="Nombre escondido">
        {(v.answer ?? v.masked).split(' ').map((w) => <span class="palabra">{[...w].map((c) => <span class="letra">{c === '_' ? '' : c}</span>)}</span>)}
      </div>
      <p class="muted">Errores: {v.errors} de {MAX_ERRORS}. Cada error da una pista nueva y pasa el turno.</p>
      <Clues v={v} />
      {v.phase === 'reveal' ? <Reveal v={v} seats={seats} isHost={isHost} hostAct={hostAct} /> : (
        <>
          <h2 class="phase-title" style={{ fontSize: '40px' }}>{local || me !== v.turn ? `Turno de ${turnName}` : 'Tu turno'}</h2>
          {mine ? (
            <>
              <p>Pide una letra. Si está, sigues. Si sabes quién es, arriésgalo.</p>
              <div class="teclado">
                {ABC.map((c) => {
                  const k = c.toLowerCase();
                  const used = v.letters.includes(k);
                  return <button class="tecla" disabled={used} onClick={() => send({ t: 'letter', ch: k })}>{c}</button>;
                })}
              </div>
              <TextAnswer key={v.idx + '-' + v.errors} label="Arriesgar el nombre" onSend={(t) => send({ t: 'guess', text: t })} />
            </>
          ) : <p class="muted">{turnName} está pidiendo letras.</p>}
          {v.log.length > 0 && <p class="small muted">{v.log.map((l) => { const [p, t] = l.split('|'); return `${nameOf(seats, p)}: ${t}`; }).join('. ')}</p>}
          {isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'giveup' })}>Rendirse y destapar</button>}
          <Points seats={seats} points={v.points} />
        </>
      )}
    </div>
  );
}

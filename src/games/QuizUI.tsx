import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { QAction, QView } from './quiz';
import { VALUES } from './quiz';
import { Kicker, Points, SeatPick, nameOf, withNames } from '../ui/kit';

function Answer({ v, local, seats }: { v: QView; local: boolean; seats: GameUIProps['seats'] }) {
  const [show, setShow] = useState(false);
  if (!v.answer) return null;
  if (local && v.phase === 'answer')
    return <button class="btn tiza chico" onClick={() => setShow(!show)}>{show ? `Respuesta: ${v.answer}` : `Ver respuesta (que ${nameOf(seats, v.answerer)} no mire)`}</button>;
  return <p>Respuesta: <b>{v.answer}</b></p>;
}

export function QuizUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<QView, QAction>) {
  const local = mode === 'local';
  const [robo, setRobo] = useState(false);
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const isR = v.variant === 'relampago';
  const head = <Kicker>{isR ? `Preguntas relámpago, ${v.idx + 1} de ${v.total}` : `Club de la pelea, tablero ${v.boardN + 1} de ${v.boardsTotal}`}</Kicker>;
  const canJudge = local || isHost || (me !== null && me !== v.answerer);
  const judge = (ok: boolean) => (local || isHost ? hostAct : act)({ t: 'judge', ok });
  const logLine = v.log && (() => { const [p, t] = v.log!.split('|'); return <div class="banner">{nameOf(seats, p)} {withNames(seats, t)}</div>; })();

  // Club de la pelea: elegir casilla
  if (!isR && v.phase === 'pick') {
    const who = v.chooser!;
    const mine = local || me === who;
    const send = local ? hostAct : act;
    const j = v.jokers[who];
    return (
      <div class="stack">
        {head}
        {logLine}
        <h2 class="phase-title" style={{ fontSize: '40px' }}>{!local && me === who ? 'Eliges tú' : `Elige ${nameOf(seats, who)}`}{v.mult > 1 ? ` (x${v.mult})` : ''}</h2>
        <div class="jeopardy">
          {v.board.map((c) => <span class="jcat">{c.cat}</span>)}
          {VALUES.map((val, r) => v.board.map((c, ci) => (
            <button class="jcell" disabled={!mine || c.used[r]} onClick={() => send({ t: 'pick', c: ci, r })}>{c.used[r] ? '' : val}</button>
          )))}
        </div>
        {mine && (
          <div class="panel">
            <p class="small muted">Comodines de {nameOf(seats, who)} (uno de cada uno)</p>
            <div class="btn-row">
              <button class="btn tiza chico" disabled={!j.x2 || v.mult > 1} onClick={() => send({ t: 'joker', kind: 'x2' })}>x2</button>
              <button class="btn tiza chico" disabled={!j.x3 || v.mult > 1} onClick={() => send({ t: 'joker', kind: 'x3' })}>x3</button>
              <button class="btn tiza chico" disabled={!j.robo} onClick={() => setRobo(!robo)}>Restar 500 a un rival</button>
            </div>
            {robo && j.robo && <SeatPick seats={seats} ids={v.ids.filter((x) => x !== who)} onPick={(id) => { send({ t: 'robo', target: id }); setRobo(false); }} />}
          </div>
        )}
        <Points seats={seats} points={v.points} />
      </div>
    );
  }

  const q = (
    <div class="panel">
      <p class="small muted">{v.cat}{!isR ? `, ${v.value}${v.mult > 1 ? ` x${v.mult}` : ''}` : ''}</p>
      <h3>{v.q}</h3>
    </div>
  );

  if (isR && v.phase === 'ask') {
    return (
      <div class="stack">
        {head}
        {logLine}
        {q}
        {local ? (
          <>
            <p>El primero que grita "¡yo!" responde. Toca quién fue:</p>
            <SeatPick seats={seats} out={v.locked} onPick={(id) => hostAct({ t: 'buzz', pid: id })} />
          </>
        ) : me && !v.locked.includes(me) ? (
          <button class="btn ancho buzzer" onClick={() => act({ t: 'buzz' })}>¡Yo!</button>
        ) : me ? <p class="muted">Ya fallaste esta. Espera la siguiente.</p> : null}
        {isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'skip' })}>Nadie la sabe</button>}
        <Points seats={seats} points={v.points} />
      </div>
    );
  }

  if (v.phase === 'answer') {
    return (
      <div class="stack">
        {head}
        {q}
        <h2 class="phase-title" style={{ fontSize: '40px' }}>{!local && me === v.answerer ? 'Responde en voz alta' : `Responde ${nameOf(seats, v.answerer)}`}</h2>
        <Answer v={v} local={local} seats={seats} />
        {canJudge && v.answerer !== me || local ? (
          <div class="btn-row">
            <button class="btn" onClick={() => judge(true)}>Acertó</button>
            <button class="btn rojo" onClick={() => judge(false)}>Falló</button>
          </div>
        ) : <p class="muted small">Los demás deciden si acertaste.</p>}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      {q}
      <p>Respuesta: <b>{v.answer}</b></p>
      <div class={'banner ' + (v.ok ? 'amarillo' : v.ok === false ? 'rojo' : '')}>
        {v.ok ? `${nameOf(seats, v.answerer)} acertó.` : v.ok === false ? `${nameOf(seats, v.answerer)} falló.` : 'Nadie la sacó.'}
      </div>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

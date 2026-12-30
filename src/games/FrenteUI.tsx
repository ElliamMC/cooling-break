import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { FAction, FView } from './frente';
import { Dot, Kicker, Points, TextAnswer, nameOf } from '../ui/kit';

const TITLE = { quien: '¿Quién soy?', numero: '¿Qué número soy?', categoria: 'Adivina la categoría', torres: 'Torres futboleras' };
const ASK = {
  quien: 'Haz una pregunta de sí o no sobre tu carta: "¿juego en Europa?", "¿soy delantero?".',
  numero: 'Pregunta usando el fútbol: "¿mi número es mayor que el dorsal de Cristiano?". No vale "¿es par?".',
  categoria: 'Pregunta si un jugador entra en tu categoría: "¿Griezmann entra?".',
  torres: 'Pregunta si un jugador entra en tu categoría: "¿Riquelme entra?".',
};

/** Carta de otro jugador. En local, la del que pregunta va tapada para que él no la vea. */
function Carta({ text, covered, who }: { text: string; covered: boolean; who: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [text, who]);
  if (covered && !open)
    return (
      <button type="button" class="sobre tapado" style={{ width: '100%' }} onClick={() => setOpen(true)}>
        <span class="que" style={{ color: 'var(--tiza-suave)' }}>Carta de {who}</span>
        <span class="texto" style={{ fontSize: '34px' }}>Que {who} no mire</span>
        <span class="small muted">Los demás tocan para verla</span>
      </button>
    );
  return (
    <div class="sobre" role="button" tabIndex={0} onClick={() => covered && setOpen(false)}>
      <span class="que">Carta de {who}</span>
      <span class="texto">{text}</span>
      {covered && <span class="small" style={{ opacity: 0.7 }}>Toca para tapar</span>}
    </div>
  );
}

export function FrenteUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<FView, FAction>) {
  const title = TITLE[v.variant];
  const turnName = nameOf(seats, v.turn);
  const local = mode === 'local';
  const myTurn = local || me === v.turn;
  const send = local ? hostAct : act;
  const head = <Kicker>{title}, ronda {Math.min(v.round, v.maxRounds)} de {v.maxRounds}</Kicker>;

  if (v.phase === 'end') {
    return (
      <div class="stack">
        <Kicker>{title}</Kicker>
        <h2 class="phase-title">Se terminó</h2>
        <ul class="list-plain">
          {v.ids.map((id) => (
            <li class="row between">
              <span class="row"><Dot seats={seats} id={id} /> <b>{nameOf(seats, id)}</b></span>
              <span>{v.cards[id]} {v.solved.includes(id) ? <span class="tag">Adivinó</span> : null}</span>
            </li>
          ))}
        </ul>
        <Points seats={seats} points={v.points} title="Resultado final" />
      </div>
    );
  }

  const others = v.ids.filter((id) => id !== me && !(local && id === v.turn));
  const lastLine = v.last && (
    <div class={'banner ' + (v.last.ok ? 'amarillo' : 'rojo')}>
      {nameOf(seats, v.last.by)} dijo "{v.last.text}": {v.last.ok ? '¡acertó!' : 'no es.'}
    </div>
  );

  if (v.phase === 'judge' && v.guess) {
    const g = v.guess;
    const canJudge = local ? true : me !== null && me !== g.by;
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{nameOf(seats, g.by)} arriesga</h2>
        <div class="panel"><p class="small muted">Dijo</p><h3>"{g.text}"</h3></div>
        {canJudge && v.cards[g.by] && <Carta text={v.cards[g.by]!} covered={local} who={nameOf(seats, g.by)} />}
        {canJudge ? (
          <>
            <p>{local ? `Que ${nameOf(seats, g.by)} no mire. Los demás deciden:` : '¿Es correcto?'}</p>
            <div class="btn-row">
              <button class="btn" onClick={() => (local ? hostAct : act)({ t: 'judge', ok: true })}>Sí, acertó</button>
              <button class="btn tiza" onClick={() => (local ? hostAct : act)({ t: 'judge', ok: false })}>No es</button>
            </div>
          </>
        ) : <p class="muted">Los demás están decidiendo si acertaste.</p>}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <h2 class="phase-title">{local ? `Turno de ${turnName}` : me === v.turn ? 'Tu turno' : `Turno de ${turnName}`}</h2>
      {lastLine}
      {local && v.cards[v.turn] && <Carta text={v.cards[v.turn]!} covered who={turnName} />}
      {myTurn && <p>{ASK[v.variant]}</p>}
      {!local && me !== v.turn && <p class="muted">{turnName} pregunta en voz alta. Respondan con la verdad mirando su carta.</p>}
      {myTurn && (
        <>
          <TextAnswer key={v.turn + '-' + v.round} label={local ? `¿${turnName} arriesga? Escribe lo que dice` : 'Arriesgar respuesta'}
            placeholder={v.variant === 'numero' ? 'Ej: 23' : ''} onSend={(t) => send({ t: 'guess', text: t })} />
          <button class="btn tiza ancho" onClick={() => send({ t: 'pass' })}>Ya pregunté, pasa el turno</button>
        </>
      )}
      {others.length > 0 && (
        <div class="panel">
          <h3 style={{ marginBottom: '8px' }}>{local ? 'Las demás cartas' : 'Lo que ves'}</h3>
          <ul class="list-plain">
            {others.map((id) => (
              <li class="row between">
                <span class="row"><Dot seats={seats} id={id} /> {nameOf(seats, id)}{id === v.turn ? ' (pregunta)' : ''}</span>
                <b>{v.cards[id] ?? '?'}</b>
              </li>
            ))}
          </ul>
          {local && <p class="small muted">Ojo: el que tiene el turno no debe ver su propia carta, pero sí las de los demás.</p>}
        </div>
      )}
      {!local && me && !v.solved.includes(me) && <p class="small muted">Tu carta: ? (solo tú no la ves)</p>}
      <Points seats={seats} points={v.points} />
      {isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'end' })}>Terminar partida</button>}
    </div>
  );
}

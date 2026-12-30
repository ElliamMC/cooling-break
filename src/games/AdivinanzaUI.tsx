import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { AAction, AView } from './adivinanza';
import { Kicker, Points, TextAnswer, Waiting, nameOf } from '../ui/kit';

export function AdivinanzaUI({ view: v, me, seats, act, hostAct, isHost }: GameUIProps<AView, AAction>) {
  const isM = v.variant === 'mentalista';
  const [answers, setAnswers] = useState<string[]>([]);
  const head = <Kicker>{isM ? 'Mentalista futbolero' : '¿Quién conoce más al otro?'}{v.nTurns ? `, turno ${v.idx + 1} de ${v.nTurns}` : ''}</Kicker>;

  if (v.phase === 'prep') {
    if (me && v.myPrep && !v.prepDone) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Responde con sinceridad</h2>
          <p class="muted">Después los demás tendrán que adivinar qué pusiste. Una o dos palabras.</p>
          <form class="stack" onSubmit={(e) => { e.preventDefault(); act({ t: 'prep', answers }); }}>
            {v.myPrep.map((q, i) => (
              <div class="field">
                <label>{q.q}</label>
                <input class="in" maxLength={80} value={answers[i] ?? ''} onInput={(e) => { const a = [...answers]; a[i] = (e.target as HTMLInputElement).value; setAnswers(a); }} />
              </div>
            ))}
            <button class="btn ancho" disabled={v.myPrep.some((_, i) => !(answers[i] ?? '').trim())}>Listo</button>
          </form>
        </div>
      );
    }
    return (<div class="stack">{head}<h2 class="phase-title">Respondiendo</h2><Waiting seats={seats} pending={v.pending} label="Falta que respondan" /></div>);
  }

  const subj = nameOf(seats, v.subject);

  if (v.phase === 'answer') {
    if (me === v.subject) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Eres el mentalista</h2>
          <div class="panel"><p class="small muted">Tu categoría</p><h3>{v.prompt}</h3></div>
          <p>Escribe un jugador. Los demás tienen que adivinar en cuál pensaste.</p>
          <TextAnswer label="Tu jugador" placeholder="Ej: Musiala" onSend={(t) => act({ t: 'answer', text: t })} />
        </div>
      );
    }
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{subj} está pensando</h2>
        <div class="panel"><p class="small muted">Categoría</p><h3>{v.prompt}</h3></div>
      </div>
    );
  }

  if (v.phase === 'guess') {
    const q = isM ? `¿En qué jugador pensó ${subj}?` : `¿Qué respondió ${subj}?`;
    if (me && me !== v.subject) {
      return (
        <div class="stack">
          {head}
          <div class="panel"><p class="small muted">{isM ? 'Categoría' : `Pregunta para ${subj}`}</p><h3>{v.prompt}</h3></div>
          <TextAnswer label={q} onSend={(t) => act({ t: 'guess', text: t })} sent={v.myGuess} />
          <Waiting seats={seats} pending={v.pending} />
        </div>
      );
    }
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{me === v.subject ? 'Los demás adivinan' : 'Adivinando'}</h2>
        <div class="panel"><p class="small muted">{isM ? 'Categoría' : `Pregunta para ${subj}`}</p><h3>{v.prompt}</h3></div>
        {me === v.subject && v.answer && <p>Tu respuesta: <b>{v.answer}</b></p>}
        <Waiting seats={seats} pending={v.pending} />
      </div>
    );
  }

  if (v.phase === 'reveal') {
    return (
      <div class="stack">
        {head}
        <div class="panel"><p class="small muted">{v.prompt}</p><h2 style={{ fontSize: '40px' }}>{subj}: "{v.answer}"</h2></div>
        <ul class="list-plain">
          {Object.entries(v.guesses ?? {}).map(([id, g]) => {
            const hit = v.hits.includes(id);
            return (
              <li class="row between">
                <span><b>{nameOf(seats, id)}</b>: {g}</span>
                {isHost ? (
                  <button class={'btn chico ' + (hit ? '' : 'tiza')} onClick={() => hostAct({ t: 'toggleHit', pid: id })}>{hit ? 'Acertó' : 'No acertó'}</button>
                ) : <span class="tag">{hit ? 'Acertó' : 'No'}</span>}
              </li>
            );
          })}
        </ul>
        {isHost && <p class="muted small">Si la web no reconoció una respuesta que vale, tócala para darla por buena.</p>}
        <Points seats={seats} points={v.points} />
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Sumar y seguir</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }
  return <Points seats={seats} points={v.points} title="Resultado final" />;
}

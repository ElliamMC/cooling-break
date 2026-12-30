import type { GameUIProps } from '../core/types';
import type { DAction, DView } from './dibujo';
import { DrawPad, DrawView } from '../ui/Draw';
import { Kicker, Points, Reloj, SeatPick, TextAnswer, Waiting, nameOf } from '../ui/kit';

export function DibujoUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<DView, DAction>) {
  const local = mode === 'local';
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;

  if (v.variant === 'telefono') {
    const head = <Kicker>Teléfono descompuesto</Kicker>;
    if (v.phase === 'write') {
      if (me && !v.wrote)
        return (
          <div class="stack">
            {head}
            <h2 class="phase-title">Escribe una situación</h2>
            <p>Real o inventada: "cabezazo de Zidane", "Lamine gana el Balón de Oro", "Guerrero bailando en la Bombonera".</p>
            <TextAnswer label="Tu situación" multiline onSend={(t) => act({ t: 'write', text: t })} />
          </div>
        );
      return <div class="stack">{head}<h2 class="phase-title">Escribiendo</h2><Waiting seats={seats} pending={v.pending} /></div>;
    }
    if (v.phase === 'draw') {
      if (v.toDraw)
        return (
          <div class="stack">
            {head}
            <div class="panel"><p class="small muted">Dibuja esto (sin letras)</p><h3>{v.toDraw}</h3></div>
            <Reloj seconds={v.seconds} runKey={'d' + me} />
            <DrawPad onDone={(d) => act({ t: 'draw', d })} />
          </div>
        );
      return <div class="stack">{head}<h2 class="phase-title">Dibujando</h2><Waiting seats={seats} pending={v.pending} /></div>;
    }
    if (v.phase === 'guess') {
      if (v.toGuess)
        return (
          <div class="stack">
            {head}
            <h2 class="phase-title">¿Qué es esto?</h2>
            <DrawView d={v.toGuess} />
            <TextAnswer label="Escribe qué situación crees que es" onSend={(t) => act({ t: 'guess', text: t })} />
          </div>
        );
      return <div class="stack">{head}<h2 class="phase-title">Adivinando</h2><Waiting seats={seats} pending={v.pending} /></div>;
    }
    const c = v.chain!;
    return (
      <div class="stack">
        <Kicker>Teléfono descompuesto, cadena {v.chainN + 1} de {v.chainsTotal}</Kicker>
        <div class="panel"><p class="small muted">{nameOf(seats, c.writer)} escribió</p><h3>{c.text}</h3></div>
        <p class="small muted">{nameOf(seats, c.drawer)} lo dibujó así:</p>
        {c.drawing && <DrawView d={c.drawing} />}
        <div class="panel"><p class="small muted">{nameOf(seats, c.guesser)} adivinó</p><h3>{c.guess}</h3></div>
        {isHost ? (
          <>
            <button class={'btn ' + (v.ok ? '' : 'tiza')} onClick={() => hostAct({ t: 'toggleHit', pid: c.guesser })}>{v.ok ? 'Llegó bien: +3 a los dos' : '¿Llegó bien? Toca si sí'}</button>
            <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.chainN + 1 >= v.chainsTotal ? 'Ver resultado' : 'Siguiente cadena'}</button>
          </>
        ) : <p class="muted small">El anfitrión decide si llegó bien.</p>}
        <Points seats={seats} points={v.points} />
      </div>
    );
  }

  // Pinturillo
  const head = <Kicker>Pinturillo, ronda {v.round + 1} de {v.rounds}: {v.cat}</Kicker>;
  if (v.phase === 'draw') {
    if (me && v.myPrompt && !v.drew)
      return (
        <div class="stack">
          {head}
          <div class="panel"><p class="small muted">Dibuja (que nadie lo vea)</p><h3>{v.myPrompt}</h3></div>
          <Reloj seconds={v.seconds} runKey={'p' + v.round + me} />
          <DrawPad onDone={(d) => act({ t: 'draw', d })} />
        </div>
      );
    return <div class="stack">{head}<h2 class="phase-title">Dibujando</h2><Waiting seats={seats} pending={v.pending} /></div>;
  }

  const drawer = nameOf(seats, v.drawer);
  if (v.phase === 'guess') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title" style={{ fontSize: '38px' }}>Dibujo de {drawer} ({v.showing + 1} de {v.nDrawings})</h2>
        {v.drawing && <DrawView d={v.drawing} />}
        {me && me !== v.drawer ? (
          <TextAnswer key={v.showing} label="Un solo intento: ¿qué es?" onSend={(t) => act({ t: 'guess', text: t })} sent={v.myGuess} />
        ) : me === v.drawer ? <p>Es tu dibujo: <b>{v.prompt}</b>. Los demás adivinan.</p> : null}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <h2 class="phase-title" style={{ fontSize: '38px' }}>Dibujo de {drawer} ({v.showing + 1} de {v.nDrawings})</h2>
      {v.drawing && <DrawView d={v.drawing} />}
      {local ? (
        <>
          <p>Griten qué es. Después toquen quiénes acertaron.</p>
          {isHost && <SeatPick seats={seats} ids={Object.keys(v.points).filter((id) => id !== v.drawer)} done={v.hits} onPick={(id) => hostAct({ t: 'toggleHit', pid: id })} />}
          <details><summary>Ver qué era</summary><p><b>{v.prompt}</b></p></details>
        </>
      ) : (
        <>
          <div class="panel"><p class="small muted">Era</p><h3>{v.prompt}</h3></div>
          <ul class="list-plain">
            {Object.entries(v.guesses ?? {}).map(([id, g]) => {
              const hit = v.hits.includes(id);
              return (
                <li class="row between"><span><b>{nameOf(seats, id)}</b>: {g}</span>
                  {isHost ? <button class={'btn chico ' + (hit ? '' : 'tiza')} onClick={() => hostAct({ t: 'toggleHit', pid: id })}>{hit ? 'Acertó' : 'No acertó'}</button> : <span class="tag">{hit ? 'Acertó' : 'No'}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p class="small muted">Cada acierto: +2 al que adivina y +1 al que dibujó.</p>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

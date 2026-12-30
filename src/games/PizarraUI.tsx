import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { ZAction, ZView } from './pizarra';
import { Dot, Kicker, Points, Waiting, nameOf } from '../ui/kit';

export function PizarraUI({ view: v, me, seats, act, hostAct, isHost }: GameUIProps<ZView, ZAction>) {
  const [n, setN] = useState('');
  const head = <Kicker>Pizarra, pregunta {v.idx + 1} de {v.total}</Kicker>;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const q = <div class="panel"><h3>{v.q}</h3></div>;

  if (v.phase === 'write') {
    if (me && v.myBet === null) {
      return (
        <div class="stack">
          {head}
          {q}
          <form class="stack" onSubmit={(e) => { e.preventDefault(); act({ t: 'bet', n: Number(n) }); setN(''); }}>
            <div class="field">
              <label>Tu número (nadie lo ve hasta el final)</label>
              <input class="in" inputMode="numeric" value={n} onInput={(e) => setN((e.target as HTMLInputElement).value.replace(/\D/g, ''))} />
            </div>
            <button class="btn ancho" disabled={!n}>Escribirlo en la pizarra</button>
          </form>
        </div>
      );
    }
    return <div class="stack">{head}{q}<Waiting seats={seats} pending={v.pending} label="Falta que escriban" /></div>;
  }

  const rows = Object.entries(v.bets ?? {}).sort((x, y) => Math.abs(x[1] - v.a!) - Math.abs(y[1] - v.a!));
  return (
    <div class="stack">
      {head}
      {q}
      <div class="panel"><p class="small muted">Respuesta</p><p class="hol-num">{v.a}</p><p class="small muted">Datos de Wikidata cuando la pregunta es de un jugador.</p></div>
      <ul class="list-plain">
        {rows.map(([id, b]) => (
          <li class="row between"><span class="row"><Dot seats={seats} id={id} /> {nameOf(seats, id)}: <b>{b}</b></span><span class="tag">+{v.last[id] ?? 0}</span></li>
        ))}
      </ul>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente pregunta'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

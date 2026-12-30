import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { CxAction, CxView } from './conexiones';
import { Kicker, Points, nameOf } from '../ui/kit';

const GCOL = ['#f2c94c', '#7fc29b', '#9db4ff', '#e39bd0'];

export function ConexionesUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<CxView, CxAction>) {
  const local = mode === 'local';
  const [pick, setPick] = useState<number[]>([]);
  useEffect(() => setPick([]), [v.turn, v.idx]);
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const mine = v.phase === 'play' && (local || me === v.turn);
  const send = local ? hostAct : act;
  const open = v.tiles.map((t, i) => ({ ...t, i })).filter((t) => t.g < 0);
  const toggle = (i: number) => setPick(pick.includes(i) ? pick.filter((x) => x !== i) : pick.length < 4 ? [...pick, i] : pick);

  return (
    <div class="stack">
      <Kicker>Conexiones, tablero {v.idx + 1} de {v.total}</Kicker>
      {v.last && <div class={'banner ' + (v.last.ok ? 'amarillo' : 'rojo')}>{nameOf(seats, v.last.by)} {v.last.ok ? `sacó un grupo: ${v.last.label}` : 'se equivocó'}</div>}
      {v.found.map(({ g, label }) => (
        <div class="cx-grupo" style={{ background: GCOL[g] }}>
          <b>{label}</b>
          <span>{v.tiles.filter((t) => t.g === g).map((t) => t.name).join(', ')}</span>
        </div>
      ))}
      {v.phase === 'play' && (
        <>
          <h2 class="phase-title" style={{ fontSize: '38px' }}>{!local && me === v.turn ? 'Elige 4 que tengan algo en común' : `Elige ${nameOf(seats, v.turn)}`}</h2>
          <div class="minas">
            {open.map((t) => (
              <button class={'mina' + (pick.includes(t.i) ? ' sel' : '')} disabled={!mine} aria-pressed={pick.includes(t.i)} onClick={() => toggle(t.i)}>{t.name}</button>
            ))}
          </div>
          {mine && <button class="btn ancho" disabled={pick.length !== 4} onClick={() => send({ t: 'try', pick })}>Probar estos 4</button>}
          <p class="small muted">Primer grupo 4 puntos, luego 3, 2 y 1. Si fallas, pasa el turno. Explica en voz alta por qué van juntos.</p>
          {isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'giveup' })}>Destapar todo</button>}
        </>
      )}
      {v.phase === 'done' && (isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente tablero'}</button> : <p class="muted small">Esperando al anfitrión.</p>)}
      <Points seats={seats} points={v.points} />
    </div>
  );
}

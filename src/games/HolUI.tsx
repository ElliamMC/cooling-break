import type { GameUIProps } from '../core/types';
import type { HAction, HView } from './hol';
import { Kicker, Points, nameOf } from '../ui/kit';

export function HolUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<HView, HAction>) {
  const local = mode === 'local';
  if (v.phase === 'end' || !v.a || !v.b) return <Points seats={seats} points={v.points} title="Resultado final" />;
  const mine = local || me === v.turn;
  const send = local ? hostAct : act;
  const unit = v.stat;
  return (
    <div class="stack">
      <Kicker>Higher or Lower: {unit}</Kicker>
      <h2 class="phase-title" style={{ fontSize: '40px' }}>{!local && me === v.turn ? 'Te toca' : `Juega ${nameOf(seats, v.turn)}`}. Racha: {v.streak}</h2>
      <div class="hol">
        <div class="panel">
          <p class="small muted">{v.a.club}</p>
          <h3>{v.a.name}</h3>
          <p class="hol-num">{v.a.value}</p>
          <p class="small muted">{unit}</p>
        </div>
        <div class={'panel' + (v.phase === 'reveal' ? (v.lastOk ? ' acierto' : ' error') : '')}>
          <p class="small muted">{v.b.club}</p>
          <h3>{v.b.name}</h3>
          <p class="hol-num">{v.b.value ?? '?'}</p>
          <p class="small muted">{unit}</p>
        </div>
      </div>
      {v.phase === 'pick' ? (
        mine ? (
          <div class="btn-row">
            <button class="btn" onClick={() => send({ t: 'pick', more: true })}>Más</button>
            <button class="btn azul" onClick={() => send({ t: 'pick', more: false })}>Menos</button>
          </div>
        ) : <p class="muted">{nameOf(seats, v.turn)} está decidiendo.</p>
      ) : (
        <>
          <div class={'banner ' + (v.lastOk ? 'amarillo' : 'rojo')}>{v.lastOk ? '¡Bien! +1 y sigues.' : 'Fallaste. Se corta la racha.'}</div>
          {(mine || isHost) && <button class="btn ancho" onClick={() => (local || isHost ? hostAct : act)({ t: 'next' })}>Seguir</button>}
        </>
      )}
      <p class="small muted">Datos de Wikidata: pueden estar incompletos o atrasados. Si es igual, cuenta como acierto.</p>
      <Points seats={seats} points={v.points} />
    </div>
  );
}

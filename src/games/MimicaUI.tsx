import type { GameUIProps } from '../core/types';
import type { MAction, MView } from './mimica';
import { Kicker, Points, Reloj, SeatPick, Sobre, nameOf } from '../ui/kit';

export function MimicaUI({ view: v, me, seats, act, hostAct, isHost }: GameUIProps<MView, MAction>) {
  const actor = nameOf(seats, v.actor);
  const head = <Kicker>Mímica, turno {v.idx + 1} de {v.total}</Kicker>;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;

  if (v.phase === 'look') {
    if (me === v.actor && v.name) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Te toca actuar</h2>
          <Sobre que="Imita a" texto={v.name} />
          <p>Sin hablar y sin señalar letras. Festejos, gestos, jugadas famosas: todo vale.</p>
          <div class="btn-row">
            <button class="btn" onClick={() => act({ t: 'seen' })}>Listo, a actuar</button>
            <button class="btn tiza chico" onClick={() => act({ t: 'skip' })}>No lo conozco, otro</button>
          </div>
        </div>
      );
    }
    return <div class="stack">{head}<h2 class="phase-title">{actor} está mirando a quién imitar</h2></div>;
  }

  if (v.phase === 'act') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{actor} actúa</h2>
        {me === v.actor && v.name && <p>Imitas a <b>{v.name}</b>.</p>}
        <Reloj seconds={v.seconds} runKey={v.idx} />
        <p class="muted">Griten nombres. Cuando alguien acierte, márquenlo.</p>
        {isHost ? (
          <>
            <SeatPick seats={seats} ids={v.ids.filter((id) => id !== v.actor)} onPick={(id) => hostAct({ t: 'result', pid: id })} />
            <button class="btn tiza ancho" onClick={() => hostAct({ t: 'result', pid: null })}>Nadie lo sacó</button>
          </>
        ) : <p class="small muted">El anfitrión marca quién acertó.</p>}
        <Points seats={seats} points={v.points} />
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <div class="panel">
        <p class="small muted">Era</p>
        <h2 style={{ fontSize: '44px' }}>{v.name}</h2>
        <p>{v.guesser ? `Lo sacó ${nameOf(seats, v.guesser)}: +1 para él y +2 para ${actor}.` : 'Nadie lo sacó.'}</p>
      </div>
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente</button> : <p class="muted small">Esperando al anfitrión.</p>}
    </div>
  );
}

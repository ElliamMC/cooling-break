import type { GameUIProps } from '../core/types';
import type { YAction, YView } from './monopoly';
import { TROFEOS } from './monopoly';
import { Dot, Kicker, colorOf, nameOf, withNames } from '../ui/kit';

const LABEL: Record<string, string> = { salida: 'Salida', desafio: 'Desafío', suerte: 'Suerte', carcel: 'Cárcel', alacarcel: 'A la cárcel' };

export function MonopolyUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<YView, YAction>) {
  const local = mode === 'local';
  const p = v.current;
  const mine = local || me === p;
  const send = local ? hostAct : act;
  const pname = nameOf(seats, p);
  const trophies = (pid: string) => TROFEOS.filter((t) => v.points[pid] >= t.pts).map((t) => t.name);

  const table = (
    <div class="panel">
      <h3 style={{ marginBottom: '6px' }}>Clubes</h3>
      <ul class="list-plain">
        {[...v.ids].sort((a, b) => v.points[b] - v.points[a]).map((id) => (
          <li class="row between">
            <span class="row"><Dot seats={seats} id={id} /> {nameOf(seats, id)}{v.jailed[id] ? ' (cárcel)' : ''}</span>
            <span class="small">{v.points[id]} pts, {v.money[id]} M{trophies(id).length ? `. ${trophies(id).join(', ')}` : ''}</span>
          </li>
        ))}
      </ul>
      <p class="small muted">Copa de la Liga a los 20 puntos, Liga a los 40, Champions a los 60: el primero en el triplete gana.</p>
    </div>
  );

  const board = (
    <div class="mono">
      {v.board.map((sq, i) => {
        const here = v.ids.filter((id) => v.pos[id] === i);
        return (
          <div class={'casa ' + sq.kind + (sq.legend ? ' leyenda' : '')} style={sq.owner ? { borderColor: colorOf(seats, sq.owner) } : undefined}>
            <span class="casa-n">{sq.kind === 'jugador' ? sq.name : LABEL[sq.kind]}</span>
            {sq.kind === 'jugador' && <span class="casa-p">{sq.price} M, {sq.pts} pts</span>}
            {here.length > 0 && <span class="fichas">{here.map((id) => <Dot seats={seats} id={id} />)}</span>}
          </div>
        );
      })}
    </div>
  );

  if (v.phase === 'end') {
    return (
      <div class="stack">
        <Kicker>Monopoly futbolero</Kicker>
        <h2 class="phase-title">Ganó {nameOf(seats, v.winner)}</h2>
        {table}
      </div>
    );
  }

  return (
    <div class="stack">
      <Kicker>Monopoly futbolero</Kicker>
      <h2 class="phase-title" style={{ fontSize: '40px' }}>{!local && me === p ? 'Tu turno' : `Turno de ${pname}`}{v.die ? `: sacó ${v.die}` : ''}</h2>
      {v.card && <div class="banner amarillo">{v.card}</div>}

      {v.phase === 'roll' && (mine ? <button class="btn ancho" onClick={() => send({ t: 'roll' })}>Tirar el dado</button> : <p class="muted">{pname} tira el dado.</p>)}
      {v.phase === 'buy' && v.here.kind === 'jugador' && (
        <div class="panel">
          <p>{pname} cayó en <b>{v.here.name}</b>{v.here.legend ? ' (leyenda)' : ''}: cuesta {v.here.price} M y da {v.here.pts} puntos.</p>
          {mine ? (
            <div class="btn-row">
              <button class="btn" onClick={() => send({ t: 'buy', yes: true })}>Comprarlo</button>
              <button class="btn tiza" onClick={() => send({ t: 'buy', yes: false })}>Pasar</button>
            </div>
          ) : <p class="muted small">{pname} decide.</p>}
        </div>
      )}
      {v.phase === 'desafio' && (
        <div class="panel">
          <p class="small muted">Desafío para {pname}</p>
          <h3>{v.card}</h3>
          {local || isHost || (me && me !== p) ? (
            <div class="btn-row">
              <button class="btn" onClick={() => (local || isHost ? hostAct : act)({ t: 'desafio', ok: true })}>Lo cumplió</button>
              <button class="btn rojo" onClick={() => (local || isHost ? hostAct : act)({ t: 'desafio', ok: false })}>No lo cumplió</button>
            </div>
          ) : <p class="muted small">Los demás deciden.</p>}
        </div>
      )}
      {v.phase === 'jail' && (
        <div class="panel">
          <p>{pname} está en la cárcel.</p>
          {mine ? (
            <div class="btn-row">
              <button class="btn" disabled={v.money[p] < 50} onClick={() => send({ t: 'jail', how: 'pagar' })}>Pagar 50 M y tirar</button>
              <button class="btn tiza" onClick={() => send({ t: 'jail', how: 'desafio' })}>Cumplir un desafío</button>
              <button class="btn tiza" onClick={() => send({ t: 'jail', how: 'esperar' })}>Esperar este turno</button>
            </div>
          ) : <p class="muted small">{pname} decide.</p>}
        </div>
      )}
      {v.log.length > 0 && <ul class="list-plain small muted">{v.log.slice(0, 4).map((l) => <li>{withNames(seats, l)}</li>)}</ul>}
      {table}
      {board}
      {isHost && <button class="btn tiza chico" onClick={() => { if (confirm('¿Terminar? Gana el que tiene más puntos.')) hostAct({ t: 'end' }); }}>Terminar y ver ganador</button>}
    </div>
  );
}

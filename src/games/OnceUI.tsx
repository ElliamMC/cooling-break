import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps, PID, Seat } from '../core/types';
import type { OAction, OView } from './once';
import { SLOTS, SLOT_NAME } from './once';
import { Kicker, Points, SeatPick, Waiting, nameOf } from '../ui/kit';

const TITLE = { abecedario: 'Abecedario', ruleta: 'Ruleta mágica', castigo: 'Castigo futbolero', consignas: '11 consignas' };
/** Filas del 4-3-3 de arriba abajo, con el índice del puesto. */
const ROWS = [[10, 9, 8], [5, 6, 7], [4, 3, 2, 1], [0]];

export function Once11({ team, title }: { team: ({ name: string } | null)[]; title?: string }) {
  return (
    <div class="once">
      {title && <p class="once-titulo">{title}</p>}
      {ROWS.map((r) => (
        <div class="once-fila">
          {r.map((i) => <span class={'once-ficha' + (team[i] ? ' llena' : '')} title={SLOT_NAME[SLOTS[i]]}>{team[i]?.name ?? SLOTS[i]}</span>)}
        </div>
      ))}
    </div>
  );
}

export function VoteXI({ seats, ids, me, myVote, pending, onVote, label = 'Vota el mejor once (no vale el tuyo)' }: {
  seats: Seat[]; ids: PID[]; me: PID | null; myVote: PID | null; pending: PID[]; onVote: (id: PID) => void; label?: string;
}) {
  if (me && !myVote)
    return (
      <div class="panel">
        <h3>{label}</h3>
        <SeatPick seats={seats} ids={ids.filter((i) => i !== me)} onPick={onVote} />
      </div>
    );
  return <Waiting seats={seats} pending={pending} label="Falta que voten" />;
}

export function OnceUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<OView, OAction>) {
  const local = mode === 'local';
  const [name, setName] = useState('');
  const [slot, setSlot] = useState<number>(-1);
  const who = nameOf(seats, v.turn);
  const myTeam = v.teams[v.turn];
  const free = myTeam.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  useEffect(() => { setName(''); setSlot(free[0] ?? -1); }, [v.turn, v.phase, v.cond?.label]);
  const title = TITLE[v.variant];
  const send = local ? hostAct : act;

  if (v.phase === 'end' || v.phase === 'vote') {
    return (
      <div class="stack">
        <Kicker>{title}</Kicker>
        <h2 class="phase-title">{v.phase === 'vote' ? 'Los onces' : 'Resultado'}</h2>
        <div class="onces">{v.ids.map((id) => <Once11 team={v.teams[id]} title={`${nameOf(seats, id)}${v.votes ? `: ${Object.values(v.votes).filter((t) => t === id).length} votos` : ''}`} />)}</div>
        {v.phase === 'vote' ? <VoteXI seats={seats} ids={v.ids} me={me} myVote={v.myVote} pending={v.pending} onVote={(id) => act({ t: 'vote', target: id })} />
          : <Points seats={seats} points={v.points} title="Resultado final" />}
        {v.phase === 'end' && <p class="small muted">Cada voto vale 2. El once más votado suma 3 más.</p>}
      </div>
    );
  }

  const mineTurn = local || me === v.turn;
  const mineChoose = local || me === v.chooser;
  return (
    <div class="stack">
      <Kicker>{title}{v.variant === 'consignas' ? `, quedan ${v.deckLeft} papelitos` : ''}</Kicker>
      <h2 class="phase-title" style={{ fontSize: '40px' }}>{!local && me === v.turn ? 'Tu turno' : `Turno de ${who}`}</h2>
      {v.phase === 'spin' && (mineTurn ? (
        <button class="btn ancho" onClick={() => send({ t: 'spin' })}>{v.variant === 'consignas' ? 'Sacar un papelito' : v.variant === 'abecedario' ? 'Girar: categoría y letra' : 'Girar la ruleta'}</button>
      ) : <p class="muted">{who} va a girar.</p>)}

      {v.cond && (
        <div class={'panel' + (v.cond.castigo ? ' error' : '')}>
          <p class="small muted">{v.variant === 'consignas' ? 'Papelito' : 'Salió'}</p>
          <h3>{v.cond.label}{v.cond.letter ? `, con la ${v.cond.letter}` : ''}</h3>
          {v.cond.castigo && <p>{v.cond.castigo} Este turno no sumas jugador.</p>}
          {v.cond.otro && <p>{nameOf(seats, v.chooser)} elige el jugador para el equipo de {who}.</p>}
        </div>
      )}
      {v.warn && <div class="banner rojo">{v.warn}</div>}

      {v.phase === 'pick' && v.cond?.castigo && (mineTurn || isHost) && <button class="btn ancho" onClick={() => (local || isHost ? hostAct : act)({ t: 'castigoDone' })}>Castigo cumplido</button>}
      {v.phase === 'pick' && !v.cond?.castigo && (mineChoose ? (
        <form class="stack" onSubmit={(e) => { e.preventDefault(); if (name.trim() && slot >= 0) send({ t: 'pick', text: name, slot }); }}>
          <div class="field">
            <label>Jugador{v.onlyActive ? ' (solo en actividad)' : ''}</label>
            <input class="in" value={name} maxLength={60} autoComplete="off" onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          </div>
          <div class="field">
            <label>Puesto</label>
            <select class="in" value={slot} onChange={(e) => setSlot(+(e.target as HTMLSelectElement).value)}>
              {free.map((i) => <option value={i}>{SLOT_NAME[SLOTS[i]]}</option>)}
            </select>
          </div>
          <button class="btn ancho" disabled={!name.trim() || slot < 0}>Ponerlo en el once</button>
        </form>
      ) : <p class="muted">{nameOf(seats, v.chooser)} está eligiendo.</p>)}

      {v.phase === 'pick' && isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'spin' })}>{v.variant === 'consignas' ? 'Sacar otro papelito' : 'Girar de nuevo (si es imposible)'}</button>}
      {v.phase === 'check' && v.check && (
        <div class="panel">
          <p><b>{v.check.name}</b>: {v.check.why}</p>
          {local || isHost || (me && me !== v.check.by) ? (
            <>
              <p>¿Los demás lo aceptan?</p>
              <div class="btn-row">
                <button class="btn" onClick={() => (local || isHost ? hostAct : act)({ t: 'judge', ok: true })}>Vale</button>
                <button class="btn rojo" onClick={() => (local || isHost ? hostAct : act)({ t: 'judge', ok: false })}>No vale</button>
              </div>
            </>
          ) : <p class="muted small">Los demás deciden.</p>}
        </div>
      )}

      <Once11 team={myTeam} title={`Once de ${who}`} />
      <details>
        <summary>Ver los otros onces</summary>
        <div class="onces">{v.ids.filter((id) => id !== v.turn).map((id) => <Once11 team={v.teams[id]} title={nameOf(seats, id)} />)}</div>
      </details>
    </div>
  );
}

import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { TTAction, TTView } from './tateti';
import { Kicker, Points, TextAnswer, nameOf } from '../ui/kit';

const TEAM = ['Equipo amarillo', 'Equipo rojo'];

export function TatetiUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<TTView, TTAction>) {
  const local = mode === 'local';
  const [cell, setCell] = useState<number | null>(null);
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const mine = v.phase === 'play' && (local || me === v.player);
  const send = local ? hostAct : act;
  const teamNames = (t: 0 | 1) => v.teams[t].map((p) => nameOf(seats, p)).join(', ');
  const rival = (1 - v.turnTeam) as 0 | 1;
  const canJudge = local || (me !== null && v.teams[rival].includes(me)) || isHost;

  return (
    <div class="stack">
      <Kicker>Tateti, partida {v.idx + 1} de {v.total}</Kicker>
      <p class="small"><span class="ficha-a">{TEAM[0]}</span>: {teamNames(0)}. <span class="ficha-b">{TEAM[1]}</span>: {teamNames(1)}.</p>
      {v.last && <div class="banner rojo">{v.last}</div>}
      <div class="tateti">
        <span />
        {v.cols.map((c) => <span class="crit">{c}</span>)}
        {[0, 1, 2].map((r) => (
          <>
            <span class="crit">{v.rows[r]}</span>
            {[0, 1, 2].map((c) => {
              const i = r * 3 + c;
              const x = v.cells[i];
              return (
                <button class={'casilla' + (x ? (x.team === 0 ? ' a' : ' b') : '') + (cell === i ? ' sel' : '')} disabled={!mine || !!x}
                  onClick={() => setCell(i)} aria-label={`${v.rows[r]} y ${v.cols[c]}`}>
                  {x ? x.name : ''}
                </button>
              );
            })}
          </>
        ))}
      </div>

      {v.phase === 'play' && (
        <>
          <h2 class="phase-title" style={{ fontSize: '38px' }}>{!local && me === v.player ? 'Te toca' : `Le toca a ${nameOf(seats, v.player)}`} ({TEAM[v.turnTeam]})</h2>
          {mine && (cell === null ? <p>Toca una casilla libre.</p> : (
            <TextAnswer key={cell} label={`Jugador que cumpla: ${v.rows[Math.floor(cell / 3)]} y ${v.cols[cell % 3]}`}
              onSend={(t) => { send({ t: 'claim', cell, text: t }); setCell(null); }} />
          ))}
        </>
      )}

      {v.phase === 'check' && v.claim && (
        <div class="panel">
          <p>{nameOf(seats, v.claim.by)} dijo <b>{v.claim.text}</b>. No lo encontramos en la base con esas dos condiciones.</p>
          {canJudge ? (
            <>
              <p>¿El {TEAM[rival].toLowerCase()} lo acepta?</p>
              <div class="btn-row">
                <button class="btn" onClick={() => (local || isHost ? hostAct : act)({ t: 'judge', ok: true })}>Vale</button>
                <button class="btn rojo" onClick={() => (local || isHost ? hostAct : act)({ t: 'judge', ok: false })}>No vale</button>
              </div>
            </>
          ) : <p class="muted small">Decide el equipo rival.</p>}
        </div>
      )}

      {v.phase === 'done' && (
        <>
          <h2 class="phase-title">{v.winner === 'empate' ? 'Empate' : `Ganó el ${TEAM[v.winner as 0 | 1].toLowerCase()}`}</h2>
          <p>{v.winner === 'empate' ? '+1 para todos.' : '+3 para cada uno del equipo.'}</p>
          {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente partida'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
        </>
      )}
      <Points seats={seats} points={v.points} />
    </div>
  );
}

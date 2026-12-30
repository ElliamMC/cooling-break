import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { CAction, CView } from './cadena';
import { Dot, Kicker, Points, Reloj, nameOf } from '../ui/kit';

const TITLE = { ultimo: 'Último en pie', bomba: 'Bomba', conectados: 'Conectados', basta: 'Basta', formidable: 'Formidable' };
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const TIER_TXT: Record<number, string> = { 1: 'muy conocido, +1', 2: 'medio conocido, +3', 3: 'rebuscado, +5', 0: 'no está en la base, +3 (el grupo decide si vale)' };

function Mecha({ at }: { at: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, [at]);
  const boom = now >= at;
  return <div class={'bomba' + (boom ? ' boom' : '')} aria-live="polite">{boom ? '¡BUM!' : 'Tic, tac…'}</div>;
}

function Say({ v, onSay }: { v: CView; onSay: (t: string) => void }) {
  const [t, setT] = useState('');
  const spoken = v.variant === 'ultimo' || v.variant === 'bomba';
  const ph = v.needs === 'jugador' ? 'Un jugador' : v.needs === 'enlace' ? 'Un club o título que lo conecte' : v.variant === 'basta' ? 'Algo que empiece con una letra libre' : 'Lo que dijo';
  return (
    <form class="stack" onSubmit={(e) => { e.preventDefault(); onSay(t); setT(''); }}>
      <div class="field">
        <label>{spoken ? 'Escríbelo si quieres (opcional)' : 'Escribe lo que dijo'}</label>
        <input class="in" value={t} placeholder={ph} maxLength={80} autoComplete="off" onInput={(e) => setT((e.target as HTMLInputElement).value)} />
      </div>
      <button class="btn ancho" disabled={!spoken && !t.trim()}>{v.variant === 'bomba' ? 'Dije uno, paso la bomba' : 'Dicho, sigue el siguiente'}</button>
    </form>
  );
}

export function CadenaUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<CView, CAction>) {
  const local = mode === 'local';
  const title = TITLE[v.variant];
  const head = <Kicker>{title}, ronda {v.round} de {v.rounds}</Kicker>;
  const turnName = nameOf(seats, v.turn);
  const mine = local || me === v.turn;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;

  if (v.phase === 'roundEnd') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">{v.elim ? `Ganó ${nameOf(seats, v.alive[0])}` : 'Fin de la categoría'}</h2>
        {v.elim && <p>Último en pie: +3. Segundo: +1.</p>}
        <Points seats={seats} points={v.points} />
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.round >= v.rounds ? 'Ver resultado' : 'Siguiente ronda'}</button> : <p class="muted small">Esperando al anfitrión.</p>}
      </div>
    );
  }

  const lastEntries = v.entries.map((e, i) => ({ e, i })).slice(-8).reverse();
  return (
    <div class="stack">
      {head}
      {v.cat && <div class="panel"><p class="small muted">Categoría</p><h3>{v.cat}</h3></div>}
      {v.variant === 'conectados' && (
        <div class="panel">
          <p class="small muted">Ahora toca</p>
          <h3>{v.needs === 'jugador' ? (v.entries.length ? `Un jugador que tenga "${v.entries[v.entries.length - 1].text}"` : 'Un jugador actual para empezar') : `Un club o título de "${v.entries[v.entries.length - 1]?.text}"`}</h3>
          <p class="small muted">No valen países. No se repite nada.</p>
        </div>
      )}
      {v.variant === 'bomba' && <Mecha at={v.explodeAt} />}
      <h2 class="phase-title">{!local && me === v.turn ? 'Te toca' : `Le toca a ${turnName}`}</h2>
      {v.variant !== 'bomba' && <Reloj seconds={v.seconds} runKey={v.entries.length + '-' + v.turn + '-' + v.round} />}
      {v.warn && <div class="banner rojo">{v.warn}</div>}
      {v.variant === 'basta' && (
        <div class="teclado">{ABC.map((c) => <span class={'tecla' + (v.letters.includes(c.toLowerCase()) ? ' usada' : '')}>{c}</span>)}</div>
      )}
      {mine && <Say v={v} onSay={(t) => (local ? hostAct : act)({ t: 'say', text: t })} />}
      {isHost && (
        <div class="btn-row">
          {v.variant === 'bomba' ? (
            <button class="btn rojo" onClick={() => hostAct({ t: 'boom' })}>Le explotó a {turnName}</button>
          ) : (
            <button class="btn rojo" onClick={() => hostAct({ t: 'fail' })}>{v.variant === 'formidable' ? `${turnName} no dijo nada` : `${turnName} queda fuera`}</button>
          )}
          {v.variant === 'bomba' && <button class="btn tiza chico" onClick={() => hostAct({ t: 'fail' })}>Se quedó en blanco</button>}
        </div>
      )}
      {lastEntries.length > 0 && (
        <div class="panel">
          <h3 style={{ marginBottom: '6px' }}>Ya se dijo</h3>
          <ul class="list-plain">
            {lastEntries.map(({ e, i }) => (
              <li class="row between">
                <span class="row"><Dot seats={seats} id={e.by} /> {e.text}{v.variant === 'formidable' && e.tier !== undefined && !e.text.startsWith('(') ? <span class="small muted"> {TIER_TXT[e.tier]}</span> : null}</span>
                {isHost && !e.text.startsWith('(') && <button class="btn tiza chico" onClick={() => hostAct({ t: 'reject', i })}>No vale</button>}
              </li>
            ))}
          </ul>
          {isHost && <p class="small muted">Si alguien protesta y el grupo le da la razón, toca "No vale"{v.elim ? ': el que lo dijo queda fuera' : ': pierde esos puntos'}.</p>}
        </div>
      )}
      {v.elim && (
        <p class="small muted">Siguen: {v.alive.map((p) => nameOf(seats, p)).join(', ')}{v.out.length ? `. Fuera: ${v.out.map((p) => nameOf(seats, p)).join(', ')}` : ''}</p>
      )}
      <Points seats={seats} points={v.points} />
    </div>
  );
}

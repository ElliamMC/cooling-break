import { useState } from 'preact/hooks';
import type { GameUIProps, PID } from '../core/types';
import type { MAction, MView } from './mision';
import { Kicker, Points, SeatPick, Sobre, Waiting, nameOf, withNames } from '../ui/kit';

const POS: Record<string, string> = { POR: 'Arquero', DEF: 'Defensa', MED: 'Mediocampista', DEL: 'Delantero' };

export function MisionUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<MView, MAction>) {
  const [acc, setAcc] = useState<{ open: boolean; accuser?: PID; target?: PID; mission?: string }>({ open: false });
  const [buyer, setBuyer] = useState<PID | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const head = <Kicker>Misión imposible</Kicker>;
  const amOut = !!me && v.out.includes(me);

  if (v.phase === 'reveal') {
    if (me && v.pending.includes(me)) {
      return (
        <div class="stack">
          {head}
          <h2 class="phase-title">Tu misión</h2>
          <Sobre que="Misión secreta" texto={v.myMission ?? ''} startOpen={mode === 'local'} />
          <p class="muted">Cómprala antes que nadie en la subasta, sin que se den cuenta de cuál es. Si alguien la adivina, quedas fuera.</p>
          <button class="btn ancho" onClick={() => act({ t: 'seen' })}>Ya la vi</button>
        </div>
      );
    }
    return <div class="stack">{head}<h2 class="phase-title">Repartiendo misiones</h2><Waiting seats={seats} pending={v.pending} /></div>;
  }

  const teams = (
    <div class="panel">
      <h3 style={{ marginBottom: '8px' }}>Planteles</h3>
      <table class="tabla"><tbody>
        {seats.map((s) => (
          <tr class={v.out.includes(s.id) ? 'muted' : ''}>
            <td><b>{s.name}</b>{v.out.includes(s.id) && ' (fuera)'}<br /><span class="small muted">{(v.bought[s.id] ?? []).map((b) => b.n).join(', ') || 'Sin jugadores'}</span></td>
            <td class="pts">{v.budget[s.id]} M</td>
          </tr>
        ))}
      </tbody></table>
    </div>
  );

  const accusePanel = acc.open ? (
    <div class="panel stack">
      <h3>Acusar</h3>
      {mode === 'local' && (<><p class="small muted">¿Quién acusa?</p><SeatPick seats={seats} ids={seats.map((s) => s.id).filter((id) => !v.out.includes(id))} value={acc.accuser} onPick={(id) => setAcc({ ...acc, accuser: id })} /></>)}
      <p class="small muted">¿A quién?</p>
      <SeatPick seats={seats} ids={seats.map((s) => s.id).filter((id) => !v.out.includes(id) && id !== (mode === 'local' ? acc.accuser : me))} value={acc.target} onPick={(id) => setAcc({ ...acc, target: id })} />
      <p class="small muted">¿Cuál es su misión?</p>
      <div class="seg" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        {v.board.map((m) => <button aria-pressed={acc.mission === m.id} onClick={() => setAcc({ ...acc, mission: m.id })}>{m.text}</button>)}
      </div>
      <p class="small muted">Si aciertas, queda fuera. Si te equivocas, quedas fuera tú.</p>
      <div class="btn-row">
        <button class="btn rojo" disabled={!acc.target || !acc.mission || (mode === 'local' && !acc.accuser)} onClick={() => {
          const a: MAction = { t: 'accuse', accuser: (mode === 'local' ? acc.accuser : me)!, target: acc.target!, mission: acc.mission! };
          mode === 'local' ? hostAct(a) : act(a);
          setAcc({ open: false });
        }}>Acusar</button>
        <button class="btn tiza" onClick={() => setAcc({ open: false })}>Cancelar</button>
      </div>
    </div>
  ) : (
    (mode === 'local' ? true : !amOut && !!me) && v.phase !== 'end' && <button class="btn tiza chico" onClick={() => setAcc({ open: true })}>Acusar a alguien</button>
  );

  const myInfo = me && v.myMission && (
    <details class="panel"><summary>Ver mi misión</summary><p style={{ marginTop: '8px' }}><b>{v.myMission}</b></p></details>
  );

  if (v.phase === 'auction' && v.lot) {
    const min = v.bid ? v.bid.amount + 5 : v.lot.base;
    const steps = [0, 5, 20, 45].map((d) => min + d);
    const lot = (
      <div class="lot">
        <p class="small muted">{[v.lot.nat, POS[v.lot.pos] ?? '', v.lot.ret ? 'Leyenda' : v.lot.club].filter(Boolean).join(', ')}</p>
        <div class="nombre">{v.lot.n}</div>
        <p class="small muted">Precio base {v.lot.base} M</p>
        {v.bid && <><div class="precio">{v.bid.amount} M</div><p>La lleva <b>{nameOf(seats, v.bid.by)}</b></p></>}
      </div>
    );
    return (
      <div class="stack">
        {head}
        {lot}
        {mode === 'online' && me && !amOut && (
          <div class="btn-row">
            {steps.map((p) => <button class="btn chico" disabled={p > (v.budget[me] ?? 0) || v.bid?.by === me || (v.bought[me]?.length ?? 0) >= 11} onClick={() => act({ t: 'bid', amount: p })}>{p} M</button>)}
          </div>
        )}
        {mode === 'online' && isHost && (
          <div class="btn-row">
            <button class="btn rojo" disabled={!v.bid} onClick={() => hostAct({ t: 'sell' })}>¡Vendido!</button>
            <button class="btn tiza" onClick={() => hostAct({ t: 'skip' })}>Nadie lo quiere</button>
          </div>
        )}
        {mode === 'local' && (
          <div class="panel stack">
            <p>Pujen en voz alta (mínimo +5 M). ¿Quién se lo lleva?</p>
            <SeatPick seats={seats} ids={seats.map((s) => s.id).filter((id) => !v.out.includes(id))} value={buyer} onPick={(id) => { setBuyer(id); setPrice(price ?? v.lot!.base); }} />
            <div class="stepper">
              <button onClick={() => setPrice(Math.max(v.lot!.base, (price ?? v.lot!.base) - 5))} aria-label="Bajar 5">−</button>
              <b>{price ?? v.lot.base}</b><span>M</span>
              <button onClick={() => setPrice((price ?? v.lot!.base) + 5)} aria-label="Subir 5">+</button>
            </div>
            <div class="btn-row">
              <button class="btn rojo" disabled={!buyer || (price ?? 0) > (v.budget[buyer!] ?? 0) || (v.bought[buyer!]?.length ?? 0) >= 11} onClick={() => { hostAct({ t: 'sell', to: buyer!, price: price ?? v.lot!.base }); setBuyer(null); setPrice(null); }}>¡Vendido!</button>
              <button class="btn tiza" onClick={() => { hostAct({ t: 'skip' }); setBuyer(null); setPrice(null); }}>Nadie lo quiere</button>
            </div>
            {buyer && (price ?? 0) > (v.budget[buyer] ?? 0) && <p class="small" style={{ color: 'var(--rojo)' }}>{nameOf(seats, buyer)} no tiene tanta plata.</p>}
            {buyer && (v.bought[buyer]?.length ?? 0) >= 11 && <p class="small" style={{ color: 'var(--rojo)' }}>{nameOf(seats, buyer)} ya tiene 11 jugadores.</p>}
          </div>
        )}
        {accusePanel}
        {myInfo}
        {teams}
        <p class="small muted">Máximo 11 jugadores por equipo. Quedan {v.lotsLeft} en la subasta. {v.log.length ? 'Último: ' + withNames(seats, v.log[v.log.length - 1]) : ''}</p>
      </div>
    );
  }

  if (v.phase === 'sold') {
    return (
      <div class="stack">
        {head}
        <h2 class="phase-title">Vendido</h2>
        <p>{withNames(seats, v.log[v.log.length - 1] ?? '')}</p>
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente jugador</button> : <p class="muted small">Esperando al anfitrión.</p>}
        {accusePanel}
        {myInfo}
        {teams}
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      <h2 class="phase-title">{v.winner ? `Ganó ${nameOf(seats, v.winner)}` : 'Se acabaron los jugadores'}</h2>
      {v.log.length > 0 && <p>{withNames(seats, v.log[v.log.length - 1])}</p>}
      {v.missions && (
        <div class="panel"><h3 style={{ marginBottom: '8px' }}>Las misiones eran</h3>
          <ul class="list-plain">{seats.map((s) => <li><b>{s.name}</b>: {v.missions![s.id]}</li>)}</ul>
        </div>
      )}
      {teams}
      <Points seats={seats} points={v.points} />
    </div>
  );
}

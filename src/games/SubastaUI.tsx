import { useEffect, useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { SAction, SView } from './subasta';
import { POS_NAME } from './subasta';
import { Once11, VoteXI } from './OnceUI';
import { Kicker, Points, SeatPick, nameOf } from '../ui/kit';

/** Convierte el plantel comprado a los 11 puestos del 4-3-3. */
function toXI(team: { name: string; pos: string }[]) {
  const by = (p: string) => team.filter((x) => x.pos === p);
  const [d, m, f] = [by('DEF'), by('MED'), by('DEL')];
  const slots = [by('POR')[0], d[0], d[1], d[2], d[3], m[0], m[1], m[2], f[0], f[1], f[2]];
  return slots.map((x) => (x ? { name: x.name } : null));
}

export function SubastaUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<SView, SAction>) {
  const local = mode === 'local';
  const [who, setWho] = useState<string | null>(null);
  const [sealed, setSealed] = useState(0);
  useEffect(() => { setWho(null); setSealed(v.lot?.base ?? 0); }, [v.idx]);

  if (v.phase === 'vote' || v.phase === 'end') {
    return (
      <div class="stack">
        <Kicker>Subasta futbolera</Kicker>
        <h2 class="phase-title">{v.phase === 'vote' ? 'Los onces' : 'Resultado'}</h2>
        <div class="onces">{v.ids.map((id) => <Once11 team={toXI(v.teams[id])} title={`${nameOf(seats, id)} (le quedan ${v.budget[id]} M)${v.votes ? `: ${Object.values(v.votes).filter((t) => t === id).length} votos` : ''}`} />)}</div>
        {v.phase === 'vote' ? <VoteXI seats={seats} ids={v.ids} me={me} myVote={v.myVote} pending={v.pending} onVote={(id) => act({ t: 'vote', target: id })} />
          : <Points seats={seats} points={v.points} title="Resultado final" />}
      </div>
    );
  }

  const lot = v.lot!;
  const min = Math.max(lot.base, (v.bid?.amount ?? 0) + 5);
  const head = (
    <>
      <Kicker>Subasta futbolera, jugador {v.idx + 1}</Kicker>
      <div class="sobre tapado" style={{ cursor: 'default' }}>
        <span class="que" style={{ color: 'var(--tiza-suave)' }}>{POS_NAME[lot.pos]} tapado{lot.hint ? `, de ${lot.hint}` : ''}</span>
        <span class="texto" style={{ fontSize: '46px' }}>{lot.value} M</span>
        <span class="small muted">Valor estimado Cooling Break. Precio de salida: {lot.base} M</span>
      </div>
    </>
  );

  if (v.phase === 'sold') {
    return (
      <div class="stack">
        {head}
        <div class="panel"><p class="small muted">Era</p><h2 style={{ fontSize: '40px' }}>{v.last?.name}</h2>
          <p>{v.last?.by ? `Se lo llevó ${nameOf(seats, v.last.by)} por ${v.last.price} M.` : 'Nadie pujó.'}</p></div>
        {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Siguiente jugador</button> : <p class="muted small">Esperando al anfitrión.</p>}
        <Plata v={v} seats={seats} />
      </div>
    );
  }

  return (
    <div class="stack">
      {head}
      {v.secreta ? (
        <>
          <p>Puja secreta: cada uno escribe cuánto da, sin saber lo de los demás. Gana el más alto.</p>
          {me && v.eligible.includes(me) && v.mySealed === null ? (
            <div class="stack">
              <div class="row">
                <button class="btn tiza chico" onClick={() => setSealed(Math.max(lot.base, sealed - 5))}>−5</button>
                <span class="reloj">{sealed} M</span>
                <button class="btn tiza chico" onClick={() => setSealed(Math.min(v.myMax, sealed + 5))}>+5</button>
                <button class="btn tiza chico" onClick={() => setSealed(Math.min(v.myMax, sealed + 50))}>+50</button>
              </div>
              <button class="btn ancho" disabled={sealed < lot.base || sealed > v.myMax} onClick={() => act({ t: 'bid', amount: sealed })}>Mandar mi oferta</button>
            </div>
          ) : <p class="muted small">Ofertas: {v.sealedBy.length} de {v.eligible.length}.</p>}
          {isHost && <button class="btn tiza chico" onClick={() => hostAct({ t: 'sell' })}>Cerrar con lo que hay</button>}
        </>
      ) : (
        <>
          <h2 class="phase-title" style={{ fontSize: '40px' }}>{v.bid ? `${nameOf(seats, v.bid.by)}: ${v.bid.amount} M` : 'Sin ofertas'}</h2>
          {local ? (
            <div class="panel">
              <p>¿Quién puja? Pueden pujar: {v.eligible.map((p) => nameOf(seats, p)).join(', ') || 'nadie'}.</p>
              <SeatPick seats={seats} ids={v.eligible} value={who} onPick={setWho} />
              {who && (
                <div class="btn-row" style={{ marginTop: '10px' }}>
                  {[0, 5, 20, 50].map((x) => <button class="btn tiza chico" onClick={() => hostAct({ t: 'bid', amount: min + x, pid: who })}>{min + x} M</button>)}
                </div>
              )}
            </div>
          ) : me && v.canBid ? (
            <div class="btn-row">
              {[0, 5, 20, 50].filter((x) => min + x <= v.myMax).map((x) => <button class="btn chico" onClick={() => act({ t: 'bid', amount: min + x })}>{min + x} M</button>)}
            </div>
          ) : me ? <p class="muted small">{v.eligible.includes(me) ? 'Vas ganando o no te alcanza para subir.' : 'Ya tienes este puesto completo o no te alcanza.'}</p> : null}
          {isHost && <button class="btn rojo ancho" onClick={() => hostAct({ t: 'sell' })}>{v.bid ? 'A la una, a las dos... ¡Vendido!' : 'Nadie lo quiere'}</button>}
        </>
      )}
      <Plata v={v} seats={seats} />
    </div>
  );
}

function Plata({ v, seats }: { v: SView; seats: GameUIProps['seats'] }) {
  return (
    <div class="panel">
      <h3 style={{ marginBottom: '6px' }}>Plata y plantel</h3>
      <ul class="list-plain">
        {v.ids.map((id) => <li class="row between"><span>{nameOf(seats, id)}</span><span class="small">{v.budget[id]} M, {v.teams[id].length} de 11</span></li>)}
      </ul>
    </div>
  );
}

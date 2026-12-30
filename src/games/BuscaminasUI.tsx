import type { GameUIProps } from '../core/types';
import type { BAction, BView } from './buscaminas';
import { Kicker, Points, colorOf, nameOf } from '../ui/kit';

export function BuscaminasUI({ view: v, me, seats, mode, act, hostAct, isHost }: GameUIProps<BView, BAction>) {
  const local = mode === 'local';
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;
  const mine = v.phase === 'play' && (local || me === v.turn);
  const send = local ? hostAct : act;
  return (
    <div class="stack">
      <Kicker>Buscaminas, tablero {v.idx + 1} de {v.total}</Kicker>
      <div class="panel"><p class="small muted">Categoría</p><h3>{v.label}</h3><p class="small muted">12 la cumplen, 4 son bombas.</p></div>
      <h2 class="phase-title" style={{ fontSize: '40px' }}>
        {v.phase === 'done' ? 'Tablero terminado' : !local && me === v.turn ? 'Te toca elegir' : `Elige ${nameOf(seats, v.turn)}`}
      </h2>
      <div class="minas">
        {v.tiles.map((t, i) => (
          <button class={'mina' + (t.good === true ? ' buena' : t.good === false ? ' bomba-c' : '') + (t.open ? ' abierta' : '')}
            disabled={!mine || t.open} onClick={() => send({ t: 'open', i })}
            style={t.open && t.by ? { borderColor: colorOf(seats, t.by) } : undefined}>
            <span>{t.name}</span>
            {t.good === false && <span class="small">bomba</span>}
          </button>
        ))}
      </div>
      <p class="small muted">Los datos salen de Wikidata. Si el grupo sabe que uno está mal, decidan entre ustedes.</p>
      <Points seats={seats} points={v.points} />
      {v.phase === 'done' && (isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>{v.idx + 1 >= v.total ? 'Ver resultado' : 'Siguiente tablero'}</button> : <p class="muted small">Esperando al anfitrión.</p>)}
    </div>
  );
}

import { useState } from 'preact/hooks';
import type { GameUIProps } from '../core/types';
import type { TAction, TView } from './tutti';
import { normalize } from '../data/normalize';
import { Kicker, Points, Reloj, Waiting, nameOf } from '../ui/kit';

export function TuttiUI({ view: v, me, seats, act, hostAct, isHost }: GameUIProps<TView, TAction>) {
  const [ans, setAns] = useState<string[]>([]);
  const title = v.variant === 'frutti' ? 'Tutti frutti' : 'Tutti factos';
  const head = <Kicker>{title}, letra {v.idx + 1} de {v.total}</Kicker>;
  if (v.phase === 'end') return <Points seats={seats} points={v.points} title="Resultado final" />;

  if (v.phase === 'write') {
    if (me && !v.sent) {
      return (
        <div class="stack">
          {head}
          <div class="letra-grande" aria-label={`Letra ${v.letter}`}>{v.letter}</div>
          <Reloj seconds={v.seconds} runKey={v.idx + (me ?? '')} />
          <form class="stack" onSubmit={(e) => { e.preventDefault(); act({ t: 'write', answers: ans }); setAns([]); }}>
            {v.cats.map((c, i) => (
              <div class="field">
                <label>{c.n}{c.sub ? ' (se vota)' : ''}</label>
                <input class="in" maxLength={60} autoComplete="off" value={ans[i] ?? ''} placeholder={`Con ${v.letter}`}
                  onInput={(e) => { const a = [...ans]; a[i] = (e.target as HTMLInputElement).value; setAns(a); }} />
              </div>
            ))}
            <button class="btn ancho">¡Basta! Mandar</button>
          </form>
          <p class="small muted">Vale el nombre como se le conoce: Messi para la M, no Lionel para la L. Si hay duda, decide el grupo.</p>
        </div>
      );
    }
    return (
      <div class="stack">
        {head}
        <div class="letra-grande">{v.letter}</div>
        <h2 class="phase-title">Escribiendo</h2>
        <Waiting seats={seats} pending={v.pending} />
        {isHost && <button class="btn rojo" onClick={() => hostAct({ t: 'basta' })}>Cortar la letra</button>}
      </div>
    );
  }

  // Revisión
  const answers = v.answers ?? {};
  return (
    <div class="stack">
      {head}
      <h2 class="phase-title">Letra {v.letter}</h2>
      <p class="muted">Único 10, repetido 5, vacío o que no empieza con {v.letter}: 0.{v.variant === 'factos' ? ' En las que se votan, la mejor vale 20.' : ''}</p>
      {v.cats.map((c, ci) => (
        <div class="panel">
          <h3 style={{ marginBottom: '6px' }}>{c.n}</h3>
          <ul class="list-plain">
            {v.ids.map((id) => {
              const a = answers[id]?.[ci] ?? '';
              const badK = v.bad.includes(`${id}:${ci}`);
              const k = normalize(a);
              const isBest = c.sub && a && v.best[ci] === k;
              return (
                <li class="row between">
                  <span><b>{nameOf(seats, id)}</b>: <span style={{ textDecoration: badK ? 'line-through' : 'none' }}>{a || '—'}</span>{isBest ? <span class="tag"> la mejor</span> : null}</span>
                  {isHost && a && (
                    <span class="row">
                      {c.sub && !badK && <button class="btn tiza chico" onClick={() => hostAct({ t: 'best', cat: ci, key: k })}>La mejor</button>}
                      <button class="btn tiza chico" onClick={() => hostAct({ t: 'toggle', pid: id, cat: ci })}>{badK ? 'Vale' : 'No vale'}</button>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {v.round && (
        <div class="panel">
          <h3>Esta letra</h3>
          <p>{v.ids.map((id) => `${nameOf(seats, id)} ${v.round![id]}`).join(', ')}</p>
        </div>
      )}
      <Points seats={seats} points={v.points} />
      {isHost ? <button class="btn ancho" onClick={() => hostAct({ t: 'next' })}>Sumar y seguir</button> : <p class="muted small">El anfitrión revisa y suma.</p>}
    </div>
  );
}

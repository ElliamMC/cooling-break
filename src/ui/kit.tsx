import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import type { PID, Seat } from '../core/types';

export const COLORS = ['#f2c94c', '#e0533d', '#3e7cc9', '#ede8d8', '#7fc29b', '#e39bd0', '#f29a4c', '#9db4ff', '#c9e26b', '#5fd4d4', '#d9a66c', '#b48cf2'];
export const colorOf = (seats: Seat[], id: PID) => COLORS[Math.max(0, seats.findIndex((s) => s.id === id)) % COLORS.length];
export const nameOf = (seats: Seat[], id: PID | null | undefined) => seats.find((s) => s.id === id)?.name ?? '—';
export const withNames = (seats: Seat[], text: string) => text.replace(/@([\w-]+)/g, (_, id) => nameOf(seats, id));

export function Dot({ seats, id }: { seats: Seat[]; id: PID }) {
  const n = nameOf(seats, id);
  return <span class="dot" style={{ background: colorOf(seats, id) }}>{n.slice(0, 1).toUpperCase()}</span>;
}

export function SeatPick({ seats, ids, value, onPick, disabled, done = [], out = [] }: {
  seats: Seat[]; ids?: PID[]; value?: PID | null; onPick?: (id: PID) => void; disabled?: (id: PID) => boolean; done?: PID[]; out?: PID[];
}) {
  const list = ids ?? seats.map((s) => s.id);
  return (
    <div class="seats">
      {list.map((id) => {
        const off = out.includes(id) || disabled?.(id);
        return (
          <button
            type="button"
            class={'seat' + (out.includes(id) ? ' fuera' : '') + (done.includes(id) ? ' listo' : '')}
            aria-pressed={value === id}
            disabled={!onPick || off}
            onClick={() => onPick?.(id)}
          >
            <Dot seats={seats} id={id} />
            <span>{nameOf(seats, id)}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Lista de quién falta por mirar o responder. */
export function Waiting({ seats, pending, label = 'Faltan' }: { seats: Seat[]; pending: PID[]; label?: string }) {
  if (!pending.length) return null;
  return (
    <p class="muted small">
      {label}: {pending.map((p) => nameOf(seats, p)).join(', ')}
    </p>
  );
}

/** Carta secreta: se toca para verla y se vuelve a tapar. */
export function Sobre({ que, texto, pista, malo, startOpen = false }: { que: string; texto: string; pista?: string; malo?: boolean; startOpen?: boolean }) {
  const [abierto, setAbierto] = useState(startOpen);
  if (!abierto)
    return (
      <button type="button" class="sobre tapado" style={{ width: '100%' }} onClick={() => setAbierto(true)}>
        <span class="que" style={{ color: 'var(--tiza-suave)' }}>Toca para ver tu carta</span>
        <span class="texto" style={{ fontSize: '40px' }}>Sobre cerrado</span>
        <span class="small muted">Que nadie más mire</span>
      </button>
    );
  return (
    <div class={'sobre' + (malo ? ' malo' : '')} onClick={() => setAbierto(false)} role="button" tabIndex={0}>
      <span class="que">{que}</span>
      <span class="texto">{texto}</span>
      {pista && <span class="pista">Pista: {pista}</span>}
      <span class="small" style={{ marginTop: '10px', opacity: 0.7 }}>Toca para tapar</span>
    </div>
  );
}

export function Points({ seats, points, title = 'Tabla' }: { seats: Seat[]; points: Record<PID, number>; title?: string }) {
  const rows = Object.entries(points).sort((a, b) => b[1] - a[1]);
  const max = rows[0]?.[1] ?? 0;
  return (
    <div class="panel">
      <h3 style={{ marginBottom: '8px' }}>{title}</h3>
      <table class="tabla">
        <tbody>
          {rows.map(([id, p]) => (
            <tr class={p === max && max > 0 ? 'lider' : ''}>
              <td><span class="row"><Dot seats={seats} id={id} /> {nameOf(seats, id)}</span></td>
              <td class="pts">{p}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Reloj de cuenta regresiva que corre en cada pantalla (no decide nada, solo ayuda). */
export function Reloj({ seconds, runKey, onEnd }: { seconds: number; runKey: string | number; onEnd?: () => void }) {
  const [left, setLeft] = useState(seconds);
  const [on, setOn] = useState(false);
  const end = useRef(onEnd);
  end.current = onEnd;
  useEffect(() => { setLeft(seconds); setOn(false); }, [runKey, seconds]);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => setLeft((l) => {
      if (l <= 1) { clearInterval(t); setOn(false); end.current?.(); return 0; }
      return l - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [on]);
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0');
  return (
    <div class="row">
      <span class={'reloj' + (left <= 10 ? ' bajo' : '')}>{mm}:{ss}</span>
      <button class="btn tiza chico" type="button" onClick={() => (left === 0 ? (setLeft(seconds), setOn(true)) : setOn(!on))}>
        {on ? 'Pausar' : left === 0 ? 'Otra vez' : left === seconds ? 'Empezar reloj' : 'Seguir'}
      </button>
    </div>
  );
}

export function TextAnswer({ label, placeholder, onSend, sent, multiline }: {
  label: string; placeholder?: string; onSend: (t: string) => void; sent?: string | null; multiline?: boolean;
}) {
  const [v, setV] = useState('');
  if (sent) return <div class="banner">Enviado: <b>{sent}</b></div>;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (v.trim()) onSend(v.trim()); }} class="stack">
      <div class="field">
        <label>{label}</label>
        {multiline ? (
          <textarea class="in" value={v} placeholder={placeholder} onInput={(e) => setV((e.target as HTMLTextAreaElement).value)} maxLength={140} />
        ) : (
          <input class="in" value={v} placeholder={placeholder} onInput={(e) => setV((e.target as HTMLInputElement).value)} maxLength={80} autoComplete="off" />
        )}
      </div>
      <button class="btn ancho" type="submit" disabled={!v.trim()}>Enviar</button>
    </form>
  );
}

export function Kicker({ children }: { children: ComponentChildren }) {
  return <div class="kicker">{children}</div>;
}

export function Orden({ seats, order }: { seats: Seat[]; order: PID[] }) {
  return (
    <div class="orden">
      {order.map((id, i) => (
        <>
          {i > 0 && <span class="sep">›</span>}
          <span class={'paso' + (i === 0 ? ' primero' : '')}>{nameOf(seats, id)}</span>
        </>
      ))}
    </div>
  );
}

export function Toast({ text }: { text: string | null }) {
  return text ? <div class="toast" role="status">{text}</div> : null;
}

import { useEffect, useRef, useState } from 'preact/hooks';

/** Un trazo: color, grosor y puntos x,y en un lienzo de 400 x 300. */
export interface Stroke { c: number; w: number; p: number[] }
export type Drawing = Stroke[];

export const INK = ['#ede8d8', '#f2c94c', '#e0533d', '#3e7cc9', '#7fc29b', '#17322a'];
const W = 400, H = 300, MAX_POINTS = 6000;

export function countPoints(d: Drawing) { return d.reduce((n, s) => n + s.p.length / 2, 0); }

/** Limpia un dibujo que llega por la red: colores válidos, números dentro del lienzo y tope de puntos. */
export function sanitize(d: unknown): Drawing {
  if (!Array.isArray(d)) return [];
  const out: Drawing = [];
  let total = 0;
  for (const s of d.slice(0, 400)) {
    if (!s || !Array.isArray(s.p)) continue;
    const p = (s.p as unknown[]).slice(0, 2000).map((v) => Math.max(0, Math.min(W, Math.round(Number(v) || 0))));
    if (p.length < 2) continue;
    total += p.length / 2;
    if (total > MAX_POINTS) break;
    out.push({ c: Math.max(0, Math.min(INK.length - 1, s.c | 0)), w: Math.max(2, Math.min(24, s.w | 0)), p });
  }
  return out;
}

export function DrawView({ d, label }: { d: Drawing; label?: string }) {
  return (
    <svg class="dibujo" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label ?? 'Dibujo'}>
      <rect width={W} height={H} fill="#21423a" />
      {d.map((s) => {
        const pts = [];
        for (let i = 0; i < s.p.length; i += 2) pts.push(`${s.p[i]},${s.p[i + 1]}`);
        if (pts.length === 1) return <circle cx={s.p[0]} cy={s.p[1]} r={s.w / 2} fill={INK[s.c]} />;
        return <polyline points={pts.join(' ')} fill="none" stroke={INK[s.c]} stroke-width={s.w} stroke-linecap="round" stroke-linejoin="round" />;
      })}
    </svg>
  );
}

export function DrawPad({ onDone, doneLabel = 'Listo, mandar dibujo' }: { onDone: (d: Drawing) => void; doneLabel?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [strokes, setStrokes] = useState<Drawing>([]);
  const [color, setColor] = useState(0);
  const [width, setWidth] = useState(5);
  const cur = useRef<Stroke | null>(null);

  const redraw = (list: Drawing) => {
    const cv = ref.current;
    if (!cv) return;
    const g = cv.getContext('2d')!;
    g.fillStyle = '#21423a';
    g.fillRect(0, 0, W, H);
    for (const s of list) {
      g.strokeStyle = INK[s.c];
      g.fillStyle = INK[s.c];
      g.lineWidth = s.w;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.beginPath();
      g.moveTo(s.p[0], s.p[1]);
      if (s.p.length === 2) { g.arc(s.p[0], s.p[1], s.w / 2, 0, Math.PI * 2); g.fill(); continue; }
      for (let i = 2; i < s.p.length; i += 2) g.lineTo(s.p[i], s.p[i + 1]);
      g.stroke();
    }
  };
  useEffect(() => redraw(strokes), [strokes]);

  const pos = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [Math.round(((e.clientX - r.left) / r.width) * W), Math.round(((e.clientY - r.top) / r.height) * H)];
  };
  const down = (e: PointerEvent) => {
    if (countPoints(strokes) > MAX_POINTS) return;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    cur.current = { c: color, w: width, p: pos(e) };
    redraw([...strokes, cur.current]);
  };
  const move = (e: PointerEvent) => {
    const s = cur.current;
    if (!s) return;
    const [x, y] = pos(e);
    const lx = s.p[s.p.length - 2], ly = s.p[s.p.length - 1];
    if (Math.abs(x - lx) + Math.abs(y - ly) < 3) return;
    s.p.push(x, y);
    redraw([...strokes, s]);
  };
  const up = () => {
    if (cur.current) setStrokes([...strokes, cur.current]);
    cur.current = null;
  };

  return (
    <div class="stack">
      <canvas ref={ref} width={W} height={H} class="lienzo" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up}
        aria-label="Lienzo para dibujar" />
      <div class="row" style={{ flexWrap: 'wrap', gap: '8px' }}>
        {INK.map((c, i) => (
          <button type="button" class={'tinta' + (i === color ? ' on' : '')} style={{ background: c }} aria-label={i === INK.length - 1 ? 'Borrador' : `Color ${i + 1}`} onClick={() => setColor(i)} />
        ))}
        {[3, 6, 14].map((w) => <button type="button" class={'btn tiza chico' + (w === width ? ' on' : '')} onClick={() => setWidth(w)}>{w === 3 ? 'Fino' : w === 6 ? 'Medio' : 'Grueso'}</button>)}
      </div>
      <div class="btn-row">
        <button type="button" class="btn tiza chico" disabled={!strokes.length} onClick={() => setStrokes(strokes.slice(0, -1))}>Deshacer</button>
        <button type="button" class="btn tiza chico" disabled={!strokes.length} onClick={() => setStrokes([])}>Borrar todo</button>
      </div>
      <button type="button" class="btn ancho" onClick={() => onDone(strokes)}>{doneLabel}</button>
    </div>
  );
}

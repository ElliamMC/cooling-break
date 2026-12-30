/** Marca: formación 4-1-2 con fichas; el "1" es una gota (la pausa de hidratación). */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="7" y="7" width="50" height="50" rx="9" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="2" />
      <g fill="var(--amarillo)">
        {[15, 26.3, 37.7, 49].map((x) => <circle cx={x} cy="46" r="4.6" />)}
        <circle cx="24" cy="17" r="4.6" />
        <circle cx="40" cy="17" r="4.6" />
      </g>
      <path d="M32 24.5c3.4 4.2 5.2 7.1 5.2 9.4a5.2 5.2 0 0 1-10.4 0c0-2.3 1.8-5.2 5.2-9.4z" fill="var(--azul)" />
    </svg>
  );
}

export function Brand() {
  return (
    <a class="brand" href="#/" aria-label="Cooling Break, inicio">
      <LogoMark size={38} />
      <span class="brand-word">Cooling<br />Break</span>
    </a>
  );
}

/**
 * La pizarra de la portada: una cancha a tiza con el equipo en 4-1-2 (más el arquero).
 * Al entrar, las fichas vuelan a su lugar; al pasar el mouse, se mueven como una jugada.
 */
export function Cancha() {
  // x: 0-600 (de arco a arco), y: 0-400
  const fichas = [
    { x: 58, y: 200, k: 'gk' },
    { x: 165, y: 70 }, { x: 155, y: 160 }, { x: 155, y: 240 }, { x: 165, y: 330 },
    { x: 290, y: 200, k: 'gota' },
    { x: 425, y: 135 }, { x: 425, y: 265 },
  ];
  const mueve: Record<number, [number, number]> = { 1: [40, 18], 4: [40, -18], 5: [44, 0], 6: [52, 40], 7: [70, -30] };
  return (
    <div class="cancha-box">
      <svg class="cancha" viewBox="0 0 600 400" role="img" aria-label="Pizarra con una formación 4-1-2">
        <defs>
          <filter id="tiza" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
            <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" />
          </filter>
        </defs>
        <g filter="url(#tiza)">
        <rect pathLength={1} class="ln" x="12" y="12" width="576" height="376" rx="6" />
        <line pathLength={1} class="ln" x1="300" y1="12" x2="300" y2="388" />
        <circle pathLength={1} class="ln" cx="300" cy="200" r="52" />
        <rect pathLength={1} class="ln" x="12" y="110" width="88" height="180" />
        <rect pathLength={1} class="ln" x="12" y="160" width="32" height="80" />
        <rect pathLength={1} class="ln" x="500" y="110" width="88" height="180" />
        <rect pathLength={1} class="ln" x="556" y="160" width="32" height="80" />
        <path pathLength={1} class="ln" d="M100 165 a46 46 0 0 1 0 70" />
        <path pathLength={1} class="ln" d="M500 165 a46 46 0 0 0 0 70" />
        </g>
        <g class="marcador-pizarra" transform="translate(28 26)">
          <rect width="118" height="34" rx="5" fill="var(--pizarra-hondo)" stroke="var(--tiza)" stroke-opacity=".35" />
          <rect width="40" height="34" rx="5" fill="var(--tiza)" />
          <text x="20" y="24" text-anchor="middle" class="mp-min">30'</text>
          <circle cx="54" cy="17" r="4" fill="var(--rojo)" />
          <text x="64" y="23" class="mp-txt">Pausa</text>
        </g>
        <g filter="url(#tiza)">
          <path class="flecha" d="M300 180 C 340 120, 380 110, 420 128" />
          <path class="flecha" d="M432 270 C 480 250, 520 220, 548 204" />
          <path class="nota" d="M214 330 c 8 -10, 22 -10, 30 0 s 22 10, 30 0" />
        </g>
        <g opacity=".45">
          {[[520, 120], [515, 285], [470, 200]].map(([x, y]) => <circle cx={x} cy={y} r="13" fill="var(--rojo)" />)}
        </g>
        {fichas.map((f, i) => {
          const [hx, hy] = mueve[i] ?? [0, 0];
          const style = `--i:${i};--dx:${(i % 2 ? 1 : -1) * (120 + i * 20)}px;--dy:${(i % 3 - 1) * 140}px;--r:${(i - 4) * 25}deg;--hx:${hx}px;--hy:${hy}px`;
          return (
            <g class={'ficha-g' + (hx || hy ? ' mueve' : '')} style={style}>
              {f.k === 'gota' ? (
                <path class="f" fill="var(--azul)" transform={`translate(${f.x - 17} ${f.y - 24}) scale(1.1)`} d="M15.5 0c8 9.8 12.2 16.6 12.2 22a12.2 12.2 0 0 1-24.4 0C3.3 16.6 7.5 9.8 15.5 0z" />
              ) : (
                <circle class="f" cx={f.x} cy={f.y} r={f.k === 'gk' ? 15 : 17} fill={f.k === 'gk' ? 'var(--tiza)' : 'var(--amarillo)'} />
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

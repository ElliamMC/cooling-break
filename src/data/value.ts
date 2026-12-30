import type { Player } from './players';

/**
 * "Valor estimado Cooling Break" en millones de euros. No es el valor real de mercado:
 * sale de la fama, la edad y la posición, para que las subastas tengan precios con sentido.
 */
export function estValue(p: Player, year = new Date().getFullYear()): number {
  const base = p.t === 1 ? 70 : p.t === 2 ? 30 : 12;
  let f = 1;
  if (p.ret) f = p.t === 1 ? 1.1 : 0.9; // leyendas: precio de "carta histórica"
  else if (p.b) {
    const a = year - p.b;
    f = a <= 21 ? 0.9 : a <= 28 ? 1.2 : a <= 31 ? 1 : a <= 34 ? 0.6 : 0.35;
  }
  if (p.pos === 'DEL') f *= 1.2;
  else if (p.pos === 'POR') f *= 0.7;
  // variación fija por jugador para que no todos valgan lo mismo
  let h = 0;
  for (const c of p.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  f *= 0.8 + (h % 41) / 100;
  return Math.max(5, Math.round((base * f) / 5) * 5);
}

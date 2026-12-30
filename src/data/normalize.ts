/** Minúsculas, sin tildes ni signos, espacios simples. */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function lev(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

/**
 * ¿La respuesta escrita coincide con el nombre? Acepta el nombre completo,
 * el apellido solo (última o penúltima palabra larga), y pequeños errores de tipeo.
 */
export function sameName(answer: string, name: string, aliases: string[] = []): boolean {
  const a = normalize(answer);
  if (a.length < 2) return false;
  for (const cand of [name, ...aliases]) {
    const c = normalize(cand);
    if (!c) continue;
    if (a === c) return true;
    const tol = c.length >= 8 ? 2 : c.length >= 5 ? 1 : 0;
    if (lev(a, c) <= tol) return true;
    const words = c.split(' ').filter((w) => w.length >= 3);
    for (const w of words.slice(-2)) {
      if (a === w) return true;
      if (w.length >= 6 && lev(a, w) <= 1) return true;
    }
  }
  return false;
}

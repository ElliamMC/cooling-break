/** En el modo de prueba (?bus=local) cada pestaña es un "celular" distinto: se guarda por pestaña. */
const test = typeof location !== 'undefined' && new URLSearchParams(location.search).get('bus') === 'local';
const mem = new Map<string, string>();
export const store = {
  getItem(k: string): string | null {
    try { return (test ? sessionStorage : localStorage).getItem(k); } catch { return mem.get(k) ?? null; }
  },
  setItem(k: string, v: string) {
    try { (test ? sessionStorage : localStorage).setItem(k, v); } catch { mem.set(k, v); }
  },
};

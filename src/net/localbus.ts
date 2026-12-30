/**
 * Canal de prueba que funciona entre pestañas del mismo navegador (BroadcastChannel).
 * Se activa con ?bus=local en la dirección. Sirve para probar el modo online sin internet.
 */
export function localChannel(name: string, cfg: any) {
  const key = cfg.config.presence.key as string;
  const bc = new BroadcastChannel(name);
  const handlers: { type: string; event: string; cb: (x: any) => void }[] = [];
  const peers: Record<string, any> = {};
  let meta: any = null;
  const fire = (type: string, event: string, x: any) => handlers.filter((h) => h.type === type && h.event === event).forEach((h) => h.cb(x));
  bc.onmessage = (e) => {
    const m = e.data;
    if (m.k === 'pres') {
      peers[m.key] = m.meta;
      if (!m.reply && meta) bc.postMessage({ k: 'pres', key, meta, reply: true });
      fire('presence', 'sync', {});
    } else if (m.k === 'leave') {
      delete peers[m.key];
      fire('presence', 'sync', {});
    } else if (m.k === 'b') fire('broadcast', m.event, { payload: m.payload });
  };
  addEventListener('beforeunload', () => bc.postMessage({ k: 'leave', key }));
  const ch = {
    on(type: string, f: { event: string }, cb: any) { handlers.push({ type, event: f.event, cb }); return ch; },
    subscribe(cb: (s: string) => void) { setTimeout(() => cb('SUBSCRIBED'), 10); return ch; },
    async track(m: any) { meta = m; peers[key] = m; bc.postMessage({ k: 'pres', key, meta }); fire('presence', 'sync', {}); },
    presenceState() { return Object.fromEntries(Object.entries(peers).map(([k, v]) => [k, [v]])); },
    send(m: { event: string; payload: any }) { bc.postMessage({ k: 'b', event: m.event, payload: m.payload }); return Promise.resolve('ok'); },
    unsubscribe() { bc.postMessage({ k: 'leave', key }); bc.close(); },
  };
  return ch;
}

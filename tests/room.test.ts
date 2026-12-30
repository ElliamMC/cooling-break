import { describe, it, expect } from 'vitest';
import { Room } from '../src/net/room';

/** Canal falso que imita broadcast + presence de Supabase en memoria. */
class Bus {
  chans: FakeCh[] = [];
}
class FakeCh {
  handlers: { type: string; event: string; cb: (x: any) => void }[] = [];
  meta: any = null;
  constructor(public bus: Bus, public name: string, public key: string) { bus.chans.push(this); }
  on(type: string, f: { event: string }, cb: any) { this.handlers.push({ type, event: f.event, cb }); return this; }
  subscribe(cb: (s: string) => void) { setTimeout(() => cb('SUBSCRIBED'), 0); return this; }
  async track(meta: any) { this.meta = meta; this.syncAll(); }
  presenceState() {
    const st: Record<string, any[]> = {};
    for (const c of this.bus.chans) if (c.name === this.name && c.meta) st[c.key] = [c.meta];
    return st;
  }
  syncAll() { for (const c of this.bus.chans) if (c.name === this.name) c.handlers.filter((h) => h.type === 'presence').forEach((h) => h.cb({})); }
  send(m: { event: string; payload: any }) {
    for (const c of this.bus.chans) if (c !== this && c.name === this.name)
      c.handlers.filter((h) => h.type === 'broadcast' && h.event === m.event).forEach((h) => setTimeout(() => h.cb({ payload: JSON.parse(JSON.stringify(m.payload)) }), 0));
    return Promise.resolve('ok');
  }
  unsubscribe() { this.bus.chans = this.bus.chans.filter((c) => c !== this); this.syncAll(); }
}

const tick = (ms = 30) => new Promise((r) => setTimeout(r, ms));

describe('sala online', () => {
  it('el anfitrión manda a cada uno solo su vista; las acciones llegan cifradas', async () => {
    const bus = new Bus();
    Room.channelFactory = (name, cfg) => new FakeCh(bus, name, cfg.config.presence.key);
    const host = await Room.open('ABCD', { id: 'h', name: 'Host' }, true);
    const a = await Room.open('ABCD', { id: 'a', name: 'Ana' }, false);
    const b = await Room.open('ABCD', { id: 'b', name: 'Beto' }, false);
    await tick();
    expect(host.peers.size).toBe(3);

    const gotA: any[] = [], gotB: any[] = [], lobbies: any[] = [];
    a.onView((v) => gotA.push(v));
    b.onView((v) => gotB.push(v));
    a.onLobby((l) => lobbies.push(l));
    host.publishLobby({ code: 'ABCD', hostId: 'h', seats: [], game: 'impostor', opts: {}, started: true, match: 1 });
    await host.sendView('a', 1, { carta: 'Messi' });
    await host.sendView('b', 1, { carta: 'IMPOSTOR' });
    await tick(60);
    expect(lobbies[0].game).toBe('impostor');
    expect(gotA).toEqual([{ match: 1, view: { carta: 'Messi' } }]);
    expect(gotB).toEqual([{ match: 1, view: { carta: 'IMPOSTOR' } }]);

    const acts: any[] = [];
    host.onAction((from, act) => acts.push([from, act]));
    await a.sendAction({ t: 'vote', target: 'b' });
    await tick(60);
    expect(acts).toEqual([['a', { t: 'vote', target: 'b' }]]);
    Room.channelFactory = null;
  });
});

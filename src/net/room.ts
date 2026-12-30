import { store } from './store';
import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js';
import { genKeys, deriveKey, seal, open, exportPriv, importPriv, type Box } from './crypto';
import type { Opts, Seat } from '../core/types';

const SB_URL = 'https://gnhowlvtehzllkmflkat.supabase.co';
const SB_KEY = 'sb_publishable_g5KNytS1-1O0qLyoOf0VZQ__07F4ofw';

let client: SupabaseClient | null = null;
const sb = () => (client ??= createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 30 } } }));

export interface Me { id: string; name: string }
export interface Lobby {
  code: string;
  hostId: string;
  seats: Seat[];
  game: string | null;
  opts: Opts;
  started: boolean;
  /** Cambia en cada partida nueva para que los jugadores sepan que hay estado nuevo. */
  match: number;
}
export interface Peer { id: string; name: string; pub: JsonWebKey; host: boolean }

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const newCode = () => Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');

export function getMe(): Me | null {
  try {
    return JSON.parse(store.getItem('cb:me') || 'null');
  } catch {
    return null;
  }
}
export function setMe(name: string): Me {
  const prev = getMe();
  const me = { id: prev?.id || crypto.randomUUID().slice(0, 8), name: name.trim().slice(0, 18) };
  try { store.setItem('cb:me', JSON.stringify(me)); } catch { /* sin almacenamiento */ }
  return me;
}

async function loadKeys(code: string) {
  try {
    const raw = store.getItem('cb:keys:' + code);
    if (raw) {
      const k = JSON.parse(raw);
      return { pub: k.pub as JsonWebKey, priv: await importPriv(k.priv) };
    }
  } catch { /* nuevas */ }
  const k = await genKeys();
  try { store.setItem('cb:keys:' + code, JSON.stringify({ pub: k.pub, priv: await exportPriv(k.priv) })); } catch { /* ok */ }
  return k;
}

type Fn<T> = (x: T) => void;

export class Room {
  /** Solo para pruebas: reemplaza el canal de Supabase. */
  static channelFactory: ((name: string, cfg: any) => any) | null = null;
  code: string;
  me: Me;
  isHost: boolean;
  peers = new Map<string, Peer>();
  lobby: Lobby | null = null;
  status: 'connecting' | 'live' | 'lost' = 'connecting';
  private ch!: RealtimeChannel;
  private keys!: { pub: JsonWebKey; priv: CryptoKey };
  private shared = new Map<string, { pubKey: string; key: CryptoKey }>();
  private lobbyFns: Fn<Lobby>[] = [];
  private viewFns: Fn<{ match: number; view: unknown }>[] = [];
  private actFns: ((from: string, a: unknown, asHost: boolean) => void)[] = [];
  private peerFns: Fn<Peer[]>[] = [];
  private statusFns: Fn<Room['status']>[] = [];
  private syncFns: Fn<string>[] = [];
  private beat: any;

  private constructor(code: string, me: Me, isHost: boolean) {
    this.code = code;
    this.me = me;
    this.isHost = isHost;
  }

  static async open(code: string, me: Me, isHost: boolean): Promise<Room> {
    const r = new Room(code.toUpperCase(), me, isHost);
    r.keys = await loadKeys(r.code);
    await r.connect();
    return r;
  }

  private async keyFor(peerId: string): Promise<CryptoKey | null> {
    const p = this.peers.get(peerId);
    if (!p) return null;
    const tag = JSON.stringify(p.pub);
    const c = this.shared.get(peerId);
    if (c && c.pubKey === tag) return c.key;
    const key = await deriveKey(this.keys.priv, p.pub);
    this.shared.set(peerId, { pubKey: tag, key });
    return key;
  }

  private hostId(): string | null {
    if (this.isHost) return this.me.id;
    if (this.lobby) return this.lobby.hostId;
    for (const p of this.peers.values()) if (p.host) return p.id;
    return null;
  }

  private setStatus(s: Room['status']) {
    this.status = s;
    this.statusFns.forEach((f) => f(s));
  }

  private connect(): Promise<void> {
    return new Promise((resolve) => {
      const cfg = { config: { broadcast: { self: false }, presence: { key: this.me.id } } };
      const ch = (Room.channelFactory ? Room.channelFactory('cb-' + this.code, cfg) : sb().channel('cb-' + this.code, cfg)) as RealtimeChannel;
      this.ch = ch;
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState() as Record<string, any[]>;
        this.peers.clear();
        for (const [id, metas] of Object.entries(st)) {
          const m = metas[metas.length - 1];
          if (m?.pub) this.peers.set(id, { id, name: m.name, pub: m.pub, host: !!m.host });
        }
        this.peerFns.forEach((f) => f([...this.peers.values()]));
      });
      ch.on('broadcast', { event: 'lobby' }, ({ payload }) => {
        if (this.isHost) return;
        this.lobby = payload as Lobby;
        this.lobbyFns.forEach((f) => f(this.lobby!));
      });
      ch.on('broadcast', { event: 'v' }, async ({ payload }) => {
        if (payload.to !== this.me.id || this.isHost) return;
        const hid = this.hostId();
        if (!hid) return;
        const key = await this.keyFor(hid);
        if (!key) return;
        try {
          const data = await open<{ match: number; view: unknown }>(key, payload.box as Box);
          this.viewFns.forEach((f) => f(data));
        } catch { /* clave vieja: pedir de nuevo */ this.requestSync(); }
      });
      ch.on('broadcast', { event: 'a' }, async ({ payload }) => {
        if (!this.isHost) return;
        const key = await this.keyFor(payload.from);
        if (!key) return;
        try {
          const { a, asHost } = await open<{ a: unknown; asHost: boolean }>(key, payload.box as Box);
          this.actFns.forEach((f) => f(payload.from, a, asHost));
        } catch { /* ignorar */ }
      });
      ch.on('broadcast', { event: 'sync' }, ({ payload }) => {
        if (this.isHost) this.syncFns.forEach((f) => f(payload.from));
      });
      ch.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          await ch.track({ name: this.me.name, pub: this.keys.pub, host: this.isHost });
          this.setStatus('live');
          if (!this.isHost) this.requestSync();
          resolve();
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          this.setStatus('lost');
          resolve();
        }
      });
      this.beat = setInterval(() => {
        if (this.isHost && this.lobby) this.ch.send({ type: 'broadcast', event: 'lobby', payload: this.lobby });
      }, 4000);
    });
  }

  requestSync() {
    this.ch?.send({ type: 'broadcast', event: 'sync', payload: { from: this.me.id } });
  }

  // ---- anfitrión ----
  publishLobby(l: Lobby) {
    this.lobby = l;
    this.ch.send({ type: 'broadcast', event: 'lobby', payload: l });
  }
  async sendView(to: string, match: number, view: unknown) {
    if (to === this.me.id) return;
    const key = await this.keyFor(to);
    if (!key) return;
    const box = await seal(key, { match, view });
    this.ch.send({ type: 'broadcast', event: 'v', payload: { to, box } });
  }

  // ---- jugador ----
  async sendAction(a: unknown, asHost = false) {
    const hid = this.hostId();
    if (!hid) return;
    const key = await this.keyFor(hid);
    if (!key) return;
    const box = await seal(key, { a, asHost });
    this.ch.send({ type: 'broadcast', event: 'a', payload: { from: this.me.id, box } });
  }

  onLobby(f: Fn<Lobby>) { this.lobbyFns = [f]; }
  onView(f: Fn<{ match: number; view: unknown }>) { this.viewFns = [f]; }
  onAction(f: (from: string, a: unknown, asHost: boolean) => void) { this.actFns = [f]; }
  onPeers(f: Fn<Peer[]>) { this.peerFns.push(f); }
  onStatus(f: Fn<Room['status']>) { this.statusFns.push(f); }
  onSyncRequest(f: Fn<string>) { this.syncFns = [f]; }

  leave() {
    clearInterval(this.beat);
    this.ch?.unsubscribe();
  }
}

// ---- guardado del anfitrión (si recarga la página, la sala sigue) ----
export interface HostSave { lobby: Lobby; state: unknown }
export function saveHost(code: string, data: HostSave) {
  try { store.setItem('cb:host:' + code, JSON.stringify(data)); } catch { /* lleno */ }
}
export function loadHost(code: string): HostSave | null {
  try { return JSON.parse(store.getItem('cb:host:' + code) || 'null'); } catch { return null; }
}

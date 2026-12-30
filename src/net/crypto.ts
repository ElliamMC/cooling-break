/** Cifrado de punta a punta entre el anfitrión y cada jugador (ECDH P-256 + AES-GCM). */
const subtle = globalThis.crypto.subtle;

export interface KeyPair { pub: JsonWebKey; priv: CryptoKey }

export async function genKeys(): Promise<KeyPair> {
  const k = await subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  return { pub: await subtle.exportKey('jwk', k.publicKey), priv: k.privateKey };
}

export async function exportPriv(priv: CryptoKey): Promise<JsonWebKey> {
  return subtle.exportKey('jwk', priv);
}
export async function importPriv(jwk: JsonWebKey): Promise<CryptoKey> {
  return subtle.importKey('jwk', jwk, { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
}

export async function deriveKey(priv: CryptoKey, otherPub: JsonWebKey): Promise<CryptoKey> {
  const pub = await subtle.importKey('jwk', otherPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  return subtle.deriveKey({ name: 'ECDH', public: pub }, priv, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

const b64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]);
  return btoa(s);
};
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

export interface Box { iv: string; ct: string }

export async function seal(key: CryptoKey, data: unknown): Promise<Box> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const ct = await subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)));
  return { iv: b64(iv), ct: b64(new Uint8Array(ct)) };
}

export async function open<T = unknown>(key: CryptoKey, box: Box): Promise<T> {
  const pt = await subtle.decrypt({ name: 'AES-GCM', iv: unb64(box.iv) }, key, unb64(box.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

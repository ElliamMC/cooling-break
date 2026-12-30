import { describe, it, expect } from 'vitest';
import { genKeys, deriveKey, seal, open } from '../src/net/crypto';

describe('cifrado', () => {
  it('lo que el anfitrión cifra para A, A lo abre y B no', async () => {
    const host = await genKeys(), a = await genKeys(), b = await genKeys();
    const hostToA = await deriveKey(host.priv, a.pub);
    const aFromHost = await deriveKey(a.priv, host.pub);
    const bFromHost = await deriveKey(b.priv, host.pub);
    const box = await seal(hostToA, { carta: 'Eres el impostor' });
    expect(await open(aFromHost, box)).toEqual({ carta: 'Eres el impostor' });
    await expect(open(bFromHost, box)).rejects.toBeTruthy();
  });
});

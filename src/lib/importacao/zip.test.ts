import { describe, expect, it } from 'vitest';
import { conferirZip, LIMITE_DESCOMPACTADO } from './zip';

/** ZIP mínimo com uma entrada que declara `tamanho` bytes descompactados (o conteúdo não importa: nada é aberto). */
function zipDeMentira(tamanho: number, nome = 'a.xml'): Uint8Array {
  const n = new TextEncoder().encode(nome);
  const central = new Uint8Array(46 + n.length);
  const c = new DataView(central.buffer);
  c.setUint32(0, 0x02014b50, true);
  c.setUint32(24, tamanho, true);
  c.setUint16(28, n.length, true);
  central.set(n, 46);
  const fim = new Uint8Array(22);
  const f = new DataView(fim.buffer);
  f.setUint32(0, 0x06054b50, true);
  f.setUint16(10, 1, true);
  f.setUint32(12, central.length, true);
  f.setUint32(16, 0, true);
  return Uint8Array.from([...central, ...fim]);
}

describe('conferirZip', () => {
  it('aceita um ZIP pequeno', () => expect(conferirZip(zipDeMentira(50_000))).toEqual({ ok: true }));
  it('recusa conteúdo que explode depois de aberto', () => {
    const r = conferirZip(zipDeMentira(LIMITE_DESCOMPACTADO + 1));
    expect(r.ok).toBe(false);
  });
  it('recusa arquivo que não é ZIP', () => expect(conferirZip(new Uint8Array(100)).ok).toBe(false));
});

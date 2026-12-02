/**
 * Confere um .xlsx (que é um ZIP) SEM descompactar: lê só o diretório central e soma os tamanhos que o
 * arquivo declara ter depois de aberto. Barra o "zip bomb" (poucos KB que viram gigabytes na memória).
 */
export const LIMITE_DESCOMPACTADO = 30 * 1024 * 1024; // 30 MB: planilhas de 500 linhas ficam muito abaixo
export const LIMITE_ENTRADAS = 200;

export function conferirZip(bytes: Uint8Array): { ok: true } | { ok: false; motivo: string } {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  // Registro de fim do diretório central (assinatura 0x06054b50), nos últimos 22 + 65535 bytes.
  let fim = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 22 - 65535); i--) {
    if (v.getUint32(i, true) === 0x06054b50) {
      fim = i;
      break;
    }
  }
  if (fim < 0) return { ok: false, motivo: 'estrutura inválida' };
  const entradas = v.getUint16(fim + 10, true);
  let pos = v.getUint32(fim + 16, true);
  if (entradas === 0xffff || pos === 0xffffffff) return { ok: false, motivo: 'formato ZIP64 não aceito' };
  if (entradas > LIMITE_ENTRADAS) return { ok: false, motivo: 'arquivos demais dentro da planilha' };
  let total = 0;
  for (let n = 0; n < entradas; n++) {
    if (pos + 46 > bytes.length || v.getUint32(pos, true) !== 0x02014b50) return { ok: false, motivo: 'estrutura inválida' };
    const tamanho = v.getUint32(pos + 24, true);
    if (tamanho === 0xffffffff) return { ok: false, motivo: 'formato ZIP64 não aceito' };
    total += tamanho;
    if (total > LIMITE_DESCOMPACTADO) return { ok: false, motivo: 'conteúdo grande demais depois de aberto' };
    pos += 46 + v.getUint16(pos + 28, true) + v.getUint16(pos + 30, true) + v.getUint16(pos + 32, true);
  }
  return { ok: true };
}

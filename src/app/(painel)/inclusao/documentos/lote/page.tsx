import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirPermissao } from '@/lib/auth/dal';
import { modeloPorSlug } from '@/lib/inclusao/documentos';
import { ORDEM_DOS_MODELOS } from '@/lib/inclusao/fluxo';
import { LoteDocumentos } from './lote-documentos';

export const metadata: Metadata = { title: 'Imprimir vários documentos — Inclusão — SGC-Redes' };

export default async function PaginaLote() {
  await exigirPermissao('inclusao:ver');
  const modelos = ORDEM_DOS_MODELOS.flatMap((slug) => {
    const m = modeloPorSlug(slug);
    return m ? [m] : [];
  });
  return (
    <>
      <p className="print:hidden">
        <Link href="/inclusao" className="text-sm text-if-verde-700 underline underline-offset-2">← Inclusão (PEI-AC)</Link>
      </p>
      <LoteDocumentos modelos={modelos} />
    </>
  );
}

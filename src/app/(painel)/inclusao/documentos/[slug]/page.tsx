import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { exigirPermissao } from '@/lib/auth/dal';
import { modeloPorSlug } from '@/lib/inclusao/documentos';
import { EditorDocumento } from './editor-documento';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const m = modeloPorSlug((await params).slug);
  return { title: `${m ? m.anexo : 'Documento'} — Inclusão — SGC-Redes` };
}

export default async function PaginaDocumento({ params }: { params: Promise<{ slug: string }> }) {
  await exigirPermissao('inclusao:ver');
  const modelo = modeloPorSlug((await params).slug);
  if (!modelo) notFound();
  return (
    <>
      <EditorDocumento modelo={modelo} />
    </>
  );
}

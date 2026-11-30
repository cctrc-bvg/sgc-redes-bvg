import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { FichaPpi, INCLUIR_ATIVIDADES_DA_FICHA } from '@/components/ficha-ppi';
import { prisma } from '@/lib/db';
import { exigirUsuario } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';

export const metadata: Metadata = { title: 'Ficha de PPI — SGC-Redes' };

/** Ficha "SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)" para imprimir e assinar (RF07). Coordenação e CCA. */
export default async function PaginaFichaPpi({ params }: { params: Promise<{ id: string }> }) {
  const { usuario } = await exigirUsuario();
  const completo = temPermissao(usuario, 'ppi:ver');
  if (!completo && !temPermissao(usuario, 'ppi:fichas')) redirect('/painel?aviso=sem-permissao');
  const { id } = await params;
  const s = await prisma.ppiSolicitacao.findUnique({ where: { id }, include: INCLUIR_ATIVIDADES_DA_FICHA });
  if (!s) notFound();

  return (
    <>
      <p className="mb-4 text-sm print:hidden">
        <Link href={completo ? `/ppi/${s.id}` : '/ppi/fichas'} className="text-if-verde-700 underline underline-offset-2">
          ← {completo ? 'Voltar à solicitação' : 'Voltar às fichas'}
        </Link>{' '}
        · Use a impressão do navegador (Ctrl+P) para gerar o PDF ou o papel.
      </p>
      <FichaPpi s={s} />
    </>
  );
}

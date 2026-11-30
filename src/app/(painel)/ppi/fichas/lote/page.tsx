import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { BarraImpressao } from '@/components/barra-impressao';
import { FichaPpi, INCLUIR_ATIVIDADES_DA_FICHA } from '@/components/ficha-ppi';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { registrarAuditoria } from '@/lib/auditoria';

export const metadata: Metadata = { title: 'Fichas de PPI da turma — SGC-Redes' };

/** Um arquivo com as fichas de PPI de todos os estudantes da turma (uma por página), para imprimir ou salvar em PDF. */
export default async function PaginaFichasPpiLote({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  const { usuario } = await exigirPermissao('ppi:fichas');
  const turma = ((await searchParams).turma ?? '').slice(0, 80);
  if (!turma) notFound();
  const lista = await prisma.ppiSolicitacao.findMany({ where: { turmaAtual: turma }, orderBy: { nomeEstudante: 'asc' }, include: INCLUIR_ATIVIDADES_DA_FICHA });
  if (lista.length === 0) notFound();
  await registrarAuditoria({ userId: usuario.id, acao: 'EMITIU_FICHAS_PPI_TURMA', entidade: 'PpiSolicitacao', entidadeId: turma, detalhes: { turma, fichas: lista.length } });

  return (
    <>
      <BarraImpressao voltar={`/ppi/fichas?turma=${encodeURIComponent(turma)}`} rotulo="Fichas de PPI" />
      <p className="mb-4 text-sm text-slate-700 print:hidden">{lista.length} ficha(s) da turma {turma}, uma por página.</p>
      {lista.map((s, i) => (
        <div key={s.id} className={i > 0 ? 'break-before-page' : undefined}>
          <FichaPpi s={s} />
        </div>
      ))}
    </>
  );
}

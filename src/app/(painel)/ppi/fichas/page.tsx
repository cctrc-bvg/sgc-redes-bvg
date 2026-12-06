import type { Metadata } from 'next';
import Link from 'next/link';
import { Alerta } from '@/components/campo';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { formatarHoras, NOME_STATUS_PPI } from '@/lib/ppi/regras';

export const metadata: Metadata = { title: 'Fichas de PPI — SGC-Redes' };

/** Fichas de PPI por turma, para a CCA e a Coordenação: uma ficha por estudante ou o arquivo da turma inteira. */
export default async function PaginaFichasPpi({ searchParams }: { searchParams: Promise<{ turma?: string }> }) {
  await exigirPermissao('ppi:fichas');
  const turmas = (await prisma.ppiSolicitacao.groupBy({ by: ['turmaAtual'], _count: { _all: true }, orderBy: { turmaAtual: 'asc' } })).map((t) => ({ nome: t.turmaAtual, total: t._count._all }));
  const pedida = (await searchParams).turma;
  const turma = turmas.find((t) => t.nome === pedida)?.nome ?? null;
  const estudantes = turma ? await prisma.ppiSolicitacao.findMany({ where: { turmaAtual: turma }, orderBy: { nomeEstudante: 'asc' }, select: { id: true, nomeEstudante: true, matricula: true, totalValidado: true, metaHoras: true, status: true } }) : [];

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Fichas de PPI</h1>
      <p className="mt-1 max-w-3xl text-slate-700">
        A ficha contabiliza as horas de PPI validadas de cada estudante. Emita a de um estudante ou o arquivo com as fichas de toda a turma, para imprimir
        ou salvar em PDF. Cada emissão em lote fica registrada na auditoria.
      </p>

      {turmas.length === 0 ? (
        <div className="mt-6"><Alerta tipo="info">Nenhuma solicitação de PPI cadastrada ainda.</Alerta></div>
      ) : (
        <>
          <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="turma" className="block text-sm font-semibold text-slate-800">Turma</label>
              <select id="turma" name="turma" defaultValue={turma ?? ''} className="mt-1 min-h-11 rounded-md border border-slate-400 px-3">
                <option value="">Escolha a turma…</option>
                {turmas.map((t) => (
                  <option key={t.nome} value={t.nome}>{t.nome} ({t.total})</option>
                ))}
              </select>
            </div>
            <button type="submit" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">Ver estudantes</button>
          </form>

          {turma && (
            <section aria-labelledby="estudantes" className="mt-6">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id="estudantes" className="text-lg font-semibold text-slate-900">{turma}: {estudantes.length} estudante(s)</h2>
                <Link href={`/ppi/fichas/lote?turma=${encodeURIComponent(turma)}`} className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
                  Fichas de toda a turma (um arquivo)
                </Link>
              </div>
              <p className="mt-2 text-sm text-slate-800">
                {estudantes.filter((e) => e.totalValidado >= e.metaHoras).length} com a meta atingida · {estudantes.filter((e) => e.status === 'EM_ANALISE').length} em análise ·{' '}
                {estudantes.filter((e) => e.totalValidado < e.metaHoras).length} abaixo da meta. A ficha de quem está em análise ainda pode mudar: confira antes de emitir o lote.
              </p>
              <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <caption className="sr-only">Estudantes da turma {turma}, com horas de PPI validadas e a ficha de cada um</caption>
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-semibold">Estudante</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Horas validadas</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Situação</th>
                      <th scope="col" className="px-4 py-3 font-semibold">Ficha</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {estudantes.map((e) => (
                      <tr key={e.id}>
                        <th scope="row" className="px-4 py-3 font-normal">
                          {e.nomeEstudante}
                          <span className="block text-slate-600">Matrícula {e.matricula}</span>
                        </th>
                        <td className="px-4 py-3 tabular-nums">{formatarHoras(e.totalValidado)}h de {e.metaHoras}h</td>
                        <td className="px-4 py-3">{NOME_STATUS_PPI[e.status]}</td>
                        <td className="px-4 py-3">
                          <Link href={`/ppi/${e.id}/ficha`} className="font-semibold text-if-verde-700 underline underline-offset-2">
                            Emitir ficha<span className="sr-only"> de {e.nomeEstudante}</span>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </>
  );
}

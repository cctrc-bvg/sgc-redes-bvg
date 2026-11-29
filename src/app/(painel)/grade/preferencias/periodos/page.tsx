import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { dataDoBanco, formatarData, hojeEmFortaleza } from '@/lib/ausencias/regras';
import { AVISO_PREFERENCIA, descreverDias, situacaoDaJanela } from '@/lib/grade/preferencias';
import { semestreLetivoAtual } from '@/lib/grade/regras';
import { anoLetivoAtual } from '@/lib/ofertas/regras';
import { encerrarPeriodoPreferencia } from '../actions';
import { FormularioPeriodo } from './formulario';

export const metadata: Metadata = { title: 'Períodos de preferência — SGC-Redes' };

const ROTULO = { agendada: 'agendado', aberta: 'aberto', encerrada: 'encerrado' } as const;

export default async function PaginaPeriodosPreferencia() {
  await exigirPermissao('grade:editar');
  const hoje = hojeEmFortaleza();
  const [janelas, docentes] = await Promise.all([
    prisma.janelaPreferencia.findMany({ orderBy: { createdAt: 'desc' }, take: 10, include: { docentes: { select: { professor: { select: { id: true, nome: true } } } } } }),
    prisma.user.findMany({ where: { ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
  ]);
  const respostas = await prisma.preferenciaAlocacao.findMany({
    where: { OR: janelas.map((j) => ({ anoLetivo: j.anoLetivo, semestreLetivo: j.semestreLetivo })) },
  });
  const proximoSem = semestreLetivoAtual() === 1 ? { ano: anoLetivoAtual(), sem: 2 as const } : { ano: anoLetivoAtual() + 1, sem: 1 as const };

  return (
    <div>
      <nav aria-label="Trilha" className="text-sm">
        <Link href="/grade" className="text-if-verde-700 underline underline-offset-2">Grade</Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Períodos de preferência de dias</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Períodos de preferência de dias</h1>
      <p className="mt-1 max-w-3xl text-slate-700">
        Abra um período para os docentes indicarem em que dias preferem estar no campus. Em geral é feito no fim do semestre, para o seguinte; também pode ser aberto no meio do semestre, em caráter extraordinário, para todos ou só para alguns. {AVISO_PREFERENCIA}
      </p>

      <section aria-labelledby="novo" className="mt-6 max-w-3xl rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="novo" className="mb-3 text-lg font-semibold text-slate-900">Abrir um período</h2>
        <FormularioPeriodo anoPadrao={proximoSem.ano} semestrePadrao={proximoSem.sem} docentes={docentes} />
      </section>

      <section aria-labelledby="periodos" className="mt-8">
        <h2 id="periodos" className="text-lg font-semibold text-slate-900">Períodos abertos e recentes</h2>
        {janelas.length === 0 ? (
          <p className="mt-2 text-slate-700">Nenhum período aberto até agora.</p>
        ) : (
          <ul className="mt-3 space-y-5">
            {janelas.map((j) => {
              const situacao = situacaoDaJanela({ inicio: dataDoBanco(j.inicio), fim: dataDoBanco(j.fim), encerrada: j.encerradaEm !== null }, hoje);
              const elegiveis = j.todos ? docentes : j.docentes.map((d) => d.professor);
              const doPeriodo = new Map(respostas.filter((r) => r.anoLetivo === j.anoLetivo && r.semestreLetivo === j.semestreLetivo).map((r) => [r.professorId, r]));
              const responderam = elegiveis.filter((p) => doPeriodo.has(p.id)).length;
              return (
                <li key={j.id} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        Preferência para {j.anoLetivo}.{j.semestreLetivo} · {ROTULO[situacao]}
                        {j.extraordinaria && <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 text-sm text-amber-900">extraordinário</span>}
                      </h3>
                      <p className="text-sm text-slate-700">
                        De {formatarData(dataDoBanco(j.inicio))} a {formatarData(dataDoBanco(j.fim))} · {j.todos ? 'todos os docentes' : `${elegiveis.length} docente(s) escolhido(s)`} · {responderam} de {elegiveis.length} responderam
                      </p>
                    </div>
                    {situacao !== 'encerrada' && (
                      <form action={encerrarPeriodoPreferencia}>
                        <input type="hidden" name="janelaId" value={j.id} />
                        <button type="submit" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-100">
                          Encerrar agora
                        </button>
                      </form>
                    )}
                  </div>
                  <details className="mt-3">
                    <summary className="min-h-11 cursor-pointer text-sm text-if-verde-700 underline underline-offset-2">Ver as preferências informadas</summary>
                    <ul className="mt-2 divide-y divide-slate-200 text-sm">
                      {elegiveis.map((p) => {
                        const r = doPeriodo.get(p.id);
                        return (
                          <li key={p.id} className="py-2">
                            <span className="font-semibold text-slate-900">{p.nome}:</span>{' '}
                            {r ? descreverDias(r.dias) : <span className="text-slate-600">ainda não respondeu</span>}
                            {r?.observacao && <span className="block text-slate-700">{r.observacao}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

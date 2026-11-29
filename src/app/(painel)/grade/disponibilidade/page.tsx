import type { Metadata } from 'next';
import Link from 'next/link';
import { SeletorPeriodo, rotuloBloco } from '@/components/quadro-grade';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados, disponibilidadesDoSemestre } from '@/lib/grade/consultas';
import { DIAS_SEMANA, NOME_DIA, anosDoSeletor, periodoDaUrl } from '@/lib/grade/regras';
import { descreverDias } from '@/lib/grade/preferencias';
import { FormularioDisponibilidade } from './formulario';

export const metadata: Metadata = { title: 'Disponibilidade dos professores — SGC-Redes' };

export default async function PaginaDisponibilidade({ searchParams }: { searchParams: Promise<{ ano?: string; sem?: string; prof?: string }> }) {
  await exigirPermissao('grade:editar');
  const sp = await searchParams;
  const { anoLetivo, semestreLetivo } = periodoDaUrl(sp);
  const [professores, disp, blocos] = await Promise.all([
    prisma.user.findMany({ where: { ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo),
    blocosOrdenados(),
  ]);
  const escolhido = professores.find((p) => p.id === sp.prof);
  const preferencia = escolhido
    ? await prisma.preferenciaAlocacao.findUnique({ where: { professorId_anoLetivo_semestreLetivo: { professorId: escolhido.id, anoLetivo, semestreLetivo } } })
    : null;
  const periodo = `?ano=${anoLetivo}&sem=${semestreLetivo}`;
  const d = escolhido ? disp.get(escolhido.id) : undefined;
  const motivo = d ? ([...d.indisponiveis.values()].find((m) => m) ?? '') : '';

  return (
    <div>
      <nav aria-label="Trilha" className="text-sm">
        <Link href={`/grade${periodo}`} className="text-if-verde-700 underline underline-offset-2">Grade</Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Disponibilidade dos professores</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Disponibilidade dos professores</h1>
      <p className="mt-1 text-slate-700">
        Indique os dias em que cada professor está no campus e os horários em que não pode receber aula. Na edição da grade, o sistema recusa aulas fora dessa disponibilidade.
      </p>
      <div className="mt-4">
        <SeletorPeriodo anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} anos={anosDoSeletor(anoLetivo)} manter={sp.prof ? { prof: sp.prof } : {}} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <nav aria-label="Professores">
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
            {professores.map((p) => {
              const x = disp.get(p.id);
              const resumo = x ? `${x.diasNoCampus.size > 0 ? `${x.diasNoCampus.size} dia(s) no campus` : 'sem dias definidos'}${x.indisponiveis.size > 0 ? ` · ${x.indisponiveis.size} horário(s) indisponível(is)` : ''}` : 'sem restrição';
              return (
                <li key={p.id}>
                  <Link href={`/grade/disponibilidade${periodo}&prof=${p.id}`} aria-current={p.id === escolhido?.id ? 'page' : undefined} className={`block min-h-11 px-4 py-2 hover:bg-slate-50 ${p.id === escolhido?.id ? 'bg-if-verde-50 font-semibold' : ''}`}>
                    <span className="block text-slate-900">{p.nome}</span>
                    <span className="block text-xs text-slate-600">{resumo}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <section aria-live="polite">
          {escolhido ? (
            <>
              <h2 className="mb-3 text-lg font-semibold text-slate-900">{escolhido.nome} — {anoLetivo}.{semestreLetivo}</h2>
              <FormularioDisponibilidade
                key={`${escolhido.id}-${anoLetivo}-${semestreLetivo}`}
                professorId={escolhido.id}
                anoLetivo={anoLetivo}
                semestreLetivo={semestreLetivo}
                dias={DIAS_SEMANA.map((n) => ({ numero: n, nome: NOME_DIA[n] }))}
                blocos={blocos.map((b) => ({ id: b.id, rotulo: rotuloBloco(b), horario: `${b.horaInicio}–${b.horaFim}` }))}
                diasMarcados={d ? [...d.diasNoCampus] : []}
                indisponiveis={d ? [...d.indisponiveis.keys()] : []}
                motivo={motivo}
                preferencia={preferencia ? { dias: preferencia.dias, texto: descreverDias(preferencia.dias), observacao: preferencia.observacao } : null}
              />
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-slate-700">Escolha um professor na lista para ver ou alterar a disponibilidade.</p>
          )}
        </section>
      </div>
    </div>
  );
}

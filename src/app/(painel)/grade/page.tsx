import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarCheck, CalendarRange, Download, Printer, Upload, UserCheck } from 'lucide-react';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { SeletorPeriodo } from '@/components/quadro-grade';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';
import { anosDoSeletor, periodoDaUrl } from '@/lib/grade/regras';
import { conferirGradesSalvas } from '@/lib/grade/consultas';
import { NOME_GRUPO, type GrupoAchado } from '@/lib/grade/conferencia';

export const metadata: Metadata = { title: 'Grade — SGC-Redes' };

const classeCartao = 'flex flex-col rounded-lg border border-slate-200 bg-white p-5 shadow-sm';
const classeLink =
  'mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800';

export default async function PaginaGrade({ searchParams }: { searchParams: Promise<{ ano?: string; sem?: string }> }) {
  const { usuario } = await exigirPermissao('grade:ver');
  const { anoLetivo, semestreLetivo } = periodoDaUrl(await searchParams);
  const periodo = `?ano=${anoLetivo}&sem=${semestreLetivo}`;

  const [turmas, minhasAulas] = await Promise.all([
    prisma.turma.findMany({
      where: { ativa: true },
      orderBy: [{ anoCurso: { sort: 'asc', nulls: 'last' } }, { nome: 'asc' }],
      select: { id: true, nome: true, _count: { select: { gradeHoraria: { where: { anoLetivo, semestreLetivo, ofertaId: { not: null } } } } } },
    }),
    prisma.gradeHorario.count({ where: { anoLetivo, semestreLetivo, oferta: { professorId: usuario.id } } }),
  ]);

  // Resumo da conferência das grades salvas (só para quem edita a grade).
  const conferencia = temPermissao(usuario, 'grade:editar') ? await conferirGradesSalvas(anoLetivo, semestreLetivo) : null;
  const achadosPorTurma = new Map<string, number>();
  for (const a of conferencia?.achados ?? []) if (a.turmaId) achadosPorTurma.set(a.turmaId, (achadosPorTurma.get(a.turmaId) ?? 0) + 1);
  const porGrupo = (Object.keys(NOME_GRUPO) as GrupoAchado[]).map((g) => ({ g, n: conferencia?.achados.filter((a) => a.grupo === g).length ?? 0 }));

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Grade horária</h1>
      <p className="mt-1 text-slate-700">Horários das turmas e a sua grade individual.</p>
      <div className="mt-4">
        <SeletorPeriodo anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} anos={anosDoSeletor(anoLetivo)} />
      </div>

      {conferencia && conferencia.aulasConferidas > 0 && (
        <section aria-labelledby="conf-resumo" className={`mt-4 rounded-lg border p-4 text-sm ${conferencia.achados.length ? 'border-amber-400 bg-amber-50' : 'border-if-verde-700 bg-if-verde-50'}`}>
          <h2 id="conf-resumo" className="font-semibold text-slate-900">
            <span aria-hidden="true">{conferencia.achados.length ? '◐ ' : '✔ '}</span>
            {conferencia.achados.length
              ? `Conferência das grades salvas: ${conferencia.achados.length} ponto(s) para olhar`
              : `Conferência das grades salvas: nada a corrigir em ${conferencia.turmasConferidas} turma(s)`}
          </h2>
          {conferencia.achados.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-800">
              {porGrupo.map(({ g, n }) => (
                <li key={g} className={n ? 'font-semibold' : ''}>{NOME_GRUPO[g]}: {n}</li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-slate-700">Os detalhes ficam em "Conferir todas as turmas", no editor de cada grade. Só as grades salvas entram na conta.</p>
        </section>
      )}

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <li className={`${classeCartao} border-if-verde-700`}>
          <h2 className="font-semibold text-slate-900">Minha grade</h2>
          <p className="mt-1 flex-1 text-sm text-slate-700">{minhasAulas} aula(s) por semana em {anoLetivo}.{semestreLetivo}.</p>
          <Link href={`/grade/minha${periodo}`} className={classeLink}>
            Ver minha grade
          </Link>
        </li>
        {turmas.map((t) => (
          <li key={t.id} className={classeCartao}>
            <h2 className="font-semibold text-slate-900">{t.nome}</h2>
            <p className="mt-1 flex-1 text-sm text-slate-700">
              {t._count.gradeHoraria} aula(s) por semana na grade.
              {achadosPorTurma.get(t.id) ? <span className="mt-1 block font-semibold text-amber-900"><span aria-hidden="true">◐ </span>{achadosPorTurma.get(t.id)} ponto(s) a conferir</span> : null}
            </p>
            <Link href={`/grade/turma/${t.id}${periodo}`} className={classeLink}>
              Ver grade<span className="sr-only"> de {t.nome}</span>
            </Link>
          </li>
        ))}
      </ul>

      <BarraDeAcoes
        rotulo="Ações da grade horária"
        ajuda="grade"
        grupos={[
          {
            titulo: 'Gerenciar',
            acoes: temPermissao(usuario, 'grade:editar')
              ? [
                  { href: `/grade/disponibilidade${periodo}`, rotulo: 'Disponibilidade dos professores', Icone: UserCheck, destaque: true },
                  { href: '/grade/preferencias/periodos', rotulo: 'Períodos de preferência', Icone: CalendarRange },
                  { href: `/grade/importar${periodo}`, rotulo: 'Importar planilha', Icone: Upload },
                ]
              : [],
          },
          { titulo: 'Calendário', acoes: [{ href: `/grade/sabados${periodo}`, rotulo: 'Sábados letivos', Icone: CalendarCheck }] },
          {
            titulo: 'Imprimir e exportar',
            acoes: [
              { href: `/grade/imprimir${periodo}`, rotulo: 'Imprimir / PDF de todas as turmas', Icone: Printer },
              { href: `/exportar/grade${periodo}`, rotulo: 'Planilha .xlsx', Icone: Download, arquivo: true },
              { href: `/exportar/grade${periodo}&formato=csv`, rotulo: '.csv', Icone: Download, arquivo: true },
            ],
          },
        ]}
      />
    </>
  );
}

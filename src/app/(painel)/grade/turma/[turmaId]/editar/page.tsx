import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alerta } from '@/components/campo';
import { rotuloBloco } from '@/components/quadro-grade';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados, celulasDaTurma, disponibilidadesDoSemestre, ocupacaoDeOutrasTurmas, ofertasDoSemestre } from '@/lib/grade/consultas';
import { bloqueiosDosProfessores } from '@/lib/grade/arrastar';
import { converterGradeAnterior } from '@/lib/grade/distribuicao';
import { DIAS_SEMANA, NOME_DIA, PREFIXO_CELULA, aulasSemanaisPrevistas, chaveCelula, periodoDaUrl } from '@/lib/grade/regras';
import { FormularioCopiarAnuais, FormularioGrade, type LinhaEditavel } from './formularios';

export const metadata: Metadata = { title: 'Editar grade — SGC-Redes' };

export default async function PaginaEditarGrade({
  params,
  searchParams,
}: {
  params: Promise<{ turmaId: string }>;
  searchParams: Promise<{ ano?: string; sem?: string }>;
}) {
  await exigirPermissao('grade:editar');
  const { turmaId } = await params;
  const { anoLetivo, semestreLetivo } = periodoDaUrl(await searchParams);
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { id: true, nome: true } });
  if (!turma) notFound();

  const [blocos, ofertas, celulas] = await Promise.all([
    blocosOrdenados(),
    ofertasDoSemestre(turma.id, anoLetivo, semestreLetivo),
    celulasDaTurma(turma.id, anoLetivo, semestreLetivo),
  ]);
  const professorIds = [...new Set(ofertas.map((o) => o.professorId))];
  const [ocupacao, disponibilidade] = await Promise.all([
    ocupacaoDeOutrasTurmas(turma.id, anoLetivo, semestreLetivo),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo, professorIds),
  ]);
  const bloqueios = bloqueiosDosProfessores({ professorIds, blocoIds: blocos.map((b) => b.id), ocupacao, disponibilidade });
  // Grades de outros períodos desta turma, convertidas para as disciplinas ofertadas agora.
  const ofertaPorDisciplina = new Map(ofertas.map((o) => [o.disciplinaId, o.id]));
  const outras = await prisma.gradeHorario.findMany({
    where: { turmaId: turma.id, ofertaId: { not: null }, NOT: { anoLetivo, semestreLetivo } },
    select: { anoLetivo: true, semestreLetivo: true, diaSemana: true, blocoId: true, oferta: { select: { disciplinaId: true } } },
  });
  const porPeriodo = new Map<string, { chave: string; disciplinaId: string }[]>();
  for (const c of outras) {
    const rotulo = `${c.anoLetivo}.${c.semestreLetivo}`;
    porPeriodo.set(rotulo, [...(porPeriodo.get(rotulo) ?? []), { chave: chaveCelula(c.diaSemana, c.blocoId), disciplinaId: c.oferta!.disciplinaId }]);
  }
  const anteriores = [...porPeriodo.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([rotulo, cel]) => ({ rotulo, ...converterGradeAnterior(cel, ofertaPorDisciplina) }));
  const atual = new Map(celulas.map((c) => [chaveCelula(c.diaSemana, c.blocoId), c.ofertaId ?? '']));
  const periodo = `?ano=${anoLetivo}&sem=${semestreLetivo}`;

  const linhas: LinhaEditavel[] = blocos.map((b, i) => ({
    rotuloBloco: rotuloBloco(b),
    horario: `${b.horaInicio}–${b.horaFim}`,
    separaTurno: i > 0 && blocos[i - 1].turno !== b.turno,
    celulas: DIAS_SEMANA.map((d) => {
      const chave = chaveCelula(d, b.id);
      return {
        chave,
        campo: PREFIXO_CELULA + chave,
        rotulo: `${NOME_DIA[d]}, ${rotuloBloco(b)} (${b.horaInicio}–${b.horaFim})`,
        valor: atual.get(chave) ?? '',
        dia: d,
        turno: String(b.turno),
        ordem: blocos.filter((x) => x.turno === b.turno).findIndex((x) => x.id === b.id),
      };
    }),
  }));
  const ofertasDaGrade = ofertas.map((o) => ({
    id: o.id,
    disciplina: o.disciplina.nome,
    professor: o.professor.nome,
    professorId: o.professorId,
    previstas: aulasSemanaisPrevistas(o.disciplina.cargaHoraria, o.semestreLetivo),
  }));

  return (
    <div>
      <nav aria-label="Trilha" className="text-sm">
        <Link href={`/grade${periodo}`} className="text-if-verde-700 underline underline-offset-2">
          Grade
        </Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <Link href={`/grade/turma/${turma.id}${periodo}`} className="text-if-verde-700 underline underline-offset-2">
          {turma.nome}
        </Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Editar</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        Editar grade — {turma.nome} — {anoLetivo}.{semestreLetivo}
      </h1>
      <p className="mt-1 text-slate-700">
        Arraste cada disciplina para o horário desejado (ou escolha-a na caixa do horário). Disciplinas anuais aparecem nos dois semestres; as técnicas, só no seu. Choques de
        horário do professor com outras turmas e horários fora da disponibilidade cadastrada são recusados na hora e ao salvar.
      </p>

      {ofertas.length === 0 ? (
        <div className="mt-6">
          <Alerta tipo="info">
            Nenhuma disciplina distribuída para esta turma em {anoLetivo}.{' '}
            <Link href={`/ofertas/${turma.id}?ano=${anoLetivo}`} className="underline">
              Distribua as disciplinas
            </Link>{' '}
            antes de montar a grade.
          </Alerta>
        </div>
      ) : (
        <>
          {semestreLetivo === 2 && (
            <section aria-labelledby="copiar" className="mt-6 rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
              <h2 id="copiar" className="font-semibold text-slate-900">
                Começar pelo 1º semestre
              </h2>
              <p className="mb-3 mt-1 text-sm text-slate-700">Copia as aulas das disciplinas anuais do 1º semestre para os horários ainda vagos.</p>
              <FormularioCopiarAnuais turmaId={turma.id} anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} />
            </section>
          )}
          <div className="mt-6">
            <FormularioGrade
              turmaId={turma.id}
              anoLetivo={anoLetivo}
              semestreLetivo={semestreLetivo}
              dias={DIAS_SEMANA.map((d) => NOME_DIA[d])}
              linhas={linhas}
              ofertas={ofertasDaGrade}
              bloqueios={bloqueios}
              anteriores={anteriores}
            />
          </div>
        </>
      )}
    </div>
  );
}

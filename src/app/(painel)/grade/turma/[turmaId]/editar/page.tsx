import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Alerta } from '@/components/campo';
import { rotuloBloco } from '@/components/quadro-grade';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosDaTurma, blocosOrdenados, celulasDaTurma, disponibilidadesDoSemestre, ocupacaoDeOutrasTurmas, ofertasDoSemestre } from '@/lib/grade/consultas';
import { bloqueiosDosProfessores } from '@/lib/grade/arrastar';
import { converterGradeAnterior } from '@/lib/grade/distribuicao';
import type { DocenteDaVisao } from '@/lib/grade/recomendacoes';
import { DIAS_SEMANA, NOME_DIA, PREFIXO_CELULA, aulasSemanaisPrevistas, chaveCelula, periodoDaUrl } from '@/lib/grade/regras';
import { FormularioGrade, type LinhaEditavel } from './formularios';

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
  const turma = await prisma.turma.findUnique({ where: { id: turmaId }, select: { id: true, nome: true, noturna: true } });
  if (!turma) notFound();

  const [todosBlocos, ofertas, celulas] = await Promise.all([
    blocosOrdenados(),
    ofertasDoSemestre(turma.id, anoLetivo, semestreLetivo),
    celulasDaTurma(turma.id, anoLetivo, semestreLetivo),
  ]);
  const blocos = blocosDaTurma(todosBlocos, turma.noturna);
  const professorIds = [...new Set(ofertas.map((o) => o.professorId))];
  const [ocupacao, disponibilidade] = await Promise.all([
    ocupacaoDeOutrasTurmas(turma.id, anoLetivo, semestreLetivo),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo, professorIds),
  ]);
  // Todos os docentes (não só os desta turma), para a visão consolidada de horários: outras turmas, indisponibilidades e noites.
  const [todosDocentes, dispTodos] = await Promise.all([
    prisma.user.findMany({ where: { ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo),
  ]);
  const doProfessor = new Map<string, Record<string, string>>();
  for (const [k, turmaNome] of ocupacao) {
    const [pid, chave] = k.split('|');
    doProfessor.set(pid!, { ...(doProfessor.get(pid!) ?? {}), [chave!]: turmaNome });
  }
  const todasAsChaves = DIAS_SEMANA.flatMap((d) => blocos.map((b) => chaveCelula(d, b.id)));
  const docentesDaVisao: DocenteDaVisao[] = todosDocentes.map((u) => {
    const dp = dispTodos.get(u.id);
    const fora = dp && dp.diasNoCampus.size > 0 ? todasAsChaves.filter((k) => !dp.diasNoCampus.has(Number(k.split(':')[0]))) : [];
    return {
      id: u.id,
      nome: u.nome,
      daTurma: professorIds.includes(u.id),
      outras: doProfessor.get(u.id) ?? {},
      indisponiveis: [...new Set([...fora, ...(dp ? [...dp.indisponiveis.keys()] : [])])],
      noites: dp?.noites ? [...dp.noites].sort() : [],
    };
  });
  // Grades salvas das outras turmas do período, para a caixa "Espiar outra turma" (só leitura).
  const [turmasDoCurso, celulasOutras] = await Promise.all([
    prisma.turma.findMany({ where: { id: { not: turma.id }, ativa: true, anoLetivo }, orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
    prisma.gradeHorario.findMany({
      where: { anoLetivo, semestreLetivo, turmaId: { not: turma.id }, ofertaId: { not: null } },
      select: { turmaId: true, diaSemana: true, blocoId: true, oferta: { select: { disciplina: { select: { nome: true } }, professor: { select: { nome: true } } } } },
    }),
  ]);
  const outrasTurmas = turmasDoCurso.map((t) => ({
    id: t.id,
    nome: t.nome,
    celulas: Object.fromEntries(
      celulasOutras.filter((c) => c.turmaId === t.id).map((c) => [chaveCelula(c.diaSemana, c.blocoId), { disciplina: c.oferta!.disciplina.nome, professor: c.oferta!.professor.nome }]),
    ),
  }));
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
  const [rascunhoBd, versoesBd, preferenciasBd] = await Promise.all([
    prisma.rascunhoGrade.findUnique({
      where: { turmaId_anoLetivo_semestreLetivo: { turmaId: turma.id, anoLetivo, semestreLetivo } },
      select: { dados: true, atualizadoEm: true, autor: { select: { nome: true } } },
    }),
    prisma.versaoGrade.findMany({
      where: { turmaId: turma.id, anoLetivo, semestreLetivo },
      orderBy: { numero: 'desc' },
      take: 15,
      select: { numero: true, dados: true, aulas: true, resumo: true, createdAt: true, autor: { select: { nome: true } } },
    }),
    prisma.preferenciaAlocacao.findMany({ where: { professorId: { in: professorIds }, anoLetivo, semestreLetivo }, select: { professorId: true, dias: true } }),
  ]);
  const comoGrade = (d: unknown) => Object.fromEntries(Object.entries((d ?? {}) as Record<string, unknown>).map(([k, v]) => [k, String(v)]));
  const rascunho = rascunhoBd ? { valores: comoGrade(rascunhoBd.dados), em: rascunhoBd.atualizadoEm.toISOString(), autor: rascunhoBd.autor?.nome ?? null } : null;
  const versoes = versoesBd.map((v) => ({ numero: v.numero, em: v.createdAt.toISOString(), autor: v.autor?.nome ?? null, aulas: v.aulas, resumo: v.resumo, valores: comoGrade(v.dados) }));
  const preferencias = Object.fromEntries(preferenciasBd.filter((p) => p.dias.length > 0).map((p) => [p.professorId, p.dias]));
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
    <div className="relative xl:left-1/2 xl:w-[min(96vw,100rem)] xl:-translate-x-1/2">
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
      <p className="mt-1 max-w-4xl text-slate-700">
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
              rascunho={rascunho}
              versoes={versoes}
              preferencias={preferencias}
              copiaAnuais={semestreLetivo === 2}
              docentes={docentesDaVisao}
              nomeDaTurma={turma.nome}
              outrasTurmas={outrasTurmas}
              blocos={blocos.map((b) => ({ id: b.id, turno: String(b.turno), ordem: b.ordem, rotulo: rotuloBloco(b), horario: `${b.horaInicio}–${b.horaFim}` }))}
            />
          </div>
        </>
      )}
    </div>
  );
}

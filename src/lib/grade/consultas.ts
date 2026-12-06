import 'server-only';
import { prisma } from '@/lib/db';
import { SEM_RESTRICAO, type DisponibilidadeDocente } from '@/lib/grade/disponibilidade';
import { chaveCelula } from '@/lib/grade/regras';
import { conferirSemestre, type ResultadoConferencia } from '@/lib/grade/conferencia';

/** Blocos na ordem do dia: manhã A–D, tarde A–D. */
export function blocosOrdenados() {
  return prisma.blocoHorario.findMany({ orderBy: [{ turno: 'asc' }, { ordem: 'asc' }] });
}

/** Blocos que a turma usa: a noturna só os da noite; as demais, manhã e tarde. */
export const blocosDaTurma = <T extends { turno: string }>(blocos: readonly T[], noturna: boolean): T[] => blocos.filter((b) => (b.turno === 'NOITE') === noturna);

/** Ofertas da turma que entram na grade do semestre (anuais + técnicas do semestre). */
export function ofertasDoSemestre(turmaId: string, anoLetivo: number, semestreLetivo: number) {
  return prisma.disciplinaOferta.findMany({
    where: { turmaId, anoLetivo, OR: [{ semestreLetivo: null }, { semestreLetivo }] },
    orderBy: { disciplina: { nome: 'asc' } },
    select: {
      id: true,
      semestreLetivo: true,
      disciplinaId: true,
      professorId: true,
      professor: { select: { nome: true } },
      disciplina: { select: { nome: true, codigo: true, cargaHoraria: true } },
    },
  });
}

/** Células preenchidas da grade de uma turma no período. */
export function celulasDaTurma(turmaId: string, anoLetivo: number, semestreLetivo: number) {
  return prisma.gradeHorario.findMany({
    where: { turmaId, anoLetivo, semestreLetivo },
    select: {
      id: true,
      diaSemana: true,
      blocoId: true,
      ofertaId: true,
      oferta: { select: { disciplina: { select: { nome: true } }, professor: { select: { nome: true } } } },
    },
  });
}

/** Aulas de um professor em todas as turmas no período ("minha grade"). */
export function celulasDoProfessor(professorId: string, anoLetivo: number, semestreLetivo: number) {
  return prisma.gradeHorario.findMany({
    where: { anoLetivo, semestreLetivo, oferta: { professorId } },
    select: {
      diaSemana: true,
      blocoId: true,
      turma: { select: { nome: true } },
      oferta: { select: { disciplina: { select: { nome: true } } } },
    },
  });
}

/** Sábados letivos do semestre (jan–jun ou jul–dez). */
export function sabadosDoSemestre(anoLetivo: number, semestreLetivo: number) {
  const inicio = new Date(Date.UTC(anoLetivo, semestreLetivo === 1 ? 0 : 6, 1));
  const fim = new Date(Date.UTC(semestreLetivo === 1 ? anoLetivo : anoLetivo + 1, semestreLetivo === 1 ? 6 : 0, 1));
  return prisma.sabadoLetivo.findMany({ where: { data: { gte: inicio, lt: fim } }, orderBy: { data: 'asc' } });
}

/** Dias no campus e indisponibilidades por docente no semestre (só quem tem algum registro; os demais valem sem restrição). */
export async function disponibilidadesDoSemestre(anoLetivo: number, semestreLetivo: number, professorIds?: readonly string[]) {
  const onde = { anoLetivo, semestreLetivo, ...(professorIds ? { professorId: { in: [...professorIds] } } : {}) };
  const [dias, indisponiveis, noites] = await Promise.all([
    prisma.diaNoCampus.findMany({ where: onde, select: { professorId: true, diaSemana: true } }),
    prisma.indisponibilidadeDocente.findMany({ where: onde, select: { professorId: true, diaSemana: true, blocoId: true, motivo: true } }),
    // As noites vêm da grade das turmas noturnas: o docente lotado numa disciplina à noite tem aula nesses dias.
    prisma.gradeHorario.findMany({
      where: { anoLetivo, semestreLetivo, bloco: { turno: 'NOITE' }, oferta: professorIds ? { professorId: { in: [...professorIds] } } : { isNot: null } },
      select: { diaSemana: true, oferta: { select: { professorId: true } } },
    }),
  ]);
  const mapa = new Map<string, { diasNoCampus: Set<number>; indisponiveis: Map<string, string>; noites: Set<number> }>();
  const de = (id: string) => {
    let d = mapa.get(id);
    if (!d) mapa.set(id, (d = { diasNoCampus: new Set(), indisponiveis: new Map(), noites: new Set() }));
    return d;
  };
  for (const d of dias) de(d.professorId).diasNoCampus.add(d.diaSemana);
  for (const i of indisponiveis) de(i.professorId).indisponiveis.set(chaveCelula(i.diaSemana, i.blocoId), i.motivo ?? '');
  for (const n of noites) if (n.oferta) de(n.oferta.professorId).noites.add(n.diaSemana);
  return mapa as ReadonlyMap<string, DisponibilidadeDocente>;
}


/** Professor|célula → nome da turma, para as aulas das OUTRAS turmas no mesmo período. */
export async function ocupacaoDeOutrasTurmas(turmaId: string, anoLetivo: number, semestreLetivo: number) {
  const outras = await prisma.gradeHorario.findMany({
    where: { anoLetivo, semestreLetivo, turmaId: { not: turmaId }, ofertaId: { not: null } },
    select: { diaSemana: true, blocoId: true, turma: { select: { nome: true } }, oferta: { select: { professorId: true } } },
  });
  return new Map(outras.map((c) => [`${c.oferta!.professorId}|${chaveCelula(c.diaSemana, c.blocoId)}`, c.turma.nome]));
}


/** Confere as grades SALVAS de todas as turmas ativas do semestre (choques, disponibilidade, recomendações, qualidade). */
export async function conferirGradesSalvas(anoLetivo: number, semestreLetivo: number): Promise<ResultadoConferencia> {
  const [turmas, blocos, celulas, disponibilidades] = await Promise.all([
    prisma.turma.findMany({ where: { ativa: true }, orderBy: { nome: 'asc' }, select: { id: true, nome: true, noturna: true } }),
    blocosOrdenados(),
    prisma.gradeHorario.findMany({
      where: { anoLetivo, semestreLetivo, ofertaId: { not: null }, turma: { ativa: true } },
      select: { turmaId: true, diaSemana: true, blocoId: true, oferta: { select: { professorId: true, professor: { select: { nome: true } }, disciplina: { select: { nome: true } } } } },
    }),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo),
  ]);
  const aulas = celulas.flatMap((c) =>
    c.oferta ? [{ turmaId: c.turmaId, dia: c.diaSemana, blocoId: c.blocoId, professorId: c.oferta.professorId, professorNome: c.oferta.professor.nome, disciplina: c.oferta.disciplina.nome }] : [],
  );
  return conferirSemestre({ turmas, blocos, aulas, disponibilidades });
}

/**
 * Resumo da carga de um docente na grade: aulas por semana, dias com aula e turmas. Quando o semestre pedido ainda
 * não tem grade, usa o anterior (para quem decide preferências antes de a grade nova existir).
 */
export async function resumoDaCargaDoDocente(professorId: string, anoLetivo: number, semestreLetivo: number) {
  const tentativas = [{ anoLetivo, semestreLetivo }, semestreLetivo === 1 ? { anoLetivo: anoLetivo - 1, semestreLetivo: 2 } : { anoLetivo, semestreLetivo: 1 }];
  for (const t of tentativas) {
    const celulas = await prisma.gradeHorario.findMany({ where: { anoLetivo: t.anoLetivo, semestreLetivo: t.semestreLetivo, oferta: { professorId } }, select: { diaSemana: true, turmaId: true } });
    if (celulas.length > 0) {
      return { ...t, aulas: celulas.length, dias: [...new Set(celulas.map((c) => c.diaSemana))].sort(), turmas: new Set(celulas.map((c) => c.turmaId)).size, doSemestrePedido: t === tentativas[0] };
    }
  }
  return null;
}

import { prisma } from '@/lib/db';
import { carregarAno } from '@/lib/calendario/servidor';
import { disciplinasSemProfessorNoAno } from '@/lib/painel/servidor';
import { montarRoteiro, type DadosDoRoteiro } from './roteiro';

/** Lê do banco o que o roteiro "Preparar o ano letivo" precisa e monta os passos. */
export async function roteiroDoAno(ano: number) {
  const [cal, turmasAtivas, turmasSemAno, disciplinasAtivas, semProfessor, semGrade1, semGrade2, canais, docentesSemAcesso] = await Promise.all([
    carregarAno(ano),
    prisma.turma.count({ where: { ativa: true } }),
    prisma.turma.count({ where: { ativa: true, anoCurso: null, noturna: false } }),
    prisma.disciplina.count({ where: { ativa: true, anoCurso: { not: null } } }),
    disciplinasSemProfessorNoAno(ano),
    prisma.turma.count({ where: { ativa: true, anoCurso: { not: null }, gradeHoraria: { none: { anoLetivo: ano, semestreLetivo: 1, ofertaId: { not: null } } } } }),
    prisma.turma.count({ where: { ativa: true, anoCurso: { not: null }, gradeHoraria: { none: { anoLetivo: ano, semestreLetivo: 2, ofertaId: { not: null } } } } }),
    prisma.configuracaoCanal.findMany({ where: { ativo: true }, select: { email: true } }),
    prisma.user.count({ where: { OR: [{ ativo: false }, { leciona: false }], disciplinasMinistradas: { some: { anoLetivo: ano - 1 } } } }),
  ]);
  const dados: DadosDoRoteiro = {
    ano,
    eventos: cal.eventos.length,
    etapasCadastradas: cal.etapas.filter(Boolean).length,
    semestresCadastrados: cal.semestres.filter(Boolean).length,
    porEtapa: cal.porEtapa,
    diasLetivos: cal.contagem.letivos.length,
    turmasAtivas,
    turmasSemAnoDoCurso: turmasSemAno,
    disciplinasAtivas,
    disciplinasSemProfessor: semProfessor,
    turmasSemGrade: [semGrade1, semGrade2],
    canaisComEmail: canais.filter((c) => c.email).length,
    canaisTotal: canais.length,
    docentesSemAcesso,
  };
  return montarRoteiro(dados);
}

/** Completude de vários anos (para a escolha do ano no assistente), com a situação da grade de cada semestre. */
export async function resumoDosAnos(anos: number[]) {
  return Promise.all(
    anos.map(async (ano) => {
      const passos = await roteiroDoAno(ano);
      const feitos = passos.filter((p) => p.estado === 'feito').length;
      return {
        ano,
        feitos,
        total: passos.length,
        grade1: passos.find((p) => p.id === 'grade-1')!.estado,
        grade2: passos.find((p) => p.id === 'grade-2')!.estado,
      };
    }),
  );
}

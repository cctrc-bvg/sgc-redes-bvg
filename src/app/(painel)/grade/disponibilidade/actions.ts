'use server';

import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { registrarAuditoria } from '@/lib/auditoria';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados } from '@/lib/grade/consultas';
import { PREFIXO_INDISPONIVEL, aulasEmConflito, avisoDiasNoCampus, lerDiasNoCampus } from '@/lib/grade/disponibilidade';
import { DIAS_SEMANA, NOME_DIA, chaveCelula, lerSemestreLetivo } from '@/lib/grade/regras';
import { lerAnoLetivo } from '@/lib/ofertas/regras';

export type EstadoDisponibilidade = { mensagem?: string; aviso?: string; sucesso?: boolean };

/** Grava os dias no campus e os horários indisponíveis de um docente no semestre (substitui o que havia). */
export async function salvarDisponibilidade(_estado: EstadoDisponibilidade | undefined, formData: FormData): Promise<EstadoDisponibilidade> {
  const { usuario: editor } = await exigirPermissao('grade:editar');
  const anoLetivo = lerAnoLetivo(formData.get('anoLetivo'));
  const semestreLetivo = lerSemestreLetivo(formData.get('semestreLetivo'));
  const professor = await prisma.user.findFirst({
    where: { id: String(formData.get('professorId') ?? ''), ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] },
    select: { id: true, nome: true },
  });
  if (!anoLetivo || !semestreLetivo || !professor) return { mensagem: 'Professor ou período inválido. Volte à lista e tente de novo.' };

  const dias = lerDiasNoCampus(formData.getAll('dia'));
  const motivo = String(formData.get('motivo') ?? '').trim().slice(0, 120) || null;
  const blocos = await blocosOrdenados();
  const indisponiveis = new Map<string, string>();
  for (const d of DIAS_SEMANA) {
    for (const b of blocos) {
      const chave = chaveCelula(d, b.id);
      if (formData.get(PREFIXO_INDISPONIVEL + chave) !== null) indisponiveis.set(chave, motivo ?? '');
    }
  }

  const onde = { professorId: professor.id, anoLetivo, semestreLetivo };
  await prisma.$transaction([
    prisma.diaNoCampus.deleteMany({ where: onde }),
    prisma.indisponibilidadeDocente.deleteMany({ where: onde }),
    prisma.diaNoCampus.createMany({ data: dias.map((diaSemana) => ({ ...onde, diaSemana })) }),
    prisma.indisponibilidadeDocente.createMany({
      data: [...indisponiveis].map(([chave, m]) => {
        const [dia, blocoId] = chave.split(':');
        return { ...onde, diaSemana: Number(dia), blocoId, motivo: m || null };
      }),
    }),
  ]);

  // Aulas que já estavam na grade e agora caem em dia ou horário sem disponibilidade: avisa, não apaga.
  const aulas = await prisma.gradeHorario.findMany({
    where: { anoLetivo, semestreLetivo, oferta: { professorId: professor.id } },
    select: { diaSemana: true, blocoId: true, turma: { select: { nome: true } } },
  });
  const conflitos = aulasEmConflito(
    { diasNoCampus: new Set(dias), indisponiveis },
    aulas.map((a) => ({ chave: chaveCelula(a.diaSemana, a.blocoId), turma: a.turma.nome })),
  );
  const avisos = [
    avisoDiasNoCampus(dias),
    conflitos.length > 0
      ? `${conflitos.length} aula(s) já na grade ficaram fora desta disponibilidade (${[...new Set(conflitos.map((c) => `${NOME_DIA[Number(c.chave.split(':')[0])]} · ${c.turma}`))].join('; ')}). Ajuste-as na grade da turma.`
      : null,
  ].filter(Boolean);

  await registrarAuditoria({
    userId: editor.id,
    acao: 'EDITOU_DISPONIBILIDADE_DOCENTE',
    entidade: 'User',
    entidadeId: professor.id,
    detalhes: { anoLetivo, semestreLetivo, dias: dias.length, indisponiveis: indisponiveis.size, conflitos: conflitos.length },
  });
  revalidatePath('/grade');
  return { sucesso: true, mensagem: `Disponibilidade de ${professor.nome} salva.`, aviso: avisos.join(' ') || undefined };
}

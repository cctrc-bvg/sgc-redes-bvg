'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/db';
import { registrarAuditoria } from '@/lib/auditoria';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados } from '@/lib/grade/consultas';
import { PREFIXO_INDISPONIVEL, aulasEmConflito, avisoDiasNoCampus, lerDiasNoCampus, lerPeriodo } from '@/lib/grade/disponibilidade';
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
  const noites = lerDiasNoCampus(formData.getAll('noite'));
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
    prisma.noiteDocente.deleteMany({ where: onde }),
    prisma.noiteDocente.createMany({ data: noites.map((diaSemana) => ({ ...onde, diaSemana })) }),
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
    detalhes: { anoLetivo, semestreLetivo, dias: dias.length, noites: noites.length, indisponiveis: indisponiveis.size, conflitos: conflitos.length },
  });
  revalidatePath('/grade');
  return { sucesso: true, mensagem: `Disponibilidade de ${professor.nome} salva.`, aviso: avisos.join(' ') || undefined };
}

function voltar(anoLetivo: number, semestreLetivo: number, professorId: string | null, aviso: string, n?: number): never {
  const q = new URLSearchParams({ ano: String(anoLetivo), sem: String(semestreLetivo), aviso });
  if (professorId) q.set('prof', professorId);
  if (n !== undefined) q.set('n', String(n));
  redirect(`/grade/disponibilidade?${q.toString()}`);
}

/**
 * Traz a disponibilidade de outro semestre. Um professor: substitui a do semestre aberto pela do semestre escolhido.
 * Todos ("todos"): só para quem ainda não tem registro no semestre aberto e tem no semestre escolhido.
 */
export async function copiarDisponibilidade(formData: FormData): Promise<void> {
  const { usuario: editor } = await exigirPermissao('grade:editar');
  const anoLetivo = lerAnoLetivo(formData.get('anoLetivo'));
  const semestreLetivo = lerSemestreLetivo(formData.get('semestreLetivo'));
  const origem = lerPeriodo(formData.get('origem'));
  const alvo = String(formData.get('professorId') ?? '');
  if (!anoLetivo || !semestreLetivo) redirect('/grade/disponibilidade');
  if (!origem || (origem.anoLetivo === anoLetivo && origem.semestreLetivo === semestreLetivo)) {
    voltar(anoLetivo, semestreLetivo, alvo === 'todos' ? null : alvo, 'origem-invalida');
  }

  const doOrigem = {
    anoLetivo: origem.anoLetivo,
    semestreLetivo: origem.semestreLetivo,
    ...(alvo === 'todos' ? {} : { professorId: alvo }),
  };
  const [dias, indisp, noitesOrigem, jaTem] = await Promise.all([
    prisma.diaNoCampus.findMany({ where: doOrigem }),
    prisma.indisponibilidadeDocente.findMany({ where: doOrigem }),
    prisma.noiteDocente.findMany({ where: doOrigem }),
    alvo === 'todos'
      ? Promise.all([
          prisma.diaNoCampus.findMany({ where: { anoLetivo, semestreLetivo }, select: { professorId: true } }),
          prisma.indisponibilidadeDocente.findMany({ where: { anoLetivo, semestreLetivo }, select: { professorId: true } }),
          prisma.noiteDocente.findMany({ where: { anoLetivo, semestreLetivo }, select: { professorId: true } }),
        ]).then(([a, b, c]) => new Set([...a, ...b, ...c].map((x) => x.professorId)))
      : Promise.resolve(new Set<string>()),
  ]);
  const ativos = new Set(
    (await prisma.user.findMany({ where: { ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, select: { id: true } })).map((u) => u.id),
  );
  const professores = [...new Set([...dias, ...indisp, ...noitesOrigem].map((x) => x.professorId))].filter((id) => ativos.has(id) && !jaTem.has(id));
  if (professores.length === 0) voltar(anoLetivo, semestreLetivo, alvo === 'todos' ? null : alvo, 'nada-a-copiar');

  const destino = { anoLetivo, semestreLetivo };
  await prisma.$transaction([
    ...(alvo === 'todos'
      ? []
      : [prisma.diaNoCampus.deleteMany({ where: { professorId: alvo, ...destino } }), prisma.indisponibilidadeDocente.deleteMany({ where: { professorId: alvo, ...destino } }), prisma.noiteDocente.deleteMany({ where: { professorId: alvo, ...destino } })]),
    prisma.noiteDocente.createMany({ data: noitesOrigem.filter((n) => professores.includes(n.professorId)).map((n) => ({ professorId: n.professorId, ...destino, diaSemana: n.diaSemana })) }),
    prisma.diaNoCampus.createMany({ data: dias.filter((d) => professores.includes(d.professorId)).map((d) => ({ professorId: d.professorId, ...destino, diaSemana: d.diaSemana })) }),
    prisma.indisponibilidadeDocente.createMany({
      data: indisp.filter((i) => professores.includes(i.professorId)).map((i) => ({ professorId: i.professorId, ...destino, diaSemana: i.diaSemana, blocoId: i.blocoId, motivo: i.motivo })),
    }),
  ]);
  await registrarAuditoria({
    userId: editor.id,
    acao: 'COPIOU_DISPONIBILIDADE_DOCENTE',
    entidade: 'User',
    entidadeId: alvo,
    detalhes: { de: `${origem.anoLetivo}.${origem.semestreLetivo}`, para: `${anoLetivo}.${semestreLetivo}`, professores: professores.length },
  });
  revalidatePath('/grade/disponibilidade');
  voltar(anoLetivo, semestreLetivo, alvo === 'todos' ? null : alvo, 'copiada', professores.length);
}

/**
 * Decisão da Coordenação sobre a preferência de dias informada pelo docente.
 * Acatar: os dias da preferência passam a ser os dias no campus (as indisponibilidades ficam como estão).
 * Não acatar: só registra a decisão (e a justificativa, opcional); os dias no campus não mudam.
 */
export async function decidirPreferencia(formData: FormData): Promise<void> {
  const { usuario: editor } = await exigirPermissao('grade:editar');
  const anoLetivo = lerAnoLetivo(formData.get('anoLetivo'));
  const semestreLetivo = lerSemestreLetivo(formData.get('semestreLetivo'));
  const professorId = String(formData.get('professorId') ?? '');
  const decisao = String(formData.get('decisao') ?? '');
  if (!anoLetivo || !semestreLetivo || !['acatar', 'nao_acatar'].includes(decisao)) redirect('/grade/disponibilidade');

  const onde = { professorId, anoLetivo, semestreLetivo };
  const pref = await prisma.preferenciaAlocacao.findUnique({ where: { professorId_anoLetivo_semestreLetivo: onde } });
  if (!pref) voltar(anoLetivo, semestreLetivo, professorId, 'sem-preferencia');
  const justificativa = String(formData.get('justificativa') ?? '').trim().slice(0, 300) || null;

  if (decisao === 'acatar') {
    await prisma.$transaction([
      prisma.diaNoCampus.deleteMany({ where: onde }),
      prisma.diaNoCampus.createMany({ data: pref.dias.map((diaSemana) => ({ ...onde, diaSemana })) }),
    ]);
  }
  await prisma.preferenciaAlocacao.update({
    where: { id: pref.id },
    data: { decisao: decisao === 'acatar' ? 'ACATADA' : 'NAO_ACATADA', decididaEm: new Date(), decididaPorId: editor.id, justificativa },
  });
  await registrarAuditoria({
    userId: editor.id,
    acao: decisao === 'acatar' ? 'ACATOU_PREFERENCIA_ALOCACAO' : 'NAO_ACATOU_PREFERENCIA_ALOCACAO',
    entidade: 'PreferenciaAlocacao',
    entidadeId: pref.id,
    detalhes: { anoLetivo, semestreLetivo, dias: pref.dias.length },
  });
  revalidatePath('/grade/disponibilidade');
  voltar(anoLetivo, semestreLetivo, professorId, decisao === 'acatar' ? 'acatada' : 'nao-acatada');
}

'use server';

import { Prisma } from '@prisma/client';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { temPermissao } from '@/lib/auth/rbac';
import { planejarCopia } from '@/lib/ofertas/copiar';
import { prisma } from '@/lib/db';
import { registrarAuditoria } from '@/lib/auditoria';
import { exigirPermissao } from '@/lib/auth/dal';
import { disciplinasDaDistribuicao, professoresAptos } from '@/lib/ofertas/consultas';
import { PREFIXO_CAMPO, lerAnoLetivo, planejarDistribuicao, resumirPlano, semestreLetivoDaDisciplina, type OfertaAtual } from '@/lib/ofertas/regras';

// turmaId e ano letivo chegam por campos ocultos, nunca por `acao.bind(...)` (ver usuarios/actions.ts).

export type EstadoDistribuicao = {
  /** Erro por disciplinaId. */
  erros?: Record<string, string>;
  mensagem?: string;
  sucesso?: boolean;
  /** Professor escolhido por disciplinaId, para não perder o que foi preenchido após erro. */
  valores?: Record<string, string>;
};

export async function salvarDistribuicao(_estado: EstadoDistribuicao | undefined, formData: FormData): Promise<EstadoDistribuicao> {
  const { usuario: editor } = await exigirPermissao('ofertas:gerenciar');
  const anoLetivo = lerAnoLetivo(formData.get('anoLetivo'));
  const turma = await prisma.turma.findUnique({ where: { id: String(formData.get('turmaId') ?? '') } });
  if (!anoLetivo || !turma) return { mensagem: 'Turma ou ano letivo inválido. Volte à lista de ofertas e tente de novo.' };
  if (!turma.anoCurso && !turma.noturna) return { mensagem: 'Esta turma não tem o ano do curso definido.' };

  // A lista de disciplinas vem do banco; ids extras enviados no formulário são ignorados.
  const disciplinas = await disciplinasDaDistribuicao({ id: turma.id, anoCurso: turma.anoCurso }, anoLetivo);
  const desejado = new Map<string, string>();
  const atuais = new Map<string, OfertaAtual>();
  for (const d of disciplinas) {
    const campo = formData.get(PREFIXO_CAMPO + d.id);
    // Campo ausente (disciplina incluída depois que a página abriu): mantém como está.
    if (campo !== null) desejado.set(d.id, String(campo));
    const oferta = d.ofertas[0];
    if (oferta) {
      atuais.set(d.id, {
        id: oferta.id,
        professorId: oferta.professorId,
        emUso: oferta._count.horarios > 0 || oferta._count.ausencias > 0,
      });
    }
  }
  const valores = Object.fromEntries(desejado);
  const aptos = new Set((await professoresAptos()).map((p) => p.id));

  const plano = planejarDistribuicao({ atuais, desejado, professoresAptos: aptos });
  if (Object.keys(plano.erros).length > 0) {
    return { erros: plano.erros, valores, mensagem: 'Nada foi salvo. Corrija as disciplinas indicadas abaixo.' };
  }
  const mensagem = resumirPlano(plano);
  if (plano.criar.length + plano.alterar.length + plano.remover.length === 0) return { sucesso: true, mensagem, valores };

  const porId = new Map(disciplinas.map((d) => [d.id, d]));
  try {
    await prisma.$transaction([
      ...plano.criar.map(({ disciplinaId, professorId }) => {
        const d = porId.get(disciplinaId)!;
        return prisma.disciplinaOferta.create({
          data: {
            anoLetivo,
            semestreLetivo: semestreLetivoDaDisciplina(d.semestreCurso),
            turmaId: turma.id,
            disciplinaId,
            professorId,
            // Blocos de 60 min (G01): 1 aula = 1 hora da carga horária.
            aulasPrevistas: d.cargaHoraria,
          },
        });
      }),
      ...plano.alterar.map((a) => prisma.disciplinaOferta.update({ where: { id: a.ofertaId }, data: { professorId: a.professorNovo } })),
      prisma.disciplinaOferta.deleteMany({ where: { id: { in: plano.remover.map((r) => r.ofertaId) } } }),
    ]);
  } catch (e) {
    // Outra pessoa salvou a mesma turma ao mesmo tempo (oferta duplicada ou já usada).
    if (e instanceof Prisma.PrismaClientKnownRequestError && (e.code === 'P2002' || e.code === 'P2003')) {
      return { valores, mensagem: 'A distribuição desta turma mudou enquanto você editava. Recarregue a página e confira antes de salvar.' };
    }
    throw e;
  }

  await registrarAuditoria({
    userId: editor.id,
    acao: 'DISTRIBUIU_DISCIPLINAS',
    entidade: 'Turma',
    entidadeId: turma.id,
    detalhes: {
      anoLetivo,
      criadas: plano.criar,
      alteradas: plano.alterar.map(({ disciplinaId, professorAnterior, professorNovo }) => ({ disciplinaId, professorAnterior, professorNovo })),
      removidas: plano.remover.map((r) => r.disciplinaId),
    },
  });
  revalidatePath('/ofertas');
  return { sucesso: true, mensagem, valores };
}

/** Começa um ano letivo copiando a distribuição (e, se pedido, a grade) do ano anterior. Só em ano sem nenhuma oferta. */
export async function copiarOfertasDoAnoAnterior(formData: FormData): Promise<void> {
  const { usuario } = await exigirPermissao('ofertas:gerenciar');
  const ano = lerAnoLetivo(formData.get('ano'));
  if (!ano) redirect('/ofertas');
  const origem = ano - 1;
  const copiarGrade = formData.get('grade') === 'on' && temPermissao(usuario, 'grade:editar');
  const aptos = new Set((await professoresAptos()).map((p) => p.id));

  const resultado = await prisma.$transaction(
    async (tx) => {
      if ((await tx.disciplinaOferta.count({ where: { anoLetivo: ano } })) > 0) return { estado: 'ocupado' as const };
      const ofertas = await tx.disciplinaOferta.findMany({
        where: { anoLetivo: origem },
        select: { id: true, turmaId: true, disciplinaId: true, professorId: true, semestreLetivo: true, disciplina: { select: { cargaHoraria: true, ativa: true } }, turma: { select: { ativa: true } } },
      });
      if (ofertas.length === 0) return { estado: 'sem-anterior' as const };
      const horarios = copiarGrade
        ? await tx.gradeHorario.findMany({ where: { anoLetivo: origem }, select: { semestreLetivo: true, turmaId: true, diaSemana: true, blocoId: true, ofertaId: true, sala: true } })
        : [];
      const plano = planejarCopia({
        ofertas,
        horarios,
        professoresAptos: aptos,
        disciplinasAtivas: new Set(ofertas.filter((o) => o.disciplina.ativa).map((o) => o.disciplinaId)),
        turmasAtivas: new Set(ofertas.filter((o) => o.turma.ativa).map((o) => o.turmaId)),
        copiarGrade,
      });
      const carga = new Map(ofertas.map((o) => [o.id, o.disciplina.cargaHoraria]));
      const novas = new Map<string, string>();
      for (const o of plano.copiar) {
        const nova = await tx.disciplinaOferta.create({
          data: { anoLetivo: ano, semestreLetivo: o.semestreLetivo, turmaId: o.turmaId, disciplinaId: o.disciplinaId, professorId: o.professorId, aulasPrevistas: carga.get(o.id) ?? 0 },
          select: { id: true },
        });
        novas.set(o.id, nova.id);
      }
      if (plano.horarios.length > 0) {
        await tx.gradeHorario.createMany({
          data: plano.horarios.map((h) => ({ anoLetivo: ano, semestreLetivo: h.semestreLetivo, turmaId: h.turmaId, diaSemana: h.diaSemana, blocoId: h.blocoId, ofertaId: h.ofertaId ? novas.get(h.ofertaId)! : null, sala: h.sala })),
          skipDuplicates: true,
        });
      }
      return { estado: 'copiado' as const, copiadas: plano.copiar.length, deixadas: plano.deixadas.length, horarios: plano.horarios.length };
    },
    { timeout: 30000 },
  );
  if (resultado.estado === 'copiado') {
    await registrarAuditoria({ userId: usuario.id, acao: 'COPIOU_OFERTAS_DO_ANO_ANTERIOR', entidade: 'DisciplinaOferta', entidadeId: String(ano), detalhes: { ano, de: origem, ofertas: resultado.copiadas, deixadas: resultado.deixadas, horarios: resultado.horarios } });
    revalidatePath('/ofertas');
    revalidatePath('/grade');
    redirect(`/ofertas?ano=${ano}&aviso=copiado&n=${resultado.copiadas}&d=${resultado.deixadas}&g=${resultado.horarios}`);
  }
  redirect(`/ofertas?ano=${ano}&aviso=${resultado.estado}`);
}

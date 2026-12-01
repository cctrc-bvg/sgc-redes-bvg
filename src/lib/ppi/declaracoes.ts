import type { Prisma } from '@prisma/client';
import { dataDoBanco } from '@/lib/ausencias/regras';
import { codigoDaDeclaracao, distribuirHoras } from './regras';

/** Recalcula as horas de todas as atividades e o total da solicitação (tetos acumulados por categoria). */
export async function recalcularSolicitacao(tx: Prisma.TransactionClient, solicitacaoId: string) {
  const atividades = await tx.ppiAtividade.findMany({ where: { solicitacaoId }, include: { regra: true } });
  const regras = new Map(atividades.map((a) => [a.regraId, a.regra]));
  const horas = distribuirHoras(
    atividades.map((a) => ({ id: a.id, regraId: a.regraId, quantidadeInformada: a.quantidadeInformada, dataRealizacao: dataDoBanco(a.dataRealizacao), aprovada: a.aprovada })),
    regras,
  );
  for (const a of atividades) {
    const h = horas.get(a.id) ?? 0;
    if (h !== a.horasCalculadas) await tx.ppiAtividade.update({ where: { id: a.id }, data: { horasCalculadas: h } });
  }
  const total = Math.round([...horas.values()].reduce((s, h) => s + h, 0) * 10) / 10;
  await tx.ppiSolicitacao.update({ where: { id: solicitacaoId }, data: { totalValidado: total } });
  return total;
}

/**
 * Faz a declaração coletiva refletir nas solicitações da turma: aprovada → cada solicitação em aberto
 * (menos as de estudantes excluídos) recebe a atividade; pendente, anulada ou excluído → perde.
 * Solicitações já deferidas ficam como estão (a decisão foi tomada com os números da época).
 * Devolve quantas solicitações foram afetadas.
 */
export async function sincronizarDeclaracao(tx: Prisma.TransactionClient, declaracaoId: string): Promise<number> {
  const d = await tx.ppiDeclaracaoColetiva.findUnique({ where: { id: declaracaoId } });
  if (!d) return 0;
  const solicitacoes = await tx.ppiSolicitacao.findMany({
    where: { turmaAtual: d.turmaNome, status: { notIn: ['INDEFERIDA', 'DEFERIDA'] } },
    select: { id: true, matricula: true, atividades: { where: { declaracaoId }, select: { id: true } } },
  });
  let afetadas = 0;
  for (const s of solicitacoes) {
    const deve = d.status === 'APROVADA' && !d.excluidos.includes(s.matricula);
    const tem = s.atividades[0];
    const dados = { regraId: d.regraId, descricaoComprovante: d.descricao, dataRealizacao: d.dataRealizacao, quantidadeInformada: d.quantidade };
    if (deve && !tem) {
      await tx.ppiAtividade.create({ data: { ...dados, solicitacaoId: s.id, declaracaoId, codigoCertificado: codigoDaDeclaracao(declaracaoId), horasCalculadas: 0 } });
    } else if (deve && tem) {
      await tx.ppiAtividade.update({ where: { id: tem.id }, data: dados });
    } else if (!deve && tem) {
      await tx.ppiAtividade.delete({ where: { id: tem.id } });
    } else {
      continue;
    }
    await recalcularSolicitacao(tx, s.id);
    afetadas += 1;
  }
  return afetadas;
}

/** Estudante que entrou depois: recebe as declarações já aprovadas da turma. */
export async function aplicarDeclaracoesAprovadas(tx: Prisma.TransactionClient, solicitacaoId: string, turmaNome: string) {
  const aprovadas = await tx.ppiDeclaracaoColetiva.findMany({ where: { turmaNome, status: 'APROVADA' }, select: { id: true } });
  for (const d of aprovadas) await sincronizarDeclaracao(tx, d.id);
  return aprovadas.length > 0 ? solicitacaoId : null;
}

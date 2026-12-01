'use server';

import * as z from 'zod';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { registrarAuditoria } from '@/lib/auditoria';
import { exigirPermissao } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';
import { dataParaBanco, hojeEmFortaleza } from '@/lib/ausencias/regras';
import { sincronizarDeclaracao } from '@/lib/ppi/declaracoes';
import { criarDeclaracaoSchema, lerMatriculas } from '@/lib/ppi/regras';

// Auditoria só com ids, turma e contagens: matrículas e nomes de estudantes são dados pessoais.

export type EstadoDeclaracao = { erros?: Record<string, string[] | undefined>; mensagem?: string; sucesso?: boolean; valores?: Record<string, string> };

const CAMPOS = ['turmaNome', 'regraId', 'descricao', 'dataRealizacao', 'quantidade', 'referencia'] as const;

export async function criarDeclaracao(_e: EstadoDeclaracao | undefined, formData: FormData): Promise<EstadoDeclaracao> {
  const { usuario } = await exigirPermissao('ppi:declarar');
  const valores = Object.fromEntries(CAMPOS.map((c) => [c, String(formData.get(c) ?? '')]));
  const validacao = criarDeclaracaoSchema(hojeEmFortaleza()).safeParse(valores);
  if (!validacao.success) return { erros: z.flattenError(validacao.error).fieldErrors, valores };
  const d = validacao.data;
  const [turma, regra] = await Promise.all([
    // turmaNome guarda o CÓDIGO da turma: é o que a solicitação de PPI (turmaAtual) também guarda.
    prisma.turma.findFirst({ where: { codigo: d.turmaNome, ativa: true }, select: { id: true } }),
    prisma.ppiRegraCategoria.findUnique({ where: { id: d.regraId }, select: { id: true } }),
  ]);
  if (!turma) return { erros: { turmaNome: ['Turma inválida.'] }, valores };
  if (!regra) return { erros: { regraId: ['Categoria inválida.'] }, valores };
  const coordenacao = temPermissao(usuario, 'ppi:gerenciar');
  const criada = await prisma.$transaction(async (tx) => {
    const nova = await tx.ppiDeclaracaoColetiva.create({
      data: {
        turmaNome: d.turmaNome,
        regraId: d.regraId,
        descricao: d.descricao,
        dataRealizacao: dataParaBanco(d.dataRealizacao),
        quantidade: d.quantidade,
        referencia: d.referencia ?? null,
        responsavelId: usuario.id,
        // A Coordenação, ao cadastrar, já aprova.
        status: coordenacao ? 'APROVADA' : 'PENDENTE',
        aprovadoPorId: coordenacao ? usuario.id : null,
      },
    });
    const afetadas = coordenacao ? await sincronizarDeclaracao(tx, nova.id) : 0;
    return { nova, afetadas };
  });
  await registrarAuditoria({
    userId: usuario.id,
    acao: 'CADASTROU_DECLARACAO_PPI',
    entidade: 'PpiDeclaracaoColetiva',
    entidadeId: criada.nova.id,
    detalhes: { turma: d.turmaNome, regraId: d.regraId, aprovada: coordenacao, solicitacoesAfetadas: criada.afetadas },
  });
  revalidatePath('/ppi/declaracoes');
  revalidatePath('/ppi');
  return {
    sucesso: true,
    mensagem: coordenacao ? `Declaração aprovada e lançada em ${criada.afetadas} solicitação(ões) da turma.` : 'Declaração enviada. Vale para as 40 horas depois que a Coordenação aprovar.',
  };
}

export type EstadoOperacao = { mensagem?: string; sucesso?: boolean };

/** Operações da Coordenação: aprovar, anular (com motivo), reabrir e definir os estudantes excluídos. */
export async function alterarDeclaracao(_e: EstadoOperacao | undefined, formData: FormData): Promise<EstadoOperacao> {
  const { usuario } = await exigirPermissao('ppi:gerenciar');
  const id = String(formData.get('id') ?? '');
  const operacao = String(formData.get('operacao') ?? '');
  const d = await prisma.ppiDeclaracaoColetiva.findUnique({ where: { id } });
  if (!d) return { mensagem: 'Declaração não encontrada.' };
  const dados: { status?: 'APROVADA' | 'ANULADA' | 'PENDENTE'; aprovadoPorId?: string | null; motivoAnulacao?: string | null; excluidos?: string[] } = {};
  if (operacao === 'aprovar') {
    if (d.status === 'APROVADA') return { mensagem: 'Já está aprovada.' };
    Object.assign(dados, { status: 'APROVADA', aprovadoPorId: usuario.id, motivoAnulacao: null });
  } else if (operacao === 'anular') {
    const motivo = String(formData.get('motivo') ?? '').trim();
    if (motivo.length < 10) return { mensagem: 'Para anular, registre o motivo (mín. 10 caracteres).' };
    if (motivo.length > 300) return { mensagem: 'Motivo: use no máximo 300 caracteres.' };
    Object.assign(dados, { status: 'ANULADA', motivoAnulacao: motivo });
  } else if (operacao === 'excluidos') {
    const lista = lerMatriculas(String(formData.get('excluidos') ?? ''));
    if (lista.length > 200) return { mensagem: 'Informe no máximo 200 matrículas.' };
    dados.excluidos = lista;
  } else {
    return { mensagem: 'Operação inválida.' };
  }
  const afetadas = await prisma.$transaction(async (tx) => {
    await tx.ppiDeclaracaoColetiva.update({ where: { id }, data: dados });
    return sincronizarDeclaracao(tx, id);
  });
  await registrarAuditoria({
    userId: usuario.id,
    acao: operacao === 'aprovar' ? 'APROVOU_DECLARACAO_PPI' : operacao === 'anular' ? 'ANULOU_DECLARACAO_PPI' : 'DEFINIU_EXCLUIDOS_DECLARACAO_PPI',
    entidade: 'PpiDeclaracaoColetiva',
    entidadeId: id,
    detalhes: { turma: d.turmaNome, solicitacoesAfetadas: afetadas, ...(dados.excluidos ? { qtdExcluidos: dados.excluidos.length } : {}) },
  });
  revalidatePath('/ppi/declaracoes');
  revalidatePath('/ppi');
  return { sucesso: true, mensagem: `Atualizado. ${afetadas} solicitação(ões) recalculada(s).` };
}

'use server';

import * as z from 'zod';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/db';
import { registrarAuditoria } from '@/lib/auditoria';
import { exigirPermissao } from '@/lib/auth/dal';
import { dataDoBanco, dataParaBanco, hojeEmFortaleza } from '@/lib/ausencias/regras';
import { lerDiasNoCampus } from '@/lib/grade/disponibilidade';
import { JanelaPreferenciaSchema, conflitaComPeriodoAtivo, janelaAbertaPara } from '@/lib/grade/preferencias';

export type EstadoPreferencia = { mensagem?: string; sucesso?: boolean };
export type EstadoJanela = { erros?: Record<string, string[] | undefined>; mensagem?: string; sucesso?: boolean };

/** O docente indica os dias de preferência num período aberto para ele. É só referência (ver AVISO_PREFERENCIA). */
export async function salvarPreferencia(_estado: EstadoPreferencia | undefined, formData: FormData): Promise<EstadoPreferencia> {
  const { usuario } = await exigirPermissao('preferencia:informar');
  const janela = await prisma.janelaPreferencia.findUnique({
    where: { id: String(formData.get('janelaId') ?? '') },
    include: { docentes: { select: { professorId: true } } },
  });
  const aberta =
    janela !== null &&
    janelaAbertaPara(
      { inicio: dataDoBanco(janela.inicio), fim: dataDoBanco(janela.fim), encerrada: janela.encerradaEm !== null, todos: janela.todos, docentes: janela.docentes.map((d) => d.professorId) },
      usuario.id,
      hojeEmFortaleza(),
    );
  if (!janela || !aberta) return { mensagem: 'Este período não está aberto para você. A Coordenação precisa abri-lo para receber a sua preferência.' };

  const dias = lerDiasNoCampus(formData.getAll('dia'));
  const observacao = String(formData.get('observacao') ?? '').trim().slice(0, 300) || null;
  const onde = { professorId: usuario.id, anoLetivo: janela.anoLetivo, semestreLetivo: janela.semestreLetivo };
  const anterior = await prisma.preferenciaAlocacao.findUnique({ where: { professorId_anoLetivo_semestreLetivo: onde }, select: { dias: true } });
  // Mudou os dias: a decisão anterior da Coordenação deixa de valer e a preferência volta a ficar pendente.
  const mudou = !anterior || anterior.dias.length !== dias.length || anterior.dias.some((d, i) => d !== dias[i]);
  await prisma.preferenciaAlocacao.upsert({
    where: { professorId_anoLetivo_semestreLetivo: onde },
    create: { ...onde, dias, observacao },
    update: mudou ? { dias, observacao, decisao: 'PENDENTE', decididaEm: null, decididaPorId: null, justificativa: null } : { observacao },
  });
  await registrarAuditoria({
    userId: usuario.id,
    acao: 'INFORMOU_PREFERENCIA_ALOCACAO',
    entidade: 'PreferenciaAlocacao',
    entidadeId: `${usuario.id}:${janela.anoLetivo}.${janela.semestreLetivo}`,
    detalhes: { anoLetivo: janela.anoLetivo, semestreLetivo: janela.semestreLetivo, dias: dias.length },
  });
  revalidatePath('/grade/preferencias');
  return { sucesso: true, mensagem: 'Preferência registrada. Você pode alterá-la até o fim do período.' };
}

/** A Coordenação abre um período para a indicação de preferências (todos os docentes ou só alguns). */
export async function abrirPeriodoPreferencia(_estado: EstadoJanela | undefined, formData: FormData): Promise<EstadoJanela> {
  const { usuario } = await exigirPermissao('grade:editar');
  const bruto = {
    anoLetivo: String(formData.get('anoLetivo') ?? ''),
    semestreLetivo: String(formData.get('semestreLetivo') ?? ''),
    inicio: String(formData.get('inicio') ?? ''),
    fim: String(formData.get('fim') ?? ''),
    escopo: String(formData.get('escopo') ?? ''),
    docentes: formData.getAll('docente').map(String),
    extraordinaria: formData.get('extraordinaria') !== null,
    observacao: String(formData.get('observacao') ?? ''),
  };
  const v = JanelaPreferenciaSchema.safeParse(bruto);
  if (!v.success) return { erros: z.flattenError(v.error).fieldErrors, mensagem: 'Confira os campos indicados.' };

  const docentes =
    v.data.escopo === 'alguns'
      ? await prisma.user.findMany({ where: { id: { in: v.data.docentes }, ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, select: { id: true } })
      : [];
  if (v.data.escopo === 'alguns' && docentes.length === 0) return { erros: { docentes: ['Marque pelo menos um docente.'] }, mensagem: 'Confira os campos indicados.' };

  // Evita períodos repetidos: o docente veria o mesmo semestre duas vezes.
  const hoje = hojeEmFortaleza();
  if (v.data.fim < hoje) return { erros: { fim: ['O término já passou. Escolha uma data de hoje em diante.'] }, mensagem: 'Confira os campos indicados.' };
  const ativas = await prisma.janelaPreferencia.findMany({
    where: { anoLetivo: v.data.anoLetivo, semestreLetivo: v.data.semestreLetivo, encerradaEm: null, fim: { gte: dataParaBanco(hoje) } },
    select: { todos: true, inicio: true, fim: true },
  });
  if (ativas.some((a) => conflitaComPeriodoAtivo({ todos: v.data.escopo === 'todos', inicio: v.data.inicio, fim: v.data.fim }, { todos: a.todos, inicio: dataDoBanco(a.inicio), fim: dataDoBanco(a.fim) }))) {
    return {
      erros: { inicio: ['Já existe um período aberto para este semestre nestas datas.'] },
      mensagem: `Já existe um período de preferência para ${v.data.anoLetivo}.${v.data.semestreLetivo} que se sobrepõe a estas datas. Encerre o anterior ou escolha outras datas.`,
    };
  }

  const criada = await prisma.janelaPreferencia.create({
    data: {
      anoLetivo: v.data.anoLetivo,
      semestreLetivo: v.data.semestreLetivo,
      extraordinaria: v.data.extraordinaria,
      inicio: dataParaBanco(v.data.inicio),
      fim: dataParaBanco(v.data.fim),
      todos: v.data.escopo === 'todos',
      observacao: v.data.observacao ?? null,
      criadaPorId: usuario.id,
      docentes: { create: docentes.map((d) => ({ professorId: d.id })) },
    },
  });
  await registrarAuditoria({
    userId: usuario.id,
    acao: 'ABRIU_PERIODO_PREFERENCIA',
    entidade: 'JanelaPreferencia',
    entidadeId: criada.id,
    detalhes: { anoLetivo: v.data.anoLetivo, semestreLetivo: v.data.semestreLetivo, extraordinaria: v.data.extraordinaria, docentes: v.data.escopo === 'todos' ? 'todos' : docentes.length },
  });
  revalidatePath('/grade/preferencias', 'layout');
  return { sucesso: true, mensagem: 'Período aberto. Os docentes escolhidos já podem indicar a preferência dentro das datas.' };
}

export async function encerrarPeriodoPreferencia(formData: FormData): Promise<void> {
  const { usuario } = await exigirPermissao('grade:editar');
  const id = String(formData.get('janelaId') ?? '');
  const { count } = await prisma.janelaPreferencia.updateMany({ where: { id, encerradaEm: null }, data: { encerradaEm: new Date() } });
  if (count > 0) await registrarAuditoria({ userId: usuario.id, acao: 'ENCERROU_PERIODO_PREFERENCIA', entidade: 'JanelaPreferencia', entidadeId: id });
  revalidatePath('/grade/preferencias', 'layout');
}

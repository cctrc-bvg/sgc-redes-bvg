import * as z from 'zod';
import { validarDataISO } from '@/lib/alimentacao-engine';
import { DIAS_SEMANA, NOME_DIA } from '@/lib/grade/regras';

/**
 * Preferência de dias de alocação: o docente indica, só quando a Coordenação abre um período, em quais dias prefere
 * estar no campus. É uma REFERÊNCIA: a decisão é da chefia imediata e da Coordenação, e os dias que valem para a grade
 * são os cadastrados em "Disponibilidade dos professores".
 */
export const AVISO_PREFERENCIA =
  'A preferência é só uma referência para a Coordenação e a chefia imediata. Ela não garante a alocação nesses dias: a decisão é da chefia e da Coordenação.';

export interface JanelaAberta {
  inicio: string; // AAAA-MM-DD
  fim: string;
  encerrada: boolean;
  todos: boolean;
  docentes: readonly string[];
}

/** A janela está aberta hoje para este docente? (dentro das datas, não encerrada, e para todos ou para ele). */
export function janelaAbertaPara(janela: JanelaAberta, professorId: string, hojeISO: string): boolean {
  if (janela.encerrada) return false;
  if (hojeISO < janela.inicio || hojeISO > janela.fim) return false;
  return janela.todos || janela.docentes.includes(professorId);
}

/** Situação para a Coordenação: "agendada", "aberta", "encerrada" (pelo fim do prazo ou à mão). */
export function situacaoDaJanela(janela: Pick<JanelaAberta, 'inicio' | 'fim' | 'encerrada'>, hojeISO: string): 'agendada' | 'aberta' | 'encerrada' {
  if (janela.encerrada || hojeISO > janela.fim) return 'encerrada';
  return hojeISO < janela.inicio ? 'agendada' : 'aberta';
}

/** "Segunda, Terça e Quarta". */
export function descreverDias(dias: readonly number[]): string {
  const nomes = [...new Set(dias)].filter((d) => (DIAS_SEMANA as readonly number[]).includes(d)).sort((a, b) => a - b).map((d) => NOME_DIA[d]);
  if (nomes.length === 0) return 'nenhum dia indicado';
  return nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`;
}

const dataValida = (v: string) => {
  try {
    validarDataISO(v);
    return true;
  } catch {
    return false;
  }
};

/** Formulário da Coordenação para abrir um período de preferências. */
export const JanelaPreferenciaSchema = z
  .object({
    anoLetivo: z.coerce.number().int().min(2000).max(2100),
    semestreLetivo: z.enum(['1', '2'], { error: 'Escolha o semestre.' }).transform(Number),
    inicio: z.string().refine(dataValida, { error: 'Informe a data de início.' }),
    fim: z.string().refine(dataValida, { error: 'Informe a data de término.' }),
    escopo: z.enum(['todos', 'alguns'], { error: 'Escolha para quem o período vale.' }),
    docentes: z.array(z.string()).default([]),
    extraordinaria: z.boolean().default(false),
    observacao: z.preprocess(
      (v) => (typeof v === 'string' && v.trim() === '' ? undefined : v),
      z.string().trim().max(300, { error: 'Use no máximo 300 caracteres.' }).optional(),
    ),
  })
  .superRefine((v, ctx) => {
    if (dataValida(v.inicio) && dataValida(v.fim) && v.fim < v.inicio) ctx.addIssue({ code: 'custom', path: ['fim'], message: 'O término não pode ser antes do início.' });
    if (v.escopo === 'alguns' && v.docentes.length === 0) ctx.addIssue({ code: 'custom', path: ['docentes'], message: 'Marque pelo menos um docente.' });
  });

export interface JanelaParaAgrupar {
  id: string;
  anoLetivo: number;
  semestreLetivo: number;
  inicio: string;
  fim: string;
  extraordinaria: boolean;
  observacao: string | null;
}

export interface PeriodoAgrupado {
  anoLetivo: number;
  semestreLetivo: number;
  /** Uma das janelas abertas para o docente: serve para gravar a resposta. */
  janelaId: string;
  inicio: string;
  fim: string;
  extraordinaria: boolean;
  observacao: string | null;
}

/** Junta as janelas abertas do mesmo semestre alvo num só período, para o docente ver um único formulário. */
export function agruparPorSemestre(janelas: readonly JanelaParaAgrupar[]): PeriodoAgrupado[] {
  const grupos = new Map<string, PeriodoAgrupado>();
  for (const j of janelas) {
    const chave = `${j.anoLetivo}.${j.semestreLetivo}`;
    const g = grupos.get(chave);
    if (!g) {
      grupos.set(chave, { anoLetivo: j.anoLetivo, semestreLetivo: j.semestreLetivo, janelaId: j.id, inicio: j.inicio, fim: j.fim, extraordinaria: j.extraordinaria, observacao: j.observacao });
      continue;
    }
    g.inicio = j.inicio < g.inicio ? j.inicio : g.inicio;
    g.fim = j.fim > g.fim ? j.fim : g.fim;
    g.extraordinaria = g.extraordinaria && j.extraordinaria;
    g.observacao = g.observacao ?? j.observacao;
  }
  return [...grupos.values()].sort((a, b) => a.anoLetivo - b.anoLetivo || a.semestreLetivo - b.semestreLetivo);
}

/**
 * Um novo período não pode se sobrepor a outro ainda ativo do mesmo semestre quando um dos dois vale para todos
 * (o docente veria dois períodos iguais). Dois períodos só para alguns docentes podem coexistir.
 */
export function conflitaComPeriodoAtivo(
  novo: { todos: boolean; inicio: string; fim: string },
  existente: { todos: boolean; inicio: string; fim: string },
): boolean {
  if (!novo.todos && !existente.todos) return false;
  return novo.inicio <= existente.fim && existente.inicio <= novo.fim;
}

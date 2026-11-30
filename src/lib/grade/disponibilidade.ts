import { DIAS_SEMANA, NOME_DIA_EXTENSO } from '@/lib/grade/regras';

/** Prefixo dos campos do formulário de horários indisponíveis. */
export const PREFIXO_INDISPONIVEL = 'indisp:';

/** Regra geral: o docente fica lotado no campus por pelo menos três dias; pode ser nos cinco. */
export const DIAS_MINIMOS_NO_CAMPUS = 3;

/**
 * Disponibilidade de um docente no semestre.
 * - `diasNoCampus` vazio: nenhum dia foi informado e vale a regra aberta (cinco dias).
 * - `indisponiveis`: chave da célula ("<dia>:<blocoId>") → motivo (ex.: "Aulas em outro curso").
 */
export interface DisponibilidadeDocente {
  diasNoCampus: ReadonlySet<number>;
  indisponiveis: ReadonlyMap<string, string>;
  /** Dias (1 a 5) em que tem aula à noite fora deste sistema (cursos superiores ou outros): só recomendação, não restringe. */
  noites?: ReadonlySet<number>;
}

export const SEM_RESTRICAO: DisponibilidadeDocente = { diasNoCampus: new Set(), indisponiveis: new Map() };

/** Lê os dias marcados no formulário: só 1 a 5, sem repetir, em ordem. */
export function lerDiasNoCampus(valores: readonly unknown[]): number[] {
  const dias = valores.map((v) => Number(v)).filter((d) => (DIAS_SEMANA as readonly number[]).includes(d));
  return [...new Set(dias)].sort((a, b) => a - b);
}

/** Aviso (não trava) quando o docente tem menos dias no campus do que a regra geral. */
export function avisoDiasNoCampus(dias: readonly number[]): string | null {
  if (dias.length === 0 || dias.length >= DIAS_MINIMOS_NO_CAMPUS) return null;
  return `Atenção: a regra geral é de pelo menos ${DIAS_MINIMOS_NO_CAMPUS} dias no campus; foram marcados ${dias.length}.`;
}

/** Por que o docente não pode receber aula nesta célula ("<dia>:<blocoId>"), ou null se pode. */
export function restricaoDeHorario(disp: DisponibilidadeDocente | undefined, chave: string): string | null {
  if (!disp) return null;
  const dia = Number(chave.split(':')[0]);
  if (disp.diasNoCampus.size > 0 && !disp.diasNoCampus.has(dia)) {
    return `o professor não está no campus na ${NOME_DIA_EXTENSO[dia] ?? 'data'}`;
  }
  const motivo = disp.indisponiveis.get(chave);
  if (motivo !== undefined) return motivo ? `o professor está indisponível neste horário (${motivo})` : 'o professor está indisponível neste horário';
  return null;
}

/** Células "<dia>:<blocoId>" do docente que a nova disponibilidade deixa em conflito. */
export function aulasEmConflito(disp: DisponibilidadeDocente, aulas: readonly { chave: string; turma: string }[]) {
  return aulas.filter((a) => restricaoDeHorario(disp, a.chave) !== null);
}

/** Semestre imediatamente anterior: 2027.1 → 2026.2; 2027.2 → 2027.1. */
export function periodoAnterior(anoLetivo: number, semestreLetivo: number): { anoLetivo: number; semestreLetivo: number } {
  return semestreLetivo === 1 ? { anoLetivo: anoLetivo - 1, semestreLetivo: 2 } : { anoLetivo, semestreLetivo: 1 };
}

/** "2027.1" → { anoLetivo: 2027, semestreLetivo: 1 }; null se inválido. */
export function lerPeriodo(valor: unknown): { anoLetivo: number; semestreLetivo: number } | null {
  const m = typeof valor === 'string' ? /^(\d{4})\.([12])$/.exec(valor) : null;
  return m ? { anoLetivo: Number(m[1]), semestreLetivo: Number(m[2]) } : null;
}

export const DECISAO_PREFERENCIA = { PENDENTE: 'pendente', ACATADA: 'acatada', NAO_ACATADA: 'não acatada' } as const;

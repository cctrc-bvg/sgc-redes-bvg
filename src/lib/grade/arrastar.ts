import { DIAS_SEMANA, chaveCelula } from '@/lib/grade/regras';
import { restricaoDeHorario, type DisponibilidadeDocente } from '@/lib/grade/disponibilidade';

/**
 * Horários em que cada professor NÃO pode receber aula nesta turma: "<professorId>|<chave>" → motivo.
 * Junta o choque com outras turmas (`ocupacao`) e a disponibilidade cadastrada.
 */
export function bloqueiosDosProfessores(params: {
  professorIds: readonly string[];
  blocoIds: readonly string[];
  ocupacao: ReadonlyMap<string, string>;
  disponibilidade: ReadonlyMap<string, DisponibilidadeDocente>;
}): Record<string, string> {
  const r: Record<string, string> = {};
  for (const prof of params.professorIds) {
    for (const dia of DIAS_SEMANA) {
      for (const blocoId of params.blocoIds) {
        const chave = chaveCelula(dia, blocoId);
        const restricao = restricaoDeHorario(params.disponibilidade.get(prof), chave);
        if (restricao) {
          r[`${prof}|${chave}`] = restricao.charAt(0).toUpperCase() + restricao.slice(1);
          continue;
        }
        const outra = params.ocupacao.get(`${prof}|${chave}`);
        if (outra) r[`${prof}|${chave}`] = `O professor já tem aula na turma ${outra} neste horário`;
      }
    }
  }
  return r;
}

export interface OfertaArrastavel {
  professorId: string;
}

/** Motivo de bloqueio de uma disciplina numa célula, ou null se pode ficar ali. */
export function motivoDeBloqueio(ofertaId: string, chave: string, ofertas: ReadonlyMap<string, OfertaArrastavel>, bloqueios: Readonly<Record<string, string>>): string | null {
  const o = ofertas.get(ofertaId);
  if (!o) return 'Disciplina inválida para esta turma.';
  return bloqueios[`${o.professorId}|${chave}`] ?? null;
}

/** Quantas aulas cada disciplina (oferta) já tem na grade: ofertaId → número de células. */
export function contarAlocacoes(valores: Readonly<Record<string, string>>): Map<string, number> {
  const n = new Map<string, number>();
  for (const v of Object.values(valores)) if (v) n.set(v, (n.get(v) ?? 0) + 1);
  return n;
}

export interface OfertaComCarga {
  id: string;
  disciplina: string;
  previstas: number; // aulas semanais exigidas pela carga horária; 0 = sem referência (não confere)
}

/**
 * Confere a carga: cada disciplina tem de ficar com EXATAMENTE as aulas semanais previstas, nem a mais, nem a menos.
 * Devolve uma frase por disciplina fora da conta (vazio = grade completa).
 */
export function conferirCarga(valores: Readonly<Record<string, string>>, ofertas: readonly OfertaComCarga[]): string[] {
  const n = contarAlocacoes(valores);
  const msgs: string[] = [];
  for (const o of ofertas) {
    if (o.previstas <= 0) continue;
    const tem = n.get(o.id) ?? 0;
    if (tem < o.previstas) msgs.push(`${o.disciplina}: faltam ${o.previstas - tem} aula(s) (tem ${tem} de ${o.previstas}).`);
    else if (tem > o.previstas) msgs.push(`${o.disciplina}: ${tem - o.previstas} aula(s) a mais (tem ${tem}, o previsto é ${o.previstas}).`);
  }
  return msgs;
}

export interface ResultadoSolta {
  valores: Record<string, string>;
  erro?: string;
}

/**
 * Soltar uma disciplina numa célula. `origem` é a célula de onde ela veio (mover) ou ausente (veio da lista).
 * Célula ocupada: a disciplina que estava lá vai para a origem (troca) se puder; se veio da lista, é substituída.
 * Qualquer bloqueio recusa a ação inteira e devolve os valores como estavam.
 */
export function soltarNaCelula(params: {
  valores: Readonly<Record<string, string>>;
  ofertaId: string;
  origem?: string;
  destino: string;
  ofertas: ReadonlyMap<string, OfertaArrastavel>;
  bloqueios: Readonly<Record<string, string>>;
  /** Aulas semanais previstas por oferta: uma disciplina nova na grade não passa desse número. */
  previstas?: ReadonlyMap<string, number>;
}): ResultadoSolta {
  const { valores, ofertaId, origem, destino, ofertas, bloqueios } = params;
  if (origem === destino) return { valores: { ...valores } };
  const limite = params.previstas?.get(ofertaId) ?? 0;
  if (origem === undefined && valores[destino] !== ofertaId && limite > 0 && (contarAlocacoes(valores).get(ofertaId) ?? 0) >= limite) {
    return { valores: { ...valores }, erro: `Esta disciplina já tem as ${limite} aula(s) semanais previstas pela carga horária` };
  }
  const motivo = motivoDeBloqueio(ofertaId, destino, ofertas, bloqueios);
  if (motivo) return { valores: { ...valores }, erro: motivo };
  const novos = { ...valores };
  const ocupante = valores[destino] ?? '';
  if (origem !== undefined) {
    if (ocupante) {
      const motivoTroca = motivoDeBloqueio(ocupante, origem, ofertas, bloqueios);
      if (motivoTroca) return { valores: { ...valores }, erro: `Não dá para trocar: ${motivoTroca.charAt(0).toLowerCase()}${motivoTroca.slice(1)} (disciplina que sairia do destino).` };
      novos[origem] = ocupante;
    } else {
      novos[origem] = '';
    }
  }
  novos[destino] = ofertaId;
  return { valores: novos };
}

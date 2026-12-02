/** Copiar a distribuição de disciplinas (e a grade) de um ano letivo para o seguinte. Regras puras, sem banco. */

export interface OfertaDoAnoAnterior {
  id: string;
  turmaId: string;
  disciplinaId: string;
  professorId: string;
  semestreLetivo: number | null;
}

export interface HorarioDoAnoAnterior {
  semestreLetivo: number;
  turmaId: string;
  diaSemana: number;
  blocoId: string;
  ofertaId: string | null;
  sala: string | null;
}

export interface PlanoDeCopia {
  /** Ofertas que serão criadas no ano novo. */
  copiar: OfertaDoAnoAnterior[];
  /** Ofertas que não vão: o motivo aparece na tela para a Coordenação distribuir à mão. */
  deixadas: { oferta: OfertaDoAnoAnterior; motivo: 'PROFESSOR_SEM_ACESSO' | 'DISCIPLINA_DESATIVADA' | 'TURMA_DESATIVADA' }[];
  /** Horários da grade que acompanham as ofertas copiadas (janelas livres vão junto). */
  horarios: HorarioDoAnoAnterior[];
  /** Horários que ficam de fora porque a oferta não foi copiada. */
  horariosDeixados: number;
}

export function planejarCopia(p: {
  ofertas: readonly OfertaDoAnoAnterior[];
  horarios: readonly HorarioDoAnoAnterior[];
  professoresAptos: ReadonlySet<string>;
  disciplinasAtivas: ReadonlySet<string>;
  turmasAtivas: ReadonlySet<string>;
  copiarGrade: boolean;
}): PlanoDeCopia {
  const copiar: OfertaDoAnoAnterior[] = [];
  const deixadas: PlanoDeCopia['deixadas'] = [];
  for (const o of p.ofertas) {
    if (!p.turmasAtivas.has(o.turmaId)) deixadas.push({ oferta: o, motivo: 'TURMA_DESATIVADA' });
    else if (!p.disciplinasAtivas.has(o.disciplinaId)) deixadas.push({ oferta: o, motivo: 'DISCIPLINA_DESATIVADA' });
    else if (!p.professoresAptos.has(o.professorId)) deixadas.push({ oferta: o, motivo: 'PROFESSOR_SEM_ACESSO' });
    else copiar.push(o);
  }
  const copiadas = new Set(copiar.map((o) => o.id));
  const turmasCopiadas = new Set(copiar.map((o) => o.turmaId));
  const horarios = p.copiarGrade ? p.horarios.filter((h) => (h.ofertaId ? copiadas.has(h.ofertaId) : turmasCopiadas.has(h.turmaId))) : [];
  return { copiar, deixadas, horarios, horariosDeixados: p.copiarGrade ? p.horarios.length - horarios.length : 0 };
}

export const NOME_MOTIVO_DEIXADA: Record<PlanoDeCopia['deixadas'][number]['motivo'], string> = {
  PROFESSOR_SEM_ACESSO: 'professor sem acesso ativo ou que não leciona mais',
  DISCIPLINA_DESATIVADA: 'disciplina desativada',
  TURMA_DESATIVADA: 'turma desativada',
};

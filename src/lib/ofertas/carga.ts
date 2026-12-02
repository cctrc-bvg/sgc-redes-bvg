import { aulasSemanaisPrevistas } from '@/lib/grade/regras';

/** Carga semanal de um docente, em aulas (blocos de 60 min) por semana, em cada semestre do ano letivo. */
export interface CargaSemanal {
  s1: number;
  s2: number;
}

export interface OfertaParaCarga {
  semestre: 1 | 2 | null; // null = anual (conta nos dois semestres)
  cargaHoraria: number;
}

export const SEM_CARGA: CargaSemanal = { s1: 0, s2: 0 };

/** Aulas semanais de uma oferta (referência da matriz: CH ÷ 20 semanas por semestre, ÷ 40 se anual). */
export function aulasDaOferta(o: OfertaParaCarga): number {
  return aulasSemanaisPrevistas(o.cargaHoraria, o.semestre);
}

/** Soma a carga semanal das ofertas: anual vale nos dois semestres; técnica, só no seu. */
export function somarCarga(ofertas: readonly OfertaParaCarga[]): CargaSemanal {
  const total = { s1: 0, s2: 0 };
  for (const o of ofertas) {
    const aulas = aulasDaOferta(o);
    if (o.semestre !== 2) total.s1 += aulas;
    if (o.semestre !== 1) total.s2 += aulas;
  }
  return total;
}

/** "1º sem. 12 · 2º sem. 8 aulas/semana" (só mostra o semestre com carga, ou os dois se forem iguais). */
export function descreverCarga(c: CargaSemanal): string {
  if (c.s1 === 0 && c.s2 === 0) return 'sem aulas atribuídas';
  if (c.s1 === c.s2) return `${c.s1} aula(s)/semana nos dois semestres`;
  return `1º sem. ${c.s1} · 2º sem. ${c.s2} aula(s)/semana`;
}

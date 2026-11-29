import { describe, expect, it } from 'vitest';
import { planejarCopia, type HorarioDoAnoAnterior, type OfertaDoAnoAnterior } from './copiar';

const o = (id: string, turmaId: string, disciplinaId: string, professorId: string): OfertaDoAnoAnterior => ({ id, turmaId, disciplinaId, professorId, semestreLetivo: null });
const h = (ofertaId: string | null, turmaId = 't1', dia = 1, bloco = 'b1'): HorarioDoAnoAnterior => ({ semestreLetivo: 1, turmaId, diaSemana: dia, blocoId: bloco, ofertaId, sala: null });

const base = {
  professoresAptos: new Set(['p1', 'p2']),
  disciplinasAtivas: new Set(['d1', 'd2', 'd3']),
  turmasAtivas: new Set(['t1', 't2']),
};

describe('copiar ofertas e grade para o ano novo', () => {
  const ofertas = [o('o1', 't1', 'd1', 'p1'), o('o2', 't1', 'd2', 'p3'), o('o3', 't2', 'd9', 'p2'), o('o4', 't9', 'd1', 'p1')];

  it('copia só o que ainda faz sentido e explica o resto', () => {
    const r = planejarCopia({ ...base, ofertas, horarios: [], copiarGrade: false });
    expect(r.copiar.map((x) => x.id)).toEqual(['o1']);
    expect(r.deixadas.map((x) => [x.oferta.id, x.motivo])).toEqual([
      ['o2', 'PROFESSOR_SEM_ACESSO'],
      ['o3', 'DISCIPLINA_DESATIVADA'],
      ['o4', 'TURMA_DESATIVADA'],
    ]);
    expect(r.horarios).toEqual([]);
  });

  it('a grade acompanha as ofertas copiadas; janela livre vai junto se a turma teve oferta copiada', () => {
    const horarios = [h('o1'), h('o2', 't1', 2), h(null, 't1', 3), h(null, 't2', 3)];
    const r = planejarCopia({ ...base, ofertas, horarios, copiarGrade: true });
    expect(r.horarios).toHaveLength(2); // o1 e a janela livre da t1
    expect(r.horariosDeixados).toBe(2);
  });
});

import { describe, expect, it } from 'vitest';
import { aplicarGradeAnterior, converterGradeAnterior, distribuirAutomaticamente, type CelulaDaGrade } from './distribuicao';

const celulas: CelulaDaGrade[] = [];
for (const dia of [1, 2, 3, 4, 5]) for (const [i, b] of ['m1', 'm2', 'm3'].entries()) celulas.push({ chave: `${dia}:${b}`, dia, turno: 'MANHA', ordem: i });

describe('distribuirAutomaticamente', () => {
  it('coloca o previsto, espalhando em dias diferentes', () => {
    const r = distribuirAutomaticamente({ valores: {}, celulas, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 3 }], bloqueios: {} });
    expect(r.colocadas).toBe(3);
    const dias = Object.keys(r.valores).map((k) => k.split(':')[0]);
    expect(new Set(dias).size).toBe(3);
  });

  it('nunca usa horário bloqueado nem sobrescreve célula preenchida', () => {
    const bloqueios: Record<string, string> = {};
    for (const d of [3, 4, 5]) for (const b of ['m1', 'm2', 'm3']) bloqueios[`p1|${d}:${b}`] = 'fora do campus';
    const r = distribuirAutomaticamente({ valores: { '1:m1': 'o2' }, celulas, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 4 }, { id: 'o2', professorId: 'p2', faltam: 0 }], bloqueios });
    expect(r.valores['1:m1']).toBe('o2');
    for (const [k, v] of Object.entries(r.valores)) if (v === 'o1') expect(['1', '2']).toContain(k.split(':')[0]);
    expect(r.colocadas).toBe(4);
  });

  it('avisa o que não coube', () => {
    const bloqueios: Record<string, string> = {};
    for (const c of celulas) if (c.dia !== 1) bloqueios[`p1|${c.chave}`] = 'x';
    const r = distribuirAutomaticamente({ valores: {}, celulas, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 4 }], bloqueios });
    expect(r.colocadas).toBe(2); // no máximo 2 por dia
    expect(r.faltaram).toEqual([{ ofertaId: 'o1', faltam: 2 }]);
  });

  it('duas aulas no mesmo dia ficam seguidas', () => {
    const bloqueios: Record<string, string> = {};
    for (const c of celulas) if (c.dia !== 2) bloqueios[`p1|${c.chave}`] = 'x';
    const r = distribuirAutomaticamente({ valores: {}, celulas, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 2 }], bloqueios });
    const ordens = Object.keys(r.valores).map((k) => celulas.find((c) => c.chave === k)!.ordem).sort();
    expect(ordens[1] - ordens[0]).toBe(1);
  });

  it('professor em duas disciplinas não ocupa o mesmo horário duas vezes', () => {
    const r = distribuirAutomaticamente({ valores: {}, celulas, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 2 }, { id: 'o2', professorId: 'p1', faltam: 2 }], bloqueios: {} });
    expect(Object.keys(r.valores).length).toBe(4);
  });
});

describe('grade de período anterior', () => {
  it('converte por disciplina e conta as sem oferta', () => {
    const r = converterGradeAnterior([{ chave: '1:m1', disciplinaId: 'd1' }, { chave: '2:m1', disciplinaId: 'd9' }], new Map([['d1', 'o1']]));
    expect(r).toEqual({ anterior: { '1:m1': 'o1' }, semOferta: 1 });
  });

  it('aplica só em vagas livres de bloqueio', () => {
    const r = aplicarGradeAnterior({
      valores: { '1:m1': 'o2' },
      anterior: { '1:m1': 'o1', '2:m1': 'o1', '3:m1': 'o1' },
      ofertas: new Map([['o1', { professorId: 'p1' }], ['o2', { professorId: 'p2' }]]),
      bloqueios: { 'p1|3:m1': 'indisponível' },
    });
    expect(r.valores).toEqual({ '1:m1': 'o2', '2:m1': 'o1' });
    expect(r).toMatchObject({ aplicadas: 1, puladas: 1 });
  });
});

import { describe, expect, it } from 'vitest';
import { datasCandidatasDeReposicao } from './datas';

const base = {
  sabadosLetivos: new Map<string, number>(),
  blocosDaTurma: new Map([['b1', 'M1'], ['b2', 'M2']]),
  ocupadosTurma: new Set(['1|b1', '1|b2', '2|b1']),
  ocupadosDocente: new Set(['2|b2']),
};

describe('datasCandidatasDeReposicao', () => {
  it('só traz dias letivos dentro do prazo com bloco livre para a turma e para o docente', () => {
    // 2026-03-02 segunda, 03 terça, 04 quarta
    const r = datasCandidatasDeReposicao({ ...base, letivos: ['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05'], desdeISO: '2026-03-02', ateISO: '2026-03-04' });
    expect(r).toEqual([{ dataISO: '2026-03-04', blocos: ['M1', 'M2'] }]);
  });

  it('respeita o limite e o início da janela', () => {
    const livre = { ...base, ocupadosTurma: new Set<string>(), ocupadosDocente: new Set<string>() };
    const r = datasCandidatasDeReposicao({ ...livre, letivos: ['2026-03-02', '2026-03-03', '2026-03-04'], desdeISO: '2026-03-03', ateISO: '2026-03-31', limite: 1 });
    expect(r.map((x) => x.dataISO)).toEqual(['2026-03-03']);
  });
});

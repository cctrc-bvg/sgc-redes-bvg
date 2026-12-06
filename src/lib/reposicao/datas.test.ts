import { describe, expect, it } from 'vitest';
import { datasCandidatasDeReposicao } from './datas';

const base = {
  sabadosLetivos: new Map<string, number>(),
  blocosDaTurma: new Map([['b1', 'M1'], ['b2', 'M2']]),
  ocupadosNaData: () => ({ turma: new Set(['1|b1', '1|b2', '2|b1']), docente: new Set(['2|b2']) }),
};

describe('datasCandidatasDeReposicao', () => {
  it('só traz dias letivos dentro do prazo com bloco livre para a turma e para o docente', () => {
    // 2026-03-02 segunda, 03 terça, 04 quarta
    const r = datasCandidatasDeReposicao({ ...base, letivos: ['2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05'], desdeISO: '2026-03-02', ateISO: '2026-03-04' });
    expect(r).toEqual([{ dataISO: '2026-03-04', blocos: ['M1', 'M2'] }]);
  });

  it('respeita o limite e o início da janela', () => {
    const livre = { ...base, ocupadosNaData: () => ({ turma: new Set<string>(), docente: new Set<string>() }) };
    const r = datasCandidatasDeReposicao({ ...livre, letivos: ['2026-03-02', '2026-03-03', '2026-03-04'], desdeISO: '2026-03-03', ateISO: '2026-03-31', limite: 1 });
    expect(r.map((x) => x.dataISO)).toEqual(['2026-03-03']);
  });
});

describe('datasCandidatasDeReposicao entre semestres', () => {
  it('usa a grade do semestre de cada data (o prazo pode passar do fim do semestre)', () => {
    const r = datasCandidatasDeReposicao({
      sabadosLetivos: new Map(),
      blocosDaTurma: new Map([['b1', 'M1']]),
      // 1º semestre: segunda ocupada; 2º semestre: segunda livre.
      ocupadosNaData: (d) => ({ turma: new Set(d < '2026-07-01' ? ['1|b1'] : []), docente: new Set<string>() }),
      letivos: ['2026-06-29', '2026-07-06'], // segundas-feiras
      desdeISO: '2026-06-29',
      ateISO: '2026-07-31',
    });
    expect(r).toEqual([{ dataISO: '2026-07-06', blocos: ['M1'] }]);
  });
});

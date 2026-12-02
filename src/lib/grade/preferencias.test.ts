import { describe, expect, it } from 'vitest';
import { JanelaPreferenciaSchema, agruparPorSemestre, conflitaComPeriodoAtivo, descreverDias, janelaAbertaPara, situacaoDaJanela } from './preferencias';

const base = { inicio: '2026-12-01', fim: '2026-12-15', encerrada: false, todos: true, docentes: [] as string[] };

describe('janelaAbertaPara', () => {
  it('abre para todos dentro das datas, inclusive nos extremos', () => {
    expect(janelaAbertaPara(base, 'p1', '2026-12-01')).toBe(true);
    expect(janelaAbertaPara(base, 'p1', '2026-12-15')).toBe(true);
  });
  it('fecha antes, depois e quando encerrada à mão', () => {
    expect(janelaAbertaPara(base, 'p1', '2026-11-30')).toBe(false);
    expect(janelaAbertaPara(base, 'p1', '2026-12-16')).toBe(false);
    expect(janelaAbertaPara({ ...base, encerrada: true }, 'p1', '2026-12-05')).toBe(false);
  });
  it('quando é só para alguns, vale apenas para eles', () => {
    const j = { ...base, todos: false, docentes: ['p2'] };
    expect(janelaAbertaPara(j, 'p1', '2026-12-05')).toBe(false);
    expect(janelaAbertaPara(j, 'p2', '2026-12-05')).toBe(true);
  });
});

describe('situacaoDaJanela', () => {
  it('distingue agendada, aberta e encerrada', () => {
    expect(situacaoDaJanela(base, '2026-11-20')).toBe('agendada');
    expect(situacaoDaJanela(base, '2026-12-05')).toBe('aberta');
    expect(situacaoDaJanela(base, '2026-12-16')).toBe('encerrada');
    expect(situacaoDaJanela({ ...base, encerrada: true }, '2026-12-05')).toBe('encerrada');
  });
});

describe('descreverDias', () => {
  it('escreve a lista em português', () => {
    expect(descreverDias([3, 1, 2])).toBe('Segunda, Terça e Quarta');
    expect(descreverDias([5])).toBe('Sexta');
    expect(descreverDias([])).toBe('nenhum dia indicado');
  });
});

describe('JanelaPreferenciaSchema', () => {
  const ok = { anoLetivo: '2027', semestreLetivo: '1', inicio: '2026-12-01', fim: '2026-12-15', escopo: 'todos' };
  it('aceita um período para todos', () => {
    expect(JanelaPreferenciaSchema.safeParse(ok).success).toBe(true);
  });
  it('recusa término antes do início', () => {
    expect(JanelaPreferenciaSchema.safeParse({ ...ok, fim: '2026-11-01' }).success).toBe(false);
  });
  it('exige docentes quando o escopo é "alguns"', () => {
    expect(JanelaPreferenciaSchema.safeParse({ ...ok, escopo: 'alguns' }).success).toBe(false);
    expect(JanelaPreferenciaSchema.safeParse({ ...ok, escopo: 'alguns', docentes: ['p1'] }).success).toBe(true);
  });
});

describe('agruparPorSemestre', () => {
  const j = (id: string, sem: number, inicio: string, fim: string) => ({ id, anoLetivo: 2027, semestreLetivo: sem, inicio, fim, extraordinaria: false, observacao: null });
  it('junta janelas do mesmo semestre num só período', () => {
    const r = agruparPorSemestre([j('a', 1, '2026-11-01', '2026-12-15'), j('b', 1, '2026-11-20', '2026-12-31'), j('c', 2, '2027-05-01', '2027-06-01')]);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatchObject({ semestreLetivo: 1, janelaId: 'a', inicio: '2026-11-01', fim: '2026-12-31' });
  });
});

describe('conflitaComPeriodoAtivo', () => {
  const todos = { todos: true, inicio: '2026-12-01', fim: '2026-12-15' };
  it('recusa sobreposição quando um deles vale para todos', () => {
    expect(conflitaComPeriodoAtivo({ todos: true, inicio: '2026-12-10', fim: '2026-12-20' }, todos)).toBe(true);
    expect(conflitaComPeriodoAtivo({ todos: false, inicio: '2026-12-10', fim: '2026-12-20' }, todos)).toBe(true);
  });
  it('aceita datas que não se tocam e dois períodos só para alguns', () => {
    expect(conflitaComPeriodoAtivo({ todos: true, inicio: '2026-12-16', fim: '2026-12-30' }, todos)).toBe(false);
    expect(conflitaComPeriodoAtivo({ todos: false, inicio: '2026-12-01', fim: '2026-12-15' }, { ...todos, todos: false })).toBe(false);
  });
});

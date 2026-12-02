import { describe, expect, it } from 'vitest';
import { recomendacoesDoDocente, type BlocoDaGrade } from './recomendacoes';

const blocos: BlocoDaGrade[] = [
  { id: 'MA', turno: 'MANHA', ordem: 1 },
  { id: 'MB', turno: 'MANHA', ordem: 2 },
  { id: 'TA', turno: 'TARDE', ordem: 1 },
];
const aulas = (...k: string[]) => new Set(k);

describe('recomendações da grade do docente', () => {
  it('sem aula à noite, não recomenda nada', () => {
    expect(recomendacoesDoDocente(aulas('2:MA', '2:TA'), new Set(), blocos)).toEqual([]);
  });
  it('manhã, tarde e noite no mesmo dia', () => {
    const r = recomendacoesDoDocente(aulas('2:MB', '2:TA'), new Set([2]), blocos);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ tipo: 'tres-turnos', dia: 2 });
    expect(r[0]!.texto).toContain('terça-feira');
  });
  it('só manhã ou só tarde com noite: tudo bem', () => {
    expect(recomendacoesDoDocente(aulas('2:MB'), new Set([2]), blocos)).toEqual([]);
    expect(recomendacoesDoDocente(aulas('2:TA'), new Set([2]), blocos)).toEqual([]);
  });
  it('1ª aula da manhã depois de noite no dia anterior', () => {
    const r = recomendacoesDoDocente(aulas('3:MA'), new Set([2]), blocos);
    expect(r).toEqual([expect.objectContaining({ tipo: 'sem-descanso', dia: 3 })]);
    // a 2ª aula da manhã já é aceitável
    expect(recomendacoesDoDocente(aulas('3:MB'), new Set([2]), blocos)).toEqual([]);
  });
  it('segunda-feira não depende do domingo', () => {
    expect(recomendacoesDoDocente(aulas('1:MA'), new Set([5]), blocos)).toEqual([]);
  });
  it('acumula as duas recomendações', () => {
    const r = recomendacoesDoDocente(aulas('2:MA', '2:TA', '3:MA'), new Set([2]), blocos);
    expect(r.map((x) => `${x.tipo}:${x.dia}`).sort()).toEqual(['sem-descanso:3', 'tres-turnos:2']);
  });
});

import { montarVisaoDocentes, type DocenteDaVisao } from './recomendacoes';

describe('visão consolidada dos docentes', () => {
  const docs: DocenteDaVisao[] = [
    { id: 'p1', nome: 'Ana', daTurma: true, outras: { '2:TA': 'REDES-2' }, indisponiveis: ['4:MA'], noites: [2] },
    { id: 'p2', nome: 'Beto', daTurma: false, outras: {}, indisponiveis: [], noites: [] },
  ];
  const ofertas = new Map([['o1', { professorId: 'p1', disciplina: 'Redes' }]]);
  it('junta outras turmas, esta turma (ainda não salva) e indisponibilidades', () => {
    const v = montarVisaoDocentes(docs, blocos, { '2:MB': 'o1', '3:MA': '' }, ofertas, 'REDES-1');
    const ana = v.find((x) => x.id === 'p1')!;
    expect(ana.celulas.get('2:MB')).toMatchObject({ origem: 'esta' });
    expect(ana.celulas.get('2:TA')).toMatchObject({ origem: 'outra' });
    expect(ana.celulas.get('4:MA')).toMatchObject({ origem: 'indisponivel' });
    expect(ana.aulasNaSemana).toBe(2); // indisponível não conta como aula
    // terça: manhã (esta turma) + tarde (outra) + noite → recomendação
    expect(ana.recomendacoes.map((r) => r.tipo)).toEqual(['tres-turnos']);
    expect(v.find((x) => x.id === 'p2')!.recomendacoes).toEqual([]);
  });
  it('a alteração na grade muda a recomendação na hora', () => {
    const sem = montarVisaoDocentes(docs, blocos, {}, ofertas, 'REDES-1').find((x) => x.id === 'p1')!;
    expect(sem.recomendacoes).toEqual([]);
    const com = montarVisaoDocentes(docs, blocos, { '3:MA': 'o1' }, ofertas, 'REDES-1').find((x) => x.id === 'p1')!;
    expect(com.recomendacoes.map((r) => r.tipo)).toEqual(['sem-descanso']);
  });
});

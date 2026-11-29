import { describe, expect, it } from 'vitest';
import { bloqueiosDosProfessores, soltarNaCelula } from './arrastar';

const ofertas = new Map([
  ['o1', { professorId: 'p1' }],
  ['o2', { professorId: 'p2' }],
]);

describe('bloqueiosDosProfessores', () => {
  it('junta choque com outra turma e disponibilidade', () => {
    const r = bloqueiosDosProfessores({
      professorIds: ['p1'],
      blocoIds: ['b1', 'b2'],
      ocupacao: new Map([['p1|1:b1', '2º Redes']]),
      disponibilidade: new Map([['p1', { diasNoCampus: new Set([1, 2, 3]), indisponiveis: new Map([['2:b2', 'Outro curso']]) }]]),
    });
    expect(r['p1|1:b1']).toMatch(/turma 2º Redes/);
    expect(r['p1|2:b2']).toMatch(/Outro curso/);
    expect(r['p1|4:b1']).toMatch(/não está no campus/i);
    expect(r['p1|1:b2']).toBeUndefined();
  });
});

describe('soltarNaCelula', () => {
  const bloqueios = { 'p1|2:b1': 'Indisponível', 'p2|1:b1': 'Fora do campus' };

  it('coloca uma disciplina da lista numa célula livre', () => {
    expect(soltarNaCelula({ valores: {}, ofertaId: 'o1', destino: '1:b1', ofertas, bloqueios })).toEqual({ valores: { '1:b1': 'o1' } });
  });

  it('recusa célula bloqueada e não altera nada', () => {
    const r = soltarNaCelula({ valores: { '1:b1': 'o2' }, ofertaId: 'o1', destino: '2:b1', ofertas, bloqueios });
    expect(r.erro).toBe('Indisponível');
    expect(r.valores).toEqual({ '1:b1': 'o2' });
  });

  it('move de uma célula para outra livre, esvaziando a origem', () => {
    const r = soltarNaCelula({ valores: { '1:b1': 'o1' }, ofertaId: 'o1', origem: '1:b1', destino: '3:b1', ofertas, bloqueios });
    expect(r.valores).toEqual({ '1:b1': '', '3:b1': 'o1' });
  });

  it('troca duas disciplinas quando ambas podem', () => {
    const r = soltarNaCelula({ valores: { '1:b2': 'o1', '3:b2': 'o2' }, ofertaId: 'o1', origem: '1:b2', destino: '3:b2', ofertas, bloqueios });
    expect(r.valores).toEqual({ '1:b2': 'o2', '3:b2': 'o1' });
  });

  it('recusa a troca se quem sairia do destino não pode ir para a origem', () => {
    const r = soltarNaCelula({ valores: { '1:b1': 'o1', '3:b1': 'o2' }, ofertaId: 'o1', origem: '1:b1', destino: '3:b1', ofertas, bloqueios });
    expect(r.erro).toMatch(/Não dá para trocar/);
    expect(r.valores).toEqual({ '1:b1': 'o1', '3:b1': 'o2' });
  });

  it('da lista sobre célula ocupada substitui a disciplina', () => {
    expect(soltarNaCelula({ valores: { '3:b1': 'o2' }, ofertaId: 'o1', destino: '3:b1', ofertas, bloqueios }).valores).toEqual({ '3:b1': 'o1' });
  });
});

import { conferirCarga, contarAlocacoes } from './arrastar';
import { aplicarGradeAnterior } from './distribuicao';

describe('carga exata por disciplina', () => {
  const previstas = new Map([['o1', 2]]);
  const ofertasC = new Map([['o1', { professorId: 'p1' }]]);

  it('recusa colocar mais aulas do que o previsto, mas deixa mover as que já estão', () => {
    const cheio = { '1:b1': 'o1', '2:b1': 'o1' };
    const r = soltarNaCelula({ valores: cheio, ofertaId: 'o1', destino: '3:b1', ofertas: ofertasC, bloqueios: {}, previstas });
    expect(r.erro).toMatch(/já tem as 2 aula/);
    expect(r.valores).toEqual(cheio);
    const mover = soltarNaCelula({ valores: cheio, ofertaId: 'o1', origem: '1:b1', destino: '3:b1', ofertas: ofertasC, bloqueios: {}, previstas });
    expect(mover.erro).toBeUndefined();
  });

  it('conta e confere: faltam e sobram', () => {
    const of = [{ id: 'o1', disciplina: 'Biologia I', previstas: 2 }, { id: 'o2', disciplina: 'Física I', previstas: 1 }, { id: 'o3', disciplina: 'Sem referência', previstas: 0 }];
    expect(contarAlocacoes({ a: 'o1', b: '', c: 'o1' }).get('o1')).toBe(2);
    expect(conferirCarga({ a: 'o1', b: 'o1', c: 'o2' }, of)).toEqual([]);
    expect(conferirCarga({ a: 'o1' }, of)).toEqual(['Biologia I: faltam 1 aula(s) (tem 1 de 2).', 'Física I: faltam 1 aula(s) (tem 0 de 1).']);
    expect(conferirCarga({ a: 'o1', b: 'o1', c: 'o1', d: 'o2' }, of)[0]).toMatch(/1 aula\(s\) a mais/);
  });

  it('trazer a grade anterior não passa do previsto', () => {
    const r = aplicarGradeAnterior({ valores: {}, anterior: { '1:b1': 'o1', '2:b1': 'o1', '3:b1': 'o1' }, ofertas: ofertasC, bloqueios: {}, previstas });
    expect(r).toMatchObject({ aplicadas: 2, puladas: 1 });
  });
});

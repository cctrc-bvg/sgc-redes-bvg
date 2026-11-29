import { describe, expect, it } from 'vitest';
import { aulasEmConflito, avisoDiasNoCampus, lerDiasNoCampus, lerPeriodo, periodoAnterior, restricaoDeHorario, type DisponibilidadeDocente } from './disponibilidade';
import { planejarGrade } from './regras';

const disp = (dias: number[], indisp: [string, string][] = []): DisponibilidadeDocente => ({ diasNoCampus: new Set(dias), indisponiveis: new Map(indisp) });

describe('disponibilidade do docente', () => {
  it('sem dias informados vale a regra aberta', () => {
    expect(restricaoDeHorario(undefined, '5:b1')).toBeNull();
    expect(restricaoDeHorario(disp([]), '5:b1')).toBeNull();
  });

  it('recusa dia fora do campus e aceita dia no campus', () => {
    const d = disp([1, 2, 3]);
    expect(restricaoDeHorario(d, '4:b1')).toMatch(/não está no campus na quinta-feira/);
    expect(restricaoDeHorario(d, '2:b1')).toBeNull();
  });

  it('recusa horário indisponível, com o motivo quando existe', () => {
    const d = disp([], [['2:b1', 'Aulas na UFC'], ['3:b2', '']]);
    expect(restricaoDeHorario(d, '2:b1')).toContain('Aulas na UFC');
    expect(restricaoDeHorario(d, '3:b2')).toMatch(/indisponível/);
    expect(restricaoDeHorario(d, '2:b2')).toBeNull();
  });

  it('lê só dias de 1 a 5, sem repetir', () => {
    expect(lerDiasNoCampus(['3', '1', '3', '6', 'x', '0'])).toEqual([1, 3]);
  });

  it('avisa quando há menos de três dias, mas não quando não há registro', () => {
    expect(avisoDiasNoCampus([])).toBeNull();
    expect(avisoDiasNoCampus([1, 2])).toMatch(/pelo menos 3 dias/);
    expect(avisoDiasNoCampus([1, 2, 3])).toBeNull();
    expect(avisoDiasNoCampus([1, 2, 3, 4, 5])).toBeNull();
  });

  it('lista as aulas já marcadas que entram em conflito', () => {
    const r = aulasEmConflito(disp([1, 2, 3]), [{ chave: '1:b1', turma: 'A' }, { chave: '5:b1', turma: 'B' }]);
    expect(r).toEqual([{ chave: '5:b1', turma: 'B' }]);
  });
});

describe('planejarGrade com disponibilidade', () => {
  const base = { atuais: new Map<string, string | null>(), ofertas: new Map([['o1', { professorId: 'p1' }]]), ocupacao: new Map<string, string>() };

  it('recusa aula em dia fora do campus', () => {
    const plano = planejarGrade({ ...base, desejado: new Map([['5:b1', 'o1']]), disponibilidade: new Map([['p1', disp([1, 2, 3])]]) });
    expect(plano.gravar).toEqual([]);
    expect(plano.erros['5:b1']).toMatch(/Horário indisponível.*sexta-feira/);
  });

  it('recusa horário indisponível e grava o liberado', () => {
    const plano = planejarGrade({
      ...base,
      desejado: new Map([['2:b1', 'o1'], ['2:b2', 'o1']]),
      disponibilidade: new Map([['p1', disp([], [['2:b1', 'Outro curso']])]]),
    });
    expect(plano.erros['2:b1']).toContain('Outro curso');
    expect(plano.gravar).toEqual([{ chave: '2:b2', ofertaId: 'o1' }]);
  });
});

describe('períodos', () => {
  it('semestre anterior', () => {
    expect(periodoAnterior(2027, 1)).toEqual({ anoLetivo: 2026, semestreLetivo: 2 });
    expect(periodoAnterior(2027, 2)).toEqual({ anoLetivo: 2027, semestreLetivo: 1 });
  });
  it('lê "2027.1" e recusa o resto', () => {
    expect(lerPeriodo('2027.1')).toEqual({ anoLetivo: 2027, semestreLetivo: 1 });
    expect(lerPeriodo('2027.3')).toBeNull();
    expect(lerPeriodo(undefined)).toBeNull();
  });
});

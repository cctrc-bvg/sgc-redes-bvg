import { describe, expect, it } from 'vitest';
import { calcularTetoPei } from '@/lib/ppi-ppe-engines';
import { DisciplinaSchema, descreverPeriodo, divisaoTeoricaPratica, verificarExclusao } from './regras';

const mensagem = (dados: Record<string, string>, campo: string) =>
  DisciplinaSchema.safeParse(dados).error?.issues.find((i) => i.path[0] === campo)?.message;

describe('DisciplinaSchema', () => {
  const base = { nome: '  Biologia I ', cargaHoraria: '80', nucleo: 'PROPEDEUTICO', anoCurso: '1', semestreCurso: '' };
  const tecnica = { nome: 'Redes de Computadores', cargaHoraria: '80', nucleo: 'TECNICO', anoCurso: '2', semestreCurso: '3' };

  it('aceita dados mínimos, converte números e marca prática como falsa', () => {
    expect(DisciplinaSchema.parse(base)).toEqual({
      nome: 'Biologia I',
      cargaHoraria: 80,
      exigePratica: false,
      nucleo: 'PROPEDEUTICO',
      anoCurso: 1,
      avulsa: false,
    });
  });

  it('disciplina avulsa dispensa núcleo e ano do curso e aceita só o 1º/2º semestre letivo', () => {
    expect(DisciplinaSchema.parse({ nome: 'Redes Superior', cargaHoraria: '60', avulsa: 'on', semestreCurso: '2' })).toMatchObject({ avulsa: true, nucleo: null, anoCurso: null, semestreCurso: 2 });
    expect(mensagem({ nome: 'Redes Superior', cargaHoraria: '60', avulsa: 'on', semestreCurso: '4' }, 'semestreCurso')).toMatch(/1º ou o 2º/);
  });

  it('exige núcleo e ano do curso', () => {
    expect(mensagem({ ...base, nucleo: '' }, 'nucleo')).toMatch(/núcleo/);
    expect(mensagem({ ...base, anoCurso: '4' }, 'anoCurso')).toMatch(/ano do curso/);
  });

  it('técnica é semestral: exige semestre dentro do ano', () => {
    expect(DisciplinaSchema.parse(tecnica).semestreCurso).toBe(3);
    expect(mensagem({ ...tecnica, semestreCurso: '' }, 'semestreCurso')).toMatch(/semestrais/);
    expect(mensagem({ ...tecnica, semestreCurso: '5' }, 'semestreCurso')).toMatch(/2º ano corresponde ao 3º e ao 4º/);
  });

  it.each(['PROPEDEUTICO', 'DIVERSIFICADO'])('%s é anual: recusa semestre', (nucleo) => {
    expect(mensagem({ ...base, nucleo, semestreCurso: '1' }, 'semestreCurso')).toMatch(/anuais/);
  });

  it('checkbox "on" marca a disciplina como prática (Art. 121)', () => {
    expect(DisciplinaSchema.parse({ ...base, exigePratica: 'on' }).exigePratica).toBe(true);
  });

  it('campos opcionais vazios viram undefined', () => {
    const r = DisciplinaSchema.parse({ ...base, codigo: '  ', ementaUrl: '', programaTexto: ' \n ' });
    expect(r.codigo).toBeUndefined();
    expect(r.ementaUrl).toBeUndefined();
    expect(r.programaTexto).toBeUndefined();
  });

  it('normaliza o código em maiúsculas', () => {
    expect(DisciplinaSchema.parse({ ...base, codigo: ' red.012 ' }).codigo).toBe('RED.012');
  });

  it.each(['R', 'RED 012', 'RED_012', '.RED', 'A'.repeat(21)])('rejeita código inválido: "%s"', (codigo) => {
    expect(mensagem({ ...base, codigo }, 'codigo')).toMatch(/2 a 20 caracteres/);
  });

  it('exige nome com pelo menos 3 caracteres', () => {
    expect(mensagem({ ...base, nome: 'AB' }, 'nome')).toMatch(/nome da disciplina/);
  });

  it.each([
    ['', /Informe a carga/],
    ['80h', /só o número/],
    ['12,5', /só o número/],
    ['-4', /só o número/],
    ['0', /pelo menos 1 hora/],
    ['401', /no máximo 400/],
  ])('rejeita carga horária "%s"', (cargaHoraria, erro) => {
    expect(mensagem({ ...base, cargaHoraria }, 'cargaHoraria')).toMatch(erro);
  });

  it('aceita ementa com http(s) e rejeita outros endereços', () => {
    expect(DisciplinaSchema.parse({ ...base, ementaUrl: 'https://ifce.edu.br/ppc.pdf' }).ementaUrl).toBe(
      'https://ifce.edu.br/ppc.pdf',
    );
    expect(mensagem({ ...base, ementaUrl: 'ifce.edu.br/ppc.pdf' }, 'ementaUrl')).toMatch(/https:\/\//);
    expect(mensagem({ ...base, ementaUrl: 'javascript:alert(1)' }, 'ementaUrl')).toMatch(/https:\/\//);
  });
});

describe('calcularTetoPei (Art. 117 §1º)', () => {
  it.each([
    [80, 24],
    [60, 18],
    [40, 12],
    [33, 9],
  ])('disciplina de %ih → PEI de até %ih', (ch, teto) => {
    expect(calcularTetoPei(ch)).toBe(teto);
  });
});

describe('descreverPeriodo e divisaoTeoricaPratica', () => {
  it('descreve anual, semestral e cadastro antigo', () => {
    expect(descreverPeriodo({ anoCurso: 1, semestreCurso: null })).toBe('1º ano · anual');
    expect(descreverPeriodo({ anoCurso: 2, semestreCurso: 4 })).toBe('2º ano · 4º semestre');
    expect(descreverPeriodo({ anoCurso: null, semestreCurso: null })).toBe('—');
  });

  it('técnica: metade teórica e metade prática (hora ímpar fica na teórica)', () => {
    expect(divisaoTeoricaPratica('TECNICO', 80)).toEqual({ teorica: 40, pratica: 40 });
    expect(divisaoTeoricaPratica('TECNICO', 45)).toEqual({ teorica: 23, pratica: 22 });
    expect(divisaoTeoricaPratica('PROPEDEUTICO', 80)).toBeNull();
    expect(divisaoTeoricaPratica(null, 80)).toBeNull();
  });
});

describe('verificarExclusao', () => {
  it('permite excluir disciplina nunca usada', () => {
    expect(verificarExclusao({ ofertas: 0, ppes: 0 })).toBeNull();
  });

  it('bloqueia quando há ofertas ou PPEs e sugere desativar', () => {
    expect(verificarExclusao({ ofertas: 2, ppes: 0 })).toMatch(/2 oferta\(s\).*Desative/);
    expect(verificarExclusao({ ofertas: 1, ppes: 3 })).toMatch(/1 oferta\(s\) e 3 registro\(s\) de PPE/);
  });
});

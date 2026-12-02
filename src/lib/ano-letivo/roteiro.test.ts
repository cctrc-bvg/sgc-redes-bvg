import { describe, expect, it } from 'vitest';
import { montarRoteiro, resumoDoRoteiro, type DadosDoRoteiro } from './roteiro';

const pronto: DadosDoRoteiro = {
  ano: 2027, eventos: 30, etapasCadastradas: 4, semestresCadastrados: 2, porEtapa: [50, 50, 50, 50], diasLetivos: 200,
  turmasAtivas: 3, turmasSemAnoDoCurso: 0, disciplinasAtivas: 30, disciplinasSemProfessor: 0, turmasSemGrade: [0, 0],
  canaisComEmail: 6, canaisTotal: 6, docentesSemAcesso: 0,
};

describe('roteiro de preparação do ano letivo', () => {
  it('tudo cadastrado: todos os passos prontos', () => {
    const p = montarRoteiro(pronto);
    expect(resumoDoRoteiro(p)).toEqual({ feitos: p.length, total: p.length });
  });

  it('ano em branco: o que precisa ser feito aparece na ordem, com o caminho', () => {
    const p = montarRoteiro({ ...pronto, eventos: 0, etapasCadastradas: 0, semestresCadastrados: 0, porEtapa: [null, null, null, null], diasLetivos: 0, disciplinasSemProfessor: 30, turmasSemGrade: [3, 3], canaisComEmail: 0 });
    const estado = Object.fromEntries(p.map((x) => [x.id, x.estado]));
    expect(estado).toMatchObject({ calendario: 'falta', etapas: 'falta', 'dias-letivos': 'falta', ofertas: 'falta', 'grade-1': 'falta', 'grade-2': 'falta', comunicacao: 'atencao' });
    expect(p[0]!.id).toBe('calendario');
    expect(p.find((x) => x.id === 'etapas')!.href).toContain('calcular=1');
  });

  it('dias letivos fora da meta pedem conferência e mostram os números', () => {
    const p = montarRoteiro({ ...pronto, porEtapa: [50, 48, 50, 50], diasLetivos: 198 });
    const d = p.find((x) => x.id === 'dias-letivos')!;
    expect(d.estado).toBe('atencao');
    expect(d.detalhe).toContain('198');
    expect(d.detalhe).toContain('N2 48');
  });

  it('diferencia a grade do 1º semestre pronta da dos dois semestres prontos', () => {
    const so1 = Object.fromEntries(montarRoteiro({ ...pronto, turmasSemGrade: [0, 3] }).map((x) => [x.id, x]));
    expect(so1['grade-1']!.estado).toBe('feito');
    expect(so1['grade-2']!.estado).toBe('falta');
    expect(so1['grade-2']!.detalhe).toContain('1º já está pronto');
    const ambos = Object.fromEntries(montarRoteiro(pronto).map((x) => [x.id, x.estado]));
    expect(ambos).toMatchObject({ 'grade-1': 'feito', 'grade-2': 'feito' });
  });
});

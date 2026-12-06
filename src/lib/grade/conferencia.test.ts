import { describe, expect, it } from 'vitest';
import { conferirSemestre, type AulaConferencia, type BlocoConferencia, type TurmaConferencia } from './conferencia';

const blocos: BlocoConferencia[] = [
  { id: 'm1', turno: 'MANHA', ordem: 1 },
  { id: 'm2', turno: 'MANHA', ordem: 2 },
  { id: 't1', turno: 'TARDE', ordem: 1 },
  { id: 't2', turno: 'TARDE', ordem: 2 },
  { id: 'n1', turno: 'NOITE', ordem: 1 },
  { id: 'n2', turno: 'NOITE', ordem: 2 },
];
const turmas: TurmaConferencia[] = [
  { id: 'A', nome: 'Redes 1', noturna: false },
  { id: 'B', nome: 'Redes 2', noturna: false },
  { id: 'N', nome: 'Superior Noturno', noturna: true },
];
const aula = (turmaId: string, dia: number, blocoId: string, professorId = 'p1', disciplina = 'Disc'): AulaConferencia => ({ turmaId, dia, blocoId, professorId, professorNome: professorId === 'p1' ? 'Ana' : 'Bruno', disciplina });
const semDisp = new Map();
const grupo = (r: ReturnType<typeof conferirSemestre>, g: string) => r.achados.filter((a) => a.grupo === g);

describe('conferirSemestre', () => {
  it('grade limpa: nenhum achado', () => {
    const aulas = [1, 2, 3, 4, 5].flatMap((d) => [aula('A', d, 'm1', 'p1'), aula('A', d, 'm2', 'p2')]);
    const r = conferirSemestre({ turmas, blocos, aulas, disponibilidades: semDisp });
    expect(r.achados).toEqual([]);
    expect(r.turmasConferidas).toBe(1);
    expect(r.aulasConferidas).toBe(10);
  });

  it('acha o choque do mesmo docente em duas turmas no mesmo horário', () => {
    const r = conferirSemestre({ turmas, blocos, aulas: [aula('A', 2, 'm1', 'p1', 'Redes'), aula('B', 2, 'm1', 'p1', 'Linux')], disponibilidades: semDisp });
    const [c] = grupo(r, 'choque');
    expect(grupo(r, 'choque')).toHaveLength(1);
    expect(c!.texto).toContain('Ana tem aulas ao mesmo tempo na terça-feira, A Manhã');
    expect(c!.texto).toContain('Redes 1 (Redes) e Redes 2 (Linux)');
  });

  it('acha aula em horário indisponível e fora dos dias no campus', () => {
    const disponibilidades = new Map([['p1', { diasNoCampus: new Set([1, 2]), indisponiveis: new Map([['1:m1', 'outro curso']]) }]]);
    const r = conferirSemestre({ turmas, blocos, aulas: [aula('A', 1, 'm1'), aula('A', 4, 'm2')], disponibilidades });
    const textos = grupo(r, 'indisponibilidade').map((a) => a.texto);
    expect(textos.some((t) => t.includes('indisponível na segunda-feira, A Manhã (outro curso)'))).toBe(true);
    expect(textos.some((t) => t.includes('não está no campus na quinta-feira'))).toBe(true);
  });

  it('recomendações: manhã, tarde e noite no mesmo dia; 1ª aula da manhã depois da noite (noites vêm da turma noturna)', () => {
    const aulas = [aula('A', 2, 'm2'), aula('A', 2, 't1'), aula('N', 2, 'n1'), aula('N', 3, 'n2'), aula('A', 4, 'm1')];
    const r = conferirSemestre({ turmas, blocos, aulas, disponibilidades: semDisp });
    const textos = grupo(r, 'recomendacao').map((a) => a.texto);
    expect(textos.some((t) => t.includes('terça-feira: manhã, tarde e noite seguidas'))).toBe(true);
    expect(textos.some((t) => t.includes('quinta-feira: 1ª aula da manhã logo depois de aula à noite na quarta-feira'))).toBe(true);
  });

  it('qualidade da turma: janela entre manhã e tarde, dia sem aula e dia com uma aula só', () => {
    // Quinta: manhã cheia (m1, m2), t1 vago, t2 com aula → janela em t1. Sexta só uma aula. Segunda a quarta sem aula.
    const aulas = [aula('A', 4, 'm1'), aula('A', 4, 'm2'), aula('A', 4, 't2'), aula('A', 5, 'm1')];
    const r = conferirSemestre({ turmas, blocos, aulas, disponibilidades: semDisp });
    const textos = grupo(r, 'turma').map((a) => a.texto);
    expect(textos.some((t) => t.includes('janela na quinta-feira, A Tarde'))).toBe(true);
    expect(textos.some((t) => t.includes('sem aula na segunda-feira, terça-feira, quarta-feira'))).toBe(true);
    expect(textos.some((t) => t.includes('só uma aula na sexta-feira'))).toBe(true);
  });

  it('turma noturna não exige aula em todos os dias, mas confere janelas', () => {
    const r = conferirSemestre({ turmas, blocos, aulas: [aula('N', 2, 'n1'), aula('N', 2, 'n2')], disponibilidades: semDisp });
    expect(grupo(r, 'turma')).toEqual([]);
    const comJanela = conferirSemestre({ turmas, blocos: [...blocos, { id: 'n3', turno: 'NOITE', ordem: 3 }], aulas: [aula('N', 2, 'n1'), aula('N', 2, 'n3')], disponibilidades: semDisp });
    expect(grupo(comJanela, 'turma').map((a) => a.texto)).toEqual(['Superior Noturno: janela na terça-feira, B Noite (horário vago entre aulas).']);
  });
});

describe('celulasApontadas (destaque no editor da grade)', () => {
  it('devolve os horários que a conferência apontou na turma pedida', async () => {
    const { conferirSemestre, celulasApontadas } = await import('./conferencia');
    const blocos = [{ id: 'b1', turno: 'MANHA', ordem: 1 }, { id: 'b2', turno: 'MANHA', ordem: 2 }];
    const turmas = [{ id: 't1', nome: 'T1', noturna: false }, { id: 't2', nome: 'T2', noturna: false }];
    const aula = (turmaId: string) => ({ turmaId, dia: 1, blocoId: 'b1', professorId: 'p1', professorNome: 'Ana', disciplina: 'Redes' });
    const r = conferirSemestre({ turmas, blocos, aulas: [aula('t1'), aula('t2')], disponibilidades: new Map() });
    expect([...celulasApontadas(r, 't1')]).toContain('1:b1');
    expect([...celulasApontadas(r, 't2')]).toContain('1:b1');
    expect(celulasApontadas(r, 'outra').size).toBe(0);
    expect(celulasApontadas(null, 't1').size).toBe(0);
  });
});

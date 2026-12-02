import { describe, expect, it } from 'vitest';
import { aplicarGradeAnterior, chavesDeJanela, converterGradeAnterior, custoDaGrade, diasSemAula, distribuirAutomaticamente, diasComUmaAula, type CelulaDaGrade } from './distribuicao';

const celulasDe = (dias: number[], blocos: number, turno = 'MANHA'): CelulaDaGrade[] =>
  dias.flatMap((dia) => Array.from({ length: blocos }, (_, i) => ({ chave: `${dia}:${turno}${i}`, dia, turno, ordem: i })));

describe('distribuirAutomaticamente', () => {
  it('aproveita a turma: aulas de segunda a sexta, sem janelas e sem dia com uma aula só', () => {
    const cel = celulasDe([1, 2, 3, 4, 5], 4);
    const ofertas = [
      { id: 'o1', professorId: 'p1', faltam: 4 },
      { id: 'o2', professorId: 'p2', faltam: 4 },
      { id: 'o3', professorId: 'p3', faltam: 2 },
      { id: 'o4', professorId: 'p4', faltam: 2 },
    ];
    const r = distribuirAutomaticamente({ valores: {}, celulas: cel, ofertas, bloqueios: {} });
    expect(r.colocadas).toBe(12);
    expect(r.diasSemAula).toEqual([]);
    expect(r.janelas).toBe(0);
    expect(r.diasComUmaAula).toEqual([]);
  });

  it('nenhum dia da semana fica vago, mesmo com um professor disponível só em parte da semana', () => {
    const cel = celulasDe([1, 2, 3, 4, 5], 3);
    const bloqueios: Record<string, string> = {};
    for (const c of cel) if (c.dia === 1 || c.dia === 2) bloqueios[`p1|${c.chave}`] = 'indisponível';
    const r = distribuirAutomaticamente({
      valores: {},
      celulas: cel,
      ofertas: [{ id: 'o1', professorId: 'p1', faltam: 4 }, { id: 'o2', professorId: 'p2', faltam: 4 }, { id: 'o3', professorId: 'p3', faltam: 4 }],
      bloqueios,
    });
    expect(r.diasSemAula).toEqual([]);
    expect(r.diasComUmaAula).toEqual([]);
  });

  it('nunca usa horário bloqueado nem sobrescreve célula preenchida', () => {
    const cel = celulasDe([1, 2, 3, 4, 5], 3);
    const bloqueios: Record<string, string> = {};
    for (const c of cel) if (c.dia >= 3) bloqueios[`p1|${c.chave}`] = 'fora do campus';
    const r = distribuirAutomaticamente({
      valores: { '1:MANHA0': 'o2' },
      celulas: cel,
      ofertas: [{ id: 'o1', professorId: 'p1', faltam: 4 }, { id: 'o2', professorId: 'p2', faltam: 0 }],
      bloqueios,
    });
    expect(r.valores['1:MANHA0']).toBe('o2');
    for (const [k, v] of Object.entries(r.valores)) if (v === 'o1') expect(['1', '2']).toContain(k.split(':')[0]);
    expect(r.colocadas).toBe(4);
  });

  it('avisa o que não coube e respeita no máximo 2 aulas por dia da mesma disciplina', () => {
    const cel = celulasDe([1, 2, 3], 3);
    const bloqueios: Record<string, string> = {};
    for (const c of cel) if (c.dia !== 1) bloqueios[`p1|${c.chave}`] = 'x';
    const r = distribuirAutomaticamente({ valores: {}, celulas: cel, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 4 }], bloqueios });
    expect(r.colocadas).toBe(2);
    expect(r.faltaram).toEqual([{ ofertaId: 'o1', faltam: 2 }]);
  });

  it('duas aulas da mesma disciplina no mesmo dia ficam seguidas', () => {
    const cel = celulasDe([2], 4);
    const r = distribuirAutomaticamente({ valores: {}, celulas: cel, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 2 }], bloqueios: {} });
    const ordens = Object.keys(r.valores).map((k) => cel.find((c) => c.chave === k)!.ordem).sort();
    expect(ordens[1] - ordens[0]).toBe(1);
  });

  it('professor em duas disciplinas não ocupa o mesmo horário duas vezes', () => {
    const cel = celulasDe([1, 2, 3, 4, 5], 2);
    const r = distribuirAutomaticamente({ valores: {}, celulas: cel, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 2 }, { id: 'o2', professorId: 'p1', faltam: 2 }], bloqueios: {} });
    expect(Object.keys(r.valores).length).toBe(4);
  });

  it('cobre primeiro o dia que ainda não tem aula antes de empilhar num dia já usado', () => {
    const cel = celulasDe([1, 2], 3);
    const r = distribuirAutomaticamente({ valores: { '1:MANHA0': 'o9' }, celulas: cel, ofertas: [{ id: 'o1', professorId: 'p1', faltam: 1 }], bloqueios: {} });
    expect(r.diasSemAula).toEqual([]);
  });

  it('não deixa janela entre aulas quando há alternativa', () => {
    const cel = celulasDe([1], 4);
    const r = distribuirAutomaticamente({
      valores: { '1:MANHA0': 'o9' },
      celulas: cel,
      ofertas: [{ id: 'o1', professorId: 'p1', faltam: 1 }, { id: 'o2', professorId: 'p2', faltam: 1 }],
      bloqueios: {},
    });
    expect(r.janelas).toBe(0);
  });
});

describe('turma inteira (caso realista)', () => {
  it('distribui 25 aulas em 40 horários rápido, sem janelas e sem dia de uma aula só', () => {
    const cel = [...celulasDe([1, 2, 3, 4, 5], 4, 'MANHA'), ...celulasDe([1, 2, 3, 4, 5], 4, 'TARDE')];
    const carga = [4, 4, 3, 3, 2, 2, 2, 2, 1, 1, 1];
    const ofertas = carga.map((faltam, i) => ({ id: `o${i}`, professorId: `p${i % 7}`, faltam }));
    const t0 = Date.now();
    const r = distribuirAutomaticamente({ valores: {}, celulas: cel, ofertas, bloqueios: {} });
    expect(Date.now() - t0).toBeLessThan(4000);
    expect(r.colocadas).toBe(25);
    expect(r.janelas).toBe(0);
    expect(r.diasComUmaAula).toEqual([]);
  });
});

describe('métricas da grade', () => {
  const cel = celulasDe([1, 2], 4);
  it('dias sem aula na semana pesam mais que qualquer outra coisa', () => {
    expect(diasSemAula({ '1:MANHA0': 'a' }, cel)).toEqual([2]);
    expect(custoDaGrade({ '1:MANHA0': 'a', '2:MANHA0': 'b' }, cel)).toBeLessThan(custoDaGrade({ '1:MANHA0': 'a', '1:MANHA1': 'b' }, cel));
  });

  it('chaves de janela e dias com uma aula', () => {
    const v = { '1:MANHA0': 'a', '1:MANHA2': 'b', '2:MANHA0': 'c' };
    expect([...chavesDeJanela(v, cel)]).toEqual(['1:MANHA1']);
    expect(diasComUmaAula(v, cel)).toEqual([2]);
    // uma grade compacta e com aulas nos dois dias custa menos que a com janela e dia de uma aula só
    expect(custoDaGrade({ '1:MANHA0': 'a', '1:MANHA1': 'b', '2:MANHA0': 'c', '2:MANHA1': 'd' }, cel)).toBeLessThan(custoDaGrade(v, cel));
  });
});

describe('janelas entre turnos', () => {
  const cel = [...celulasDe([4, 5], 4, 'MANHA'), ...celulasDe([4, 5], 4, 'TARDE')];
  it('vago entre a última aula da manhã e a primeira da tarde é janela; manhã e tarde cheias, não', () => {
    const manhaCheia = Object.fromEntries([0, 1, 2, 3].map((i) => [`5:MANHA${i}`, 'x']));
    // quinta: manhã cheia, A Tarde vago, B Tarde com aula; quarta: tarde com A e C (B vago)
    const v = { ...manhaCheia, '5:TARDE1': 'e', '4:TARDE0': 'm', '4:TARDE2': 'q', '4:TARDE3': 'q' };
    expect([...chavesDeJanela(v, cel)].sort()).toEqual(['4:TARDE1', '5:TARDE0']);
    const cheio = { ...manhaCheia, '5:TARDE0': 'a', '5:TARDE1': 'b' };
    expect(chavesDeJanela(cheio, cel).size).toBe(0);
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

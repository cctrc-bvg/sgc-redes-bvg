import { describe, expect, it } from 'vitest';
import { desfazer, empurrar, LIMITE_HISTORICO, mesmaGrade, novoHistorico, refazer } from './historico';

describe('histórico de desfazer e refazer', () => {
  it('desfaz e refaz na ordem', () => {
    let h = novoHistorico(1);
    h = empurrar(h, 2);
    h = empurrar(h, 3);
    h = desfazer(h);
    expect(h.atual).toBe(2);
    h = desfazer(h);
    expect(h.atual).toBe(1);
    h = refazer(h);
    expect(h.atual).toBe(2);
    expect(h.futuro).toEqual([3]);
  });

  it('uma nova alteração depois de desfazer descarta o refazer', () => {
    let h = empurrar(empurrar(novoHistorico(1), 2), 3);
    h = desfazer(h);
    h = empurrar(h, 9);
    expect(h.futuro).toEqual([]);
    expect(h.passado).toEqual([1, 2]);
  });

  it('desfazer e refazer sem nada para fazer não mudam o histórico', () => {
    const h = novoHistorico('a');
    expect(desfazer(h)).toBe(h);
    expect(refazer(h)).toBe(h);
  });

  it('valor igual ao atual não entra no histórico; limite de 100 passos', () => {
    const h = novoHistorico(0);
    expect(empurrar(h, 0)).toBe(h);
    let x = h;
    for (let i = 1; i <= LIMITE_HISTORICO + 20; i++) x = empurrar(x, i);
    expect(x.passado).toHaveLength(LIMITE_HISTORICO);
  });

  it('compara grades ignorando células vazias', () => {
    expect(mesmaGrade({ a: 'x', b: '' }, { a: 'x' })).toBe(true);
    expect(mesmaGrade({ a: 'x' }, { a: 'y' })).toBe(false);
  });
});

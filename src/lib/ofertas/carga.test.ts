import { describe, expect, it } from 'vitest';
import { descreverCarga, somarCarga } from './carga';

describe('carga semanal', () => {
  it('anual vale nos dois semestres e técnica só no seu', () => {
    // 80h anual = 80/40 = 2 aulas; 80h técnica de 1º semestre = 80/20 = 4 aulas
    const c = somarCarga([
      { semestre: null, cargaHoraria: 80 },
      { semestre: 1, cargaHoraria: 80 },
      { semestre: 2, cargaHoraria: 40 },
    ]);
    expect(c).toEqual({ s1: 6, s2: 4 });
  });

  it('descreve a carga', () => {
    expect(descreverCarga({ s1: 0, s2: 0 })).toBe('sem aulas atribuídas');
    expect(descreverCarga({ s1: 6, s2: 6 })).toBe('6 aula(s)/semana nos dois semestres');
    expect(descreverCarga({ s1: 6, s2: 4 })).toBe('1º sem. 6 · 2º sem. 4 aula(s)/semana');
  });
});

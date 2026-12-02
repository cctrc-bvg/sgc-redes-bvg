import { describe, expect, it } from 'vitest';
import { recorteDeImpressao } from './impressao';

const etapas = [
  { inicio: '2027-01-11', fim: '2027-03-26' },
  { inicio: '2027-03-29', fim: '2027-06-18' },
  { inicio: '2027-07-05', fim: '2027-09-17' },
  null,
];
const semestres = [{ inicio: '2027-01-11', fim: '2027-06-18' }, null];

describe('recorteDeImpressao', () => {
  it('sem parâmetros imprime o ano inteiro', () => {
    expect(recorteDeImpressao({}, 2027, etapas, semestres)).toMatchObject({ de: 1, ate: 12, titulo: null, inicio: '2027-01-01', fim: '2027-12-31' });
  });
  it('um mês', () => {
    expect(recorteDeImpressao({ de: '4' }, 2027, etapas, semestres)).toMatchObject({ de: 4, ate: 4, titulo: 'abril', fim: '2027-04-30' });
  });
  it('intervalo de meses, mesmo se vier invertido', () => {
    expect(recorteDeImpressao({ de: '6', ate: '3' }, 2027, etapas, semestres)).toMatchObject({ de: 3, ate: 6, titulo: 'março a junho' });
  });
  it('etapa pelas datas cadastradas; sem cadastro imprime o ano todo', () => {
    expect(recorteDeImpressao({ etapa: '2' }, 2027, etapas, semestres)).toMatchObject({ de: 3, ate: 6, titulo: 'Etapa N2' });
    expect(recorteDeImpressao({ etapa: '4' }, 2027, etapas, semestres).titulo).toBeNull();
  });
  it('semestre pelas datas ou pelo padrão jan–jun / jul–dez', () => {
    expect(recorteDeImpressao({ sem: '1' }, 2027, etapas, semestres)).toMatchObject({ de: 1, ate: 6, titulo: '1º semestre' });
    expect(recorteDeImpressao({ sem: '2' }, 2027, etapas, semestres)).toMatchObject({ de: 7, ate: 12, titulo: '2º semestre' });
  });
  it('valores inválidos imprimem o ano inteiro', () => {
    expect(recorteDeImpressao({ de: '13', etapa: '9', sem: '3' }, 2027, etapas, semestres).titulo).toBeNull();
  });
  it('fevereiro de ano não bissexto termina em 28', () => {
    expect(recorteDeImpressao({ de: '2' }, 2027, etapas, semestres).fim).toBe('2027-02-28');
  });
});

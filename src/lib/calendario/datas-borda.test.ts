import { describe, expect, it } from 'vitest';
import { dataValida, datasEntre, diaDaSemanaISO, diasNoIntervalo, somarDiasISO } from './regras';
import { semestreAtual } from '../ppe/regras';
import { anoLetivoAtual } from '../ofertas/regras';
import { hojeEmFortaleza, somarDias } from '../ausencias/regras';

describe('datas: casos de borda', () => {
  it('reconhece 29/02 só em ano bissexto', () => {
    expect(dataValida('2028-02-29')).toBe(true);
    expect(dataValida('2027-02-29')).toBe(false);
    expect(dataValida('2027-13-01')).toBe(false);
    expect(dataValida('2027-04-31')).toBe(false);
  });

  it('soma dias atravessando fim de mês, de ano e fevereiro bissexto', () => {
    expect(somarDiasISO('2026-12-31', 1)).toBe('2027-01-01');
    expect(somarDiasISO('2028-02-28', 1)).toBe('2028-02-29');
    expect(somarDiasISO('2027-02-28', 1)).toBe('2027-03-01');
    expect(somarDiasISO('2027-01-01', -1)).toBe('2026-12-31');
    expect(somarDias('2027-03-31', 30)).toBe('2027-04-30');
  });

  it('conta o intervalo incluindo os dois extremos e percorre sem pular dia', () => {
    expect(diasNoIntervalo('2026-12-30', '2027-01-02')).toBe(4);
    expect([...datasEntre('2028-02-27', '2028-03-01')]).toEqual(['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01']);
    expect([...datasEntre('2027-01-05', '2027-01-04')]).toEqual([]);
  });

  it('dia da semana não depende do fuso do servidor', () => {
    expect(diaDaSemanaISO('2027-01-11')).toBe(1); // segunda: início de 2027.1
    expect(diaDaSemanaISO('2027-01-09')).toBe(6);
  });

  it('"hoje" em Fortaleza muda às 03:00 UTC, não à meia-noite UTC', () => {
    expect(hojeEmFortaleza(new Date('2027-01-11T02:59:59Z'))).toBe('2027-01-10');
    expect(hojeEmFortaleza(new Date('2027-01-11T03:00:00Z'))).toBe('2027-01-11');
    expect(hojeEmFortaleza(new Date('2026-12-31T23:30:00Z'))).toBe('2026-12-31');
    expect(hojeEmFortaleza(new Date('2027-01-01T02:00:00Z'))).toBe('2026-12-31');
  });

  it('semestre e ano letivo viram no fuso de Fortaleza (31/12 21h ainda é 2026; 30/06 21h ainda é .1)', () => {
    expect(anoLetivoAtual(new Date('2027-01-01T02:00:00Z'))).toBe(2026);
    expect(anoLetivoAtual(new Date('2027-01-01T03:00:00Z'))).toBe(2027);
    expect(semestreAtual(new Date('2027-07-01T02:00:00Z'))).toBe('2027.1');
    expect(semestreAtual(new Date('2027-07-01T03:00:00Z'))).toBe('2027.2');
  });
});

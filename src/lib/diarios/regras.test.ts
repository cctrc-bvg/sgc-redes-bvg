import { describe, expect, it } from 'vitest';
import { aulasEsperadas, DiarioSchema, mensagemLembrete, numeroWhatsapp, percentual, semaforo, validarMinistradas } from './regras';

describe('semáforo de diários (RF08)', () => {
  const o = (aulasMinistradas: number, diarioEmDia = true) => ({ aulasPrevistas: 80, aulasMinistradas, diarioEmDia });

  it('carga cumprida vence tudo; diário atrasado é vermelho', () => {
    expect(semaforo(o(80, false), 80)).toBe('concluida');
    expect(semaforo(o(30, false), 10)).toBe('atrasado');
  });

  it('amarelo só quando fica abaixo do esperado além da folga de 10% (8 aulas em 80)', () => {
    expect(semaforo(o(32), 40)).toBe('em-dia'); // 40 − 8 = 32: no limite
    expect(semaforo(o(31), 40)).toBe('atencao');
    expect(semaforo(o(0), null)).toBe('em-dia'); // sem referência de calendário
  });

  it('déficit projetado da grade acende o amarelo, mas não vence atraso nem carga cumprida', () => {
    expect(semaforo(o(40), 40, 5)).toBe('atencao');
    expect(semaforo(o(40, false), 40, 5)).toBe('atrasado');
    expect(semaforo(o(80), 80, 5)).toBe('concluida');
  });

  it('percentual limitado a 100%', () => {
    expect(percentual(40, 80)).toBe(50);
    expect(percentual(90, 80)).toBe(100);
    expect(percentual(5, 0)).toBe(0);
  });
});

describe('aulasEsperadas', () => {
  it('proporcional ao tempo decorrido do período', () => {
    expect(aulasEsperadas(80, '2026-02-01', '2026-06-30', '2026-01-15')).toBe(0);
    expect(aulasEsperadas(80, '2026-02-01', '2026-06-30', '2026-07-10')).toBe(80);
    expect(aulasEsperadas(100, '2026-01-01', '2026-01-11', '2026-01-06')).toBe(50);
  });
});

describe('formulário e lembrete', () => {
  it('lê ministradas, situação e observação', () => {
    expect(DiarioSchema.parse({ aulasMinistradas: ' 24 ', diarioEmDia: 'on', observacaoDiario: '' })).toEqual({ aulasMinistradas: 24, diarioEmDia: true });
    expect(DiarioSchema.safeParse({ aulasMinistradas: '2,5' }).success).toBe(false);
    expect(validarMinistradas(121, 80)).toMatch(/alto demais/);
    expect(validarMinistradas(120, 80)).toBeNull();
  });

  it('lembrete sem dados de estudantes e número no formato wa.me', () => {
    const msg = mensagemLembrete({ professor: 'Ana', disciplina: 'Redes I', turma: 'REDES-2', ministradas: 20, previstas: 80 });
    expect(msg).toContain('*Redes I* (REDES-2): constam 20 de 80 aulas');
    expect(numeroWhatsapp('(88) 99999-0000')).toBe('5588999990000');
    expect(numeroWhatsapp('55 88 99999-0000')).toBe('5588999990000');
    expect(numeroWhatsapp('123')).toBeNull();
    expect(numeroWhatsapp(null)).toBeNull();
  });
});

describe('progressoDoSemestre', () => {
  it('conta os dias corridos do semestre', async () => {
    const { progressoDoSemestre } = await import('./regras');
    expect(progressoDoSemestre('2026-08-03', '2026-12-12', '2026-11-26')).toBe('Já correram 116 de 132 dias do semestre (88%).');
    expect(progressoDoSemestre('2026-08-03', '2026-12-12', '2026-07-01')).toContain('ainda não começou');
    expect(progressoDoSemestre('2026-08-03', '2026-12-12', '2027-01-01')).toContain('terminou');
  });
});

describe('leituraParaDecisao (apoio à decisão sobre ausências)', () => {
  const o = (ministradas: number, diarioEmDia = true) => ({ aulasPrevistas: 80, ministradas, diarioEmDia });

  it('dentro do previsto, com folga da grade', async () => {
    const { leituraParaDecisao } = await import('./regras');
    expect(leituraParaDecisao(o(40), 40, 45)).toMatchObject({ veredicto: 'em-dia', faltam: 40, folgaDaGrade: 5, deficit: 0 });
  });

  it('adiantada quando passa do esperado além da margem de 10% (8 aulas)', async () => {
    const { leituraParaDecisao } = await import('./regras');
    expect(leituraParaDecisao(o(48), 40, 40).veredicto).toBe('em-dia'); // no limite
    expect(leituraParaDecisao(o(49), 40, 40).veredicto).toBe('adiantada');
  });

  it('atrasada por déficit da grade, por diário em atraso ou por ficar abaixo do esperado', async () => {
    const { leituraParaDecisao } = await import('./regras');
    expect(leituraParaDecisao(o(40), 40, 36)).toMatchObject({ veredicto: 'atrasada', deficit: 4, folgaDaGrade: -4 });
    expect(leituraParaDecisao(o(40, false), 40, 40).veredicto).toBe('atrasada');
    expect(leituraParaDecisao(o(31), 40, 49).veredicto).toBe('atrasada');
  });

  it('carga cumprida vence tudo; sem calendário não há folga nem déficit', async () => {
    const { leituraParaDecisao } = await import('./regras');
    expect(leituraParaDecisao(o(80, false), 80, 0).veredicto).toBe('cumprida');
    expect(leituraParaDecisao(o(10), null, null)).toMatchObject({ veredicto: 'em-dia', folgaDaGrade: null, deficit: 0 });
  });
});

describe('folgaDeTempo (tempo para repor aulas)', () => {
  it('classifica pela folga da grade e pelos dias letivos que restam', async () => {
    const { folgaDeTempo } = await import('./regras');
    expect(folgaDeTempo(-1, 60)).toBe('sem-margem');
    expect(folgaDeTempo(10, 15)).toBe('apertada'); // poucos dias letivos
    expect(folgaDeTempo(2, 60)).toBe('apertada'); // folga mínima
    expect(folgaDeTempo(3, 16)).toBe('folgada');
    expect(folgaDeTempo(null, 40)).toBeNull();
    expect(folgaDeTempo(5, null)).toBeNull();
  });
});

describe('leituraParaDecisao sem carga prevista', () => {
  it('não projeta a grade quando a disciplina não tem aulas previstas', async () => {
    const { leituraParaDecisao } = await import('./regras');
    expect(leituraParaDecisao({ aulasPrevistas: 0, ministradas: 0, diarioEmDia: true }, 0, 30)).toMatchObject({ folgaDaGrade: null, deficit: 0, veredicto: 'em-dia' });
  });
});

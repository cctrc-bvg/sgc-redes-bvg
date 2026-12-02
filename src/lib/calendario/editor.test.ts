import { describe, expect, it } from 'vitest';
import {
  aplicarCategoria,
  aplicarEdicoes,
  aplicarEdicoesAosEventos,
  assinatura,
  clicarNoDia,
  contarInstantaneo,
  diferencaEntre,
  edicoesEntre,
  estadoDoInstantaneo,
  calendarioSugerido,
  inferirEtapas,
  resumoDosDiasLetivos,
  diasEmprensados,
  feriadosLocais,
  feriadosNacionais,
  inserirFeriadosNacionais,
  modeloDoAno,
  impactoNosDias,
  anoEmBranco,
  instantaneoDoEstado,
  pascoa,
  SELECAO_VAZIA,
  situacaoDoDia,
  textoDaDiferenca,
  validarEdicoes,
  voltarAoPadrao,
  type Instantaneo,
} from './editor';

const vazio: Instantaneo = { eventos: [], extras: [], etapas: [null, null, null, null], semestres: [null, null] };
const base: Instantaneo = {
  ...vazio,
  etapas: [{ inicio: '2026-11-02', fim: '2026-11-30' }, null, null, null],
  semestres: [{ inicio: '2026-11-02', fim: '2026-11-30' }, null],
};

describe('seleção de dias', () => {
  it('clique seleciona um dia; Shift+clique pega o intervalo desde a âncora (nos dois sentidos)', () => {
    let s = clicarNoDia(SELECAO_VAZIA, '2026-11-10', {});
    expect([...s.dias]).toEqual(['2026-11-10']);
    s = clicarNoDia(s, '2026-11-13', { shift: true });
    expect([...s.dias]).toEqual(['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13']);
    s = clicarNoDia(s, '2026-11-08', { shift: true });
    expect([...s.dias]).toEqual(['2026-11-08', '2026-11-09', '2026-11-10']);
    expect(s.ancora).toBe('2026-11-10');
  });

  it('Ctrl+clique liga e desliga dias soltos; Ctrl+Shift soma o intervalo', () => {
    let s = clicarNoDia(SELECAO_VAZIA, '2026-11-02', {});
    s = clicarNoDia(s, '2026-11-05', { ctrl: true });
    expect([...s.dias].sort()).toEqual(['2026-11-02', '2026-11-05']);
    s = clicarNoDia(s, '2026-11-02', { ctrl: true });
    expect([...s.dias]).toEqual(['2026-11-05']);
    s = clicarNoDia(s, '2026-11-09', { ctrl: true });
    s = clicarNoDia(s, '2026-11-12', { ctrl: true, shift: true });
    expect([...s.dias].sort()).toEqual(['2026-11-05', '2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12']);
  });

  it('Shift sem âncora age como clique simples', () => {
    expect([...clicarNoDia(SELECAO_VAZIA, '2026-11-10', { shift: true }).dias]).toEqual(['2026-11-10']);
  });
});

describe('marcar dias', () => {
  it('feriado em dias seguidos vira um só evento; dias separados viram eventos separados', () => {
    let e = estadoDoInstantaneo(base);
    e = aplicarCategoria(e, ['2026-11-02', '2026-11-03', '2026-11-05'], 'FERIADO', { descricao: 'Finados' });
    const inst = instantaneoDoEstado(e, base.etapas, base.semestres);
    expect(inst.eventos.map((x) => `${x.tipo} ${x.inicio}..${x.fim}`)).toEqual(['FERIADO 2026-11-02..2026-11-03', 'FERIADO 2026-11-05..2026-11-05']);
    expect(inst.eventos.every((x) => x.suspendeAulas)).toBe(true);
  });

  it('sábado vira letivo com o dia da grade; "voltar ao padrão" desfaz; dia útil letivo limpa a marca', () => {
    let e = estadoDoInstantaneo(base);
    e = aplicarCategoria(e, ['2026-11-07'], 'LETIVO', { diaReferente: 3 });
    expect(situacaoDoDia(e, '2026-11-07')).toBe('FIM_DE_SEMANA_LETIVO');
    expect(e.extras.get('2026-11-07')?.diaReferente).toBe(3);
    e = aplicarCategoria(e, ['2026-11-08'], 'LETIVO', { diaReferente: 1 }); // domingo letivo
    expect(situacaoDoDia(e, '2026-11-08')).toBe('FIM_DE_SEMANA_LETIVO');
    e = voltarAoPadrao(e, ['2026-11-07', '2026-11-08']);
    expect(situacaoDoDia(e, '2026-11-07')).toBe('FIM_DE_SEMANA');
    e = aplicarCategoria(e, ['2026-11-09'], 'FERIADO');
    e = aplicarCategoria(e, ['2026-11-09'], 'LETIVO');
    expect(situacaoDoDia(e, '2026-11-09')).toBe('LETIVO');
  });

  it('o ciclo estado → instantâneo → estado não perde nada', () => {
    let e = estadoDoInstantaneo(base);
    e = aplicarCategoria(e, ['2026-11-02', '2026-11-03'], 'SUSPENSAO_AULAS', { motivo: 'Falta de energia' });
    e = aplicarCategoria(e, ['2026-11-14'], 'LETIVO', { diaReferente: 2 });
    const i1 = instantaneoDoEstado(e, base.etapas, base.semestres);
    const i2 = instantaneoDoEstado(estadoDoInstantaneo(i1), base.etapas, base.semestres);
    expect(assinatura(i2)).toBe(assinatura(i1));
  });

  it('eventos que o editor não mexe (reunião) ficam como estão', () => {
    const inst: Instantaneo = { ...base, eventos: [{ tipo: 'REUNIAO', inicio: '2026-11-10', fim: '2026-11-10', descricao: 'Conselho', suspendeAulas: false, imprevisto: false, motivo: '' }] };
    const e = aplicarCategoria(estadoDoInstantaneo(inst), ['2026-11-10'], 'FERIADO');
    const r = instantaneoDoEstado(e, inst.etapas, inst.semestres);
    expect(r.eventos.map((x) => x.tipo).sort()).toEqual(['FERIADO', 'REUNIAO']);
  });
});

describe('contadores', () => {
  it('conta letivos, feriados, pontos facultativos e sábados/domingos letivos', () => {
    let e = estadoDoInstantaneo(base);
    expect(contarInstantaneo(instantaneoDoEstado(e, base.etapas, base.semestres), 2026).letivos).toBe(21); // nov/2026: 21 dias úteis (02 a 30)
    e = aplicarCategoria(e, ['2026-11-02', '2026-11-20'], 'FERIADO');
    e = aplicarCategoria(e, ['2026-11-16'], 'PONTO_FACULTATIVO');
    e = aplicarCategoria(e, ['2026-11-14'], 'LETIVO', { diaReferente: 1 });
    e = aplicarCategoria(e, ['2026-11-15'], 'LETIVO', { diaReferente: 2 });
    const c = contarInstantaneo(instantaneoDoEstado(e, base.etapas, base.semestres), 2026);
    expect(c).toMatchObject({ feriados: 2, pontosFacultativos: 1, sabadosLetivos: 1, domingosLetivos: 1, letivos: 21 - 3 + 2 });
    expect(c.porEtapa[0]).toBe(20);
  });

  it('feriado em fim de semana não conta como dia útil perdido', () => {
    const e = aplicarCategoria(estadoDoInstantaneo(base), ['2026-11-07'], 'FERIADO');
    expect(contarInstantaneo(instantaneoDoEstado(e, base.etapas, base.semestres), 2026).feriados).toBe(0);
  });
});

describe('histórico', () => {
  it('assinatura igual quando nada mudou; diferença descreve os dias', () => {
    const antes = instantaneoDoEstado(estadoDoInstantaneo(base), base.etapas, base.semestres);
    const e = aplicarCategoria(estadoDoInstantaneo(base), ['2026-11-02', '2026-11-03'], 'FERIADO');
    e.extras.set('2026-11-07', { diaReferente: 1, observacao: '' });
    const depois = instantaneoDoEstado(e, base.etapas, base.semestres);
    expect(assinatura(antes)).toBe(assinatura(instantaneoDoEstado(estadoDoInstantaneo(base), base.etapas, base.semestres)));
    expect(assinatura(antes)).not.toBe(assinatura(depois));
    expect(textoDaDiferenca(diferencaEntre(antes, depois))).toBe('Feriado: +2 dias; Sábado/domingo letivo: +1 dia');
    expect(textoDaDiferenca(diferencaEntre(antes, antes))).toBe('Sem mudança nos dias.');
  });
});

describe('modelo de calendário novo', () => {
  it('Páscoa de datas conhecidas', () => {
    expect(pascoa(2026)).toBe('2026-04-05');
    expect(pascoa(2027)).toBe('2027-03-28');
  });

  it('feriados nacionais de 2027 só em dia útil, com Carnaval e Corpus Christi como ponto facultativo', () => {
    const f = feriadosNacionais(2027);
    expect(f.find((x) => x.nome === 'Sexta-feira Santa')?.data).toBe('2027-03-26');
    expect(f.filter((x) => x.nome === 'Carnaval').map((x) => x.data)).toEqual(['2027-02-08', '2027-02-09']);
    expect(f.find((x) => x.nome === 'Corpus Christi')).toMatchObject({ data: '2027-05-27', tipo: 'PONTO_FACULTATIVO' });
    expect(f.some((x) => x.nome === 'Dia do Trabalho')).toBe(false); // 01/05/2027 é sábado
    expect(f.some((x) => x.nome === 'Natal')).toBe(false); // 25/12/2027 é sábado
  });

  it('datas locais de 2027 (Ceará e Boa Viagem), só em dia útil', () => {
    const l = feriadosLocais(2027);
    expect(l.find((x) => x.nome.startsWith('Dia de São José'))).toMatchObject({ data: '2027-03-19', tipo: 'FERIADO', origem: 'ESTADUAL' });
    expect(l.find((x) => x.nome === 'Data Magna do Ceará')?.data).toBe('2027-03-25');
    expect(l.find((x) => x.nome === 'Dia do servidor público')).toMatchObject({ data: '2027-10-28', tipo: 'PONTO_FACULTATIVO', costumaSerLetivo: true });
    expect(l.find((x) => x.nome.startsWith('Padroeira'))?.data).toBe('2027-12-23');
    expect(l.some((x) => x.nome.startsWith('Dia do município'))).toBe(false); // 21/11/2027 é domingo
    expect(l.find((x) => x.nome === 'Dia do professor')?.data).toBe('2027-10-15'); // data nacional (sexta)
  });

  it('dias emprensados: terça gera segunda, quinta gera sexta, e não duplica dia já marcado', () => {
    const todos = calendarioSugerido(2027);
    const emendas = todos.filter((x) => x.origem === 'EMENDA');
    expect(emendas.find((x) => x.emendaDe === '2027-09-07')?.data).toBe('2027-09-06'); // Independência, terça
    expect(emendas.find((x) => x.emendaDe === '2027-12-23')?.data).toBe('2027-12-24'); // Padroeira, quinta
    expect(emendas.some((x) => x.emendaDe === '2027-03-25')).toBe(false); // sexta já é a Sexta-feira Santa
    expect(emendas.every((x) => x.tipo === 'PONTO_FACULTATIVO')).toBe(true);
    expect(diasEmprensados([{ data: '2027-10-28', nome: 'X', tipo: 'PONTO_FACULTATIVO' }])).toEqual([]);
  });

  it('inserir feriados não sobrescreve o que já estava marcado', () => {
    let e = estadoDoInstantaneo(vazio);
    e = aplicarCategoria(e, ['2027-04-21'], 'ENCONTRO_PEDAGOGICO');
    const { estado, inseridos } = inserirFeriadosNacionais(e, 2027);
    expect(estado.marcas.get('2027-04-21')?.tipo).toBe('ENCONTRO_PEDAGOGICO');
    expect(inseridos).toBe(feriadosNacionais(2027).length - 1);
  });
});

describe('edições enviadas pela tela', () => {
  it('só os dias que mudaram viajam; aplicar no estado do servidor reproduz o editado', () => {
    const base0 = estadoDoInstantaneo(base);
    let novo = aplicarCategoria(base0, ['2026-11-02', '2026-11-03'], 'FERIADO', { descricao: 'Finados' });
    novo = aplicarCategoria(novo, ['2026-11-07'], 'LETIVO', { diaReferente: 4 });
    const ed = edicoesEntre(base0, novo);
    expect(ed.map((x) => x.data)).toEqual(['2026-11-02', '2026-11-03', '2026-11-07']);
    const refeito = aplicarEdicoes(estadoDoInstantaneo(base), ed);
    expect(assinatura(instantaneoDoEstado(refeito, base.etapas, base.semestres))).toBe(assinatura(instantaneoDoEstado(novo, base.etapas, base.semestres)));
    expect(edicoesEntre(novo, novo)).toEqual([]);
  });

  it('validação: ano, tipo, motivo da suspensão, fim de semana e limites', () => {
    const motivos = ['Falta de energia'];
    const marca = (tipo: string, extra: object = {}) => ({ tipo, descricao: '', suspendeAulas: true, imprevisto: false, motivo: '', ...extra });
    expect(validarEdicoes([{ data: '2026-11-02', marca: marca('FERIADO'), extra: null }], 2026, motivos).ok).toBe(true);
    expect(validarEdicoes([{ data: '2027-01-04', marca: marca('FERIADO'), extra: null }], 2026, motivos)).toMatchObject({ ok: false });
    expect(validarEdicoes([{ data: '2026-11-02', marca: marca('REUNIAO'), extra: null }], 2026, motivos)).toMatchObject({ ok: false });
    expect(validarEdicoes([{ data: '2026-11-02', marca: marca('SUSPENSAO_AULAS', { motivo: 'qualquer' }), extra: null }], 2026, motivos)).toMatchObject({ ok: false });
    expect(validarEdicoes([{ data: '2026-11-02', marca: null, extra: { diaReferente: 1, observacao: '' } }], 2026, motivos)).toMatchObject({ ok: false }); // segunda-feira
    expect(validarEdicoes([{ data: '2026-11-07', marca: null, extra: { diaReferente: 9, observacao: '' } }], 2026, motivos)).toMatchObject({ ok: false });
    expect(validarEdicoes([{ data: '2026-11-07', marca: null, extra: { diaReferente: 2, observacao: '' } }], 2026, motivos).ok).toBe(true);
    expect(validarEdicoes([], 2026, motivos)).toMatchObject({ ok: false });
    const av = validarEdicoes([{ data: '2026-12-10', marca: marca('AVALIACOES_FINAIS', { suspendeAulas: false }), extra: null }], 2026, motivos);
    expect(av.ok && av.edicoes[0]!.marca!.suspendeAulas).toBe(true);
  });
});

describe('edição direta nos eventos (sem achatar)', () => {
  const ev = (tipo: 'FERIADO' | 'FERIAS_DOCENTES', inicio: string, fim: string, descricao = '') => ({ tipo, inicio, fim, descricao, suspendeAulas: true, imprevisto: false, motivo: '' });
  const marca = (tipo: 'FERIADO' | 'PONTO_FACULTATIVO') => ({ tipo, descricao: '', suspendeAulas: true, imprevisto: false, motivo: '' });

  it('eventos sobrepostos e eventos que a edição não toca ficam como estão', () => {
    const i: Instantaneo = { ...vazio, eventos: [ev('FERIAS_DOCENTES', '2026-12-21', '2027-01-08'), ev('FERIADO', '2026-12-25', '2026-12-25', 'Natal'), ev('FERIADO', '2026-11-02', '2026-11-02')] };
    const r = aplicarEdicoesAosEventos(i, [{ data: '2026-11-02', marca: marca('PONTO_FACULTATIVO'), extra: null }]);
    expect(r.eventos).toContainEqual(ev('FERIAS_DOCENTES', '2026-12-21', '2027-01-08'));
    expect(r.eventos).toContainEqual(ev('FERIADO', '2026-12-25', '2026-12-25', 'Natal'));
    expect(r.eventos.filter((e) => e.tipo === 'FERIADO' && e.inicio === '2026-11-02')).toHaveLength(0);
    expect(r.eventos.some((e) => e.tipo === 'PONTO_FACULTATIVO' && e.inicio === '2026-11-02')).toBe(true);
  });

  it('editar um dia dentro de um evento longo o parte em dois (e vale na virada do ano)', () => {
    const i: Instantaneo = { ...vazio, eventos: [ev('FERIAS_DOCENTES', '2026-12-28', '2027-01-04')] };
    const r = aplicarEdicoesAosEventos(i, [{ data: '2026-12-31', marca: null, extra: null }]);
    expect(r.eventos.map((e) => [e.inicio, e.fim])).toEqual([
      ['2026-12-28', '2026-12-30'],
      ['2027-01-01', '2027-01-04'],
    ]);
  });

  it('dias editados seguidos e iguais viram um só evento; extras são aplicados', () => {
    const r = aplicarEdicoesAosEventos(vazio, [
      { data: '2026-11-02', marca: marca('FERIADO'), extra: null },
      { data: '2026-11-03', marca: marca('FERIADO'), extra: null },
      { data: '2026-11-07', marca: null, extra: { diaReferente: 2, observacao: '' } },
    ]);
    expect(r.eventos).toHaveLength(1);
    expect(r.eventos[0]).toMatchObject({ inicio: '2026-11-02', fim: '2026-11-03' });
    expect(r.extras).toEqual([{ data: '2026-11-07', diaReferente: 2, observacao: '' }]);
  });
});

describe('histórico: mudanças que o dia a dia não mostra', () => {
  it('só a observação de um sábado letivo muda o resumo', () => {
    const a: Instantaneo = { ...vazio, extras: [{ data: '2026-11-07', diaReferente: 1, observacao: '' }] };
    const b: Instantaneo = { ...vazio, extras: [{ data: '2026-11-07', diaReferente: 1, observacao: 'Reposição' }] };
    expect(textoDaDiferenca(diferencaEntre(a, b))).not.toBe('Sem mudança nos dias.');
  });

  it('mudança só de suspensão em evento fora do editor aparece como outros eventos', () => {
    const reuniao = (suspende: boolean): Instantaneo => ({ ...vazio, eventos: [{ tipo: 'REUNIAO', inicio: '2026-11-05', fim: '2026-11-05', descricao: '', suspendeAulas: suspende, imprevisto: false, motivo: '' }] });
    expect(textoDaDiferenca(diferencaEntre(reuniao(false), reuniao(true)))).toContain('Outros eventos');
  });

  it('eventos sobrepostos alterados ganham texto genérico em vez de "sem mudança"', () => {
    const f = { tipo: 'FERIADO' as const, inicio: '2026-12-25', fim: '2026-12-25', descricao: '', suspendeAulas: true, imprevisto: false, motivo: '' };
    const g = { ...f, tipo: 'FERIAS_DOCENTES' as const, inicio: '2026-12-21', fim: '2026-12-31' };
    const a: Instantaneo = { ...vazio, eventos: [f, g] };
    const b: Instantaneo = { ...vazio, eventos: [f, { ...g, descricao: 'Recesso' }] };
    expect(textoDaDiferenca(diferencaEntre(a, b))).not.toBe('Sem mudança nos dias.');
  });
});

describe('ano novo a partir do anterior', () => {
  const ant: Instantaneo = {
    eventos: [
      { tipo: 'FERIAS_DOCENTES', inicio: '2026-07-06', fim: '2026-07-17', descricao: 'Recesso', suspendeAulas: true, imprevisto: false, motivo: '' },
      { tipo: 'FERIADO', inicio: '2026-12-25', fim: '2026-12-25', descricao: 'Natal', suspendeAulas: true, imprevisto: false, motivo: '' },
      { tipo: 'SUSPENSAO_AULAS', inicio: '2026-03-10', fim: '2026-03-10', descricao: '', suspendeAulas: true, imprevisto: true, motivo: 'Chuvas' },
    ],
    extras: [{ data: '2026-03-14', diaReferente: 2, observacao: '' }],
    etapas: [{ inicio: '2026-02-02', fim: '2026-04-17' }, null, null, null],
    semestres: [{ inicio: '2026-02-02', fim: '2026-07-03' }, null],
  };
  const novo = modeloDoAno(ant, 2026, 2027);

  it('desloca etapas, semestres e recessos para as mesmas semanas (mesmo dia da semana)', () => {
    expect(novo.etapas[0]).toEqual({ inicio: '2027-02-01', fim: '2027-04-16' });
    expect(novo.semestres[0]).toEqual({ inicio: '2027-02-01', fim: '2027-07-02' });
    expect(novo.eventos.find((e) => e.tipo === 'FERIAS_DOCENTES')).toMatchObject({ inicio: '2027-07-05', fim: '2027-07-16' });
  });

  it('feriados vêm do ano novo; suspensões, sábados letivos e feriados antigos não são copiados', () => {
    expect(novo.eventos.some((e) => e.tipo === 'SUSPENSAO_AULAS')).toBe(false);
    expect(novo.extras).toEqual([]);
    expect(novo.eventos.filter((e) => e.tipo === 'FERIADO').every((e) => e.inicio.startsWith('2027-'))).toBe(true);
    expect(novo.eventos.some((e) => e.descricao === 'Tiradentes' && e.inicio === '2027-04-21')).toBe(true);
    expect(anoEmBranco(novo)).toBe(false);
  });

  it('ano em branco: sem eventos, sábados e períodos', () => {
    expect(anoEmBranco({ eventos: [], extras: [], etapas: [null], semestres: [null] })).toBe(true);
  });
});

describe('impacto das edições nos dias letivos', () => {
  const marca = { tipo: 'FERIADO' as const, descricao: '', suspendeAulas: true, imprevisto: false, motivo: '' };
  it('dia de semana marcado deixa de ser letivo; sábado letivo passa a ser', () => {
    const r = impactoNosDias(base, [
      { data: '2026-11-03', marca, extra: null },
      { data: '2026-11-07', marca: null, extra: { diaReferente: 1, observacao: '' } },
    ], 2026);
    expect(r.perdidos).toEqual(['2026-11-03']);
    expect(r.ganhos).toEqual(['2026-11-07']);
  });
  it('sem mudança de fato, nada muda', () => {
    expect(impactoNosDias(base, [{ data: '2026-11-07', marca: null, extra: null }], 2026)).toEqual({ perdidos: [], ganhos: [] });
  });
});

describe('resumo dos dias letivos por dia da semana', () => {
  it('conta segundas a sextas por mês e os sábados pela grade que seguem; subtotal e total batem', () => {
    const i: Instantaneo = {
      eventos: [{ tipo: 'FERIADO', inicio: '2027-02-09', fim: '2027-02-09', descricao: '', suspendeAulas: true, imprevisto: false, motivo: '' }],
      extras: [{ data: '2027-02-13', diaReferente: 2, observacao: '' }],
      etapas: [null, null, null, null],
      semestres: [{ inicio: '2027-02-01', fim: '2027-03-05' }, null],
    };
    const [g] = resumoDosDiasLetivos(i, 2027);
    expect(g!.rotulo).toBe('2027.1');
    expect(g!.linhas.map((l) => l.mes)).toEqual([2, 3]);
    const fev = g!.linhas[0]!;
    expect(fev.uteis).toEqual([4, 3, 4, 4, 4]); // fev/2027: 4 segundas, 4 terças (uma é feriado), 4 de cada outro dia
    expect(fev.fimDeSemana).toEqual([0, 1, 0, 0, 0]); // o sábado 13/02 segue a grade de terça
    const mar = g!.linhas[1]!;
    expect(mar.uteis).toEqual([1, 1, 1, 1, 1]); // 01 a 05/03
    expect(g!.subtotal).toEqual([5, 5, 5, 5, 5]);
    expect(g!.total).toBe(25);
  });
});

describe('etapas deduzidas dos dias letivos', () => {
  const ev = (tipo: 'FERIAS_DOCENTES' | 'FERIADO', inicio: string, fim: string) => ({ tipo, inicio, fim, descricao: '', suspendeAulas: true, imprevisto: false, motivo: '' });
  const i: Instantaneo = {
    eventos: [ev('FERIAS_DOCENTES', '2027-01-01', '2027-01-10'), ev('FERIAS_DOCENTES', '2027-07-05', '2027-07-16'), ev('FERIADO', '2027-02-09', '2027-02-09')],
    extras: [],
    etapas: [null, null, null, null],
    semestres: [null, null],
  };
  it('N1 começa no primeiro dia letivo e cada etapa tem 50 dias letivos, em sequência', () => {
    const r = inferirEtapas(i, 2027);
    expect(r.etapas[0]!.inicio).toBe('2027-01-11'); // primeira segunda-feira letiva
    const comEtapas = { ...i, etapas: r.etapas, semestres: r.semestres };
    const c = contarInstantaneo(comEtapas, 2027);
    expect(c.porEtapa).toEqual([50, 50, 50, 50]);
    expect(c.letivos).toBe(200);
    expect(r.faltam).toBe(0);
    // cada etapa começa no primeiro dia letivo depois do fim da anterior (nunca num feriado ou recesso)
    for (let k = 1; k < 4; k++) expect(r.etapas[k]!.inicio > r.etapas[k - 1]!.fim).toBe(true);
    expect(r.etapas.every((e) => e && (e.inicio < '2027-07-05' || e.inicio > '2027-07-16'))).toBe(true); // nenhuma etapa começa no recesso
    expect(r.semestres[0]).toEqual({ inicio: r.etapas[0]!.inicio, fim: r.etapas[1]!.fim });
    expect(r.semestres[1]).toEqual({ inicio: r.etapas[2]!.inicio, fim: r.etapas[3]!.fim });
  });
  it('quando não fecham 200 dias, avisa quantos faltam', () => {
    const r = inferirEtapas({ ...i, eventos: [ev('FERIAS_DOCENTES', '2027-06-01', '2027-12-31')] }, 2027);
    expect(r.faltam).toBeGreaterThan(0);
    expect(r.etapas[1]).not.toBeNull();
    expect(r.etapas[3]).toBeNull(); // só chega à N2
  });
});

describe('salvar só as etapas', () => {
  it('sem dias alterados só passa quando há etapas a gravar', () => {
    expect(validarEdicoes([], 2027, []).ok).toBe(false);
    expect(validarEdicoes([], 2027, [], true)).toEqual({ ok: true, edicoes: [] });
  });
});

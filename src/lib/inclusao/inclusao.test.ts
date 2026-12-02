import { describe, expect, it } from 'vitest';
import { ETAPAS_PROCESSO, PRAZOS_PROCESSO, dataLimite, textoPrazo } from './fluxo';
import { MODELOS, modeloPorSlug } from './documentos';

describe('modelos de documentos do PEI-AC', () => {
  it('slugs únicos, campos únicos por documento e opções nas seleções', () => {
    expect(new Set(MODELOS.map((m) => m.slug)).size).toBe(MODELOS.length);
    for (const m of MODELOS) {
      const ids = m.secoes.flatMap((s) => s.campos.map((c) => c.id));
      expect(new Set(ids).size, m.slug).toBe(ids.length);
      for (const c of m.secoes.flatMap((s) => s.campos)) if (c.tipo === 'selecao') expect(c.opcoes?.length, `${m.slug}.${c.id}`).toBeGreaterThan(1);
      expect(m.assinaturas.length).toBeGreaterThan(0);
    }
  });
  it('os cinco anexos que vão ao SEI existem', () => {
    expect(MODELOS.map((m) => m.anexo).sort()).toEqual(['Anexo II', 'Anexo III', 'Anexo VII', 'Anexo VIII', 'Anexo XII']);
    expect(modeloPorSlug('pei-ac')?.titulo).toContain('PEI-AC');
    expect(modeloPorSlug('inexistente')).toBeUndefined();
  });
  it('não pede diagnóstico, CID, RG nem CPF (minimização)', () => {
    const rotulos = MODELOS.flatMap((m) => m.secoes.flatMap((s) => s.campos.map((c) => c.rotulo.toLowerCase())));
    for (const proibido of ['cid', 'diagnóstico', 'laudo', 'cpf', 'rg', 'endereço', 'renda']) expect(rotulos.some((r) => new RegExp(`(^|[^a-zà-ú])${proibido}([^a-zà-ú]|$)`).test(r)), proibido).toBe(false);
  });
});

describe('processo e prazos', () => {
  it('cada etapa com modelo aponta para um modelo existente', () => {
    for (const e of ETAPAS_PROCESSO) if (e.modelo) expect(modeloPorSlug(e.modelo), e.rotulo).toBeDefined();
  });
  it('escreve os prazos', () => {
    expect(textoPrazo(PRAZOS_PROCESSO[0]!)).toBe('30 dias');
    expect(textoPrazo({ descricao: '', quem: '', unidade: 'por etapa', artigo: '' })).toBe('a cada etapa');
    expect(textoPrazo({ descricao: '', quem: '', unidade: 'bimestral', artigo: '' })).toBe('bimestral');
    expect(PRAZOS_PROCESSO.every((p) => p.artigo.startsWith('Art'))).toBe(true);
  });
});

describe('data-limite dos prazos', () => {
  const por = (art: string) => PRAZOS_PROCESSO.find((p) => p.artigo === art)!;
  it('dias corridos depois da referência', () => {
    expect(dataLimite('2027-02-01', por('Art. 38'))).toBe('2027-03-03');
  });
  it('dias úteis antes da data (só segunda a sexta)', () => {
    // 5 dias úteis antes de quarta 2027-03-10 → quarta 2027-03-03
    expect(dataLimite('2027-03-10', por('Art. 43, § 1º'))).toBe('2027-03-03');
    // 15 dias úteis antes de segunda 2027-03-15 → segunda 2027-02-22
    expect(dataLimite('2027-03-15', por('Art. 47, § 1º'))).toBe('2027-02-22');
  });
  it('sem prazo numérico ou data inválida, não calcula', () => {
    expect(dataLimite('2027-03-10', PRAZOS_PROCESSO.find((p) => p.unidade === 'por etapa')!)).toBeNull();
    expect(dataLimite('amanhã', por('Art. 38'))).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import { combinaComBusca, compararValores, lerBusca, lerOrdem, paginar, proximaOrdem, semAcento } from './lista';

describe('busca em listas', () => {
  it('ignora acento, caixa e ordem das palavras', () => {
    expect(semAcento('João Ção')).toBe('joao cao');
    expect(combinaComBusca('joao silva', 'Silva, João', 'joao@exemplo.edu.br')).toBe(true);
    expect(combinaComBusca('maria', 'Silva, João')).toBe(false);
    expect(combinaComBusca('', 'qualquer')).toBe(true);
  });
  it('limpa e limita o texto digitado', () => {
    expect(lerBusca('  ana   paula ')).toBe('ana paula');
    expect(lerBusca('x'.repeat(100))).toHaveLength(60);
    expect(lerBusca(undefined)).toBe('');
    expect(lerBusca(['a', 'b'])).toBe('');
  });
});

describe('páginas', () => {
  it('limita a página pedida ao que existe', () => {
    expect(paginar(0, undefined)).toEqual({ pagina: 1, paginas: 1, inicio: 0, fim: 50 });
    expect(paginar(120, '2')).toEqual({ pagina: 2, paginas: 3, inicio: 50, fim: 100 });
    expect(paginar(120, '99').pagina).toBe(3);
    expect(paginar(120, '0').pagina).toBe(1);
    expect(paginar(120, 'abc').pagina).toBe(1);
  });
});

describe('ordenação', () => {
  const campos = ['nome', 'acesso'] as const;
  it('aceita só campos permitidos', () => {
    expect(lerOrdem('nome', campos)).toEqual({ campo: 'nome', desc: false });
    expect(lerOrdem('-acesso', campos)).toEqual({ campo: 'acesso', desc: true });
    expect(lerOrdem('senha', campos)).toBeNull();
    expect(lerOrdem(undefined, campos)).toBeNull();
    expect(lerOrdem(['nome'], campos)).toBeNull();
  });
  it('alterna crescente, decrescente e padrão', () => {
    expect(proximaOrdem(null, 'nome')).toBe('nome');
    expect(proximaOrdem({ campo: 'nome', desc: false }, 'nome')).toBe('-nome');
    expect(proximaOrdem({ campo: 'nome', desc: true }, 'nome')).toBeUndefined();
    expect(proximaOrdem({ campo: 'acesso', desc: true }, 'nome')).toBe('nome');
  });
  it('compara sem acento e deixa vazios no fim', () => {
    expect(['Érica', 'Ana', 'Zé'].sort((a, b) => compararValores(a, b, false))).toEqual(['Ana', 'Érica', 'Zé']);
    expect(['Ana', 'Zé'].sort((a, b) => compararValores(a, b, true))).toEqual(['Zé', 'Ana']);
    expect([null, 2, 1].sort((a, b) => compararValores(a, b, true))).toEqual([2, 1, null]);
    expect(compararValores(new Date(2), new Date(1), false)).toBeGreaterThan(0);
  });
});

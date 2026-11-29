import { describe, expect, it } from 'vitest';
import { combinaComBusca, lerBusca, paginar, semAcento } from './lista';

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

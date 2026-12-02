import { describe, expect, it } from 'vitest';
import { topicoDaRota } from './ajuda-da-tela';
import { topicoPorId } from '@/lib/ajuda/topicos';

describe('Ajuda em cada tela', () => {
  it('leva ao tópico da área, e planilhas em qualquer importação', () => {
    expect(topicoDaRota('/calendario/editor')).toBe('calendario');
    expect(topicoDaRota('/ofertas/abc')).toBe('cadastros');
    expect(topicoDaRota('/usuarios/importar')).toBe('planilhas');
    expect(topicoDaRota('/grade/turma/x/editar')).toBe('grade');
    expect(topicoDaRota('/ajuda/grade')).toBeNull();
    expect(topicoDaRota('/conta/senha')).toBeNull();
  });
  it('todo tópico indicado existe na Ajuda', () => {
    for (const r of ['/calendario', '/grade', '/ausencias', '/alimentacao', '/comunicacao', '/ppe', '/ppi', '/diarios', '/processos', '/relatorios', '/usuarios', '/auditoria', '/painel', '/x/importar']) {
      expect(topicoPorId(topicoDaRota(r)!), r).not.toBeNull();
    }
    expect(topicoPorId('glossario')).not.toBeNull();
  });
});

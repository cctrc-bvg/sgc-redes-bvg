'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { TELAS_COM_BARRA } from '@/lib/telas-com-barra';

/** Tópico da Ajuda que explica cada parte do sistema (o mais específico primeiro). */
const TOPICO_DA_ROTA: readonly [string, string][] = [
  ['/importar', 'planilhas'],
  ['/ano-letivo', 'calendario'],
  ['/calendario', 'calendario'],
  ['/periodos', 'calendario'],
  ['/grade', 'grade'],
  ['/ausencias', 'ausencias'],
  ['/reposicoes', 'ausencias'],
  ['/alimentacao', 'alimentacao'],
  ['/comunicacao', 'comunicacao'],
  ['/ppe', 'ppe'],
  ['/ppi', 'ppi'],
  ['/inclusao', 'inclusao'],
  ['/diarios', 'diarios'],
  ['/processos', 'processos'],
  ['/relatorios', 'relatorios'],
  ['/usuarios', 'cadastros'],
  ['/turmas', 'cadastros'],
  ['/disciplinas', 'cadastros'],
  ['/ofertas', 'cadastros'],
  ['/auditoria', 'privacidade'],
  ['/painel', 'primeiros-passos'],
];

export const topicoDaRota = (caminho: string): string | null => {
  if (caminho.startsWith('/ajuda')) return null;
  if (caminho.includes('/importar')) return 'planilhas';
  return TOPICO_DA_ROTA.find(([prefixo]) => caminho === prefixo || caminho.startsWith(`${prefixo}/`))?.[1] ?? null;
};

/** Link discreto "Como funciona esta tela" para o tópico certo da Ajuda; não aparece na impressão. */
export function AjudaDaTela() {
  const caminho = usePathname();
  const topico = topicoDaRota(caminho);
  if (!topico || (TELAS_COM_BARRA as readonly string[]).includes(caminho)) return null;
  return (
    <p className="mb-2 text-right text-sm print:hidden">
      <Link href={`/ajuda/${topico}`} className="text-if-verde-700 underline underline-offset-2">
        Como funciona esta tela
      </Link>
      <span aria-hidden="true" className="mx-2 text-slate-400">·</span>
      <Link href="/ajuda/glossario" className="text-slate-700 underline underline-offset-2">Glossário</Link>
    </p>
  );
}

/** Ajudas para listas com busca e páginas (telas de listagem). */

/** Texto digitado na busca: sem espaços sobrando, no máximo 60 caracteres. */
export const lerBusca = (v: string | string[] | undefined): string => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ').slice(0, 60) : '');

/** Minúsculas e sem acento, para comparar "Joao" com "João". */
export const semAcento = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** O texto contém todas as palavras da busca (sem acento, em qualquer ordem). */
export function combinaComBusca(busca: string, ...campos: (string | null | undefined)[]): boolean {
  if (!busca) return true;
  const alvo = semAcento(campos.filter(Boolean).join(' '));
  return semAcento(busca).split(' ').every((p) => alvo.includes(p));
}

export const POR_PAGINA = 50;

export interface Pagina {
  pagina: number;
  paginas: number;
  inicio: number;
  fim: number;
}

/** Página pedida (`?pagina=`) limitada ao que existe. `inicio`/`fim` servem para `slice` ou `skip`/`take`. */
export function paginar(total: number, pedida: string | string[] | undefined, porPagina = POR_PAGINA): Pagina {
  const paginas = Math.max(1, Math.ceil(total / porPagina));
  const n = typeof pedida === 'string' && /^\d{1,6}$/.test(pedida) ? Number(pedida) : 1;
  const pagina = Math.min(Math.max(1, n), paginas);
  return { pagina, paginas, inicio: (pagina - 1) * porPagina, fim: pagina * porPagina };
}

export interface Ordem {
  campo: string;
  desc: boolean;
}

/** Ordem pedida (`?ordem=campo` ou `?ordem=-campo` para decrescente), só se o campo for um dos permitidos. */
export function lerOrdem(v: string | string[] | undefined, permitidos: readonly string[]): Ordem | null {
  if (typeof v !== 'string') return null;
  const desc = v.startsWith('-');
  const campo = desc ? v.slice(1) : v;
  return permitidos.includes(campo) ? { campo, desc } : null;
}

/** Valor de `?ordem=` ao clicar na coluna: 1º clique crescente, 2º decrescente, 3º volta ao padrão. */
export function proximaOrdem(atual: Ordem | null, campo: string): string | undefined {
  if (atual?.campo !== campo) return campo;
  return atual.desc ? undefined : `-${campo}`;
}

/** Compara textos sem acento (pt-BR) e números; vazios (null/undefined) ficam sempre no fim. */
export function compararValores(a: string | number | Date | null | undefined, b: string | number | Date | null | undefined, desc: boolean): number {
  if (a == null && b == null) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  let r: number;
  if (typeof a === 'string' && typeof b === 'string') r = a.localeCompare(b, 'pt-BR', { sensitivity: 'base', numeric: true });
  else r = Number(a) - Number(b);
  return desc ? -r : r;
}

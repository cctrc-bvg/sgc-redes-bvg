import Link from 'next/link';
import type { ReactNode } from 'react';
import { proximaOrdem, type Ordem, type Pagina } from '@/lib/lista';

type Params = Record<string, string | undefined>;

const href = (base: string, params: Params) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
  const s = q.toString();
  return s ? `${base}?${s}` : base;
};

/** Caixa de busca por GET (funciona sem JavaScript). `mantidos` leva junto os outros filtros da tela. */
export function BuscaLista({ base, q, rotulo = 'Buscar', mantidos = {} }: { base: string; q: string; rotulo?: string; mantidos?: Params }) {
  return (
    <form method="get" action={base} role="search" className="mt-4 flex flex-wrap items-end gap-3">
      {Object.entries(mantidos).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <div>
        <label htmlFor="busca" className="block text-sm font-semibold text-slate-800">{rotulo}</label>
        <input id="busca" name="q" type="search" defaultValue={q} maxLength={60} className="mt-1 min-h-11 w-72 max-w-full rounded-md border border-slate-400 px-3" />
      </div>
      <button type="submit" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">Buscar</button>
      {q && <Link href={href(base, mantidos)} className="inline-flex min-h-11 items-center text-sm text-if-verde-700 underline underline-offset-2">Limpar busca</Link>}
    </form>
  );
}

/** Navegação entre páginas de uma lista; some quando cabe tudo numa página. */
export function Paginacao({ base, pagina, total, params = {} }: { base: string; pagina: Pagina; total: number; params?: Params }) {
  if (pagina.paginas <= 1) return null;
  const ir = (n: number) => href(base, { ...params, pagina: n > 1 ? String(n) : undefined });
  return (
    <nav aria-label="Páginas" className="mt-4 flex flex-wrap items-center gap-4 text-sm">
      {pagina.pagina > 1 ? <Link href={ir(pagina.pagina - 1)} className="text-if-verde-700 underline underline-offset-2">← Anterior</Link> : <span className="text-slate-500">← Anterior</span>}
      <span aria-current="page" className="font-semibold text-slate-900">Página {pagina.pagina} de {pagina.paginas} ({total} no total)</span>
      {pagina.pagina < pagina.paginas ? <Link href={ir(pagina.pagina + 1)} className="text-if-verde-700 underline underline-offset-2">Próxima →</Link> : <span className="text-slate-500">Próxima →</span>}
    </nav>
  );
}

/** Cabeçalho de coluna que ordena a lista por link (sem JavaScript). Mostra a seta e informa `aria-sort`. */
export function ColunaOrdenavel({ base, campo, ordem, params = {}, className = '', children }: { base: string; campo: string; ordem: Ordem | null; params?: Params; className?: string; children: ReactNode }) {
  const ativa = ordem?.campo === campo;
  const proxima = proximaOrdem(ordem, campo);
  return (
    <th scope="col" aria-sort={ativa ? (ordem.desc ? 'descending' : 'ascending') : undefined} className={`px-4 py-3 font-semibold ${className}`}>
      <Link href={href(base, { ...params, ordem: proxima })} className="inline-flex min-h-8 items-center gap-1 underline-offset-2 hover:underline" title="Ordenar por esta coluna">
        {children}
        <span aria-hidden="true" className={ativa ? 'text-if-verde-700' : 'text-slate-400'}>{ativa ? (ordem.desc ? '▼' : '▲') : '↕'}</span>
      </Link>
    </th>
  );
}

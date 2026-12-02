import type { Metadata } from 'next';
import Link from 'next/link';
import { exigirPermissao } from '@/lib/auth/dal';
import { resumoDoRoteiro, type EstadoDoPasso } from '@/lib/ano-letivo/roteiro';
import { roteiroDoAno } from '@/lib/ano-letivo/servidor';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';

export const metadata: Metadata = { title: 'Preparar o ano letivo — SGC-Redes' };

const ROTULO: Record<EstadoDoPasso, { texto: string; icone: string; classe: string }> = {
  feito: { texto: 'Feito', icone: '✔', classe: 'bg-if-verde-50 text-if-verde-800' },
  atencao: { texto: 'Conferir', icone: '⚠', classe: 'bg-amber-100 text-amber-900' },
  falta: { texto: 'Falta fazer', icone: '⏳', classe: 'bg-if-vermelho-50 text-if-vermelho-700' },
};

export default async function PaginaAnoLetivo({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  await exigirPermissao('calendario:gerenciar');
  const ano = lerAnoLetivo((await searchParams).ano) ?? anoLetivoAtual();
  const passos = await roteiroDoAno(ano);
  const { feitos, total } = resumoDoRoteiro(passos);

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Preparar o ano letivo {ano}</h1>
          <p className="mt-1 text-slate-700">Os passos na ordem em que costumam ser feitos. O estado de cada um é calculado agora, a partir do que já está cadastrado.</p>
        </div>
        <nav aria-label="Ano" className="flex items-center gap-3 text-sm">
          <Link href={`/ano-letivo?ano=${ano - 1}`} className="text-if-verde-700 underline underline-offset-2">← {ano - 1}</Link>
          <Link href={`/ano-letivo?ano=${ano + 1}`} className="text-if-verde-700 underline underline-offset-2">{ano + 1} →</Link>
        </nav>
      </div>

      <p className="mt-4 text-lg font-semibold text-slate-900" role="status">
        {feitos} de {total} passos prontos
        <progress className="ml-3 h-3 w-48 align-middle" max={total} value={feitos} aria-label="Passos prontos" />
      </p>

      <ol className="mt-4 space-y-3">
        {passos.map((p, i) => {
          const r = ROTULO[p.estado];
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="min-w-0 flex-1">
                <h2 className="font-semibold text-slate-900">
                  <span className="mr-2 text-slate-600">{i + 1}.</span>
                  {p.titulo}
                </h2>
                <p className="mt-1 text-sm text-slate-700">{p.detalhe}</p>
              </div>
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${r.classe}`}>
                <span aria-hidden="true">{r.icone}</span> {r.texto}
              </span>
              <Link href={p.href} className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
                {p.botao}
                <span className="sr-only"> — {p.titulo}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

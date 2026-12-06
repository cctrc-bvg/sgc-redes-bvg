import type { Metadata } from 'next';
import { LinkExportar, LinkImpressao } from '@/components/barra-impressao';
import { BotaoSecundario, Selecao } from '@/components/campo';
import Link from 'next/link';
import { exigirPermissao } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';
import { carregarPontosDeAtencao } from '@/lib/relatorios/atencao';
import { lerAnoLetivo, anoLetivoAtual } from '@/lib/ofertas/regras';
import { carregarRelatorio } from '@/lib/relatorios/servidor';
import { ConteudoRelatorio } from './conteudo';

export const metadata: Metadata = { title: 'Relatórios — SGC-Redes' };

/** Consolidado para Coordenação, CTP e Direção: só números, sem nomes de estudantes nem motivos (LGPD). */
export default async function PaginaRelatorios({ searchParams }: { searchParams: Promise<{ ano?: string }> }) {
  const { usuario } = await exigirPermissao('relatorios:ver');
  const atual = anoLetivoAtual();
  const ano = lerAnoLetivo((await searchParams).ano) ?? atual;
  const [r, pontos] = await Promise.all([carregarRelatorio(ano), carregarPontosDeAtencao(ano)]);

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Relatórios — {ano}</h1>
      <p className="mt-1 text-slate-700">Números consolidados de faltas, substituições, alimentação, PPE e PPI. Sem nomes de estudantes nem motivos (LGPD).</p>
      <form method="get" className="mt-4 flex flex-wrap items-end gap-3">
        <Selecao id="ano" rotulo="Ano" opcoes={[atual - 1, atual, atual + 1].map((a) => ({ valor: String(a), rotulo: String(a) }))} defaultValue={String(ano)} />
        <BotaoSecundario type="submit">Ver</BotaoSecundario>
      </form>
      <div className="mt-4 flex flex-wrap gap-3">
        <LinkImpressao href={`/relatorios/imprimir?ano=${ano}`} />
        <LinkExportar href={`/exportar/relatorios?ano=${ano}`} />
      </div>
      <section aria-labelledby="atencao" className="mt-6 max-w-4xl rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 id="atencao" className="font-semibold text-slate-900">Pontos de atenção</h2>
        {pontos.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">Nada pendente: sem ausências futuras sem decisão, reposições vencidas, diários atrasados ou grades curtas.</p>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {pontos.map((p) => (
              <li key={p.chave} className="rounded-md border border-amber-300 bg-amber-50 p-3">
                <p className="font-semibold text-slate-900"><span aria-hidden="true">⚠ </span>{p.titulo}: {p.total}</p>
                <p className="mt-1 text-sm text-slate-800">{p.detalhe}</p>
                {temPermissao(usuario, p.permissao) && (
                  <p className="mt-1 text-sm"><Link href={p.href} className="font-semibold text-if-verde-700 underline underline-offset-2">Abrir a tela de ação</Link></p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <ConteudoRelatorio r={r} />
    </>
  );
}

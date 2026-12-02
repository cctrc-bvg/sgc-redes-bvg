import type { Metadata } from 'next';
import { exigirPermissao } from '@/lib/auth/dal';
import { MODELOS, modeloPorSlug } from '@/lib/inclusao/documentos';
import { ETAPAS_PROCESSO, PRAZOS_PROCESSO, textoPrazo } from '@/lib/inclusao/fluxo';
import { PainelInclusao } from './painel-inclusao';

export const metadata: Metadata = { title: 'Inclusão (PEI-AC) — SGC-Redes' };

export default async function PaginaInclusao() {
  await exigirPermissao('inclusao:ver');
  const etapas = ETAPAS_PROCESSO.map((e) => {
    const m = e.modelo ? modeloPorSlug(e.modelo) : undefined;
    return { rotulo: e.rotulo, quem: e.quem, detalhe: e.detalhe, artigos: e.artigos, desvio: e.desvio, modelo: m ? { slug: m.slug, anexo: m.anexo, titulo: m.titulo } : undefined };
  });
  const modelos = MODELOS.map((m) => ({ slug: m.slug, anexo: m.anexo, titulo: m.titulo, artigos: m.artigos, resumo: m.resumo, quemPreenche: m.quemPreenche, quando: m.quando }));
  const prazos = PRAZOS_PROCESSO.map((p) => ({ descricao: p.descricao, quem: p.quem, prazo: textoPrazo(p), artigo: p.artigo, conta: p.valor !== undefined && p.sentido ? { sentido: p.sentido, valor: p.valor, unidade: p.unidade } : undefined }));
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Inclusão: PEI-AC</h1>
      <p className="mt-1 max-w-3xl text-slate-700">Processo, documentos e prazos da Resolução 142/IFCE, num lugar só.</p>
      <PainelInclusao etapas={etapas} modelos={modelos} prazos={prazos} />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { Alerta } from '@/components/campo';
import { exigirPermissao } from '@/lib/auth/dal';
import { MODELOS, modeloPorSlug } from '@/lib/inclusao/documentos';
import { ETAPAS_PROCESSO, PRAZOS_PROCESSO, textoPrazo } from '@/lib/inclusao/fluxo';

export const metadata: Metadata = { title: 'Inclusão (PEI-AC) — SGC-Redes' };

export default async function PaginaInclusao() {
  await exigirPermissao('inclusao:ver');
  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Inclusão: PEI-AC</h1>
      <p className="mt-1 max-w-3xl text-slate-700">
        Apoio ao processo da Resolução 142/IFCE para estudantes com necessidades educacionais específicas: o fluxo, os prazos e os modelos dos
        documentos que vão para o processo no SEI.
      </p>
      <div className="mt-4 max-w-3xl">
        <Alerta tipo="info">
          Os modelos são preenchidos <strong>no seu navegador</strong>: o que você digita <strong>não é enviado nem guardado</strong> no sistema. Gere o
          PDF, anexe ao processo no SEI (acesso restrito) e feche a página. Por sigilo (Art. 12 e LGPD), não digite diagnóstico, CID, CPF nem endereço.
        </Alerta>
      </div>

      <section aria-labelledby="documentos" className="mt-6">
        <h2 id="documentos" className="text-lg font-semibold text-slate-900">Documentos para o SEI</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {MODELOS.map((m) => (
            <li key={m.slug} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-sm font-semibold text-slate-600">{m.anexo} · {m.artigos}</p>
              <h3 className="mt-1 font-bold text-slate-900">
                <Link href={`/inclusao/documentos/${m.slug}`} className="text-if-verde-700 underline underline-offset-2 hover:text-if-verde-800">
                  {m.titulo}
                </Link>
              </h3>
              <p className="mt-1 text-sm text-slate-700">{m.resumo}</p>
              <p className="mt-2 text-sm text-slate-700"><span className="font-semibold">Quem preenche:</span> {m.quemPreenche}</p>
              <p className="mt-1 text-sm text-slate-700"><span className="font-semibold">Quando:</span> {m.quando}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 max-w-3xl text-sm text-slate-700">
          Os instrumentais dos Anexos IV, V e VI (saúde, serviço social e pedagógico) e os relatórios de certificação (Anexos IX a XI) reúnem dados
          sensíveis e ficam no SEI: este sistema ainda não os produz.
        </p>
      </section>

      <section aria-labelledby="fluxo" className="mt-8">
        <h2 id="fluxo" className="text-lg font-semibold text-slate-900">O processo, passo a passo</h2>
        <ol className="mt-3 space-y-2">
          {ETAPAS_PROCESSO.map((e, i) => {
            const modelo = e.modelo ? modeloPorSlug(e.modelo) : undefined;
            return (
              <li key={e.rotulo} className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
                <p className="font-semibold text-slate-900">
                  <span className="mr-2 inline-flex size-6 items-center justify-center rounded-full bg-if-verde-700 text-sm text-white" aria-hidden="true">{i + 1}</span>
                  {e.rotulo} <span className="font-normal text-slate-600">· {e.artigos}</span>
                </p>
                <p className="mt-1 text-sm text-slate-800">{e.detalhe}</p>
                <p className="mt-1 text-sm text-slate-700">
                  <span className="font-semibold">Quem:</span> {e.quem}
                  {modelo && (
                    <>
                      {' · '}
                      <Link href={`/inclusao/documentos/${modelo.slug}`} className="text-if-verde-700 underline underline-offset-2">
                        Modelo ({modelo.anexo})
                      </Link>
                    </>
                  )}
                </p>
              </li>
            );
          })}
        </ol>
      </section>

      <section aria-labelledby="prazos" className="mt-8">
        <h2 id="prazos" className="text-lg font-semibold text-slate-900">Prazos da Resolução</h2>
        <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Prazos do processo do PEI-AC, com quem cumpre e o artigo da Resolução</caption>
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold">O que fazer</th>
                <th scope="col" className="px-4 py-3 font-semibold">Quem</th>
                <th scope="col" className="px-4 py-3 font-semibold">Prazo</th>
                <th scope="col" className="px-4 py-3 font-semibold">Artigo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PRAZOS_PROCESSO.map((p) => (
                <tr key={p.descricao}>
                  <th scope="row" className="px-4 py-3 font-normal">{p.descricao}</th>
                  <td className="px-4 py-3">{p.quem}</td>
                  <td className="px-4 py-3 font-semibold tabular-nums">{textoPrazo(p)}</td>
                  <td className="px-4 py-3">{p.artigo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-slate-700">
          Para contar dias letivos e conferir as etapas, use o <Link href="/calendario" className="text-if-verde-700 underline underline-offset-2">calendário</Link>.
        </p>
      </section>
    </>
  );
}

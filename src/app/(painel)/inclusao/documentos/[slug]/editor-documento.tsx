'use client';

import { useState } from 'react';
import { AvisoAoSair } from '@/components/aviso-ao-sair';
import type { CampoDocumento, ModeloDocumento } from '@/lib/inclusao/documentos';

const dataBr = (iso: string) => (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('/') : iso);

/**
 * Preenche um modelo do PEI-AC e mostra o documento pronto para imprimir ou salvar em PDF (anexar ao SEI).
 * Tudo fica na memória desta página: nada é enviado nem gravado no servidor, e sai ao fechar a aba.
 */
export function EditorDocumento({ modelo }: { modelo: ModeloDocumento }) {
  const campos = modelo.secoes.flatMap((s) => s.campos);
  const inicial = Object.fromEntries(campos.map((c) => [c.id, c.padrao ?? '']));
  const [v, setV] = useState<Record<string, string>>(inicial);
  const mudar = (id: string, valor: string) => setV((antes) => ({ ...antes, [id]: valor }));
  const valorDe = (c: CampoDocumento) => (c.tipo === 'data' ? dataBr(v[c.id] ?? '') : (v[c.id] ?? ''));
  const classeEntrada = 'mt-1 w-full rounded-md border border-slate-400 px-3 py-2';

  return (
    <>
      <style>{`@page { size: A4 portrait; margin: 14mm; }`}</style>
      <div className="print:hidden">
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{modelo.anexo}: {modelo.titulo}</h1>
        <p className="mt-1 max-w-3xl text-slate-700">{modelo.quemPreenche} {modelo.quando}</p>
        <p className="mt-3 max-w-3xl rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-slate-900" role="note">
          Nada do que você digitar aqui é enviado ou guardado no sistema. Gere o PDF antes de fechar a página e anexe-o ao processo no SEI com acesso restrito.
          Não informe diagnóstico, CID, CPF nem endereço.
        </p>

        <form className="mt-4 space-y-6" onSubmit={(e) => e.preventDefault()} noValidate>
          <AvisoAoSair />
          {modelo.secoes.map((s) => (
            <fieldset key={s.titulo} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <legend className="px-1 text-base font-semibold text-slate-900">{s.titulo}</legend>
              <div className="space-y-4">
                {s.campos.map((c) => {
                  const id = `campo-${c.id}`;
                  return (
                    <div key={c.id}>
                      <label htmlFor={id} className="block text-sm font-semibold text-slate-800">
                        {c.rotulo}
                        {c.quem && <span className="ml-1 font-normal text-slate-600">({c.quem})</span>}
                      </label>
                      {c.dica && <p id={`${id}-dica`} className="text-sm text-slate-600">{c.dica}</p>}
                      {c.tipo === 'area' ? (
                        <textarea id={id} rows={4} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} aria-describedby={c.dica ? `${id}-dica` : undefined} className={classeEntrada} />
                      ) : c.tipo === 'selecao' ? (
                        <select id={id} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} className={`${classeEntrada} min-h-11 sm:max-w-sm`}>
                          <option value="">Selecione…</option>
                          {c.opcoes?.map((o) => (
                            <option key={o} value={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input id={id} type={c.tipo === 'data' ? 'date' : 'text'} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} aria-describedby={c.dica ? `${id}-dica` : undefined} className={`${classeEntrada} min-h-11`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
          ))}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
              Imprimir / salvar em PDF
            </button>
            <button type="button" onClick={() => setV(inicial)} className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
              Limpar tudo
            </button>
          </div>
          <p className="text-sm text-slate-700">Na janela de impressão, escolha <strong>Salvar como PDF</strong>.</p>
        </form>
        <h2 className="mt-8 text-lg font-semibold text-slate-900">Prévia do documento</h2>
      </div>

      <article aria-label="Prévia do documento" className="mt-3 rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-900 print:mt-0 print:border-0 print:p-0">
        <header className="text-center">
          <p className="font-bold uppercase">Instituto Federal de Educação, Ciência e Tecnologia do Ceará</p>
          <p>Campus {v.campus || '________________'} · {v.curso || '________________'}</p>
          <p className="mt-3 text-base font-bold uppercase">{modelo.anexo} — {modelo.titulo}</p>
        </header>
        {modelo.secoes.filter((s) => s.titulo !== 'Identificação').map((s) => (
          <section key={s.titulo} className="mt-4 break-inside-avoid-page">
            <h3 className="border-b border-slate-400 font-bold">{s.titulo}</h3>
            <dl className="mt-1 space-y-2">
              {s.campos.map((c) => (
                <div key={c.id}>
                  <dt className="font-semibold">{c.rotulo}:</dt>
                  <dd className={`whitespace-pre-wrap ${c.tipo === 'area' ? 'min-h-16' : 'min-h-5'} border-b border-dotted border-slate-400`}>{valorDe(c)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-10 break-inside-avoid">
          {modelo.assinaturas.map((a) => (
            <p key={a} className="border-t border-slate-900 pt-1 text-center">{a}</p>
          ))}
        </div>
      </article>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { FileStack, Printer } from 'lucide-react';
import type { ModeloDocumento } from '@/lib/inclusao/documentos';
import { PreviaDocumento } from '../../previa-documento';

interface Rascunho {
  v: Record<string, string>;
  preenchidos: number;
}

const botao = 'inline-flex min-h-11 items-center gap-1.5 rounded-md border px-4 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 disabled:opacity-50';
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Imprime vários modelos de uma vez, na ordem do processo, a partir dos rascunhos guardados neste navegador (nada vem do servidor):
 * tudo num arquivo só (cada documento começa numa página nova) ou um documento por vez, pelo botão ao lado dele.
 */
export function LoteDocumentos({ modelos }: { modelos: ModeloDocumento[] }) {
  const [rascunhos, setRascunhos] = useState<Record<string, Rascunho | null>>({});
  const [marcados, setMarcados] = useState<Set<string>>(new Set());
  const [pronto, setPronto] = useState(false);
  const [imprimindo, setImprimindo] = useState<string[] | null>(null);
  const [andamento, setAndamento] = useState<string | null>(null);

  useEffect(() => {
    const achados: Record<string, Rascunho | null> = {};
    const iniciais = new Set<string>();
    for (const m of modelos) {
      const campos = m.secoes.flatMap((s) => s.campos);
      achados[m.slug] = null;
      try {
        const bruto = localStorage.getItem(`sgc:pei-ac:${m.slug}`);
        if (!bruto) continue;
        const salvo = (JSON.parse(bruto) as { v?: Record<string, unknown> }).v ?? {};
        const v = Object.fromEntries(campos.map((c) => [c.id, typeof salvo[c.id] === 'string' ? (salvo[c.id] as string) : (c.padrao ?? '')]));
        const preenchidos = campos.filter((c) => v[c.id] !== (c.padrao ?? '')).length;
        if (preenchidos > 0) {
          achados[m.slug] = { v, preenchidos };
          iniciais.add(m.slug);
        }
      } catch {
        /* sem armazenamento ou rascunho ilegível: o modelo sai como "sem rascunho" */
      }
    }
    setRascunhos(achados);
    setMarcados(iniciais);
    setPronto(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const valoresDe = (m: ModeloDocumento) => rascunhos[m.slug]?.v ?? Object.fromEntries(m.secoes.flatMap((s) => s.campos).map((c) => [c.id, c.padrao ?? '']));
  const escolhidos = modelos.filter((m) => marcados.has(m.slug)); // já na ordem do processo
  const alternar = (slug: string) =>
    setMarcados((antes) => {
      const novo = new Set(antes);
      if (novo.has(slug)) novo.delete(slug);
      else novo.add(slug);
      return novo;
    });

  async function imprimir(slugs: string[], titulo: string) {
    setImprimindo(slugs);
    await espera(300); // deixa o documento aparecer antes de abrir a janela de impressão
    const antes = document.title;
    document.title = titulo; // o navegador sugere este nome ao salvar o PDF
    window.print();
    document.title = antes;
  }
  async function tudoNumArquivo() {
    setAndamento('Abrindo a impressão de todos os documentos em um arquivo…');
    await imprimir(escolhidos.map((m) => m.slug), 'PEI-AC - documentos do processo');
    setImprimindo(null);
    setAndamento(null);
  }
  async function umDocumento(m: ModeloDocumento) {
    setAndamento(`Abrindo a impressão de ${m.anexo}…`);
    await imprimir([m.slug], `PEI-AC - ${m.anexo} - ${m.titulo}`);
    setImprimindo(null);
    setAndamento(null);
  }

  return (
    <>
      <style>{`@page { size: A4 portrait; margin: 14mm; }`}</style>
      <div className="print:hidden">
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Imprimir vários documentos</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-700">
          Os documentos abaixo estão na ordem do processo. Vêm dos rascunhos guardados <strong>neste navegador</strong>: nada é lido nem enviado ao servidor.
          Marque os que quer imprimir e escolha como.
        </p>

        <fieldset className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <legend className="px-1 text-base font-semibold text-slate-900">Documentos</legend>
          {!pronto ? (
            <p className="text-sm text-slate-700">Procurando os rascunhos…</p>
          ) : (
            <ol className="space-y-2">
              {modelos.map((m, n) => {
                const r = rascunhos[m.slug];
                return (
                  <li key={m.slug} className="flex flex-wrap items-center gap-3">
                    <input id={`lote-${m.slug}`} type="checkbox" checked={marcados.has(m.slug)} onChange={() => alternar(m.slug)} className="size-5 accent-if-verde-700" />
                    <label htmlFor={`lote-${m.slug}`} className="min-w-0 flex-1 text-sm text-slate-900">
                      <span className="mr-1 text-slate-600">{n + 1}.</span>
                      <span className="font-semibold">{m.anexo}</span> · {m.titulo}
                      <span className={`ml-2 text-xs ${r ? 'font-semibold text-if-verde-800' : 'text-slate-600'}`}>{r ? `${r.preenchidos} campo(s) preenchido(s)` : 'sem rascunho (sai em branco)'}</span>
                    </label>
                    <Link href={`/inclusao/documentos/${m.slug}`} className="text-sm text-if-verde-700 underline underline-offset-2">
                      {r ? 'Editar' : 'Preencher'}<span className="sr-only"> {m.anexo}</span>
                    </Link>
                    <button type="button" onClick={() => umDocumento(m)} disabled={andamento !== null} className={`${botao} min-h-10 border-slate-400 bg-white px-3 text-sm text-slate-800 hover:bg-slate-100`}>
                      <Printer aria-hidden="true" className="size-4" />Imprimir<span className="sr-only"> {m.anexo}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-2 flex gap-2 text-sm">
            <button type="button" onClick={() => setMarcados(new Set(modelos.map((m) => m.slug)))} className="inline-flex min-h-10 items-center rounded-md px-2 text-if-verde-700 underline underline-offset-2 hover:bg-slate-100">Marcar todos</button>
            <button type="button" onClick={() => setMarcados(new Set())} className="inline-flex min-h-10 items-center rounded-md px-2 text-if-verde-700 underline underline-offset-2 hover:bg-slate-100">Desmarcar todos</button>
          </p>
        </fieldset>

        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={tudoNumArquivo} disabled={escolhidos.length === 0 || andamento !== null} className={`${botao} border-transparent bg-if-verde-700 text-white hover:bg-if-verde-800`}>
            <FileStack aria-hidden="true" className="size-4" />Imprimir selecionados em um arquivo
          </button>
        </div>
        <p className="mt-2 max-w-3xl text-sm text-slate-700">
          Em cada janela de impressão, escolha <strong>Salvar como PDF</strong>. &quot;Imprimir selecionados em um arquivo&quot; junta os documentos marcados, um após o outro, na ordem do processo.
        </p>
        <p role="status" aria-live="polite" className="mt-2 text-sm font-semibold text-slate-900">{andamento}</p>
      </div>

      {/* Só aparece no papel/PDF: os documentos escolhidos, um após o outro, cada um começando numa página nova. */}
      <div className="hidden print:block">
        {(imprimindo ?? []).map((slug, i) => {
          const m = modelos.find((x) => x.slug === slug)!;
          return (
            <div key={slug} className={i > 0 ? 'break-before-page' : ''}>
              <PreviaDocumento modelo={m} valores={valoresDe(m)} />
            </div>
          );
        })}
      </div>
    </>
  );
}

'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { dataLimite, type PrazoProcesso, type UnidadePrazo } from '@/lib/inclusao/fluxo';
import { CalendarClock, ArrowRight, Files, BookText, CircleHelp, ChevronLeft, ChevronRight, Clock, FileText, GitBranch, House, Route, ShieldCheck, type LucideIcon } from 'lucide-react';

export interface EtapaVista {
  rotulo: string;
  quem: string;
  detalhe: string;
  artigos: string;
  modelo?: { slug: string; anexo: string; titulo: string };
  desvio?: { pergunta: string; sim: string; nao: string };
}
export interface ModeloVista {
  slug: string;
  anexo: string;
  titulo: string;
  artigos: string;
  resumo: string;
  quemPreenche: string;
  quando: string;
}
export interface PrazoVisto {
  descricao: string;
  quem: string;
  prazo: string;
  artigo: string;
  /** Preenchido só nos prazos que dá para contar a partir de uma data. */
  conta?: { sentido: 'antes' | 'depois'; valor: number; unidade: string };
}

type Aba = 'inicio' | 'processo' | 'documentos' | 'prazos';
const ABAS: { id: Aba; rotulo: string; Icone: LucideIcon }[] = [
  { id: 'inicio', rotulo: 'Início', Icone: House },
  { id: 'processo', rotulo: 'Processo', Icone: Route },
  { id: 'documentos', rotulo: 'Documentos', Icone: FileText },
  { id: 'prazos', rotulo: 'Prazos', Icone: Clock },
];

const classeAjuda = 'inline-flex min-h-10 items-center gap-1.5 rounded-md border border-if-verde-700 bg-if-verde-50 px-3 text-sm font-semibold text-if-verde-800 hover:bg-if-verde-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700';
const botaoBase = 'inline-flex min-h-10 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700';

/** Fluxograma navegável: cada etapa é um botão; o detalhe aparece embaixo, com os desvios (decisões) e o modelo do documento. */
function Fluxograma({ etapas }: { etapas: EtapaVista[] }) {
  const [i, setI] = useState(0);
  const nos = useRef<(HTMLButtonElement | null)[]>([]);
  const e = etapas[i]!;
  const ir = (n: number) => {
    const alvo = Math.min(Math.max(n, 0), etapas.length - 1);
    setI(alvo);
    nos.current[alvo]?.focus();
  };
  return (
    <div>
      <p className="text-sm text-slate-700">Clique numa etapa (ou use as setas ← →) para ver quem faz, o artigo da Resolução e o modelo do documento.</p>
      <ol aria-label="Etapas do processo" className="mt-3 grid grid-cols-2 gap-y-3 sm:grid-cols-5">
        {etapas.map((x, n) => (
          <li key={x.rotulo} className="flex items-center max-sm:[&:nth-child(2n)>svg]:hidden sm:[&:nth-child(5n)>svg]:hidden">
            <button
              type="button"
              ref={(el) => {
                nos.current[n] = el;
              }}
              aria-current={n === i ? 'step' : undefined}
              onClick={() => setI(n)}
              onKeyDown={(ev) => {
                if (ev.key === 'ArrowRight') {
                  ev.preventDefault();
                  ir(n + 1);
                } else if (ev.key === 'ArrowLeft') {
                  ev.preventDefault();
                  ir(n - 1);
                }
              }}
              className={`flex h-full min-h-16 w-full min-w-0 flex-col items-start rounded-lg border p-2 text-left text-sm shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 ${n === i ? 'border-if-verde-700 bg-if-verde-50 ring-2 ring-if-verde-700/40' : 'border-slate-300 bg-white hover:bg-slate-50'}`}
            >
              <span className="flex w-full items-center justify-between gap-1">
                <span aria-hidden="true" className="inline-flex size-6 items-center justify-center rounded-full bg-if-verde-700 text-xs font-bold text-white">{n + 1}</span>
                <span className="flex items-center gap-1 text-slate-600">
                  {x.desvio && <GitBranch aria-label="tem decisão" className="size-4" strokeWidth={1.9} />}
                  {x.modelo && <FileText aria-label="gera documento" className="size-4" strokeWidth={1.9} />}
                </span>
              </span>
              <span className="mt-1 font-semibold leading-tight text-slate-900">{x.rotulo}</span>
            </button>
            {n < etapas.length - 1 && <ArrowRight aria-hidden="true" className="mx-1 size-4 shrink-0 text-slate-500" strokeWidth={2} />}
          </li>
        ))}
      </ol>

      <section aria-live="polite" aria-label={`Etapa ${i + 1}: ${e.rotulo}`} className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-xs font-semibold text-slate-600">Etapa {i + 1} de {etapas.length} · {e.artigos}</p>
        <h3 className="mt-0.5 text-lg font-bold text-slate-900">{e.rotulo}</h3>
        <p className="mt-1 text-sm text-slate-800">{e.detalhe}</p>
        <p className="mt-2 text-sm text-slate-700"><span className="font-semibold">Quem:</span> {e.quem}</p>
        {e.desvio && (
          <div className="mt-3 rounded-md border border-slate-300 bg-slate-50 p-3 text-sm">
            <p className="flex items-center gap-1.5 font-semibold text-slate-900"><GitBranch aria-hidden="true" className="size-4" strokeWidth={1.9} />Decisão: {e.desvio.pergunta}</p>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              <li className="rounded border border-if-verde-700 bg-if-verde-50 p-2"><span className="font-semibold">Sim:</span> {e.desvio.sim}</li>
              <li className="rounded border border-amber-400 bg-amber-50 p-2"><span className="font-semibold">Não:</span> {e.desvio.nao}</li>
            </ul>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {e.modelo && (
            <Link href={`/inclusao/documentos/${e.modelo.slug}`} className={`${botaoBase} border-transparent bg-if-verde-700 text-white hover:bg-if-verde-800`}>
              <FileText aria-hidden="true" className="size-4" strokeWidth={1.9} />
              Preencher {e.modelo.anexo}
            </Link>
          )}
          <span className="ml-auto flex gap-2">
            <button type="button" onClick={() => ir(i - 1)} disabled={i === 0} className={`${botaoBase} border-slate-400 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-50`}>
              <ChevronLeft aria-hidden="true" className="size-4" />Anterior
            </button>
            <button type="button" onClick={() => ir(i + 1)} disabled={i === etapas.length - 1} className={`${botaoBase} border-slate-400 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-50`}>
              Próxima<ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </span>
        </div>
      </section>
    </div>
  );
}

const NOME_DIA_SEMANA = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** Calculadora de data-limite: estimativa por dias corridos ou de segunda a sexta; feriados e recessos não entram na conta. */
function CalculadoraDePrazos({ prazos }: { prazos: PrazoVisto[] }) {
  const contaveis = prazos.filter((p) => p.conta);
  const [i, setI] = useState(0);
  const [ref, setRef] = useState('');
  const p = contaveis[i];
  if (!p?.conta) return null;
  const limite = dataLimite(ref, { descricao: '', quem: '', artigo: '', valor: p.conta.valor, unidade: p.conta.unidade as UnidadePrazo, sentido: p.conta.sentido });
  const br = (iso: string) => iso.split('-').reverse().join('/');
  const rotuloData = p.conta.sentido === 'antes' ? 'Data da aula, avaliação ou atividade' : 'Data da identificação do estudante';
  return (
    <section aria-labelledby="calc-prazos" className="mt-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h3 id="calc-prazos" className="flex items-center gap-1.5 font-bold text-slate-900"><CalendarClock aria-hidden="true" className="size-5" strokeWidth={1.9} />Calculadora de data-limite</h3>
      <div className="mt-2 grid gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="calc-prazo" className="block text-sm font-semibold text-slate-800">Qual prazo</label>
          <select id="calc-prazo" value={i} onChange={(e) => setI(Number(e.target.value))} className="mt-1 min-h-11 w-full rounded-md border border-slate-400 bg-white px-2 text-sm">
            {contaveis.map((c, n) => (
              <option key={c.descricao} value={n}>{c.prazo} — {c.descricao.length > 70 ? `${c.descricao.slice(0, 70)}…` : c.descricao}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="calc-data" className="block text-sm font-semibold text-slate-800">{rotuloData}</label>
          <input id="calc-data" type="date" value={ref} onChange={(e) => setRef(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-slate-400 px-3 sm:max-w-56" />
        </div>
      </div>
      <p role="status" aria-live="polite" className="mt-3 text-sm text-slate-900">
        {limite ? (
          <>
            {p.conta.sentido === 'antes' ? 'Pedir até' : 'Entregar até'} <strong>{br(limite)}</strong> ({NOME_DIA_SEMANA[new Date(`${limite}T12:00:00Z`).getUTCDay()]}).
          </>
        ) : (
          'Informe a data para ver o prazo.'
        )}
      </p>
      <p className="mt-1 text-xs text-slate-600">
        Estimativa: {p.conta.unidade === 'dias' ? 'dias corridos' : 'conta só de segunda a sexta'}; feriados e recessos não são descontados. Confira no <Link href="/calendario" className="underline">calendário</Link>.
      </p>
    </section>
  );
}

export function PainelInclusao({ etapas, modelos, prazos }: { etapas: EtapaVista[]; modelos: ModeloVista[]; prazos: PrazoVisto[] }) {
  const [aba, setAba] = useState<Aba>('inicio');
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const atalhos: { aba: Aba; Icone: LucideIcon; titulo: string; texto: string }[] = [
    { aba: 'processo', Icone: Route, titulo: 'Processo passo a passo', texto: `${etapas.length} etapas, da identificação à certificação, num fluxograma.` },
    { aba: 'documentos', Icone: FileText, titulo: 'Documentos para o SEI', texto: `${modelos.length} modelos para preencher e salvar em PDF.` },
    { aba: 'prazos', Icone: Clock, titulo: 'Prazos da Resolução', texto: 'O que cada pessoa precisa cumprir, e até quando.' },
  ];

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
        <div role="tablist" aria-label="Seções da Inclusão" className="flex flex-wrap gap-1">
        {ABAS.map((a, n) => (
          <button
            key={a.id}
            id={`aba-${a.id}`}
            ref={(el) => {
              refs.current[n] = el;
            }}
            role="tab"
            type="button"
            aria-selected={aba === a.id}
            aria-controls={`painel-${a.id}`}
            tabIndex={aba === a.id ? 0 : -1}
            onClick={() => setAba(a.id)}
            onKeyDown={(ev) => {
              const d = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
              if (!d) return;
              ev.preventDefault();
              const alvo = (n + d + ABAS.length) % ABAS.length;
              setAba(ABAS[alvo]!.id);
              refs.current[alvo]?.focus();
            }}
            className={`inline-flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 ${aba === a.id ? 'bg-if-verde-700 text-white' : 'text-slate-800 hover:bg-slate-100'}`}
          >
            <a.Icone aria-hidden="true" className="size-4" strokeWidth={1.9} />
            {a.rotulo}
          </button>
        ))}
        </div>
        <span className="ml-auto flex flex-wrap items-center gap-1 sm:border-l sm:border-slate-300 sm:pl-2">
          <span className="sr-only">Ajuda:</span>
          <Link href="/ajuda/inclusao" className={classeAjuda}>
            <CircleHelp aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
            Como funciona esta tela
          </Link>
          <Link href="/ajuda/glossario" className={classeAjuda}>
            <BookText aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
            Glossário
          </Link>
        </span>
      </div>

      <div role="tabpanel" id="painel-inicio" aria-labelledby="aba-inicio" hidden={aba !== 'inicio'} className="mt-4">
        <ul className="mt-4 grid gap-3 md:grid-cols-3">
          {atalhos.map((a) => (
            <li key={a.aba}>
              <button type="button" onClick={() => setAba(a.aba)} className="flex h-full w-full flex-col items-start gap-1 rounded-lg border border-slate-200 bg-white p-4 text-left shadow-sm hover:border-if-verde-700 hover:bg-if-verde-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700">
                <a.Icone aria-hidden="true" className="size-7 text-if-verde-700" strokeWidth={1.7} />
                <span className="font-bold text-slate-900">{a.titulo}</span>
                <span className="text-sm text-slate-700">{a.texto}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-4 flex max-w-3xl items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-slate-900">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0" strokeWidth={1.9} />
          <span>
            Os modelos são preenchidos <strong>no seu navegador</strong>: nada é enviado ao servidor. O rascunho fica guardado só neste aparelho, para não se perder se a página recarregar.
            Não digite diagnóstico, CID, CPF nem endereço (Art. 12 e LGPD).
          </span>
        </p>
        <p className="mt-4 max-w-3xl text-sm text-slate-700">
          Apoio ao processo da Resolução 142/IFCE para estudantes com necessidades educacionais específicas. Para contar dias letivos, use o{' '}
          <Link href="/calendario" className="text-if-verde-700 underline underline-offset-2">calendário</Link>.
        </p>
      </div>

      <div role="tabpanel" id="painel-processo" aria-labelledby="aba-processo" hidden={aba !== 'processo'} className="mt-4">
        <Fluxograma etapas={etapas} />
      </div>

      <div role="tabpanel" id="painel-documentos" aria-labelledby="aba-documentos" hidden={aba !== 'documentos'} className="mt-4">
        <ul className="grid gap-3 md:grid-cols-2">
          {modelos.map((m) => (
            <li key={m.slug} className="flex flex-col rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">
                <FileText aria-hidden="true" className="size-4" strokeWidth={1.9} />
                {m.anexo} · {m.artigos}
              </p>
              <h3 className="mt-1 font-bold text-slate-900">{m.titulo}</h3>
              <p className="mt-1 text-sm text-slate-700">{m.resumo}</p>
              <p className="mt-2 text-sm text-slate-700"><span className="font-semibold">Quem preenche:</span> {m.quemPreenche}</p>
              <p className="mt-1 text-sm text-slate-700"><span className="font-semibold">Quando:</span> {m.quando}</p>
              <Link href={`/inclusao/documentos/${m.slug}`} className={`${botaoBase} mt-3 self-start border-transparent bg-if-verde-700 text-white hover:bg-if-verde-800`}>
                Preencher {m.anexo}
                <span className="sr-only"> — {m.titulo}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-3">
          <Link href="/inclusao/documentos/lote" className={`${botaoBase} border-slate-400 bg-white text-slate-800 hover:bg-slate-100`}>
            <Files aria-hidden="true" className="size-4" strokeWidth={1.9} />Imprimir vários documentos
          </Link>
        </p>
        <p className="mt-3 max-w-3xl text-sm text-slate-700">
          Os instrumentais dos Anexos IV, V e VI (saúde, serviço social e pedagógico) e os relatórios de certificação (Anexos IX a XI) reúnem dados sensíveis e ficam no SEI: este sistema ainda não os produz.
        </p>
      </div>

      <div role="tabpanel" id="painel-prazos" aria-labelledby="aba-prazos" hidden={aba !== 'prazos'} className="mt-4">
        <section aria-labelledby="prazos">
          <h2 id="prazos" className="sr-only">Prazos da Resolução</h2>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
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
                {prazos.map((p) => (
                  <tr key={p.descricao}>
                    <th scope="row" className="px-4 py-3 font-normal">{p.descricao}</th>
                    <td className="px-4 py-3">{p.quem}</td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{p.prazo}</td>
                    <td className="px-4 py-3">{p.artigo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <CalculadoraDePrazos prazos={prazos} />
      </div>
    </div>
  );
}

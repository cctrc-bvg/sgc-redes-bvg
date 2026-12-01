'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Download, Files, Eye, FileEdit, Info, Printer, Trash2, Upload } from 'lucide-react';
import { AvisoAoSair } from '@/components/aviso-ao-sair';
import { DESCRICAO_SECAO, modeloPorSlug, type CampoDocumento, type ModeloDocumento } from '@/lib/inclusao/documentos';
import { ORDEM_DOS_MODELOS } from '@/lib/inclusao/fluxo';
import { PreviaDocumento } from '../../previa-documento';

const VALIDADE_DO_RASCUNHO_MS = 7 * 24 * 60 * 60 * 1000;
const hora = (d: Date) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const botao = 'inline-flex min-h-11 items-center gap-1.5 rounded-md border px-4 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 disabled:opacity-50';
const botaoPrimario = `${botao} border-transparent bg-if-verde-700 text-white hover:bg-if-verde-800`;
const botaoSecundario = `${botao} border-slate-400 bg-white text-slate-800 hover:bg-slate-100`;

/**
 * Preenche um modelo do PEI-AC, uma seção por vez, com a prévia do documento ao lado (no computador).
 * Nada é enviado ao servidor. Para não perder o trabalho se a página recarregar, o navegador trava ou a internet cai, o rascunho fica
 * guardado só neste aparelho (localStorage), por até 7 dias, e pode ser apagado a qualquer momento.
 */
export function EditorDocumento({ modelo }: { modelo: ModeloDocumento }) {
  const chave = `sgc:pei-ac:${modelo.slug}`;
  const campos = modelo.secoes.flatMap((s) => s.campos);
  const inicial = Object.fromEntries(campos.map((c) => [c.id, c.padrao ?? '']));
  const [v, setV] = useState<Record<string, string>>(inicial);
  const [passo, setPasso] = useState(0);
  const [carregado, setCarregado] = useState(false);
  const [recuperado, setRecuperado] = useState<Date | null>(null);
  const [guardado, setGuardado] = useState<{ estado: 'nada' | 'ok' | 'erro'; em?: Date }>({ estado: 'nada' });
  const [previa, setPrevia] = useState(false); // só no celular/tablet: alterna formulário e prévia
  const [dicaAberta, setDicaAberta] = useState<string | null>(null);
  const [focado, setFocado] = useState<string | null>(null);
  const topo = useRef<HTMLHeadingElement>(null);
  const arquivo = useRef<HTMLInputElement>(null);
  const [avisoCopia, setAvisoCopia] = useState<string | null>(null);

  // Recupera o rascunho deste modelo, se houver.
  useEffect(() => {
    try {
      const bruto = localStorage.getItem(chave);
      if (bruto) {
        const { v: salvo, passo: p, em } = JSON.parse(bruto) as { v?: Record<string, unknown>; passo?: number; em?: string };
        const quando = em ? new Date(em) : null;
        if (salvo && quando && Date.now() - quando.getTime() < VALIDADE_DO_RASCUNHO_MS) {
          const limpo = { ...inicial };
          let algum = false;
          for (const c of campos) {
            const x = salvo[c.id];
            if (typeof x === 'string' && x !== limpo[c.id]) {
              limpo[c.id] = x;
              algum = true;
            }
          }
          if (algum) {
            setV(limpo);
            setPasso(typeof p === 'number' && p >= 0 && p < modelo.secoes.length ? p : 0);
            setRecuperado(quando);
          }
        } else {
          localStorage.removeItem(chave);
        }
      }
    } catch {
      setGuardado({ estado: 'erro' });
    }
    setCarregado(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Guarda o rascunho a cada pausa na digitação e, sem esperar, ao sair da página (link, recarregar, fechar a aba ou trocar de aba).
  const ultimo = useRef({ v, passo, carregado });
  ultimo.current = { v, passo, carregado };
  const guardar = () => {
    const { v: valores, passo: p, carregado: ok } = ultimo.current;
    if (!ok) return;
    try {
      const vazio = campos.every((c) => (valores[c.id] ?? '') === (c.padrao ?? ''));
      if (vazio) {
        localStorage.removeItem(chave);
        setGuardado({ estado: 'nada' });
      } else {
        const em = new Date();
        localStorage.setItem(chave, JSON.stringify({ v: valores, passo: p, em: em.toISOString() }));
        setGuardado({ estado: 'ok', em });
      }
    } catch {
      setGuardado({ estado: 'erro' });
    }
  };
  useEffect(() => {
    if (!carregado) return;
    const t = setTimeout(guardar, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v, passo, carregado]);
  useEffect(() => {
    const aoSair = () => {
      try {
        const { v: valores, passo: p, carregado: ok } = ultimo.current;
        if (!ok) return;
        const vazio = campos.every((c) => (valores[c.id] ?? '') === (c.padrao ?? ''));
        if (vazio) localStorage.removeItem(chave);
        else localStorage.setItem(chave, JSON.stringify({ v: valores, passo: p, em: new Date().toISOString() }));
      } catch {
        /* sem armazenamento: o aviso de erro já está na tela */
      }
    };
    const aoEsconder = () => document.visibilityState === 'hidden' && aoSair();
    window.addEventListener('pagehide', aoSair);
    document.addEventListener('visibilitychange', aoEsconder);
    return () => {
      window.removeEventListener('pagehide', aoSair);
      document.removeEventListener('visibilitychange', aoEsconder);
      aoSair(); // navegação interna (links do sistema) desmonta o componente sem disparar pagehide
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mudar = (id: string, valor: string) => setV((antes) => ({ ...antes, [id]: valor }));
  const limpar = () => {
    setV(inicial);
    setPasso(0);
    setRecuperado(null);
    try {
      localStorage.removeItem(chave);
    } catch {
      /* sem armazenamento: nada a apagar */
    }
    setGuardado({ estado: 'nada' });
  };
  // Cópia de segurança em arquivo, guardada pela própria pessoa (não passa pelo sistema).
  const baixarCopia = () => {
    const blob = new Blob([JSON.stringify({ modelo: modelo.slug, v, em: new Date().toISOString() }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rascunho-${modelo.slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setAvisoCopia('Cópia salva no seu computador. Ela contém o que você digitou: guarde-a com cuidado e apague quando não precisar mais.');
  };
  const abrirCopia = async (f: File | undefined) => {
    if (!f) return;
    try {
      if (f.size > 1024 * 1024) throw new Error('grande demais');
      const dados = JSON.parse(await f.text()) as { modelo?: string; v?: Record<string, unknown> };
      if (dados.modelo !== modelo.slug || !dados.v) throw new Error('outro modelo');
      const novo = { ...inicial };
      for (const c of campos) if (typeof dados.v[c.id] === 'string') novo[c.id] = dados.v[c.id] as string;
      setV(novo);
      setAvisoCopia('Cópia aberta: os campos foram preenchidos com o conteúdo do arquivo.');
    } catch {
      setAvisoCopia('Este arquivo não é uma cópia deste modelo. Nada foi alterado.');
    }
    if (arquivo.current) arquivo.current.value = '';
  };
  const irPara = (n: number) => {
    setPasso(Math.min(Math.max(n, 0), modelo.secoes.length - 1));
    setDicaAberta(null);
  };
  const preenchidos = (campos: CampoDocumento[]) => campos.filter((c) => (v[c.id] ?? '') !== (c.padrao ?? '')).length;
  const secao = modelo.secoes[passo]!;
  const posicao = ORDEM_DOS_MODELOS.indexOf(modelo.slug);
  const proximoModelo = posicao >= 0 ? modeloPorSlug(ORDEM_DOS_MODELOS[posicao + 1] ?? '') : undefined;
  const ultimaSecao = passo === modelo.secoes.length - 1;
  const classeEntrada = 'mt-1 w-full rounded-md border border-slate-400 px-3 py-2';

  return (
    <div className="relative lg:left-1/2 lg:w-[min(96vw,90rem)] lg:-translate-x-1/2 print:left-0 print:w-full print:translate-x-0">
      <style>{`@page { size: A4 portrait; margin: 14mm; }`}</style>
      <div className="print:hidden">
        <p>
          <Link href="/inclusao" className="text-sm text-if-verde-700 underline underline-offset-2">← Inclusão (PEI-AC)</Link>
        </p>
        <h1 ref={topo} className="mt-2 text-2xl font-bold text-slate-900">{modelo.anexo}: {modelo.titulo}</h1>
        <p className="mt-1 max-w-3xl text-sm text-slate-700">{modelo.quemPreenche} {modelo.quando}</p>
        <p className="mt-2 max-w-3xl rounded-md border border-amber-300 bg-amber-50 p-2 text-sm text-slate-900" role="note">
          Nada é enviado ao sistema. O rascunho fica guardado só neste navegador (até 7 dias) para não se perder; use <strong>Apagar rascunho</strong> ao terminar, sobretudo em computador
          compartilhado. Não informe diagnóstico, CID, CPF nem endereço.
        </p>
        {recuperado && (
          <p role="status" className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-if-verde-700 bg-if-verde-50 p-2 text-sm text-slate-900">
            <FileEdit aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.9} />
            Rascunho recuperado (guardado em {recuperado.toLocaleDateString('pt-BR')} às {hora(recuperado)}).
            <button type="button" onClick={limpar} className="font-semibold underline underline-offset-2">Descartar</button>
          </p>
        )}
        {guardado.estado === 'erro' && (
          <p role="alert" className="mt-2 rounded-md border border-if-vermelho-700 bg-if-vermelho-50 p-2 text-sm text-if-vermelho-700">
            Este navegador não permite guardar o rascunho (modo privativo ou armazenamento bloqueado). Gere o PDF antes de fechar ou recarregar a página.
          </p>
        )}
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:items-start print:block">
        <div className="min-w-0 print:hidden">
          <button
            type="button"
            onClick={() => setPrevia((p) => !p)}
            aria-pressed={previa}
            className={`${botaoSecundario} mb-3 w-full justify-center lg:hidden`}
          >
            {previa ? <FileEdit aria-hidden="true" className="size-4" /> : <Eye aria-hidden="true" className="size-4" />}
            {previa ? 'Voltar ao formulário' : 'Ver a prévia do documento'}
          </button>

          <form className={previa ? 'hidden lg:block' : ''} onSubmit={(e) => e.preventDefault()} noValidate>
            {guardado.estado === 'erro' && <AvisoAoSair />}
            <nav aria-label="Seções do documento">
              <ol className="flex flex-wrap gap-1.5">
                {modelo.secoes.map((s, n) => {
                  const total = s.campos.length;
                  const feitos = preenchidos(s.campos);
                  return (
                    <li key={s.titulo}>
                      <button
                        type="button"
                        onClick={() => irPara(n)}
                        aria-current={n === passo ? 'step' : undefined}
                        title={s.titulo}
                        className={`inline-flex min-h-10 max-w-52 items-center gap-1.5 rounded-md border px-2.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 ${n === passo ? 'border-if-verde-700 bg-if-verde-700 text-white' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'}`}
                      >
                        <span aria-hidden="true" className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full text-xs ${n === passo ? 'bg-white text-if-verde-800' : 'bg-slate-200 text-slate-800'}`}>{n + 1}</span>
                        <span className="truncate">{s.titulo}</span>
                        <span className={`shrink-0 text-xs font-normal ${n === passo ? 'text-white' : 'text-slate-600'}`}>
                          <span className="sr-only">, </span>{feitos}/{total}
                          <span className="sr-only"> campos preenchidos</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <fieldset className="mt-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <legend className="px-1 text-base font-semibold text-slate-900">{secao.titulo}</legend>
              {DESCRICAO_SECAO[secao.titulo] && <p className="-mt-1 mb-3 text-sm text-slate-600">{DESCRICAO_SECAO[secao.titulo]}</p>}
              <div className="space-y-4">
                {secao.campos.map((c) => {
                  const id = `campo-${c.id}`;
                  const dicaVisivel = dicaAberta === c.id || focado === c.id;
                  const ligacao = c.dica ? `${id}-dica` : undefined;
                  const foco = { onFocus: () => setFocado(c.id), onBlur: () => setFocado((f) => (f === c.id ? null : f)) };
                  return (
                    <div key={c.id}>
                      <div className="flex items-center gap-1">
                        <label htmlFor={id} className="text-sm font-semibold text-slate-800">
                          {c.rotulo}
                          {c.quem && <span className="ml-1 font-normal text-slate-600">({c.quem})</span>}
                        </label>
                        {c.dica && (
                          <button
                            type="button"
                            onClick={() => setDicaAberta((a) => (a === c.id ? null : c.id))}
                            aria-expanded={dicaVisivel}
                            aria-controls={ligacao}
                            aria-label={`Como preencher: ${c.rotulo}`}
                            className="inline-flex size-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-if-verde-700"
                          >
                            <Info aria-hidden="true" className="size-4" strokeWidth={1.9} />
                          </button>
                        )}
                      </div>
                      {c.dica && <p id={ligacao} hidden={!dicaVisivel} className="text-sm text-slate-700">{c.dica}</p>}
                      {c.tipo === 'area' ? (
                        <textarea id={id} rows={4} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} aria-describedby={ligacao} className={classeEntrada} {...foco} />
                      ) : c.tipo === 'selecao' ? (
                        <select id={id} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} aria-describedby={ligacao} className={`${classeEntrada} min-h-11 sm:max-w-sm`} {...foco}>
                          <option value="">Selecione…</option>
                          {c.opcoes?.map((o) => (
                            <option key={o} value={o}>{o}</option>
                          ))}
                        </select>
                      ) : (
                        <input id={id} type={c.tipo === 'data' ? 'date' : 'text'} value={v[c.id]} onChange={(e) => mudar(c.id, e.target.value)} aria-describedby={ligacao} className={`${classeEntrada} min-h-11`} {...foco} />
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => irPara(passo - 1)} disabled={passo === 0} className={botaoSecundario}>
                <ChevronLeft aria-hidden="true" className="size-4" />Seção anterior
              </button>
              <button type="button" onClick={() => irPara(passo + 1)} disabled={passo === modelo.secoes.length - 1} className={botaoSecundario}>
                Próxima seção<ChevronRight aria-hidden="true" className="size-4" />
              </button>
              <span className="ml-auto flex flex-wrap gap-2">
                <button type="button" onClick={() => window.print()} className={botaoPrimario}>
                  <Printer aria-hidden="true" className="size-4" />Imprimir / salvar em PDF
                </button>
                <button type="button" onClick={limpar} className={botaoSecundario}>
                  <Trash2 aria-hidden="true" className="size-4" />Apagar rascunho
                </button>
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" onClick={baixarCopia} className={botaoSecundario}>
                <Download aria-hidden="true" className="size-4" />Salvar cópia no computador
              </button>
              <button type="button" onClick={() => arquivo.current?.click()} className={botaoSecundario}>
                <Upload aria-hidden="true" className="size-4" />Abrir cópia
              </button>
              <input ref={arquivo} type="file" accept="application/json,.json" aria-label="Arquivo de cópia do rascunho" className="sr-only" tabIndex={-1} onChange={(e) => abrirCopia(e.target.files?.[0])} />
            </div>
            {avisoCopia && <p role="status" className="mt-2 text-sm text-slate-800">{avisoCopia}</p>}
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
              <Link href="/inclusao/documentos/lote" className={botaoSecundario}>
                <Files aria-hidden="true" className="size-4" />Imprimir vários documentos
              </Link>
              {proximoModelo && (
                <Link href={`/inclusao/documentos/${proximoModelo.slug}`} className={ultimaSecao ? botaoPrimario : botaoSecundario}>
                  Próximo documento do processo: {proximoModelo.anexo}<ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              )}
              <span className="text-xs text-slate-600">O que você preencheu fica guardado neste navegador; dá para voltar depois.</span>
            </div>
            <p role="status" aria-live="polite" className="mt-2 text-sm text-slate-700">
              {guardado.estado === 'ok' && guardado.em ? `Rascunho guardado neste navegador às ${hora(guardado.em)}.` : guardado.estado === 'erro' ? '' : 'Na janela de impressão, escolha Salvar como PDF.'}
            </p>
          </form>
        </div>

        <aside aria-label="Prévia do documento" tabIndex={0} className={`${previa ? 'block' : 'hidden'} min-w-0 lg:block lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-if-verde-700 print:block print:max-h-none print:overflow-visible`}>
          <h2 className="mb-2 text-sm font-semibold text-slate-700 print:hidden">Prévia do documento</h2>
          <PreviaDocumento modelo={modelo} valores={v} destaque={passo} />
        </aside>
      </div>
    </div>
  );
}

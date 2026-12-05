'use client';

import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Matriz, type BlocoDoPainel } from './painel-docentes';
import type { VisaoDoDocente } from '@/lib/grade/recomendacoes';
import { NOME_GRUPO, type GrupoAchado, type ResultadoConferencia } from '@/lib/grade/conferencia';

type Dia = { numero: number; curto: string };

export interface TurmaParaEspiar {
  id: string;
  nome: string;
  celulas: Record<string, { disciplina: string; professor: string }>; // "<dia>:<blocoId>"
}

/** Caixa que flutua sobre a página (não bloqueia a grade), pode ser arrastada pelo título e fechada (botão ou Esc). */
function CaixaFlutuante({ titulo, onFechar, largura, posicaoInicial, children }: { titulo: string; onFechar: () => void; largura: number; posicaoInicial: 'direita' | 'esquerda'; children: React.ReactNode }) {
  const [pos, setPos] = useState(() => {
    const w = typeof window === 'undefined' ? 1280 : window.innerWidth;
    const x = posicaoInicial === 'direita' ? w - largura - 16 : Math.max(16, w - 2 * largura - 40);
    return { x: Math.max(8, x), y: 88 };
  });
  const arrasto = useRef<{ dx: number; dy: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  function mover(e: React.PointerEvent) {
    if (!arrasto.current) return;
    const x = Math.min(Math.max(0, e.clientX - arrasto.current.dx), window.innerWidth - 80);
    const y = Math.min(Math.max(0, e.clientY - arrasto.current.dy), window.innerHeight - 48);
    setPos({ x, y });
  }

  // Portal no <body>: um ancestral com transform (o editor é centralizado assim) tornaria o `fixed` relativo a ele.
  return createPortal(
    <div
      ref={ref}
      role="dialog"
      aria-label={titulo}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onFechar();
        }
      }}
      style={{ left: pos.x, top: pos.y, width: largura }}
      className="fixed z-40 max-h-[80vh] max-w-[calc(100vw-1rem)] overflow-auto rounded-lg border border-slate-300 bg-white shadow-xl"
    >
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          const r = ref.current!.getBoundingClientRect();
          arrasto.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={mover}
        onPointerUp={() => (arrasto.current = null)}
        className="sticky top-0 flex cursor-move touch-none items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2"
      >
        <h2 className="text-sm font-semibold text-slate-900">{titulo}</h2>
        <button
          type="button"
          onClick={onFechar}
          aria-label={`Fechar: ${titulo}`}
          className="inline-flex size-8 items-center justify-center rounded text-slate-700 hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-if-verde-700"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>
      <div className="p-3">{children}</div>
    </div>,
    document.body,
  );
}

/** Consulta rápida: a semana de um docente (com a grade ainda não salva), sem sair do lugar na página. */
export function CaixaDocente({ visao, blocos, dias, onFechar }: { visao: VisaoDoDocente; blocos: BlocoDoPainel[]; dias: Dia[]; onFechar: () => void }) {
  return (
    <CaixaFlutuante titulo={`Horário de ${visao.nome}`} onFechar={onFechar} largura={300} posicaoInicial="direita">
      <p className="text-xs text-slate-600">
        {visao.aulasNaSemana} aula(s) na semana{visao.noites.length > 0 ? ` · noite: ${visao.noites.map((n) => dias.find((d) => d.numero === n)?.curto).join(', ')}` : ''}
      </p>
      <p className="mt-1 text-xs text-slate-700">
        <span className="font-semibold">E</span> esta turma, <span className="font-semibold">O</span> outra turma, <span className="font-semibold">×</span> indisponível, <span className="font-semibold">N</span> noite (turmas noturnas).
        Passe o mouse numa aula para ver a turma.
      </p>
      <Matriz v={visao} blocos={blocos} dias={dias} />
      {visao.recomendacoes.length > 0 && (
        <ul className="mt-2 space-y-1 text-xs font-semibold text-amber-900">
          {visao.recomendacoes.map((r) => (
            <li key={`${r.tipo}-${r.dia}`}>
              <span aria-hidden="true">◐ </span>Recomendação: {r.texto}
            </li>
          ))}
        </ul>
      )}
    </CaixaFlutuante>
  );
}

/** Espiada na grade salva de outra turma do curso, só para consulta. */
export function CaixaOutraTurma({ turmas, blocos, dias, inicial, minhaGrade = {}, onFechar }: { turmas: TurmaParaEspiar[]; blocos: BlocoDoPainel[]; dias: Dia[]; inicial?: string; /** Professor de cada horário na grade em edição ("<dia>:<blocoId>"), para apontar choques. */ minhaGrade?: Record<string, string>; onFechar: () => void }) {
  const [id, setId] = useState(inicial ?? turmas[0]?.id ?? '');
  const turma = turmas.find((t) => t.id === id);
  const vazia = !turma || Object.keys(turma.celulas).length === 0;
  // Choque: o mesmo professor aparece neste horário aqui e na grade que está sendo montada.
  const choques = turma ? Object.entries(turma.celulas).filter(([chave, c]) => minhaGrade[chave] === c.professor).length : 0;
  return (
    <CaixaFlutuante titulo="Espiar outra turma" onFechar={onFechar} largura={620} posicaoInicial="esquerda">
      <label htmlFor="espiar-turma" className="block text-xs font-semibold text-slate-800">
        Turma
      </label>
      <select id="espiar-turma" value={id} onChange={(e) => setId(e.target.value)} className="mt-1 min-h-10 rounded-md border border-slate-400 bg-white px-2 text-sm">
        {turmas.map((t) => (
          <option key={t.id} value={t.id}>
            {t.nome}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-slate-600">Grade já salva deste período. O que você está montando aqui não aparece nela.</p>
      {choques > 0 && (
        <p className="mt-1 text-xs font-semibold text-if-vermelho-700">
          <span aria-hidden="true">✖ </span>{choques} horário(s) em que o mesmo professor também está na grade que você monta (marcados em vermelho).
        </p>
      )}
      {vazia ? (
        <p className="mt-3 text-sm text-slate-700">Esta turma ainda não tem aulas lançadas neste período.</p>
      ) : (
        <table className="mt-2 w-full table-fixed border-collapse text-xs">
          <caption className="sr-only">Grade da turma {turma!.nome}</caption>
          <thead>
            <tr>
              <th scope="col" className="w-14 p-1" />
              {dias.map((d) => (
                <th key={d.numero} scope="col" className="border-b border-slate-200 p-1 text-center font-semibold text-slate-700">
                  {d.curto}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {blocos.map((b, i) => (
              <tr key={b.id} className={i > 0 && blocos[i - 1]!.turno !== b.turno ? 'border-t-4 border-slate-300' : 'border-t border-slate-200'}>
                <th scope="row" className="p-1 text-left align-top font-normal text-slate-600" title={b.horario}>
                  {b.rotulo}
                </th>
                {dias.map((d) => {
                  const c = turma!.celulas[`${d.numero}:${b.id}`];
                  const choque = Boolean(c && minhaGrade[`${d.numero}:${b.id}`] === c.professor);
                  return (
                    <td key={d.numero} className={`border-l border-slate-200 p-1 align-top ${choque ? 'bg-if-vermelho-50 outline outline-2 -outline-offset-2 outline-if-vermelho-700' : c ? 'bg-slate-50' : ''}`}>
                      {c ? (
                        <>
                          {choque && <span className="block font-semibold text-if-vermelho-700"><span aria-hidden="true">✖ </span>Choque</span>}
                          <span className="block font-semibold leading-tight text-slate-900">{c.disciplina}</span>
                          <span className="block leading-tight text-slate-600">{c.professor}</span>
                        </>
                      ) : null}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </CaixaFlutuante>
  );
}

const ORDEM_GRUPOS: GrupoAchado[] = ['choque', 'indisponibilidade', 'recomendacao', 'turma'];

/** Resultado da conferência de todas as turmas do semestre: o que está errado, o que é só recomendação, e onde abrir para corrigir. */
export function CaixaConferencia({ resultado, em, periodo, onFechar }: { resultado: ResultadoConferencia; em: string; periodo: string; onFechar: () => void }) {
  const total = resultado.achados.length;
  return (
    <CaixaFlutuante titulo="Conferência das grades do semestre" onFechar={onFechar} largura={520} posicaoInicial="esquerda">
      <p role="status" aria-live="polite" className={`text-sm font-semibold ${total ? 'text-amber-900' : 'text-if-verde-800'}`}>
        {total === 0
          ? `Nada a corrigir: ${resultado.turmasConferidas} turma(s) e ${resultado.aulasConferidas} aula(s) conferidas.`
          : `${total} ponto(s) a ver em ${resultado.turmasConferidas} turma(s) e ${resultado.aulasConferidas} aula(s).`}
      </p>
      <p className="mt-1 text-xs text-slate-600">
        Confere as grades <strong>salvas</strong> de todas as turmas ativas (às {new Date(em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}); o que você ainda não salvou aqui não entra.
        Choques e disponibilidade precisam ser corrigidos; recomendações e qualidade da grade são orientações.
      </p>
      {ORDEM_GRUPOS.map((g) => {
        const itens = resultado.achados.filter((a) => a.grupo === g);
        return (
          <section key={g} aria-label={NOME_GRUPO[g]} className="mt-3">
            <h3 className="text-sm font-bold text-slate-900">
              <span aria-hidden="true">{itens.length === 0 ? '✔ ' : g === 'choque' || g === 'indisponibilidade' ? '✖ ' : '◐ '}</span>
              {NOME_GRUPO[g]} ({itens.length})
            </h3>
            {itens.length > 0 && (
              <ul className="mt-1 space-y-1 text-sm text-slate-800">
                {itens.map((a, i) => (
                  <li key={`${g}-${i}`}>
                    {a.texto}
                    {a.turmaId && (
                      <>
                        {' '}
                        <a href={`/grade/turma/${a.turmaId}/editar${periodo}`} className="font-semibold text-if-verde-700 underline underline-offset-2">Abrir a turma</a>
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </CaixaFlutuante>
  );
}

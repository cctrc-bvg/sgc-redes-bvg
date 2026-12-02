'use client';

import { useMemo, useState } from 'react';
import type { BlocoDaGrade, VisaoDoDocente } from '@/lib/grade/recomendacoes';

export interface BlocoDoPainel extends BlocoDaGrade {
  rotulo: string;
  horario: string;
}

const MARCA = { esta: 'E', outra: 'O', indisponivel: '×' } as const;
const COR = {
  esta: 'bg-if-verde-700 text-white',
  outra: 'bg-slate-600 text-white',
  indisponivel: 'bg-if-vermelho-50 text-if-vermelho-700 ring-1 ring-inset ring-if-vermelho-700/40',
} as const;

export function Matriz({ v, blocos, dias }: { v: VisaoDoDocente; blocos: BlocoDoPainel[]; dias: { numero: number; curto: string }[] }) {
  return (
    <table className="mt-2 border-separate border-spacing-0.5 text-xs">
      <caption className="sr-only">Horários de {v.nome}: E esta turma, O outra turma, × indisponível, N aula à noite</caption>
      <thead>
        <tr>
          <th scope="col" className="w-9" />
          {dias.map((d) => (
            <th key={d.numero} scope="col" className="w-7 text-center font-semibold text-slate-700">{d.curto}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {blocos.map((b, i) => (
          <tr key={b.id} className={i > 0 && blocos[i - 1]!.turno !== b.turno ? '[&>*]:pt-1.5' : ''}>
            <th scope="row" className="pr-1 text-right font-normal text-slate-600" title={`${b.rotulo} (${b.horario})`}>
              {b.turno === 'MANHA' ? 'M' : b.turno === 'NOITE' ? 'N' : 'T'}{b.rotulo}
            </th>
            {dias.map((d) => {
              const c = v.celulas.get(`${d.numero}:${b.id}`);
              return (
                <td key={d.numero} title={c ? `${c.texto}` : 'livre'} className={`h-5 w-7 rounded-sm text-center font-semibold ${c ? COR[c.origem] : 'bg-slate-100'}`}>
                  {c ? <><span aria-hidden="true">{MARCA[c.origem]}</span><span className="sr-only">{`${d.curto} ${b.rotulo}: ${c.texto}`}</span></> : null}
                </td>
              );
            })}
          </tr>
        ))}
        {!blocos.some((b) => b.turno === 'NOITE') && (
        <tr className="[&>*]:pt-1.5">
          <th scope="row" className="pr-1 text-right font-normal text-slate-600">Noite</th>
          {dias.map((d) => {
            const noite = v.noites.includes(d.numero);
            return (
              <td key={d.numero} title={noite ? 'aula à noite (fora deste sistema)' : 'sem aula à noite informada'} className={`h-5 w-7 rounded-sm text-center font-semibold ${noite ? 'bg-slate-900 text-white' : 'bg-slate-100'}`}>
                {noite ? <><span aria-hidden="true">N</span><span className="sr-only">{`${d.curto}: aula à noite`}</span></> : null}
              </td>
            );
          })}
        </tr>
        )}
      </tbody>
    </table>
  );
}

/**
 * Horários individuais de todos os docentes, consolidados (esta turma ainda não salva + outras turmas + indisponibilidades + aulas à noite),
 * com as recomendações de carga. Atualiza a cada alteração na grade.
 */
export function PainelDocentes({ visao, blocos, dias }: { visao: VisaoDoDocente[]; blocos: BlocoDoPainel[]; dias: { numero: number; curto: string }[] }) {
  const [filtro, setFiltro] = useState<'turma' | 'todos' | 'recomendacoes'>('turma');
  const [busca, setBusca] = useState('');
  const [aberto, setAberto] = useState(false);
  const comRecomendacao = visao.filter((v) => v.recomendacoes.length > 0);
  const lista = useMemo(() => {
    const base = filtro === 'turma' ? visao.filter((v) => v.daTurma) : filtro === 'recomendacoes' ? comRecomendacao : visao;
    const q = busca.trim().toLocaleLowerCase('pt-BR');
    return q ? base.filter((v) => v.nome.toLocaleLowerCase('pt-BR').includes(q)) : base;
  }, [visao, filtro, busca, comRecomendacao]);
  const classeBotao = (ativo: boolean) => `inline-flex min-h-10 items-center rounded-md border px-3 text-sm font-semibold ${ativo ? 'border-if-verde-700 bg-if-verde-50 text-if-verde-800' : 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'}`;

  return (
    <section aria-labelledby="docentes-titulo" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <h2 id="docentes-titulo" className="text-lg font-semibold text-slate-900">Horários dos docentes</h2>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls="docentes-conteudo"
          onClick={() => setAberto((a) => !a)}
          className="inline-flex min-h-10 items-center rounded-md border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100"
        >
          {aberto ? 'Ocultar horários dos docentes' : 'Mostrar horários dos docentes'}
        </button>
        <p role="status" aria-live="polite" className={`text-sm ${comRecomendacao.length ? 'font-semibold text-amber-900' : 'text-slate-700'}`}>
          {comRecomendacao.length ? `${comRecomendacao.length} docente(s) com recomendação a considerar.` : 'Nenhuma recomendação de carga no momento.'}
        </p>
      </div>
      <p className="mt-1 text-xs text-slate-600">Dica: clique com o botão direito numa disciplina da grade para ver só o horário do docente, numa caixa que flutua.</p>
      <div id="docentes-conteudo" hidden={!aberto}>
      <p className="mt-2 max-w-4xl text-sm text-slate-700">
        A semana de cada docente em todas as turmas, com o que você está montando agora. <span className="font-semibold">E</span> esta turma, <span className="font-semibold">O</span> outra turma,{' '}
        <span className="font-semibold">×</span> indisponível ou fora do campus, <span className="font-semibold">N</span> aula à noite (vem da grade das turmas noturnas). Recomendações: não encadear manhã, tarde e noite
        no mesmo dia; não pegar a 1ª aula da manhã depois de aula à noite.
      </p>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <button type="button" aria-pressed={filtro === 'turma'} onClick={() => setFiltro('turma')} className={classeBotao(filtro === 'turma')}>Desta turma ({visao.filter((v) => v.daTurma).length})</button>
        <button type="button" aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')} className={classeBotao(filtro === 'todos')}>Todos ({visao.length})</button>
        <button type="button" aria-pressed={filtro === 'recomendacoes'} onClick={() => setFiltro('recomendacoes')} className={classeBotao(filtro === 'recomendacoes')}>
          Com recomendações ({comRecomendacao.length})
        </button>
        <div className="ml-auto">
          <label htmlFor="busca-docente" className="sr-only">Buscar docente</label>
          <input id="busca-docente" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} placeholder="Buscar docente" className="min-h-10 rounded-md border border-slate-400 px-3 text-sm" />
        </div>
      </div>
      {lista.length === 0 ? (
        <p className="mt-3 text-sm text-slate-700">Nenhum docente neste filtro.</p>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((v) => (
            <li key={v.id} className={`rounded-md border p-3 ${v.recomendacoes.length ? 'border-amber-400 bg-amber-50' : 'border-slate-200'}`}>
              <p className="font-semibold text-slate-900">{v.nome}</p>
              <p className="text-xs text-slate-600">
                {v.aulasNaSemana} aula(s) na semana{v.noites.length > 0 ? ` · noite: ${v.noites.map((n) => dias.find((d) => d.numero === n)?.curto).join(', ')}` : ''}
              </p>
              <Matriz v={v} blocos={blocos} dias={dias} />
              {v.recomendacoes.length > 0 && (
                <ul className="mt-2 space-y-1 text-xs font-semibold text-amber-900">
                  {v.recomendacoes.map((r) => (
                    <li key={`${r.tipo}-${r.dia}`}><span aria-hidden="true">◐ </span>Recomendação: {r.texto}</li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      </div>
    </section>
  );
}

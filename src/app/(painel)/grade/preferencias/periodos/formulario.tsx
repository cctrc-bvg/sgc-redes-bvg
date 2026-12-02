'use client';

import { useActionState } from 'react';
import { Alerta, BotaoPrimario, Campo } from '@/components/campo';
import { abrirPeriodoPreferencia, type EstadoJanela } from '../actions';

export function FormularioPeriodo(props: { anoPadrao: number; semestrePadrao: 1 | 2; docentes: { id: string; nome: string }[] }) {
  const [estado, acao, enviando] = useActionState<EstadoJanela | undefined, FormData>(abrirPeriodoPreferencia, undefined);
  const e = estado?.erros ?? {};
  const classeSelect =
    'mt-1 block min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700';
  return (
    <form action={acao} className="space-y-5" noValidate>
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="anoLetivo" rotulo="Preferência para o ano" type="number" defaultValue={props.anoPadrao} erros={e.anoLetivo} />
        <div>
          <label htmlFor="semestreLetivo" className="block text-sm font-semibold text-slate-800">Semestre</label>
          <select id="semestreLetivo" name="semestreLetivo" defaultValue={String(props.semestrePadrao)} className={classeSelect}>
            <option value="1">1º semestre</option>
            <option value="2">2º semestre</option>
          </select>
          {e.semestreLetivo && <p className="mt-1 text-sm text-if-vermelho-700">{e.semestreLetivo[0]}</p>}
        </div>
        <Campo id="inicio" rotulo="Aberto a partir de" type="date" erros={e.inicio} />
        <Campo id="fim" rotulo="Até" type="date" erros={e.fim} />
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-slate-800">Para quem</legend>
        <div className="mt-2 flex flex-wrap gap-4">
          <label className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-900">
            <input type="radio" name="escopo" value="todos" defaultChecked className="h-5 w-5 accent-if-verde-700" />
            Todos os docentes
          </label>
          <label className="inline-flex min-h-11 items-center gap-2 text-sm text-slate-900">
            <input type="radio" name="escopo" value="alguns" className="h-5 w-5 accent-if-verde-700" />
            Só alguns docentes (marque abaixo)
          </label>
        </div>
        <details className="mt-2 rounded-md border border-slate-300 bg-white">
          <summary className="min-h-11 cursor-pointer px-3 py-2 text-sm font-semibold text-slate-800">Escolher docentes ({props.docentes.length})</summary>
          <ul className="grid gap-1 px-3 pb-3 sm:grid-cols-2">
            {props.docentes.map((d) => (
              <li key={d.id}>
                <label className="flex min-h-11 items-center gap-2 text-sm text-slate-900">
                  <input type="checkbox" name="docente" value={d.id} className="h-5 w-5 accent-if-verde-700" />
                  {d.nome}
                </label>
              </li>
            ))}
          </ul>
        </details>
        {e.docentes && <p className="mt-1 text-sm text-if-vermelho-700">{e.docentes[0]}</p>}
      </fieldset>

      <label className="flex min-h-11 items-center gap-2 text-sm text-slate-900">
        <input type="checkbox" name="extraordinaria" className="h-5 w-5 accent-if-verde-700" />
        Abertura extraordinária (no meio do semestre, para adequação a novo calendário)
      </label>
      <Campo id="observacao" rotulo="Aviso aos docentes (opcional)" maxLength={300} erros={e.observacao} dica="Ex.: informe até 12/12; a decisão final é da chefia imediata e da Coordenação." />
      <div className="sm:max-w-xs">
        <BotaoPrimario carregando={enviando}>{enviando ? 'Abrindo…' : 'Abrir período'}</BotaoPrimario>
      </div>
    </form>
  );
}

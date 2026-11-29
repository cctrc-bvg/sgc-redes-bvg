'use client';

import { useActionState, useRef } from 'react';
import { Alerta, BotaoPrimario } from '@/components/campo';
import { salvarDisponibilidade, type EstadoDisponibilidade } from './actions';

export interface BlocoLinha {
  id: string;
  rotulo: string;
  horario: string;
}

export function FormularioDisponibilidade(props: {
  professorId: string;
  anoLetivo: number;
  semestreLetivo: number;
  dias: { numero: number; nome: string }[];
  blocos: BlocoLinha[];
  diasMarcados: number[];
  indisponiveis: string[]; // chaves "<dia>:<blocoId>"
  motivo: string;
  preferencia: { dias: number[]; texto: string; observacao: string | null } | null;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [estado, acao, enviando] = useActionState<EstadoDisponibilidade | undefined, FormData>(salvarDisponibilidade, undefined);
  const marcados = new Set(props.diasMarcados);
  const indisp = new Set(props.indisponiveis);
  return (
    <form ref={formRef} action={acao} className="space-y-6">
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      {estado?.aviso && <Alerta tipo="info">{estado.aviso}</Alerta>}
      <input type="hidden" name="professorId" value={props.professorId} />
      <input type="hidden" name="anoLetivo" value={props.anoLetivo} />
      <input type="hidden" name="semestreLetivo" value={props.semestreLetivo} />

      <fieldset className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <legend className="px-1 font-semibold text-slate-900">Dias no campus</legend>
        <p className="mb-3 text-sm text-slate-700">
          Marque os dias em que o professor está lotado no campus. Regra geral: pelo menos 3 dias; pode ser nos 5. Sem nenhum dia marcado, não há restrição.
        </p>
        {props.preferencia ? (
          <div className="mb-3 rounded-md border border-slate-300 bg-slate-50 p-3 text-sm text-slate-800">
            <p>
              <strong>Preferência informada pelo professor</strong> (só referência; a decisão é da chefia imediata e da Coordenação): {props.preferencia.texto}.
            </p>
            {props.preferencia.observacao && <p className="mt-1">Observação: {props.preferencia.observacao}</p>}
            <button
              type="button"
              className="mt-2 inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-3 font-semibold text-slate-800 hover:bg-slate-100"
              onClick={() => {
                formRef.current?.querySelectorAll<HTMLInputElement>('input[name=dia]').forEach((c) => {
                  c.checked = props.preferencia!.dias.includes(Number(c.value));
                });
              }}
            >
              Marcar os dias da preferência
            </button>
          </div>
        ) : (
          <p className="mb-3 text-sm text-slate-600">O professor ainda não informou preferência de dias para este semestre.</p>
        )}
        <div className="flex flex-wrap gap-3">
          {props.dias.map((d) => (
            <label key={d.numero} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-900">
              <input type="checkbox" name="dia" value={d.numero} defaultChecked={marcados.has(d.numero)} className="h-5 w-5 accent-if-verde-700" />
              {d.nome}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <legend className="px-1 font-semibold text-slate-900">Horários indisponíveis</legend>
        <p className="mb-3 text-sm text-slate-700">Marque os horários em que o professor não pode receber aula (por exemplo, por aulas em outro curso).</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
            <caption className="sr-only">Marque os horários indisponíveis do professor</caption>
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th scope="col" className="w-28 border-b border-slate-200 px-3 py-2 font-semibold">Horário</th>
                {props.dias.map((d) => (
                  <th key={d.numero} scope="col" className="border-b border-l border-slate-200 px-3 py-2 text-center font-semibold">{d.nome}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.blocos.map((b) => (
                <tr key={b.id} className="border-t border-slate-200">
                  <th scope="row" className="px-3 py-1 font-semibold text-slate-800">
                    {b.rotulo}
                    <span className="block text-xs font-normal text-slate-600">{b.horario}</span>
                  </th>
                  {props.dias.map((d) => {
                    const chave = `${d.numero}:${b.id}`;
                    return (
                      <td key={chave} className="border-l border-slate-200 text-center">
                        <label className="flex min-h-11 items-center justify-center">
                          <input type="checkbox" name={`indisp:${chave}`} defaultChecked={indisp.has(chave)} className="h-5 w-5 accent-if-vermelho-700" />
                          <span className="sr-only">{`${d.nome}, ${b.rotulo} (${b.horario}): indisponível`}</span>
                        </label>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 sm:max-w-md">
          <label htmlFor="motivo" className="block text-sm font-semibold text-slate-800">Motivo (opcional, vale para todos os marcados)</label>
          <input id="motivo" name="motivo" maxLength={120} defaultValue={props.motivo} placeholder="Ex.: aulas em outro curso" className="mt-1 block min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700" />
        </div>
      </fieldset>

      <div className="sm:max-w-xs">
        <BotaoPrimario carregando={enviando}>{enviando ? 'Salvando…' : 'Salvar disponibilidade'}</BotaoPrimario>
      </div>
    </form>
  );
}

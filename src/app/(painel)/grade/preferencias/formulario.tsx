'use client';

import { useActionState } from 'react';
import { Alerta, BotaoPrimario } from '@/components/campo';
import { salvarPreferencia, type EstadoPreferencia } from './actions';
import { AvisoAoSair } from '@/components/aviso-ao-sair';

export function FormularioPreferencia(props: { janelaId: string; dias: { numero: number; nome: string }[]; marcados: number[]; observacao: string }) {
  const [estado, acao, enviando] = useActionState<EstadoPreferencia | undefined, FormData>(salvarPreferencia, undefined);
  const marcados = new Set(props.marcados);
  return (
    <form action={acao} className="space-y-4">
<AvisoAoSair />
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      <input type="hidden" name="janelaId" value={props.janelaId} />
      <fieldset>
        <legend className="text-sm font-semibold text-slate-800">Dias em que prefiro estar no campus</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {props.dias.map((d) => (
            <label key={d.numero} className="inline-flex min-h-11 items-center gap-2 rounded-md border border-slate-300 px-3 text-sm font-medium text-slate-900">
              <input type="checkbox" name="dia" value={d.numero} defaultChecked={marcados.has(d.numero)} className="h-5 w-5 accent-if-verde-700" />
              {d.nome}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:max-w-lg">
        <label htmlFor={`obs-${props.janelaId}`} className="block text-sm font-semibold text-slate-800">
          Observação (opcional)
        </label>
        <textarea
          id={`obs-${props.janelaId}`}
          name="observacao"
          rows={2}
          maxLength={300}
          defaultValue={props.observacao}
          placeholder="Ex.: aulas em outro curso às terças e quintas"
          className="mt-1 block w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700"
        />
      </div>
      <div className="sm:max-w-xs">
        <BotaoPrimario carregando={enviando}>{enviando ? 'Salvando…' : 'Salvar preferência'}</BotaoPrimario>
      </div>
    </form>
  );
}

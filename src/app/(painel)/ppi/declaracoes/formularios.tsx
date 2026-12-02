'use client';

import { useActionState } from 'react';
import { Alerta, AreaTexto, BotaoPrimario, BotaoSecundario, Campo, Selecao } from '@/components/campo';
import { AvisoAoSair } from '@/components/aviso-ao-sair';
import { alterarDeclaracao, criarDeclaracao, type EstadoDeclaracao, type EstadoOperacao } from './actions';

type Opcao = { valor: string; rotulo: string };

export function FormularioDeclaracao({ turmas, categorias, aprovaNaHora }: { turmas: Opcao[]; categorias: Opcao[]; aprovaNaHora: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDeclaracao | undefined, FormData>(criarDeclaracao, undefined);
  const v = estado?.sucesso ? undefined : estado?.valores;
  const e = (c: string) => estado?.erros?.[c];
  return (
    <form action={acao} className="space-y-5" noValidate key={estado?.sucesso ? estado.mensagem : 'form'}>
      <AvisoAoSair />
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Selecao id="turmaNome" rotulo="Turma" opcoes={[{ valor: '', rotulo: 'Selecione…' }, ...turmas]} defaultValue={v?.turmaNome ?? ''} erros={e('turmaNome')} />
        <Selecao id="regraId" rotulo="Categoria do Manual 2022" opcoes={[{ valor: '', rotulo: 'Selecione…' }, ...categorias]} defaultValue={v?.regraId ?? ''} erros={e('regraId')} />
      </div>
      <Campo id="descricao" rotulo="Atividade" autoComplete="off" defaultValue={v?.descricao ?? ''} erros={e('descricao')} dica="Ex.: Visita técnica à operadora X, com a turma toda." />
      <div className="grid gap-5 sm:grid-cols-3">
        <Campo id="dataRealizacao" rotulo="Data" type="date" defaultValue={v?.dataRealizacao ?? ''} erros={e('dataRealizacao')} />
        <Campo id="quantidade" rotulo="Quantidade por estudante" inputMode="decimal" defaultValue={v?.quantidade ?? '1'} erros={e('quantidade')} dica="Na unidade da categoria." />
        <Campo id="referencia" rotulo="Processo ou ata (opcional)" autoComplete="off" defaultValue={v?.referencia ?? ''} erros={e('referencia')} dica="Só a referência; não anexe arquivos." />
      </div>
      <div className="sm:max-w-xs">
        <BotaoPrimario carregando={enviando}>{enviando ? 'Enviando…' : aprovaNaHora ? 'Cadastrar e aprovar' : 'Enviar para aprovação'}</BotaoPrimario>
      </div>
    </form>
  );
}

function useOperacao() {
  return useActionState<EstadoOperacao | undefined, FormData>(alterarDeclaracao, undefined);
}

export function BotaoAprovarDeclaracao({ id }: { id: string }) {
  const [estado, acao, enviando] = useOperacao();
  return (
    <form action={acao}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="operacao" value="aprovar" />
      <BotaoPrimario carregando={enviando}>{enviando ? 'Aprovando…' : 'Aprovar'}</BotaoPrimario>
      {estado?.mensagem && <span role="status" className={`mt-1 block text-sm ${estado.sucesso ? 'text-if-verde-800' : 'text-if-vermelho-700'}`}>{estado.mensagem}</span>}
    </form>
  );
}

export function FormularioAnularDeclaracao({ id }: { id: string }) {
  const [estado, acao, enviando] = useOperacao();
  return (
    <form action={acao} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="operacao" value="anular" />
      <Campo id={`motivo-${id}`} name="motivo" rotulo="Motivo da anulação" autoComplete="off" maxLength={300} />
      <BotaoSecundario type="submit" disabled={enviando}>{enviando ? 'Anulando…' : 'Anular declaração'}</BotaoSecundario>
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
    </form>
  );
}

export function FormularioExcluidos({ id, excluidos }: { id: string; excluidos: string }) {
  const [estado, acao, enviando] = useOperacao();
  return (
    <form action={acao} className="space-y-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="operacao" value="excluidos" />
      <AreaTexto id={`excluidos-${id}`} name="excluidos" rotulo="Matrículas de quem não participou" rows={2} defaultValue={excluidos} dica="Separe por espaço, vírgula ou linha. Estas pessoas não recebem a atividade." />
      <BotaoSecundario type="submit" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar exclusões'}</BotaoSecundario>
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
    </form>
  );
}

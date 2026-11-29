import type { Metadata } from 'next';
import { LinkExportar } from '@/components/barra-impressao';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { NOME_CANAL } from '@/lib/ausencias/mensagens';
import { NOME_MODO } from '@/lib/comunicacao/mensagem';
import { TrilhaComunicacao } from '../trilha';

export const metadata: Metadata = { title: 'Histórico de envios — SGC-Redes' };

const dataHora = (d: Date) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', dateStyle: 'short', timeStyle: 'short' }).format(d);

export default async function PaginaHistorico() {
  await exigirPermissao('comunicacao:enviar');
  const historico = await prisma.logComunicacao.findMany({ orderBy: { enviadoEm: 'desc' }, take: 50 });

  return (
    <>
      <TrilhaComunicacao atual="Histórico" />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-900">Histórico de envios</h1>
        <LinkExportar href="/exportar/comunicacao">Exportar histórico do ano</LinkExportar>
      </div>
      <p className="mt-1 text-slate-700">Os 50 envios mais recentes registrados no sistema. A planilha traz o ano inteiro.</p>
      {historico.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-slate-300 p-6 text-slate-700">Nenhuma mensagem enviada ainda.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {historico.map((h) => (
            <li key={h.id} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <p className="font-semibold text-slate-900">
                {h.canal ? NOME_CANAL[h.canal] : (h.destino ?? 'Mensagem individual')} · {dataHora(h.enviadoEm)} · {NOME_MODO[h.modoEnvio] ?? h.modoEnvio} ·{' '}
                {h.sucesso ? (
                  <span className="text-if-verde-800">
                    <span aria-hidden="true">✔ </span>enviado
                  </span>
                ) : (
                  <span className="text-if-vermelho-700">
                    <span aria-hidden="true">✖ </span>falhou
                  </span>
                )}
              </p>
              {h.assunto && <p className="mt-1 text-sm text-slate-700">Assunto: {h.assunto}</p>}
              <details className="mt-2">
                <summary className="cursor-pointer text-sm text-if-verde-700 underline underline-offset-2">Ver mensagem</summary>
                <pre className="mt-2 whitespace-pre-wrap rounded-md bg-slate-50 p-3 font-sans text-sm text-slate-800">{h.mensagem}</pre>
              </details>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

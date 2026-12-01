import type { Metadata } from 'next';
import Link from 'next/link';
import { BarraDeAcoes } from '@/components/barra-de-acoes';
import { CalendarClock, FileText, History, Mail, PenLine, type LucideIcon } from 'lucide-react';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { NOME_CANAL } from '@/lib/ausencias/mensagens';
import { configuracaoEvolution } from '@/lib/comunicacao/evolution';
import { NOME_MODO } from '@/lib/comunicacao/mensagem';

export const metadata: Metadata = { title: 'Comunicação — SGC-Redes' };

const dataHora = (d: Date) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', dateStyle: 'short', timeStyle: 'short' }).format(d);

function Cartao({ href, Icone, titulo, texto, destaque, principal }: { href: string; Icone: LucideIcon; titulo: string; texto: string; destaque?: React.ReactNode; principal?: boolean }) {
  return (
    <li className={principal ? 'sm:col-span-2 lg:col-span-1' : undefined}>
      <Link
        href={href}
        className={`group flex h-full min-h-32 flex-col rounded-lg border p-5 shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 ${
          principal ? 'border-if-verde-700 bg-if-verde-700 text-white hover:bg-if-verde-800' : 'border-slate-200 bg-white text-slate-900 hover:border-if-verde-700 hover:bg-if-verde-50'
        }`}
      >
        <span className="flex items-center gap-3">
          <Icone aria-hidden="true" focusable="false" className="size-7 shrink-0" strokeWidth={1.75} />
          <span className="text-lg font-semibold">{titulo}</span>
        </span>
        <span className={`mt-2 flex-1 text-sm ${principal ? 'text-white' : 'text-slate-700'}`}>{texto}</span>
        {destaque && <span className={`mt-3 text-sm font-semibold ${principal ? 'text-white' : 'text-if-verde-800'}`}>{destaque}</span>}
      </Link>
    </li>
  );
}

export default async function PaginaComunicacao() {
  const { usuario } = await exigirPermissao('comunicacao:enviar');
  const [canais, recentes, totalEnvios, falhas] = await Promise.all([
    prisma.configuracaoCanal.findMany({ select: { email: true, ativo: true } }),
    prisma.logComunicacao.findMany({ orderBy: { enviadoEm: 'desc' }, take: 5 }),
    prisma.logComunicacao.count(),
    prisma.logComunicacao.count({ where: { sucesso: false } }),
  ]);
  const automatico = configuracaoEvolution() !== null;
  const mostrarWhatsapp = usuario.usaWhatsapp;
  const semEmail = canais.filter((c) => !c.email).length;

  return (
    <>
      <h1 className="text-2xl font-bold text-slate-900">Comunicação</h1>
      <p className="mt-1 text-slate-700">
        O sistema escreve as mensagens e você envia pelo <strong>e-mail institucional</strong>
        {mostrarWhatsapp ? ' ou pelo WhatsApp' : ''}, registrando o envio depois. As mensagens de cada ausência ficam na página da ausência.
      </p>
      <p className="mt-2 text-sm text-slate-700">
        {!mostrarWhatsapp ? (
          <>
            <span aria-hidden="true">ℹ </span>Você escolheu não usar o WhatsApp no sistema (Minha conta → Contato): aparecem só e-mail e copiar o texto.
          </>
        ) : automatico ? (
          <>
            <span aria-hidden="true">✔ </span>Envio automático pelo WhatsApp <strong>ligado</strong> para canais com destino cadastrado.
          </>
        ) : (
          <>
            <span aria-hidden="true">ℹ </span>Modo <strong>semiautomático</strong>: abra o texto no e-mail ou no WhatsApp Web (ou copie e cole) e registre o envio.
          </>
        )}
      </p>

      <BarraDeAcoes rotulo="Ações de comunicação" ajuda="comunicacao" grupos={[]} />

      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Cartao principal href="/comunicacao/nova" Icone={PenLine} titulo="Nova mensagem" texto="Escolha o texto-padrão, os destinatários e gere as mensagens prontas para enviar." />
        <Cartao href="/comunicacao/periodicas" Icone={CalendarClock} titulo="Resumo semanal" texto="Aulas da semana, mudanças e prazos: uma mensagem por docente, toda sexta-feira." />
        <Cartao
          href="/comunicacao/historico"
          Icone={History}
          titulo="Histórico de envios"
          texto="Confira o que já foi enviado, quando e por qual canal."
          destaque={
            totalEnvios === 0 ? 'Nenhum envio registrado' : (
              <>
                {totalEnvios} registrado(s){falhas > 0 && <span> · <span aria-hidden="true">✖ </span>{falhas} falha(s)</span>}
              </>
            )
          }
        />
        <Cartao href="/comunicacao/modelos" Icone={FileText} titulo="Textos-padrão" texto="Crie e edite os textos usados nas mensagens, com campos que o sistema preenche." />
        <Cartao
          href="/comunicacao/contatos"
          Icone={Mail}
          titulo="Contatos e e-mails"
          texto="E-mail e saudação de cada grupo e setor (CAE, CTP, Gestão e outros)."
          destaque={semEmail > 0 ? <><span aria-hidden="true">⚠ </span>{semEmail} sem e-mail cadastrado</> : <><span aria-hidden="true">✔ </span>Todos com e-mail</>}
        />
      </ul>

      <section aria-labelledby="recentes" className="mt-8">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="recentes" className="text-lg font-semibold text-slate-900">Últimos envios</h2>
          {recentes.length > 0 && (
            <Link href="/comunicacao/historico" className="text-sm text-if-verde-700 underline underline-offset-2">Ver todo o histórico</Link>
          )}
        </div>
        {recentes.length === 0 ? (
          <p className="mt-2 text-slate-700">Nenhuma mensagem enviada ainda. Comece por &quot;Nova mensagem&quot;.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
            {recentes.map((h) => (
              <li key={h.id} className="px-4 py-3 text-sm">
                <span className="font-semibold text-slate-900">{h.canal ? NOME_CANAL[h.canal] : (h.destino ?? 'Mensagem individual')}</span>
                <span className="text-slate-700"> · {dataHora(h.enviadoEm)} · {NOME_MODO[h.modoEnvio] ?? h.modoEnvio} · </span>
                {h.sucesso ? <span className="text-if-verde-800"><span aria-hidden="true">✔ </span>enviado</span> : <span className="text-if-vermelho-700"><span aria-hidden="true">✖ </span>falhou</span>}
                {h.assunto && <span className="block text-slate-700">{h.assunto}</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

import type { Metadata } from 'next';
import { BarraImpressao } from '@/components/barra-impressao';
import { exigirPermissao } from '@/lib/auth/dal';
import { formatarData } from '@/lib/ausencias/regras';
import { DIAS_LETIVOS_ANO, DIAS_POR_ETAPA, MESES, NOME_TIPO_EVENTO, nomeEtapa, situacaoDasAulas } from '@/lib/calendario/regras';
import { carregarAno } from '@/lib/calendario/servidor';
import { recorteDeImpressao } from '@/lib/calendario/impressao';
import { NOME_DIA_EXTENSO } from '@/lib/grade/regras';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';
import { montarDias } from '../dias';
import { MesCompacto, TabelaLegenda } from '../mes';
import { ResumoDiasLetivos } from '@/components/resumo-dias-letivos';
import { resumoDosDiasLetivos } from '@/lib/calendario/editor';
import { instantaneoAtual } from '@/lib/calendario/revisoes';

export const metadata: Metadata = { title: 'Calendário acadêmico (impressão) — SGC-Redes' };

const periodo = (i: { inicio: string; fim: string } | null) => (i ? `${formatarData(i.inicio)} a ${formatarData(i.fim)}` : '—');

/**
 * Calendário para imprimir ou salvar em PDF: os meses e a legenda primeiro; depois resumo, eventos e sábados letivos.
 * Sem filtro imprime o ano; com `de`/`ate` (meses), `etapa` (1–4) ou `sem` (1–2), só aquele recorte.
 */
export default async function PaginaImprimirCalendario({
  searchParams,
}: {
  searchParams: Promise<{ ano?: string; de?: string; ate?: string; etapa?: string; sem?: string }>;
}) {
  await exigirPermissao('calendario:ver');
  const sp = await searchParams;
  const ano = lerAnoLetivo(sp.ano) ?? anoLetivoAtual();
  const cal = await carregarAno(ano);
  const dias = montarDias(cal);
  const recorte = recorteDeImpressao(sp, ano, cal.etapas, cal.semestres);
  const parcial = recorte.titulo !== null;
  const meses = MESES.map((_, i) => i + 1).filter((m) => m >= recorte.de && m <= recorte.ate);
  const mesKey = (m: number) => `${ano}-${String(m).padStart(2, '0')}`;
  const letivosNoRecorte = meses.reduce((t, m) => t + (cal.porMes.get(mesKey(m)) ?? 0), 0);
  // Etapas que tocam o recorte e eventos/sábados dentro dele.
  const etapasNoRecorte = cal.etapas.map((e, i) => ({ e, i })).filter(({ e }) => e && e.inicio <= recorte.fim && e.fim >= recorte.inicio);
  const eventosNoRecorte = cal.eventos.filter((e) => e.inicio <= recorte.fim && e.fim >= recorte.inicio);
  const sabadosNoRecorte = cal.sabados.filter((x) => x.data >= recorte.inicio && x.data <= recorte.fim);
  const colunas = meses.length === 1 ? 'grid-cols-1' : meses.length <= 4 ? 'grid-cols-2' : 'grid-cols-3 print:grid-cols-4';
  return (
    <div className="bg-white p-4 text-sm text-slate-900 print:p-0">
      <BarraImpressao voltar={`/calendario?ano=${ano}`} rotulo="Voltar ao calendário" paisagem />
      <header className="text-center">
        <p className="font-semibold">INSTITUTO FEDERAL DO CEARÁ — CAMPUS BOA VIAGEM</p>
        <p>Curso Técnico Integrado em Redes de Computadores</p>
        <h1 className="mt-2 text-lg font-bold">
          CALENDÁRIO ACADÊMICO {ano}
          {recorte.titulo && <span className="uppercase"> — {recorte.titulo}</span>}
        </h1>
      </header>

      <div className={`mt-4 grid gap-2 ${colunas}`}>
        {meses.map((m) => (
          <MesCompacto key={m} ano={ano} mes={m} dias={dias} letivos={cal.porMes.get(mesKey(m)) ?? 0} />
        ))}
      </div>


      <section aria-label="Legenda" className="mt-4 break-inside-avoid">
        <TabelaLegenda />
      </section>

      {!parcial && <div className="break-before-page" />}
      <table className="mt-4 w-full border-collapse text-xs break-inside-avoid">
        <caption className="mb-1 text-left font-semibold">Dias letivos</caption>
        <thead>
          <tr>
            {['Período', 'Datas', 'Dias letivos', 'Meta'].map((t) => (
              <th key={t} scope="col" className="border border-slate-400 px-2 py-1 text-left">
                {t}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {etapasNoRecorte.map(({ e, i }) => (
            <tr key={i}>
              <th scope="row" className="border border-slate-400 px-2 py-1 text-left">Etapa {nomeEtapa(i + 1)}</th>
              <td className="border border-slate-400 px-2 py-1">{periodo(e)}</td>
              <td className="border border-slate-400 px-2 py-1">{cal.porEtapa[i] ?? '—'}</td>
              <td className="border border-slate-400 px-2 py-1">{DIAS_POR_ETAPA}</td>
            </tr>
          ))}
          {parcial ? (
            <tr className="font-semibold">
              <th scope="row" className="border border-slate-400 px-2 py-1 text-left">Período impresso</th>
              <td className="border border-slate-400 px-2 py-1">{`${formatarData(recorte.inicio)} a ${formatarData(recorte.fim)}`}</td>
              <td className="border border-slate-400 px-2 py-1">{letivosNoRecorte}</td>
              <td className="border border-slate-400 px-2 py-1">—</td>
            </tr>
          ) : (
            <tr className="font-semibold">
              <th scope="row" className="border border-slate-400 px-2 py-1 text-left">Ano letivo</th>
              <td className="border border-slate-400 px-2 py-1">{periodo(cal.intervalo)}</td>
              <td className="border border-slate-400 px-2 py-1">{cal.contagem.letivos.length}</td>
              <td className="border border-slate-400 px-2 py-1">{DIAS_LETIVOS_ANO}</td>
            </tr>
          )}
        </tbody>
      </table>
      <p className="mt-1 text-xs">
        Por mês:{' '}
        {meses.map((m) => `${MESES[m - 1].slice(0, 3)} ${cal.porMes.get(mesKey(m)) ?? 0}`).join(' · ')}
      </p>


      {!parcial && (
        <section aria-label="Dias letivos por dia da semana" className="mt-4 break-inside-avoid">
          <ResumoDiasLetivos grupos={resumoDosDiasLetivos(await instantaneoAtual(ano), ano)} />
        </section>
      )}

      <section className="mt-4">
        <h2 className="font-semibold">Eventos e sábados letivos</h2>
        <table className="mt-1 w-full border-collapse text-xs">
          <thead>
            <tr>
              {['Data', 'Evento', 'Aulas'].map((t) => (
                <th key={t} scope="col" className="border border-slate-400 px-2 py-1 text-left">
                  {t}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[
              ...eventosNoRecorte.map((e) => ({
                inicio: e.inicio,
                data: e.inicio === e.fim ? formatarData(e.inicio) : `${formatarData(e.inicio)} a ${formatarData(e.fim)}`,
                evento: `${NOME_TIPO_EVENTO[e.tipo]}${e.descricao ? `: ${e.descricao}` : ''}${e.motivo ? ` (${e.motivo})` : ''}`,
                aulas: situacaoDasAulas(e),
              })),
              ...sabadosNoRecorte.map((s) => ({
                inicio: s.data,
                data: formatarData(s.data),
                evento: `Sábado letivo (grade de ${NOME_DIA_EXTENSO[s.diaSemanaReferente]})${s.observacao ? ` — ${s.observacao}` : ''}`,
                aulas: 'Letivo',
              })),
            ]
              .sort((a, b) => a.inicio.localeCompare(b.inicio))
              .map((l, i) => (
                <tr key={i}>
                  <td className="border border-slate-400 px-2 py-1 whitespace-nowrap">{l.data}</td>
                  <td className="border border-slate-400 px-2 py-1">{l.evento}</td>
                  <td className="border border-slate-400 px-2 py-1">{l.aulas}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

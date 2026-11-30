import type { Metadata } from 'next';
import Link from 'next/link';
import { Alerta } from '@/components/campo';
import { exigirPermissao } from '@/lib/auth/dal';
import { temPermissao } from '@/lib/auth/rbac';
import { formatarData } from '@/lib/ausencias/regras';
import { DIAS_LETIVOS_ANO, DIAS_POR_ETAPA, compararAnos, MESES, NOME_TIPO_EVENTO, datasEntre, diaDaSemanaISO, nomeEtapa, inicioSugeridoAvaliacoes, situacaoDasAulas } from '@/lib/calendario/regras';
import { carregarAno } from '@/lib/calendario/servidor';
import { NOME_DIA_EXTENSO } from '@/lib/grade/regras';
import { anoLetivoAtual, lerAnoLetivo } from '@/lib/ofertas/regras';
import { ResumoDiasLetivos } from '@/components/resumo-dias-letivos';
import { resumoDosDiasLetivos } from '@/lib/calendario/editor';
import { instantaneoAtual } from '@/lib/calendario/revisoes';
import { BarraAcoesCalendario } from './barra-acoes';
import { montarDias } from './dias';
import { Legenda, MesCompacto, MesDetalhado } from './mes';

export const metadata: Metadata = { title: 'Calendário acadêmico — SGC-Redes' };

const AVISOS: Record<string, string> = {
  criado: 'Evento cadastrado.',
  removido: 'Evento removido.',
  etapas: 'Etapas e semestres salvos.',
};

const saldo = (valor: number, meta: number) => {
  const d = valor - meta;
  return d === 0 ? (
    <span className="text-if-verde-800">✔ na meta</span>
  ) : d > 0 ? (
    <span className="text-if-verde-800">+{d}</span>
  ) : (
    <span className="font-semibold text-if-vermelho-700">
      <span aria-hidden="true">⚠ </span>faltam {-d}
    </span>
  );
};

const periodo = (i: { inicio: string; fim: string } | null) => (i ? `${formatarData(i.inicio)} a ${formatarData(i.fim)}` : 'não cadastrado');

export default async function PaginaCalendario({ searchParams }: { searchParams: Promise<{ ano?: string; mes?: string; aviso?: string }> }) {
  const { usuario } = await exigirPermissao('calendario:ver');
  const podeEditar = temPermissao(usuario, 'calendario:gerenciar');
  const sp = await searchParams;
  const ano = lerAnoLetivo(sp.ano) ?? anoLetivoAtual();
  const mes = /^(?:[1-9]|1[0-2])$/.test(sp.mes ?? '') ? Number(sp.mes) : null;
  const [cal, calAnterior] = await Promise.all([carregarAno(ano), carregarAno(ano - 1)]);

  const dias = montarDias(cal);

  const totalLetivos = cal.contagem.letivos.length;
  const perdidos = cal.contagem.perdidosImprevistos.length;
  const contarTipo = (mesN: number, tipos: string[]) =>
    cal.eventos.filter((e) => tipos.includes(e.tipo)).reduce((n, e) => n + [...datasEntre(e.inicio, e.fim)].filter((d) => Number(d.slice(5, 7)) === mesN && d.startsWith(`${ano}`) && diaDaSemanaISO(d) % 6 !== 0).length, 0);

  const listaEventos = mes
    ? cal.eventos.filter((e) => e.inicio <= `${ano}-${String(mes).padStart(2, '0')}-31` && e.fim >= `${ano}-${String(mes).padStart(2, '0')}-01`)
    : cal.eventos;
  // NR11: comparação com o ano anterior, só quando os dois anos têm calendário montado.
  const resumoDoAno = (c: typeof cal) => ({ ano: c.ano, total: c.contagem.letivos.length, porEtapa: c.porEtapa, porMes: c.porMes, sabados: c.contagem.sabados.length });
  const diferenca = cal.intervalo && calAnterior.intervalo ? compararAnos(resumoDoAno(cal), resumoDoAno(calAnterior)) : null;
  const sinal = (n: number) => (n > 0 ? `+${n}` : String(n));
  const resumoSemana = resumoDosDiasLetivos(await instantaneoAtual(ano), ano);

  return (
    <div className="relative lg:left-1/2 lg:w-[min(96vw,110rem)] lg:-translate-x-1/2">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Calendário acadêmico {ano}</h1>
          <p className="mt-1 text-slate-700">
            Dias letivos por mês, etapa e ano (meta de {DIAS_LETIVOS_ANO} no ano e {DIAS_POR_ETAPA} por etapa), sábados letivos, feriados e eventos.
          </p>
        </div>
        <nav aria-label="Ano" className="flex items-center gap-3 text-sm">
          <Link href={`/calendario?ano=${ano - 1}${mes ? `&mes=${mes}` : ''}`} className="text-if-verde-700 underline underline-offset-2">
            ← {ano - 1}
          </Link>
          <Link href={`/calendario?ano=${ano + 1}${mes ? `&mes=${mes}` : ''}`} className="text-if-verde-700 underline underline-offset-2">
            {ano + 1} →
          </Link>
        </nav>
      </div>

      {sp.aviso && AVISOS[sp.aviso] && (
        <div className="mt-4">
          <Alerta tipo="sucesso">{AVISOS[sp.aviso]}</Alerta>
        </div>
      )}

      <BarraAcoesCalendario ano={ano} mes={mes} podeEditar={podeEditar} />

      {podeEditar && cal.intervalo && !cal.eventos.some((e) => e.tipo === 'AVALIACOES_FINAIS') && inicioSugeridoAvaliacoes(cal.contagem.letivos) && (
        <div className="mt-4">
          <Alerta tipo="info">
            As avaliações finais ainda não foram cadastradas. Elas costumam começar depois do último dia letivo ({formatarData(cal.contagem.letivos[cal.contagem.letivos.length - 1])}):{' '}
            <Link
              href={`/calendario/eventos/novo?tipo=AVALIACOES_FINAIS&inicio=${inicioSugeridoAvaliacoes(cal.contagem.letivos)}`}
              className="font-semibold underline underline-offset-2"
            >
              cadastrar a partir de {formatarData(inicioSugeridoAvaliacoes(cal.contagem.letivos)!)}
            </Link>
            . Podem incluir sábados; os prazos entre as avaliações são combinados com os docentes.
          </Alerta>
        </div>
      )}
      {cal.avisos.map((a) => (
        <div key={a} className="mt-4">
          <Alerta tipo="erro">{a}</Alerta>
        </div>
      ))}

      {!cal.intervalo && (
        <div className="mt-4">
          <Alerta tipo="info">
            Cadastre as etapas (N1 a N4) ou os semestres de {ano} para o sistema contar os dias letivos.{podeEditar ? ' Use "Etapas e semestres".' : ''}
          </Alerta>
        </div>
      )}





      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
        <section aria-labelledby="visao">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="visao" className="text-lg font-semibold capitalize text-slate-900">
              {mes ? `${MESES[mes - 1]} de ${ano}` : `Visão do ano ${ano}`}
            </h2>
            <nav aria-label="Visão" className="flex flex-wrap items-center gap-3 text-sm">
              {mes ? (
                <>
                  {mes > 1 && (
                    <Link href={`/calendario?ano=${ano}&mes=${mes - 1}`} className="text-if-verde-700 underline underline-offset-2">
                      ← {MESES[mes - 2]}
                    </Link>
                  )}
                  {mes < 12 && (
                    <Link href={`/calendario?ano=${ano}&mes=${mes + 1}`} className="text-if-verde-700 underline underline-offset-2">
                      {MESES[mes]} →
                    </Link>
                  )}
                  <Link href={`/calendario?ano=${ano}`} className="text-if-verde-700 underline underline-offset-2">
                    Ver o ano
                  </Link>
                </>
              ) : (
                <span className="text-slate-700">Clique num mês para ver os eventos de cada dia.</span>
              )}
            </nav>
          </div>
          <nav aria-label="Escolher o mês" className="mt-3 flex flex-wrap gap-1 text-sm">
            <Link href={`/calendario?ano=${ano}`} aria-current={mes ? undefined : 'page'} className={`rounded-md border px-3 py-1.5 font-semibold ${mes ? 'border-slate-300 bg-white text-if-verde-700' : 'border-if-verde-700 bg-if-verde-700 text-white'}`}>Ano</Link>
            {MESES.map((nome, i) => (
              <Link key={nome} href={`/calendario?ano=${ano}&mes=${i + 1}`} aria-current={mes === i + 1 ? 'page' : undefined} className={`rounded-md border px-3 py-1.5 font-semibold capitalize ${mes === i + 1 ? 'border-if-verde-700 bg-if-verde-700 text-white' : 'border-slate-300 bg-white text-if-verde-700'}`}>{nome.slice(0, 3)}</Link>
            ))}
          </nav>
          <div className="mt-3">
            <Legenda />
          </div>
          <div className="mt-4">
            {mes ? (
              <MesDetalhado ano={ano} mes={mes} dias={dias} podeEditar={podeEditar} />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {MESES.map((_, i) => (
                  <MesCompacto key={i} ano={ano} mes={i + 1} dias={dias} letivos={cal.porMes.get(`${ano}-${String(i + 1).padStart(2, '0')}`) ?? 0} />
                ))}
              </div>
            )}
          </div>
        </section>
          {!mes && (
      <section aria-labelledby="eventos" className="mt-6">
        <h2 id="eventos" className="text-lg font-semibold text-slate-900">
          Eventos {mes ? `de ${MESES[mes - 1]}` : `de ${ano}`}
        </h2>
        {(() => {
          const lista = listaEventos;
          return lista.length === 0 ? (
            <p className="mt-2 text-slate-700">Nenhum evento cadastrado.</p>
          ) : (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-300 text-left text-slate-700">
                    <th scope="col" className="px-3 py-2">Período</th>
                    <th scope="col" className="px-3 py-2">Tipo</th>
                    <th scope="col" className="px-3 py-2">Descrição</th>
                    <th scope="col" className="px-3 py-2">Aulas</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((e) => (
                    <tr key={e.id} className="border-b border-slate-100">
                      <td className="px-3 py-2 whitespace-nowrap">{e.inicio === e.fim ? formatarData(e.inicio) : `${formatarData(e.inicio)} a ${formatarData(e.fim)}`}</td>
                      <td className="px-3 py-2">
                        {podeEditar ? (
                          <Link href={`/calendario/eventos/${e.id}`} className="text-if-verde-700 underline underline-offset-2">
                            {NOME_TIPO_EVENTO[e.tipo]}
                          </Link>
                        ) : (
                          NOME_TIPO_EVENTO[e.tipo]
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {e.descricao ?? '—'}
                        {e.motivo ? ` (${e.motivo})` : ''}
                      </td>
                      <td className="px-3 py-2">
                        {situacaoDasAulas(e)}
                        {e.imprevisto ? ' · imprevisto (repor)' : ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        })()}
      </section>
          )}
        </div>

        <aside aria-label="Resumos" className="space-y-4 lg:sticky lg:top-2 lg:max-h-[calc(100vh-1rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          {mes && (
          <section aria-labelledby="datas-mes" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <h2 id="datas-mes" className="text-base font-bold capitalize text-slate-900">Datas especiais de {MESES[(mes ?? 1) - 1]}</h2>
            {listaEventos.length === 0 ? (
              <p className="mt-1 text-sm text-slate-700">Nenhuma data especial neste mês.</p>
            ) : (
              <table className="mt-2 w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-300 text-left text-slate-700">
                    <th scope="col" className="py-1 pr-2">Dia</th>
                    <th scope="col" className="py-1 pr-2">Data especial</th>
                    <th scope="col" className="py-1">Aulas</th>
                  </tr>
                </thead>
                <tbody>
                  {listaEventos.map((e) => (
                    <tr key={e.id} className="border-b border-slate-100 align-top">
                      <td className="whitespace-nowrap py-1 pr-2 font-semibold">{e.inicio === e.fim ? formatarData(e.inicio).slice(0, 5) : `${formatarData(e.inicio).slice(0, 5)} a ${formatarData(e.fim).slice(0, 5)}`}</td>
                      <td className="py-1 pr-2">
                        {podeEditar ? <Link href={`/calendario/eventos/${e.id}`} className="text-if-verde-700 underline underline-offset-2">{NOME_TIPO_EVENTO[e.tipo]}</Link> : NOME_TIPO_EVENTO[e.tipo]}
                        {e.descricao ? <span className="block text-slate-700">{e.descricao}{e.motivo ? ` (${e.motivo})` : ''}</span> : null}
                      </td>
                      <td className="py-1">{situacaoDasAulas(e)}{e.imprevisto ? ' · repor' : ''}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
          )}
        <section aria-labelledby="resumo" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <h2 id="resumo" className="text-base font-bold text-slate-900">Resumo de dias letivos</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <caption className="sr-only">Dias letivos por etapa, semestre e ano</caption>
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-700">
                  <th scope="col" className="py-1 pr-2">Período</th>
                  <th scope="col" className="py-1 pr-2">Datas</th>
                  <th scope="col" className="py-1 pr-2 text-right">Letivos</th>
                  
                  <th scope="col" className="py-1 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody>
                {cal.etapas.map((e, i) => (
                  <tr key={i} className="border-b border-slate-100">
                    <th scope="row" className="py-1 pr-2 text-left font-semibold">Etapa {nomeEtapa(i + 1)}</th>
                    <td className="py-1 pr-2">{e ? `${formatarData(e.inicio).slice(0, 5)} a ${formatarData(e.fim).slice(0, 5)}` : '—'}</td>
                    <td className="py-1 pr-2 text-right">{cal.porEtapa[i] ?? '—'}</td>
                                        <td className="py-1 text-right">{cal.porEtapa[i] === null ? '—' : saldo(cal.porEtapa[i]!, DIAS_POR_ETAPA)}</td>
                  </tr>
                ))}
                {cal.semestres.map((s, i) => (
                  <tr key={`s${i}`} className="border-b border-slate-100">
                    <th scope="row" className="py-1 pr-2 text-left font-semibold">{i + 1}º semestre</th>
                    <td className="py-1 pr-2">{s ? `${formatarData(s.inicio).slice(0, 5)} a ${formatarData(s.fim).slice(0, 5)}` : '—'}</td>
                    <td className="py-1 pr-2 text-right">{cal.porSemestre[i] ?? '—'}</td>
                                        <td className="py-1 text-right">{cal.porSemestre[i] === null ? '—' : saldo(cal.porSemestre[i]!, DIAS_LETIVOS_ANO / 2)}</td>
                  </tr>
                ))}
                <tr className="font-semibold">
                  <th scope="row" className="py-1 pr-2 text-left">Ano letivo</th>
                  <td className="py-1 pr-2">{cal.intervalo ? `${formatarData(cal.intervalo.inicio).slice(0, 5)} a ${formatarData(cal.intervalo.fim).slice(0, 5)}` : '—'}</td>
                  <td className="py-1 pr-2 text-right">{totalLetivos}</td>
                                    <td className="py-1 text-right">{cal.intervalo ? saldo(totalLetivos, DIAS_LETIVOS_ANO) : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm text-slate-700">
            {cal.contagem.sabados.length} sábado(s) letivo(s) contado(s).
            {perdidos > 0 && (
              <strong className="text-if-vermelho-700">
                {' '}
                {perdidos} dia(s) letivo(s) perdido(s) por alterações imprevistas ({cal.contagem.perdidosImprevistos.map(formatarData).join(', ')}): programe a reposição
                (ex.: sábados letivos).
              </strong>
            )}
          </p>
        </section>

          {diferenca && (
            <section aria-labelledby="comparacao" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
              <h2 id="comparacao" className="text-base font-bold text-slate-900">Comparação com {diferenca.anoAnterior}</h2>
              <p className={`mt-1 text-sm ${diferenca.total < 0 ? 'font-semibold text-amber-900' : 'text-slate-800'}`}>{diferenca.frase}</p>
              <ul className="mt-2 space-y-1 text-sm text-slate-700">
                {diferenca.porEtapa.map((d, i) => (d !== null && d !== 0 ? <li key={i}>{nomeEtapa(i + 1)}: {sinal(d)} dia(s) letivo(s)</li> : null))}
                {diferenca.sabados !== 0 && <li>Sábados letivos: {sinal(diferenca.sabados)}</li>}
                {diferenca.meses.map((m) => (
                  <li key={m.mes} className="capitalize">{MESES[m.mes - 1]}: {sinal(m.diferenca)}</li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="semana" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
            <h2 id="semana" className="text-base font-bold text-slate-900">Dias letivos por dia da semana</h2>
            <div className="mt-2">
              <ResumoDiasLetivos grupos={resumoSemana} colunas={1} />
            </div>
          </section>
        <section aria-labelledby="por-mes" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <h2 id="por-mes" className="text-base font-bold text-slate-900">Dias letivos por mês</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-300 text-left text-slate-700">
                  <th scope="col" className="py-1 pr-2">Mês</th>
                  <th scope="col" className="py-1 pr-2 text-right">Dias letivos</th>
                  <th scope="col" className="py-1 pr-2 text-right">Sábados letivos</th>
                  <th scope="col" className="py-1 pr-2 text-right">Feriados e pontos facultativos</th>
                  <th scope="col" className="py-1 text-right">Suspensões</th>
                </tr>
              </thead>
              <tbody>
                {MESES.map((nome, i) => {
                  const chave = `${ano}-${String(i + 1).padStart(2, '0')}`;
                  return (
                    <tr key={nome} className="border-b border-slate-100">
                      <th scope="row" className="py-1 pr-2 text-left font-normal capitalize">
                        <Link href={`/calendario?ano=${ano}&mes=${i + 1}`} className="text-if-verde-700 underline underline-offset-2">
                          {nome}
                        </Link>
                      </th>
                      <td className="py-1 pr-2 text-right font-semibold">{cal.porMes.get(chave) ?? 0}</td>
                      <td className="py-1 pr-2 text-right">{cal.contagem.sabados.filter((d) => d.startsWith(chave)).length}</td>
                      <td className="py-1 pr-2 text-right">{contarTipo(i + 1, ['FERIADO', 'PONTO_FACULTATIVO'])}</td>
                      <td className="py-1 text-right">{contarTipo(i + 1, ['SUSPENSAO_AULAS'])}</td>
                    </tr>
                  );
                })}
                <tr className="font-semibold">
                  <th scope="row" className="py-1 pr-2 text-left">Total</th>
                  <td className="py-1 pr-2 text-right">{totalLetivos}</td>
                  <td className="py-1 pr-2 text-right">{cal.contagem.sabados.length}</td>
                  <td className="py-1 pr-2 text-right">{MESES.reduce((n, _, i) => n + contarTipo(i + 1, ['FERIADO', 'PONTO_FACULTATIVO']), 0)}</td>
                  <td className="py-1 text-right">{MESES.reduce((n, _, i) => n + contarTipo(i + 1, ['SUSPENSAO_AULAS']), 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
        </aside>
      </div>
    </div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarCheck, UserX } from 'lucide-react';
import { LinkImpressao } from '@/components/barra-impressao';
import { classeAcao } from '@/components/barra-de-acoes';
import { QuadroGrade, SeletorPeriodo, type ConteudoCelula } from '@/components/quadro-grade';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados, celulasDoProfessor } from '@/lib/grade/consultas';
import { anosDoSeletor, chaveCelula, periodoDaUrl } from '@/lib/grade/regras';
import { dataDoBanco, dataParaBanco, descreverBloco, formatarData, hojeEmFortaleza, NOME_STATUS, somarDias } from '@/lib/ausencias/regras';
import { prisma } from '@/lib/db';
import { CancelarAusenciaInformada, RespostaConvite } from './convites';
import { Alerta } from '@/components/campo';
import { acumulaDocencia, ehDocente, temPermissao } from '@/lib/auth/rbac';
import { mudancasDoProfessor } from '@/lib/ausencias/servidor';
import { inicioDaSemana } from '@/lib/painel/agenda';
import { semanaDoDocente } from '@/lib/painel/servidor';
import { SemanaDoDocente } from '@/components/semana-docente';
import { validarDataISO } from '@/lib/alimentacao-engine';
import { AvisoSabados } from '../sabados/aviso';
import { janelaAbertaPara } from '@/lib/grade/preferencias';

export const metadata: Metadata = { title: 'Minha grade — SGC-Redes' };

export default async function PaginaMinhaGrade({ searchParams }: { searchParams: Promise<{ ano?: string; sem?: string; aviso?: string; semana?: string }> }) {
  const { usuario } = await exigirPermissao('grade:ver');
  const params = await searchParams;
  const { anoLetivo, semestreLetivo } = periodoDaUrl(params);
  const podeInformar = temPermissao(usuario, 'ausencias:informar');
  const hoje = hojeEmFortaleza();
  // Semana mostrada (segunda-feira): a da URL, se válida, ou a atual; as setas avançam e voltam de 7 em 7 dias.
  const segundaAtual = inicioDaSemana(hoje);
  const segundaDaUrl = (() => {
    try {
      validarDataISO(params.semana ?? '');
      return inicioDaSemana(params.semana!);
    } catch {
      return null;
    }
  })();
  const segunda = segundaDaUrl ?? segundaAtual;
  const [todosBlocos, celulas, mudancas, semana] = await Promise.all([
    blocosOrdenados(),
    celulasDoProfessor(usuario.id, anoLetivo, semestreLetivo),
    mudancasDoProfessor(usuario.id, hoje, somarDias(hoje, 14)),
    ehDocente(usuario) ? semanaDoDocente(usuario.id, hoje, segunda) : Promise.resolve(null),
  ]);
  // As linhas da noite só aparecem para quem tem aula à noite.
  const idsNoite = new Set(todosBlocos.filter((b) => b.turno === 'NOITE').map((b) => b.id));
  const temNoite = celulas.some((c) => idsNoite.has(c.blocoId));
  const blocos = todosBlocos.filter((b) => b.turno !== 'NOITE' || temNoite);
  const janelasPreferencia = temPermissao(usuario, 'preferencia:informar')
    ? await prisma.janelaPreferencia.findMany({ where: { encerradaEm: null }, select: { inicio: true, fim: true, todos: true, docentes: { select: { professorId: true } } } })
    : [];
  const preferenciaAberta = janelasPreferencia.some((j) =>
    janelaAbertaPara({ inicio: dataDoBanco(j.inicio), fim: dataDoBanco(j.fim), encerrada: false, todos: j.todos, docentes: j.docentes.map((d) => d.professorId) }, usuario.id, hoje),
  );
  const hrefSemana = (iso: string) => `/grade/minha?ano=${anoLetivo}&sem=${semestreLetivo}&semana=${iso}#semana`;
  const convites = await prisma.conviteSubstituicao.findMany({
    where: { professorId: usuario.id, status: 'PENDENTE', ausencia: { dataAula: { gte: dataParaBanco(hoje) } } },
    orderBy: [{ ausencia: { dataAula: 'asc' } }],
    select: {
      id: true,
      bloco: true,
      ausencia: { select: { dataAula: true, turmaId: true, turma: { select: { nome: true } }, oferta: { select: { disciplina: { select: { nome: true } } } } } },
    },
  });
  // Para decidir o convite: a aula conta no diário dele (se leciona na turma) e quantas aulas ele já tem no dia.
  const minhasOfertas = convites.length
    ? await prisma.disciplinaOferta.findMany({ where: { professorId: usuario.id, anoLetivo, turmaId: { in: [...new Set(convites.map((c) => c.ausencia.turmaId))] } }, select: { turmaId: true, disciplina: { select: { nome: true } } } })
    : [];
  const aulasNoDia = (dataISO: string) => {
    if (Number(dataISO.slice(0, 4)) !== anoLetivo || (Number(dataISO.slice(5, 7)) <= 6 ? 1 : 2) !== semestreLetivo) return null;
    const dia = new Date(`${dataISO}T12:00:00Z`).getUTCDay();
    // Sábado letivo segue o dia de referência da grade (varia por data): não dá para contar só pelo dia da semana.
    if (dia < 1 || dia > 5) return null;
    return celulas.filter((c) => c.diaSemana === dia).length;
  };

  // Ausências do docente daqui para a frente (informadas por ele ou registradas pela Coordenação).
  const minhasAusencias = podeInformar
    ? await prisma.ausenciaDocente.findMany({
        where: { professorAusenteId: usuario.id, dataAula: { gte: dataParaBanco(hoje) } },
        orderBy: [{ dataAula: 'asc' }],
        select: {
          id: true,
          dataAula: true,
          blocosAfetados: true,
          status: true,
          informadaPeloDocente: true,
          turma: { select: { nome: true } },
          oferta: { select: { disciplina: { select: { nome: true } } } },
          _count: { select: { coberturas: true } },
        },
      })
    : [];

  const conteudo = new Map<string, ConteudoCelula[]>();
  for (const c of celulas) {
    const chave = chaveCelula(c.diaSemana, c.blocoId);
    conteudo.set(chave, [...(conteudo.get(chave) ?? []), { titulo: c.turma.nome, detalhe: c.oferta?.disciplina.nome }]);
  }

  return (
    <div className="relative lg:left-1/2 lg:w-[min(96vw,100rem)] lg:-translate-x-1/2">
      <nav aria-label="Trilha" className="text-sm">
        <Link href={`/grade?ano=${anoLetivo}&sem=${semestreLetivo}`} className="text-if-verde-700 underline underline-offset-2">
          Grade
        </Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Minha grade</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">
        Minha grade — {anoLetivo}.{semestreLetivo}
      </h1>
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="mt-1 text-slate-700">
          {celulas.length} aula(s) por semana em {new Set(celulas.map((c) => c.turma.nome)).size} turma(s).
        </p>
        <LinkImpressao href={`/grade/minha/imprimir?ano=${anoLetivo}&sem=${semestreLetivo}`}>Imprimir / salvar em PDF</LinkImpressao>
      </div>
      {params.aviso === 'ausencia-informada' && (
        <div className="mt-4">
          <Alerta tipo="sucesso">
            Ausência informada. A Coordenação vai dar ciência e organizar a ocupação dos horários; acompanhe a situação abaixo, em &quot;Minhas ausências&quot;.
          </Alerta>
        </div>
      )}
      {params.aviso === 'ausencia-cancelada' && (
        <div className="mt-4">
          <Alerta tipo="sucesso">Ausência cancelada. A Coordenação não precisa mais decidir a ocupação dos horários.</Alerta>
        </div>
      )}
      <div className="mt-4">
        <SeletorPeriodo anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} anos={anosDoSeletor(anoLetivo)} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="min-w-0">
          <QuadroGrade blocos={blocos} celulas={conteudo} legenda={`Grade de ${usuario.nome} em ${anoLetivo}.${semestreLetivo}`} />
          <AvisoSabados anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} />
        </div>
        <aside aria-label="Minha semana, convites e avisos" className="min-w-0 space-y-4">
      {minhasAusencias.length > 0 && (
        <section aria-labelledby="minhas-ausencias" className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 id="minhas-ausencias" className="font-semibold text-slate-900">
            Minhas ausências ({minhasAusencias.length})
          </h2>
          <ul className="mt-2 space-y-3">
            {minhasAusencias.map((a) => {
              const descricao = `${formatarData(dataDoBanco(a.dataAula))} · ${a.blocosAfetados.split(',').join(', ')} · ${a.turma.nome} (${a.oferta.disciplina.nome})`;
              const cancelavel = a.informadaPeloDocente && a.status === 'PENDENTE_DECISAO' && a._count.coberturas === 0;
              return (
                <li key={a.id} className="space-y-1">
                  <p className="text-slate-800">
                    <span className="font-semibold">{descricao}</span>
                    <span className="block text-sm text-slate-600">
                      {NOME_STATUS[a.status]} · {a.informadaPeloDocente ? 'informada por você' : 'registrada pela Coordenação'}
                    </span>
                  </p>
                  {cancelavel && <CancelarAusenciaInformada ausenciaId={a.id} descricao={descricao} />}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {convites.length > 0 && (
        <section aria-labelledby="convites" className="rounded-lg border border-if-verde-700 bg-if-verde-50 p-4">
          <h2 id="convites" className="font-semibold text-slate-900">Convites de substituição ({convites.length})</h2>
          <ul className="mt-2 space-y-3">
            {convites.map((c) => {
              const descricao = `${formatarData(dataDoBanco(c.ausencia.dataAula))} · ${descreverBloco(c.bloco)} · ${c.ausencia.turma.nome} (aula de ${c.ausencia.oferta.disciplina.nome})`;
              return (
                <li key={c.id} className="space-y-2">
                  <p className="text-slate-800">{descricao}</p>
                  <p className="text-sm text-slate-700">
                    {(() => {
                      const dele = minhasOfertas.filter((o) => o.turmaId === c.ausencia.turmaId).map((o) => o.disciplina.nome);
                      const n = aulasNoDia(dataDoBanco(c.ausencia.dataAula));
                      return (
                        <>
                          {dele.length > 0 ? `Você leciona nesta turma (${dele.join(', ')}): a aula pode contar no seu diário.` : 'Você não leciona nesta turma: é uma ocupação de horário, sem crédito no seu diário.'}
                          {n !== null && ` Pela sua grade, você tem ${n} aula(s) neste dia da semana.`}
                        </>
                      );
                    })()}
                  </p>
                  <RespostaConvite conviteId={c.id} descricao={descricao} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {mudancas.length > 0 && (
        <section aria-labelledby="mudancas" className="rounded-lg border border-amber-300 bg-amber-50 p-4">
          <h2 id="mudancas" className="font-semibold text-slate-900">
            <span aria-hidden="true">⚠ </span>Mudanças nos próximos 14 dias
          </h2>
          <ul className="mt-2 space-y-1 text-slate-800">
            {mudancas.map((m) => (
              <li key={`${m.dataISO}-${m.bloco}-${m.tipo}`}>
                <Link href={hrefSemana(inicioDaSemana(m.dataISO))} className="font-semibold text-if-verde-800 underline underline-offset-2">
                  {formatarData(m.dataISO)} · {m.bloco} · {m.turma}:
                </Link>{' '}
                {m.detalhe}
              </li>
            ))}
          </ul>
        </section>
      )}
      {semana && (
        <div>
          <SemanaDoDocente
            dias={semana}
            acumula={acumulaDocencia(usuario)}
            navegacao={{
              anterior: hrefSemana(somarDias(segunda, -7)),
              proxima: hrefSemana(somarDias(segunda, 7)),
              atual: hrefSemana(segundaAtual),
              titulo: `Semana de ${formatarData(segunda).slice(0, 5)} a ${formatarData(somarDias(segunda, 4)).slice(0, 5)}`,
              ehSemanaAtual: segunda === segundaAtual,
            }}
          />
          <p className="mt-2 text-sm text-slate-600">
            Mostra as suas aulas de cada dia, com as substituições aceitas e as aulas adiantadas. Use as setas para ver as outras semanas.
          </p>
        </div>
      )}
          {(podeInformar || temPermissao(usuario, 'preferencia:informar')) && (
            <nav aria-label="Ações do docente" className="rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
              <ul className="flex flex-col gap-0.5">
                {podeInformar && (
                  <li>
                    <Link href="/ausencias/informar" className={`${classeAcao} w-full`}>
                      <UserX aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
                      Informar ausência
                    </Link>
                  </li>
                )}
                {temPermissao(usuario, 'preferencia:informar') && (
                  <li>
                    <Link href="/grade/preferencias" className={`${classeAcao} w-full`}>
                      <CalendarCheck aria-hidden="true" focusable="false" className="size-4 shrink-0" strokeWidth={1.9} />
                      {preferenciaAberta ? 'Informar preferência de dias' : 'Minha preferência de dias'}
                      {preferenciaAberta && <span className="ml-auto rounded bg-if-verde-50 px-1.5 text-xs font-semibold text-if-verde-800 ring-1 ring-if-verde-700">período aberto</span>}
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          )}
        </aside>
      </div>
    </div>
  );
}

import { QuadroGrade } from '@/components/quadro-grade';
import { percentual, NOME_FOLGA_DE_TEMPO, NOME_VEREDICTO } from '@/lib/diarios/regras';
import type { carregarApoioDaDecisao, CandidatoASubstituto } from '@/lib/ausencias/apoio-decisao';

type Apoio = Awaited<ReturnType<typeof carregarApoioDaDecisao>>;

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/** Frase curta sobre o que a grade ainda comporta, para a Coordenação decidir entre substituir e dispensar. */
function frase(d: Apoio['turmas'][number]['disciplinas'][number]): string {
  if (d.previstas <= 0) return 'Sem aulas previstas cadastradas para esta disciplina: não há como projetar a grade (confira em Ofertas).';
  if (d.veredicto === 'cumprida') return 'A carga horária já foi cumprida: dispensar não cria déficit.';
  if (d.folgaDaGrade === null) return 'Sem calendário do semestre cadastrado: não dá para projetar a grade.';
  if (d.deficit > 0) return `A grade restante não fecha a carga: faltam ${plural(d.deficit, 'aula', 'aulas')} na projeção. Prefira substituição ou adiantamento.`;
  if (d.folgaDaGrade === 0) return 'A grade restante fecha a carga sem sobra: toda aula perdida vira déficit.';
  return `A grade restante tem ${plural(d.folgaDaGrade, 'aula', 'aulas')} a mais do que o necessário para fechar a carga.`;
}

/**
 * Janela rápida na tela da ausência: grade de cada turma do docente e a situação das disciplinas dele no semestre
 * (mesma conta dos Diários: grade, calendário e exceções já registradas).
 */
export function ApoioDaDecisao({ apoio, docente = false }: { apoio: Apoio; docente?: boolean }) {
  if (apoio.turmas.length === 0) return null;
  return (
    <section aria-labelledby="apoio" className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 id="apoio" className="text-lg font-semibold text-slate-900">{docente ? 'Suas turmas: situação das disciplinas no semestre' : 'Turmas do docente: grade e situação no semestre'}</h2>
      <p className="mb-4 mt-1 text-sm text-slate-700">
        {docente ? 'Para você ver, antes de informar, como estão as suas disciplinas e quanto tempo há para repor aulas. A situação vem' : 'Para ajudar a escolher entre convidar um substituto e dispensar. A situação vem'} dos Diários de {apoio.ano}.{apoio.semestre}: aulas dadas
        (presumidas pela grade e pelo calendário, menos as dispensas já registradas), esperadas até hoje e a folga da grade restante e os dias letivos que sobram para repor aulas (até 15 dias letivos o prazo é considerado apertado).
      </p>
      <div className="space-y-3">
        {apoio.turmas.map((t, i) => (
          <details key={t.turma.id} open={i === 0} className="rounded-md border border-slate-200">
            <summary className="cursor-pointer px-4 py-3 font-semibold text-slate-900">
              {t.turma.nome}
              <span className="ml-2 text-sm font-normal text-slate-600">{plural(t.disciplinas.length, 'disciplina', 'disciplinas')} do docente</span>
            </summary>
            <div className="space-y-4 border-t border-slate-200 p-4">
              <p className="text-sm text-slate-800">
                {t.dispensas === 0 ? 'A turma não teve aulas dispensadas neste semestre.' : `A turma já teve ${plural(t.dispensas, 'horário dispensado', 'horários dispensados')} neste semestre.`}
              </p>
              <ul className="space-y-3">
                {t.disciplinas.map((d) => {
                  const v = NOME_VEREDICTO[d.veredicto];
                  return (
                    <li key={d.id} className={d.daAusencia ? 'rounded-md border-2 border-if-verde-700 p-3' : 'rounded-md border border-slate-200 p-3'}>
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{d.nome}</span>
                        {d.daAusencia && <span className="rounded-full bg-if-verde-50 px-2 py-0.5 text-xs font-semibold text-if-verde-800">disciplina da ausência</span>}
                        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${v.classe}`}>
                          <span aria-hidden="true">{v.icone}</span> {v.texto}
                        </span>
                      </p>
                      <p className="mt-1 text-sm tabular-nums text-slate-800">
                        {d.ministradas} de {d.previstas} aulas ({percentual(d.ministradas, d.previstas)}%)
                        {d.esperadas !== null && ` · esperadas até hoje: ${d.esperadas}`}
                        {d.restantes !== null && ` · a grade ainda comporta ${d.restantes}`}
                        {d.diasLetivosRestantes !== null && ` · ${plural(d.diasLetivosRestantes, 'dia letivo', 'dias letivos')} à frente`}
                        {d.automatico && ' · progressão automática'}
                      </p>
                      {d.tempo && (
                        <p className="mt-1">
                          <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${NOME_FOLGA_DE_TEMPO[d.tempo].classe}`}>
                            <span aria-hidden="true">{NOME_FOLGA_DE_TEMPO[d.tempo].icone}</span> {NOME_FOLGA_DE_TEMPO[d.tempo].texto}
                          </span>
                        </p>
                      )}
                      <p className="mt-1 text-sm text-slate-800">{frase(d)}</p>
                      {d.folgaSeDispensar !== null && (
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {d.folgaSeDispensar >= 0
                            ? `Dispensando este dia, a folga passa a ${plural(d.folgaSeDispensar, 'aula', 'aulas')}: a carga ainda fecha.`
                            : `Dispensando este dia (sem reposição), faltariam ${plural(-d.folgaSeDispensar, 'aula', 'aulas')} para fechar a carga.`}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
              <QuadroGrade blocos={t.blocos} celulas={t.conteudo} legenda={`Grade da turma ${t.turma.nome} em ${apoio.ano}.${apoio.semestre}`} />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

/** Candidatos a substituto com a carga de cada um: ajuda a distribuir o peso, não só a achar quem está livre. */
export function CandidatosASubstituto({ candidatos }: { candidatos: CandidatoASubstituto[] }) {
  if (candidatos.length === 0) return null;
  const menor = Math.min(...candidatos.map((c) => c.substituicoesNoSemestre));
  return (
    <section aria-labelledby="candidatos" className="mt-6 rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 id="candidatos" className="text-lg font-semibold text-slate-900">Quem pode ocupar os horários</h2>
      <p className="mb-3 mt-1 text-sm text-slate-700">
        Docentes livres em pelo menos um dos horários, com as aulas que já têm no dia e quantas substituições fizeram no semestre. Quem leciona na turma vem primeiro.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <caption className="sr-only">Candidatos a substituto, aulas no dia e substituições no semestre</caption>
          <thead className="border-b border-slate-200 text-slate-700">
            <tr>
              <th scope="col" className="py-2 pr-3 font-semibold">Docente</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Livre em</th>
              <th scope="col" className="py-2 pr-3 text-right font-semibold">Aulas no dia</th>
              <th scope="col" className="py-2 text-right font-semibold">Substituições no semestre</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {candidatos.map((c) => (
              <tr key={c.id}>
                <th scope="row" className="py-2 pr-3 font-normal">
                  <span className="font-semibold text-slate-900">{c.nome}</span>
                  {c.daTurma && <span className="ml-2 rounded-full bg-if-verde-50 px-2 py-0.5 text-xs font-semibold text-if-verde-800">leciona na turma</span>}
                </th>
                <td className="py-2 pr-3 text-right tabular-nums">{plural(c.livreEm, 'horário', 'horários')}</td>
                <td className="py-2 pr-3 text-right tabular-nums">{c.aulasNoDia}</td>
                <td className="py-2 text-right tabular-nums">
                  {c.substituicoesNoSemestre}
                  {c.substituicoesNoSemestre === menor && candidatos.length > 1 && <span className="ml-2 text-xs font-semibold text-if-verde-800">menos acionado</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

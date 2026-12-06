import type { Metadata } from 'next';
import Link from 'next/link';
import { SeletorPeriodo, rotuloBloco } from '@/components/quadro-grade';
import { prisma } from '@/lib/db';
import { exigirPermissao } from '@/lib/auth/dal';
import { blocosOrdenados, disponibilidadesDoSemestre, resumoDaCargaDoDocente } from '@/lib/grade/consultas';
import { DIAS_SEMANA, NOME_DIA, anosDoSeletor, periodoDaUrl } from '@/lib/grade/regras';
import { descreverDias } from '@/lib/grade/preferencias';
import { DECISAO_PREFERENCIA, periodoAnterior } from '@/lib/grade/disponibilidade';
import { Alerta } from '@/components/campo';
import { copiarDisponibilidade, decidirPreferencia } from './actions';
import { FormularioDisponibilidade } from './formulario';

export const metadata: Metadata = { title: 'Disponibilidade dos professores — SGC-Redes' };

export default async function PaginaDisponibilidade({ searchParams }: { searchParams: Promise<{ ano?: string; sem?: string; prof?: string; aviso?: string; n?: string }> }) {
  await exigirPermissao('grade:editar');
  const sp = await searchParams;
  const { anoLetivo, semestreLetivo } = periodoDaUrl(sp);
  const [professores, disp, blocos, preferencias, periodosComDados] = await Promise.all([
    prisma.user.findMany({ where: { ativo: true, OR: [{ role: 'PROFESSOR' }, { leciona: true }] }, orderBy: { nome: 'asc' }, select: { id: true, nome: true } }),
    disponibilidadesDoSemestre(anoLetivo, semestreLetivo),
    blocosOrdenados(),
    prisma.preferenciaAlocacao.findMany({ where: { anoLetivo, semestreLetivo }, select: { professorId: true, decisao: true, dias: true } }),
    Promise.all([
      prisma.diaNoCampus.findMany({ distinct: ['anoLetivo', 'semestreLetivo', 'professorId'], select: { anoLetivo: true, semestreLetivo: true, professorId: true } }),
      prisma.indisponibilidadeDocente.findMany({ distinct: ['anoLetivo', 'semestreLetivo', 'professorId'], select: { anoLetivo: true, semestreLetivo: true, professorId: true } }),
    ]).then(([a, b]) => [...a, ...b]),
  ]);
  const prefDe = new Map(preferencias.map((p) => [p.professorId, p]));
  // Semestres (diferentes do aberto) em que há disponibilidade cadastrada, do mais recente ao mais antigo.
  const origensGerais = [...new Map(periodosComDados.filter((x) => !(x.anoLetivo === anoLetivo && x.semestreLetivo === semestreLetivo)).map((x) => [`${x.anoLetivo}.${x.semestreLetivo}`, x])).keys()].sort().reverse();
  const origensDoProf = (id: string) => [...new Set(periodosComDados.filter((x) => x.professorId === id && !(x.anoLetivo === anoLetivo && x.semestreLetivo === semestreLetivo)).map((x) => `${x.anoLetivo}.${x.semestreLetivo}`))].sort().reverse();
  const ant = periodoAnterior(anoLetivo, semestreLetivo);
  const AVISOS: Record<string, [('sucesso' | 'info' | 'erro'), string]> = {
    copiada: ['sucesso', `Disponibilidade trazida do outro semestre${sp.n ? ` para ${sp.n} professor(es)` : ''}. Confira e ajuste, se precisar.`],
    'nada-a-copiar': ['info', 'Nada a copiar: não há disponibilidade nesse semestre, ou os professores já têm registro neste.'],
    'origem-invalida': ['erro', 'Escolha um semestre de origem diferente do semestre aberto.'],
    acatada: ['sucesso', 'Preferência acatada: os dias do professor passaram a valer como dias no campus.'],
    'nao-acatada': ['info', 'Preferência registrada como não acatada. Os dias no campus não mudaram.'],
    'sem-preferencia': ['erro', 'Este professor ainda não informou preferência para o semestre.'],
  };
  const aviso = sp.aviso ? AVISOS[sp.aviso] : undefined;
  const escolhido = professores.find((p) => p.id === sp.prof);
  const preferencia = escolhido
    ? await prisma.preferenciaAlocacao.findUnique({ where: { professorId_anoLetivo_semestreLetivo: { professorId: escolhido.id, anoLetivo, semestreLetivo } } })
    : null;
  const carga = escolhido ? await resumoDaCargaDoDocente(escolhido.id, anoLetivo, semestreLetivo) : null;
  const periodo = `?ano=${anoLetivo}&sem=${semestreLetivo}`;
  const d = escolhido ? disp.get(escolhido.id) : undefined;
  const motivo = d ? ([...d.indisponiveis.values()].find((m) => m) ?? '') : '';

  return (
    <div>
      <nav aria-label="Trilha" className="text-sm">
        <Link href={`/grade${periodo}`} className="text-if-verde-700 underline underline-offset-2">Grade</Link>
        <span aria-hidden="true" className="text-slate-500"> / </span>
        <span aria-current="page" className="text-slate-700">Disponibilidade dos professores</span>
      </nav>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Disponibilidade dos professores</h1>
      <p className="mt-1 text-slate-700">
        Indique os dias em que cada professor está no campus e os horários em que não pode receber aula. Na edição da grade, o sistema recusa aulas fora dessa disponibilidade.
      </p>
      <div className="mt-4">
        <SeletorPeriodo anoLetivo={anoLetivo} semestreLetivo={semestreLetivo} anos={anosDoSeletor(anoLetivo)} manter={sp.prof ? { prof: sp.prof } : {}} />
      </div>

      {aviso && (
        <div className="mt-4 max-w-3xl">
          <Alerta tipo={aviso[0]}>{aviso[1]}</Alerta>
        </div>
      )}
      {origensGerais.length > 0 && (
        <form action={copiarDisponibilidade} className="mt-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <input type="hidden" name="anoLetivo" value={anoLetivo} />
          <input type="hidden" name="semestreLetivo" value={semestreLetivo} />
          <input type="hidden" name="professorId" value="todos" />
          <div>
            <label htmlFor="origem-todos" className="block text-sm font-semibold text-slate-800">Aproveitar disponibilidades de</label>
            <select id="origem-todos" name="origem" defaultValue={origensGerais.includes(`${ant.anoLetivo}.${ant.semestreLetivo}`) ? `${ant.anoLetivo}.${ant.semestreLetivo}` : origensGerais[0]} className="mt-1 block min-h-11 rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700">
              {origensGerais.map((o) => (
                <option key={o} value={o}>{o}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
            Trazer para quem ainda não tem registro em {anoLetivo}.{semestreLetivo}
          </button>
        </form>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <nav aria-label="Professores">
          <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white shadow-sm">
            {professores.map((p) => {
              const x = disp.get(p.id);
              const resumo = x ? `${x.diasNoCampus.size > 0 ? `${x.diasNoCampus.size} dia(s) no campus` : 'sem dias definidos'}${x.indisponiveis.size > 0 ? ` · ${x.indisponiveis.size} horário(s) indisponível(is)` : ''}` : 'sem restrição';
              return (
                <li key={p.id}>
                  <Link href={`/grade/disponibilidade${periodo}&prof=${p.id}`} aria-current={p.id === escolhido?.id ? 'page' : undefined} className={`block min-h-11 px-4 py-2 hover:bg-slate-50 ${p.id === escolhido?.id ? 'bg-if-verde-50 font-semibold' : ''}`}>
                    <span className="block text-slate-900">{p.nome}</span>
                    <span className="block text-xs text-slate-600">{resumo}</span>
                    {prefDe.get(p.id) && (
                      <span className={`mt-0.5 inline-block rounded px-1.5 text-xs font-semibold ${prefDe.get(p.id)!.decisao === 'PENDENTE' ? 'bg-amber-100 text-amber-900' : 'bg-slate-100 text-slate-800'}`}>
                        preferência {DECISAO_PREFERENCIA[prefDe.get(p.id)!.decisao as keyof typeof DECISAO_PREFERENCIA] ?? 'pendente'}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <section aria-live="polite">
          {escolhido ? (
            <>
              <h2 className="mb-3 text-lg font-semibold text-slate-900">{escolhido.nome} — {anoLetivo}.{semestreLetivo}</h2>
              <p className="mb-3 text-sm text-slate-800">
                {carga
                  ? `Carga na grade de ${carga.anoLetivo}.${carga.semestreLetivo}${carga.doSemestrePedido ? '' : ' (semestre anterior, a grade nova ainda não existe)'}: ${carga.aulas} aula(s) por semana em ${carga.turmas} turma(s), distribuídas em ${carga.dias.length} dia(s) (${descreverDias(carga.dias)}).`
                  : 'Sem aulas na grade deste nem do semestre anterior.'}
              </p>
              {preferencia && (
                <section aria-labelledby="pref-decisao" className="mb-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <h3 id="pref-decisao" className="font-semibold text-slate-900">Preferência informada pelo professor</h3>
                  <p className="mt-1 text-sm text-slate-800">
                    Prefere: <strong>{descreverDias(preferencia.dias)}</strong>. Dias no campus hoje: <strong>{d && d.diasNoCampus.size > 0 ? descreverDias([...d.diasNoCampus]) : 'sem restrição'}</strong>.
                    {preferencia.observacao && <span className="block text-slate-700">Observação do professor: {preferencia.observacao}</span>}
                  </p>
                  <p className="mt-1 text-sm text-slate-700">
                    Situação: <strong>{DECISAO_PREFERENCIA[preferencia.decisao as keyof typeof DECISAO_PREFERENCIA] ?? 'pendente'}</strong>
                    {preferencia.justificativa && ` — ${preferencia.justificativa}`}. A preferência é só referência: você decide se acata, depois de ouvir a chefia imediata.
                  </p>
                  <form action={decidirPreferencia} className="mt-3 space-y-2">
                    <input type="hidden" name="anoLetivo" value={anoLetivo} />
                    <input type="hidden" name="semestreLetivo" value={semestreLetivo} />
                    <input type="hidden" name="professorId" value={escolhido.id} />
                    <div className="sm:max-w-lg">
                      <label htmlFor="justificativa" className="block text-sm font-semibold text-slate-800">Justificativa (opcional)</label>
                      <input id="justificativa" name="justificativa" maxLength={300} className="mt-1 block min-h-11 w-full rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700" />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button type="submit" name="decisao" value="acatar" className="inline-flex min-h-11 items-center rounded-md bg-if-verde-700 px-4 font-semibold text-white hover:bg-if-verde-800">
                        Acatar (usar como dias no campus)
                      </button>
                      <button type="submit" name="decisao" value="nao_acatar" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
                        Não acatar
                      </button>
                    </div>
                  </form>
                </section>
              )}
              {origensDoProf(escolhido.id).length > 0 && (
                <form action={copiarDisponibilidade} className="mb-4 flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <input type="hidden" name="anoLetivo" value={anoLetivo} />
                  <input type="hidden" name="semestreLetivo" value={semestreLetivo} />
                  <input type="hidden" name="professorId" value={escolhido.id} />
                  <div>
                    <label htmlFor="origem-prof" className="block text-sm font-semibold text-slate-800">Trazer a disponibilidade deste professor de</label>
                    <select id="origem-prof" name="origem" className="mt-1 block min-h-11 rounded-md border border-slate-400 bg-white px-3 py-2 text-base text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700">
                      {origensDoProf(escolhido.id).map((o) => (
                        <option key={o} value={o}>{o}</option>
                      ))}
                    </select>
                  </div>
                  <button type="submit" className="inline-flex min-h-11 items-center rounded-md border border-slate-400 bg-white px-4 font-semibold text-slate-800 hover:bg-slate-100">
                    Trazer (substitui o que está marcado)
                  </button>
                </form>
              )}
              <FormularioDisponibilidade
                key={`${escolhido.id}-${anoLetivo}-${semestreLetivo}`}
                professorId={escolhido.id}
                anoLetivo={anoLetivo}
                semestreLetivo={semestreLetivo}
                dias={DIAS_SEMANA.map((n) => ({ numero: n, nome: NOME_DIA[n] }))}
                blocos={blocos.map((b) => ({ id: b.id, rotulo: rotuloBloco(b), horario: `${b.horaInicio}–${b.horaFim}` }))}
                diasMarcados={d ? [...d.diasNoCampus] : []}
                indisponiveis={d ? [...d.indisponiveis.keys()] : []}
                motivo={motivo}
              />
            </>
          ) : (
            <p className="rounded-lg border border-dashed border-slate-300 p-6 text-slate-700">Escolha um professor na lista para ver ou alterar a disponibilidade.</p>
          )}
        </section>
      </div>
    </div>
  );
}

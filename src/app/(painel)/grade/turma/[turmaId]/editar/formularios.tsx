'use client';

import { useActionState, useMemo, useState } from 'react';
import { Alerta, BotaoPrimario, BotaoSecundario } from '@/components/campo';
import { conferirCarga, motivoDeBloqueio, soltarNaCelula } from '@/lib/grade/arrastar';
import { aplicarGradeAnterior, distribuirAutomaticamente } from '@/lib/grade/distribuicao';
import { copiarAnuaisDoPrimeiroSemestre, salvarGrade, type EstadoGrade } from '../../../actions';

export interface CelulaEditavel {
  chave: string; // "<dia>:<blocoId>"
  campo: string; // nome do campo no formulário
  rotulo: string; // "Segunda, A Manhã (07:30–08:30)" — rótulo acessível
  valor: string; // ofertaId atual ou ""
  dia: number;
  turno: string;
  ordem: number; // posição do bloco no dia
}

export interface LinhaEditavel {
  rotuloBloco: string;
  horario: string;
  separaTurno: boolean;
  celulas: CelulaEditavel[];
}

interface Contexto {
  turmaId: string;
  anoLetivo: number;
  semestreLetivo: number;
}

function CamposOcultos({ turmaId, anoLetivo, semestreLetivo }: Contexto) {
  return (
    <>
      <input type="hidden" name="turmaId" value={turmaId} />
      <input type="hidden" name="anoLetivo" value={anoLetivo} />
      <input type="hidden" name="semestreLetivo" value={semestreLetivo} />
    </>
  );
}

export interface OfertaDaGrade {
  id: string;
  disciplina: string;
  professor: string;
  professorId: string;
  previstas: number; // aulas semanais previstas pela matriz
}

const classeSelect =
  'block min-h-11 w-full rounded-md border bg-white px-2 py-1 text-sm text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700';

export interface GradeAnterior {
  rotulo: string; // "2026.1"
  anterior: Record<string, string>; // chave → ofertaId do período atual
  semOferta: number;
}

export function FormularioGrade(
  props: Contexto & { dias: string[]; linhas: LinhaEditavel[]; ofertas: OfertaDaGrade[]; bloqueios: Record<string, string>; anteriores: GradeAnterior[] },
) {
  const [estado, acao, enviando] = useActionState<EstadoGrade | undefined, FormData>(salvarGrade, undefined);
  const [valores, setValores] = useState<Record<string, string>>(() => Object.fromEntries(props.linhas.flatMap((l) => l.celulas.map((c) => [c.chave, c.valor]))));
  const [arrastando, setArrastando] = useState<{ ofertaId: string; origem?: string } | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [origemAnterior, setOrigemAnterior] = useState(props.anteriores[0]?.rotulo ?? '');
  const mapaOfertas = useMemo(() => new Map(props.ofertas.map((o) => [o.id, o])), [props.ofertas]);
  const previstas = useMemo(() => new Map(props.ofertas.map((o) => [o.id, o.previstas])), [props.ofertas]);

  const alocadas = useMemo(() => {
    const n = new Map<string, number>();
    for (const v of Object.values(valores)) if (v) n.set(v, (n.get(v) ?? 0) + 1);
    return n;
  }, [valores]);

  const pendencias = useMemo(() => conferirCarga(valores, props.ofertas), [valores, props.ofertas]);
  // Disciplinas "estacionadas": somem da lista quando completam as aulas semanais previstas.
  const estacionadas = props.ofertas.filter((o) => o.previstas <= 0 || (alocadas.get(o.id) ?? 0) < o.previstas);

  function distribuir() {
    const celulas = props.linhas.flatMap((l) => l.celulas.map((c) => ({ chave: c.chave, dia: c.dia, turno: c.turno, ordem: c.ordem })));
    const faltam = props.ofertas.map((o) => ({ id: o.id, professorId: o.professorId, faltam: Math.max(0, o.previstas - (alocadas.get(o.id) ?? 0)) }));
    const r = distribuirAutomaticamente({ valores, celulas, ofertas: faltam, bloqueios: props.bloqueios });
    setValores(r.valores);
    setAviso(null);
    const nomes = r.faltaram.map((f) => `${mapaOfertas.get(f.ofertaId)?.disciplina} (${f.faltam})`).join(', ');
    setInfo(
      r.colocadas === 0 && r.faltaram.length === 0
        ? 'Nada a distribuir: todas as disciplinas já têm as aulas previstas, ou não há horário vago.'
        : `${r.colocadas} aula(s) colocada(s) nos horários vagos. Revise e clique em "Salvar grade".${nomes ? ` Não couberam: ${nomes}.` : ''}`,
    );
  }

  function importarAnterior() {
    const g = props.anteriores.find((a) => a.rotulo === origemAnterior);
    if (!g) return;
    const r = aplicarGradeAnterior({ valores, anterior: g.anterior, ofertas: mapaOfertas, bloqueios: props.bloqueios, previstas });
    setValores(r.valores);
    setAviso(null);
    setInfo(
      `Grade de ${g.rotulo}: ${r.aplicadas} aula(s) trazida(s) para horários vagos; ${r.puladas} pulada(s) por choque ou indisponibilidade${g.semOferta ? `; ${g.semOferta} sem disciplina equivalente neste ano` : ''}. Revise e clique em "Salvar grade".`,
    );
  }

  function aplicar(ofertaId: string, destino: string, origem?: string) {
    const r = soltarNaCelula({ valores, ofertaId, origem, destino, ofertas: mapaOfertas, bloqueios: props.bloqueios, previstas });
    setAviso(r.erro ? `Não foi possível: ${r.erro.charAt(0).toLowerCase()}${r.erro.slice(1)}.` : null);
    if (!r.erro) setValores(r.valores);
  }

  function aoSoltar(e: React.DragEvent, destino: string) {
    e.preventDefault();
    const dados = e.dataTransfer.getData('text/plain');
    setSobre(null);
    setArrastando(null);
    if (dados) {
      const [ofertaId, origem] = dados.split('|');
      aplicar(ofertaId, destino, origem || undefined);
    }
  }

  function aoSoltarNaLista(e: React.DragEvent) {
    e.preventDefault();
    const [, origem] = e.dataTransfer.getData('text/plain').split('|');
    setArrastando(null);
    if (origem) {
      setValores((v) => ({ ...v, [origem]: '' }));
      setAviso(null);
    }
  }

  function iniciar(e: React.DragEvent, ofertaId: string, origem?: string) {
    e.dataTransfer.setData('text/plain', `${ofertaId}|${origem ?? ''}`);
    e.dataTransfer.effectAllowed = 'move';
    setArrastando({ ofertaId, origem });
    setAviso(null);
  }

  const situacao = (chave: string): 'livre' | 'bloqueada' | null => {
    if (!arrastando) return null;
    if (arrastando.origem === chave) return null;
    return motivoDeBloqueio(arrastando.ofertaId, chave, mapaOfertas, props.bloqueios) ? 'bloqueada' : 'livre';
  };

  return (
    <form action={acao} className="space-y-4" noValidate>
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      <div aria-live="assertive">{aviso && <Alerta tipo="erro">{aviso}</Alerta>}</div>
      <div aria-live="polite">{info && <Alerta tipo="info">{info}</Alerta>}</div>
      <CamposOcultos {...props} />

      <section aria-labelledby="ajudas" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h2 id="ajudas" className="font-semibold text-slate-900">
          Pontos de partida
        </h2>
        <p className="mb-3 mt-1 text-sm text-slate-700">
          Preenchem só os horários vagos, sem salvar: você revisa, ajusta e depois clica em &quot;Salvar grade&quot;.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <BotaoSecundario type="button" onClick={distribuir}>
              Distribuir automaticamente
            </BotaoSecundario>
            <p className="mt-1 max-w-xs text-xs text-slate-700">Usa os dias no campus, as indisponibilidades e as aulas dos professores em outras turmas.</p>
          </div>
          {props.anteriores.length > 0 && (
            <div className="flex flex-wrap items-end gap-2">
              <div>
                <label htmlFor="grade-anterior" className="block text-sm font-semibold text-slate-800">
                  Trazer a grade de
                </label>
                <select id="grade-anterior" value={origemAnterior} onChange={(e) => setOrigemAnterior(e.target.value)} className={`${classeSelect} border-slate-400`}>
                  {props.anteriores.map((a) => (
                    <option key={a.rotulo} value={a.rotulo}>
                      {a.rotulo}
                    </option>
                  ))}
                </select>
              </div>
              <BotaoSecundario type="button" onClick={importarAnterior}>
                Trazer horários
              </BotaoSecundario>
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="lista-disciplinas" className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm" onDragOver={(e) => arrastando?.origem && e.preventDefault()} onDrop={aoSoltarNaLista}>
        <h2 id="lista-disciplinas" className="font-semibold text-slate-900">
          Disciplinas da turma
        </h2>
        <p className="mb-3 mt-1 text-sm text-slate-700">
          Arraste uma disciplina até o horário desejado: o cartão sai da lista quando a disciplina completa as aulas semanais da carga horária, e nenhuma pode ter aulas a mais ou a menos. Os horários em verde estão livres; os em vermelho (✖) não podem receber a aula (choque com outra turma, professor fora do campus ou indisponível): passe o mouse para ver o motivo. Para tirar uma aula, arraste-a de volta para esta lista. Sem mouse, use a caixa de escolha de cada horário.
        </p>
        <ul className="flex flex-wrap gap-2">
          {estacionadas.map((o) => {
            const n = alocadas.get(o.id) ?? 0;
            const faltam = o.previstas > 0 ? o.previstas - n : 0;
            return (
              <li
                key={o.id}
                draggable
                onDragStart={(e) => iniciar(e, o.id)}
                onDragEnd={() => {
                  setArrastando(null);
                  setSobre(null);
                }}
                className={`cursor-grab select-none rounded-md border px-3 py-2 text-sm active:cursor-grabbing border-if-verde-700 bg-if-verde-50 text-slate-900`}
              >
                <span aria-hidden="true">⠿ </span>
                <span className="font-semibold">{o.disciplina}</span>
                <span className="block text-xs text-slate-700">{o.professor}</span>
                <span className="block text-xs text-slate-700">
                  {o.previstas > 0 ? `faltam ${faltam} de ${o.previstas} aula(s) por semana` : `${n} aula(s) por semana`}
                </span>
              </li>
            );
          })}
        </ul>
        {estacionadas.length === 0 && (
          <p className="rounded-md border border-if-verde-700 bg-if-verde-50 p-3 text-sm font-semibold text-if-verde-800">
            <span aria-hidden="true">✔ </span>Todas as disciplinas estão com as aulas semanais completas.
          </p>
        )}
      </section>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[60rem] table-fixed border-collapse text-left text-sm">
          <caption className="sr-only">Edição da grade: arraste a disciplina ou escolha-a em cada horário</caption>
          <thead className="bg-slate-50 text-slate-700">
            <tr>
              <th scope="col" className="w-28 border-b border-slate-200 px-3 py-2 font-semibold">
                Horário
              </th>
              {props.dias.map((d) => (
                <th key={d} scope="col" className="border-b border-l border-slate-200 px-3 py-2 font-semibold">
                  {d}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {props.linhas.map((l) => (
              <tr key={l.rotuloBloco} className={l.separaTurno ? 'border-t-4 border-slate-300' : 'border-t border-slate-200'}>
                <th scope="row" className="px-3 py-2 align-top font-semibold text-slate-800">
                  {l.rotuloBloco}
                  <span className="block text-xs font-normal text-slate-600">{l.horario}</span>
                </th>
                {l.celulas.map((c) => {
                  const erro = estado?.erros?.[c.chave];
                  const valor = valores[c.chave] ?? '';
                  const oferta = valor ? mapaOfertas.get(valor) : undefined;
                  const sit = situacao(c.chave);
                  const motivo = arrastando && sit === 'bloqueada' ? motivoDeBloqueio(arrastando.ofertaId, c.chave, mapaOfertas, props.bloqueios) : null;
                  return (
                    <td
                      key={c.chave}
                      onDragOver={(e) => {
                        if (arrastando) {
                          e.preventDefault();
                          setSobre(c.chave);
                        }
                      }}
                      onDragLeave={() => setSobre((s) => (s === c.chave ? null : s))}
                      onDrop={(e) => aoSoltar(e, c.chave)}
                      title={motivo ?? undefined}
                      className={`relative border-l border-slate-200 px-2 py-2 align-top ${sit === 'livre' ? 'bg-if-verde-50' : ''} ${sit === 'bloqueada' ? 'bg-if-vermelho-50' : ''} ${sobre === c.chave ? 'outline outline-2 -outline-offset-2 outline-if-verde-700' : ''}`}
                    >
                      {oferta && (
                        <div
                          draggable
                          onDragStart={(e) => iniciar(e, oferta.id, c.chave)}
                          onDragEnd={() => {
                            setArrastando(null);
                            setSobre(null);
                          }}
                          className="mb-1 cursor-grab select-none rounded border border-if-verde-700 bg-white px-2 py-1 text-xs active:cursor-grabbing"
                        >
                          <span aria-hidden="true">⠿ </span>
                          <span className="font-semibold">{oferta.disciplina}</span>
                          <span className="block text-slate-700">{oferta.professor}</span>
                        </div>
                      )}
                      {motivo && (
                        <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1 text-xs font-bold text-if-vermelho-700">
                          ✖
                        </span>
                      )}
                      <label htmlFor={c.campo} className="sr-only">
                        {c.rotulo}
                      </label>
                      <select
                        id={c.campo}
                        name={c.campo}
                        value={valor}
                        onChange={(e) => (e.target.value ? aplicar(e.target.value, c.chave, undefined) : setValores((v) => ({ ...v, [c.chave]: '' })))}
                        aria-invalid={erro ? true : undefined}
                        aria-describedby={erro ? `${c.campo}-erro` : undefined}
                        className={`${classeSelect} ${erro ? 'border-if-vermelho-700' : 'border-slate-400'}`}
                      >
                        <option value="">— vago —</option>
                        {props.ofertas.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.disciplina} — {o.professor}
                          </option>
                        ))}
                      </select>
                      {erro && (
                        <p id={`${c.campo}-erro`} className="mt-1 text-xs text-if-vermelho-700">
                          {erro}
                        </p>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pendencias.length > 0 && (
        <div id="pendencias-carga" className="rounded-md border border-amber-400 bg-amber-50 p-3 text-sm text-slate-900">
          <p className="font-semibold">Para salvar, cada disciplina precisa ter exatamente as aulas semanais da sua carga horária:</p>
          <ul className="mt-1 list-disc pl-5">
            {pendencias.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="sm:max-w-xs">
        <BotaoPrimario carregando={enviando} disabled={enviando || pendencias.length > 0} aria-describedby={pendencias.length > 0 ? 'pendencias-carga' : undefined}>
          {enviando ? 'Salvando…' : 'Salvar grade'}
        </BotaoPrimario>
      </div>
    </form>
  );
}

export function FormularioCopiarAnuais(props: Contexto) {
  const [estado, acao, enviando] = useActionState<EstadoGrade | undefined, FormData>(copiarAnuaisDoPrimeiroSemestre, undefined);
  return (
    <form action={acao} className="space-y-3">
      {estado?.mensagem && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
      <CamposOcultos {...props} />
      <BotaoSecundario disabled={enviando}>{enviando ? 'Copiando…' : 'Copiar aulas anuais do 1º semestre'}</BotaoSecundario>
    </form>
  );
}

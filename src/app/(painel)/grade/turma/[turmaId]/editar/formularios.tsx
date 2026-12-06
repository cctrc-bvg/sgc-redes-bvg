'use client';

import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useMemo, useRef, useState } from 'react';
import { Alerta, BotaoPrimario, BotaoSecundario } from '@/components/campo';
import { montarVisaoDocentes, type DocenteDaVisao } from '@/lib/grade/recomendacoes';
import { PainelDocentes, type BlocoDoPainel } from './painel-docentes';
import { CaixaConferencia, CaixaDocente, CaixaOutraTurma, type TurmaParaEspiar } from './caixas-flutuantes';
import { celulasApontadas, type ResultadoConferencia } from '@/lib/grade/conferencia';
import { conferirCarga, motivoDeBloqueio, soltarNaCelula } from '@/lib/grade/arrastar';
import { aplicarGradeAnterior, chavesDeJanela, diasComUmaAula, diasSemAula, distribuirAutomaticamente } from '@/lib/grade/distribuicao';
import { desfazer, empurrar, mesmaGrade, novoHistorico, refazer, type Historico } from '@/lib/grade/historico';
import { conferirGradesDoSemestre, copiarAnuaisDoPrimeiroSemestre, descartarRascunhoGrade, salvarGrade, salvarRascunhoGrade, type EstadoGrade } from '../../../actions';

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

const classeBotaoPequeno =
  'inline-flex min-h-10 w-full items-center justify-center rounded-md border border-slate-400 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-if-verde-700 disabled:opacity-70';

const classeSelect =
  'block min-h-11 w-full rounded-md border bg-white px-2 py-1 text-sm text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700';

export interface GradeAnterior {
  rotulo: string; // "2026.1"
  anterior: Record<string, string>; // chave → ofertaId do período atual
  semOferta: number;
}

export interface RascunhoDaGrade {
  valores: Record<string, string>;
  em: string; // ISO
  autor: string | null;
}

export interface VersaoDaGrade {
  numero: number;
  em: string; // ISO
  autor: string | null;
  aulas: number;
  resumo: string;
  valores: Record<string, string>;
}

const hora = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', hour: '2-digit', minute: '2-digit' }).format(new Date(iso));
const dataHora = (iso: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Fortaleza', dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
const NOME_DIA_CURTO: Record<number, string> = { 1: 'segunda', 2: 'terça', 3: 'quarta', 4: 'quinta', 5: 'sexta' };

export function FormularioGrade(
  props: Contexto & {
    dias: string[];
    linhas: LinhaEditavel[];
    ofertas: OfertaDaGrade[];
    bloqueios: Record<string, string>;
    anteriores: GradeAnterior[];
    rascunho: RascunhoDaGrade | null;
    versoes: VersaoDaGrade[];
    preferencias: Record<string, number[]>; // professorId → dias preferidos (só referência)
    copiaAnuais: boolean; // 2º semestre: oferece copiar as anuais do 1º
    docentes: DocenteDaVisao[]; // todos os docentes, para a visão consolidada e as recomendações
    nomeDaTurma: string;
    blocos: BlocoDoPainel[];
    outrasTurmas: TurmaParaEspiar[]; // grades salvas das outras turmas do período, só para consulta
  },
) {
  const [estado, acao, enviando] = useActionState<EstadoGrade | undefined, FormData>(salvarGrade, undefined);
  const inicial = useMemo<Record<string, string>>(() => Object.fromEntries(props.linhas.flatMap((l) => l.celulas.map((c) => [c.chave, c.valor]))), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [hist, setHist] = useState<Historico<Record<string, string>>>(() => novoHistorico(inicial));
  const valores = hist.atual;
  const oficial = useRef<Record<string, string>>(inicial); // última grade salva de verdade (para saber se há avanço a guardar)
  const [rascunhoDisponivel, setRascunhoDisponivel] = useState(props.rascunho && !mesmaGrade(props.rascunho.valores, inicial) ? props.rascunho : null);
  const [autosave, setAutosave] = useState<{ estado: 'parado' | 'salvando' | 'salvo' | 'erro'; em?: string }>({ estado: 'parado' });
  const primeiraVez = useRef(true);
  // Depois de qualquer alteração na grade, os avisos de erro do último envio e o alerta local deixam de valer.
  const [editadoDesdeEnvio, setEditadoDesdeEnvio] = useState(false);
  const alterou = () => {
    setEditadoDesdeEnvio(true);
    setAviso(null);
  };
  const mudar = (novos: Record<string, string>) => {
    alterou();
    setHist((h) => empurrar(h, novos, mesmaGrade));
  };
  const desfazerAlteracao = () => {
    alterou();
    setHist((h) => desfazer(h));
  };
  const refazerAlteracao = () => {
    alterou();
    setHist((h) => refazer(h));
  };
  const erroDoEnvio = (chave: string) => (editadoDesdeEnvio ? undefined : estado?.erros?.[chave]);
  const [arrastando, setArrastando] = useState<{ ofertaId: string; origem?: string } | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [caixaDocente, setCaixaDocente] = useState<string | null>(null); // professorId na caixa flutuante
  const [espiando, setEspiando] = useState(false);
  const [conferencia, setConferencia] = useState<{ resultado: ResultadoConferencia; em: string } | null>(null);
  // Horários desta turma que a última conferência apontou (a conferência vale para as grades salvas, não para o que está em edição).
  const apontadas = useMemo(() => celulasApontadas(conferencia?.resultado, props.turmaId), [conferencia, props.turmaId]);
  const [conferindo, setConferindo] = useState(false);
  const [erroConferencia, setErroConferencia] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [origemAnterior, setOrigemAnterior] = useState(props.anteriores[0]?.rotulo ?? '');
  const mapaOfertas = useMemo(() => new Map(props.ofertas.map((o) => [o.id, o])), [props.ofertas]);
  const previstas = useMemo(() => new Map(props.ofertas.map((o) => [o.id, o.previstas])), [props.ofertas]);

  const alocadas = useMemo(() => {
    const n = new Map<string, number>();
    for (const v of Object.values(valores)) if (v) n.set(v, (n.get(v) ?? 0) + 1);
    return n;
  }, [valores]);

  const celulasPlanas = useMemo(() => props.linhas.flatMap((l) => l.celulas.map((c) => ({ chave: c.chave, dia: c.dia, turno: c.turno, ordem: c.ordem }))), [props.linhas]);
  const janelas = useMemo(() => chavesDeJanela(valores, celulasPlanas), [valores, celulasPlanas]);
  const diasUmaAula = useMemo(() => diasComUmaAula(valores, celulasPlanas), [valores, celulasPlanas]);
  const diasVagos = useMemo(() => diasSemAula(valores, celulasPlanas), [valores, celulasPlanas]);
  // Conflito: o professor está em horário em que não pode (outra turma, fora do campus, indisponível). Preferência: só referência.
  const conflitos = useMemo(() => {
    const r = new Map<string, string>();
    for (const c of celulasPlanas) {
      const o = valores[c.chave] ? mapaOfertas.get(valores[c.chave]) : undefined;
      const motivo = o ? props.bloqueios[`${o.professorId}|${c.chave}`] : undefined;
      if (o && motivo) r.set(c.chave, motivo);
    }
    return r;
  }, [valores, celulasPlanas, mapaOfertas, props.bloqueios]);
  const foraDaPreferencia = useMemo(() => {
    const r = new Set<string>();
    for (const c of celulasPlanas) {
      const o = valores[c.chave] ? mapaOfertas.get(valores[c.chave]) : undefined;
      const pref = o ? props.preferencias[o.professorId] : undefined;
      if (o && pref && pref.length > 0 && !pref.includes(c.dia)) r.add(c.chave);
    }
    return r;
  }, [valores, celulasPlanas, mapaOfertas, props.preferencias]);
  const pendencias = useMemo(
    () => [...conferirCarga(valores, props.ofertas), ...(conflitos.size > 0 ? [`${conflitos.size} aula(s) em conflito de horário do professor (marcadas em vermelho): remova ou mova.`] : [])],
    [valores, props.ofertas, conflitos],
  );
  // Visão consolidada dos docentes e recomendações de carga (não travam o salvamento).
  const professorDaOferta = useMemo(() => new Map(props.ofertas.map((o) => [o.id, { professorId: o.professorId, disciplina: o.disciplina }])), [props.ofertas]);
  const visaoDocentes = useMemo(() => montarVisaoDocentes(props.docentes, props.blocos, valores, professorDaOferta, props.nomeDaTurma), [props.docentes, props.blocos, valores, professorDaOferta, props.nomeDaTurma]);
  const totalRecomendacoes = visaoDocentes.reduce((n, v) => n + v.recomendacoes.length, 0);
  // Células DESTA turma envolvidas numa recomendação, para avisar na própria célula.
  const recomendadas = useMemo(() => {
    const r = new Map<string, string[]>();
    const blocoPorId = new Map(props.blocos.map((b) => [b.id, b]));
    for (const v of visaoDocentes) {
      for (const rec of v.recomendacoes) {
        for (const c of celulasPlanas) {
          const o = valores[c.chave] ? mapaOfertas.get(valores[c.chave]) : undefined;
          if (!o || o.professorId !== v.id || c.dia !== rec.dia) continue;
          const bloco = blocoPorId.get(c.chave.split(':')[1] ?? '');
          const envolvida = rec.tipo === 'tres-turnos' ? true : bloco?.turno === 'MANHA' && bloco.ordem === 1;
          if (envolvida) r.set(c.chave, [...(r.get(c.chave) ?? []), rec.texto]);
        }
      }
    }
    return r;
  }, [visaoDocentes, valores, celulasPlanas, mapaOfertas, props.blocos]);
  // Disciplinas "estacionadas": somem da lista quando completam as aulas semanais previstas.
  const estacionadas = props.ofertas.filter((o) => o.previstas <= 0 || (alocadas.get(o.id) ?? 0) < o.previstas);

  // Resposta nova do servidor: seus avisos valem de novo.
  useEffect(() => {
    if (estado) setEditadoDesdeEnvio(false);
  }, [estado]);

  // A grade oficial mudou por fora (ex.: cópia das anuais do 1º semestre): sem alterações pendentes, a tela acompanha.
  const assinatura = props.linhas.flatMap((l) => l.celulas.map((c) => c.valor)).join('|');
  const assinaturaAnterior = useRef(assinatura);
  useEffect(() => {
    if (assinatura === assinaturaAnterior.current) return;
    assinaturaAnterior.current = assinatura;
    const novo: Record<string, string> = Object.fromEntries(props.linhas.flatMap((l) => l.celulas.map((c) => [c.chave, c.valor])));
    if (mesmaGrade(hist.atual, oficial.current) && !mesmaGrade(hist.atual, novo)) setHist(novoHistorico(novo));
    oficial.current = novo;
  }, [assinatura]); // eslint-disable-line react-hooks/exhaustive-deps

  // A grade foi salva: o que está na tela passa a ser a oficial.
  useEffect(() => {
    if (estado?.sucesso && estado.mensagem?.startsWith('Grade salva')) {
      oficial.current = valores;
      setAutosave({ estado: 'parado' });
      setRascunhoDisponivel(null);
    }
  }, [estado]); // eslint-disable-line react-hooks/exhaustive-deps

  // Salvamento automático do avanço (rascunho), um instante depois de cada alteração.
  useEffect(() => {
    if (primeiraVez.current) {
      primeiraVez.current = false;
      return;
    }
    if (mesmaGrade(valores, oficial.current)) return;
    setAutosave((a) => ({ ...a, estado: 'salvando' }));
    const t = setTimeout(async () => {
      try {
        const r = await salvarRascunhoGrade(props.turmaId, props.anoLetivo, props.semestreLetivo, valores);
        setAutosave(r.ok ? { estado: 'salvo', em: r.em } : { estado: 'erro' });
      } catch {
        setAutosave({ estado: 'erro' });
      }
    }, 1200);
    return () => clearTimeout(t);
  }, [valores]); // eslint-disable-line react-hooks/exhaustive-deps

  // Atalhos Ctrl+Z / Ctrl+Y valem na página toda (o foco costuma cair fora do formulário quando o cartão clicado some).
  const atalhos = useRef({ desfazer: desfazerAlteracao, refazer: refazerAlteracao });
  atalhos.current = { desfazer: desfazerAlteracao, refazer: refazerAlteracao };
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const alvo = e.target as HTMLElement | null;
      const digitando = alvo && (alvo.tagName === 'TEXTAREA' || alvo.isContentEditable || (alvo.tagName === 'INPUT' && !['checkbox', 'radio', 'button', 'submit'].includes((alvo as HTMLInputElement).type)));
      if (digitando) return; // o desfazer do próprio campo de texto continua valendo
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault();
        atalhos.current.desfazer();
      } else if (k === 'y' || (k === 'z' && e.shiftKey)) {
        e.preventDefault();
        atalhos.current.refazer();
      }
    }
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, []);

  function retomarRascunho() {
    if (!rascunhoDisponivel) return;
    mudar(rascunhoDisponivel.valores);
    setInfo(`Rascunho de ${dataHora(rascunhoDisponivel.em)} retomado. Revise e clique em "Salvar grade" para publicar.`);
    setRascunhoDisponivel(null);
  }

  async function descartarRascunho() {
    await descartarRascunhoGrade(props.turmaId, props.anoLetivo, props.semestreLetivo);
    setRascunhoDisponivel(null);
  }

  function carregarVersao(v: VersaoDaGrade) {
    mudar(v.valores);
    setAviso(null);
    setInfo(`Versão ${v.numero} (${dataHora(v.em)}) carregada no editor. Revise e clique em "Salvar grade" para torná-la a grade oficial; Ctrl+Z desfaz.`);
  }

  async function conferirTudo() {
    setConferindo(true);
    setErroConferencia(null);
    try {
      const r = await conferirGradesDoSemestre(props.anoLetivo, props.semestreLetivo);
      if (r.ok && r.resultado && r.em) setConferencia({ resultado: r.resultado, em: r.em });
      else setErroConferencia(r.erro ?? 'Não foi possível conferir agora.');
    } catch {
      setErroConferencia('Não foi possível conferir agora. Tente de novo.');
    }
    setConferindo(false);
  }
  function distribuir() {
    const celulas = props.linhas.flatMap((l) => l.celulas.map((c) => ({ chave: c.chave, dia: c.dia, turno: c.turno, ordem: c.ordem })));
    const faltam = props.ofertas.map((o) => ({ id: o.id, professorId: o.professorId, faltam: Math.max(0, o.previstas - (alocadas.get(o.id) ?? 0)) }));
    const r = distribuirAutomaticamente({ valores, celulas, ofertas: faltam, bloqueios: props.bloqueios });
    mudar(r.valores);
    setAviso(null);
    const nomes = r.faltaram.map((f) => `${mapaOfertas.get(f.ofertaId)?.disciplina} (${f.faltam})`).join(', ');
    setInfo(
      r.colocadas === 0 && r.faltaram.length === 0
        ? 'Nada a distribuir: todas as disciplinas já têm as aulas previstas, ou não há horário vago.'
        : `${r.colocadas} aula(s) colocada(s), priorizando o aproveitamento da turma (${r.diasSemAula.length ? `sem aula em ${r.diasSemAula.map((d) => NOME_DIA_CURTO[d]).join(', ')}; ` : 'aulas de segunda a sexta; '}${r.janelas} janela(s)${r.diasComUmaAula.length ? `; ${r.diasComUmaAula.map((d) => NOME_DIA_CURTO[d]).join(', ')} com uma aula só, por falta de alternativa` : '; nenhum dia com uma aula só'}). Revise e clique em "Salvar grade".${nomes ? ` Não couberam: ${nomes}.` : ''}`,
    );
  }

  function importarAnterior() {
    const g = props.anteriores.find((a) => a.rotulo === origemAnterior);
    if (!g) return;
    const r = aplicarGradeAnterior({ valores, anterior: g.anterior, ofertas: mapaOfertas, bloqueios: props.bloqueios, previstas });
    mudar(r.valores);
    setAviso(null);
    setInfo(
      `Grade de ${g.rotulo}: ${r.aplicadas} aula(s) trazida(s) para horários vagos; ${r.puladas} pulada(s) por choque ou indisponibilidade${g.semOferta ? `; ${g.semOferta} sem disciplina equivalente neste ano` : ''}. Revise e clique em "Salvar grade".`,
    );
  }

  function aplicar(ofertaId: string, destino: string, origem?: string) {
    const r = soltarNaCelula({ valores, ofertaId, origem, destino, ofertas: mapaOfertas, bloqueios: props.bloqueios, previstas });
    setAviso(r.erro ? `Não foi possível: ${r.erro.charAt(0).toLowerCase()}${r.erro.slice(1)}.` : null);
    if (!r.erro) mudar(r.valores);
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
      mudar({ ...valores, [origem]: '' });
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
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:items-start">
    <form action={acao} className="min-w-0 space-y-4" noValidate>
      <CamposOcultos {...props} />

      {rascunhoDisponivel && (
        <div role="region" aria-label="Rascunho encontrado" className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-slate-900">
          <p className="font-semibold">
            Há um rascunho não publicado desta grade, salvo automaticamente em {dataHora(rascunhoDisponivel.em)}
            {rascunhoDisponivel.autor ? ` por ${rascunhoDisponivel.autor}` : ''}.
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <BotaoSecundario type="button" onClick={retomarRascunho}>
              Retomar o rascunho
            </BotaoSecundario>
            <BotaoSecundario type="button" onClick={descartarRascunho}>
              Descartar o rascunho
            </BotaoSecundario>
          </div>
        </div>
      )}

      <div role="toolbar" aria-label="Desfazer, refazer e salvamento automático" className="flex flex-wrap items-center gap-2">
        <BotaoSecundario type="button" onClick={desfazerAlteracao} disabled={hist.passado.length === 0} aria-keyshortcuts="Control+Z">
          <span aria-hidden="true">↶&nbsp;</span>Desfazer
        </BotaoSecundario>
        <BotaoSecundario type="button" onClick={refazerAlteracao} disabled={hist.futuro.length === 0} aria-keyshortcuts="Control+Y">
          <span aria-hidden="true">↷&nbsp;</span>Refazer
        </BotaoSecundario>
        <BotaoSecundario type="button" onClick={conferirTudo} disabled={conferindo}>
          {conferindo ? 'Conferindo…' : 'Conferir todas as turmas'}
        </BotaoSecundario>
        {props.outrasTurmas.length > 0 && (
          <BotaoSecundario type="button" onClick={() => setEspiando((e) => !e)} aria-pressed={espiando}>
            Espiar outra turma
          </BotaoSecundario>
        )}
        <span className="text-xs text-slate-600">Atalhos: Ctrl+Z desfaz, Ctrl+Y (ou Ctrl+Shift+Z) refaz.</span>
        <span role="status" aria-live="polite" className="ml-auto text-sm text-slate-700">
          {autosave.estado === 'salvando' && 'Salvando rascunho…'}
          {autosave.estado === 'salvo' && autosave.em && `Rascunho salvo automaticamente às ${hora(autosave.em)}.`}
          {autosave.estado === 'erro' && <span className="font-semibold text-if-vermelho-700">Não foi possível salvar o rascunho. Tentaremos na próxima alteração.</span>}
          {autosave.estado === 'parado' && 'Rascunho: sem alterações a guardar.'}
        </span>
      </div>

      <p className="flex flex-wrap gap-x-4 gap-y-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800" aria-live="polite">
        <span className={conflitos.size ? 'font-semibold text-if-vermelho-700' : ''}>
          <span aria-hidden="true">{conflitos.size ? '✖ ' : '✔ '}</span>Conflitos: {conflitos.size}
        </span>
        <span className={foraDaPreferencia.size ? 'font-semibold text-amber-800' : ''}>
          <span aria-hidden="true">{foraDaPreferencia.size ? '◐ ' : '✔ '}</span>Fora da preferência do professor: {foraDaPreferencia.size}
        </span>
        <span className={janelas.size ? 'font-semibold text-amber-800' : ''}>
          <span aria-hidden="true">{janelas.size ? '◐ ' : '✔ '}</span>Janelas: {janelas.size}
        </span>
        <span className={totalRecomendacoes ? 'font-semibold text-amber-800' : ''}>
          <span aria-hidden="true">{totalRecomendacoes ? '◐ ' : '✔ '}</span>Recomendações de carga dos docentes: {totalRecomendacoes}
        </span>
        <span className={diasVagos.length ? 'font-semibold text-if-vermelho-700' : ''}>
          <span aria-hidden="true">{diasVagos.length ? '✖ ' : '✔ '}</span>
          {diasVagos.length ? `Sem aula na semana: ${diasVagos.map((d) => NOME_DIA_CURTO[d]).join(', ')} (só períodos especiais deixam dia vago)` : 'Aulas de segunda a sexta'}
        </span>
        <span className={diasUmaAula.length ? 'font-semibold text-amber-800' : ''}>
          <span aria-hidden="true">{diasUmaAula.length ? '◐ ' : '✔ '}</span>
          {diasUmaAula.length ? `Turma com uma aula só: ${diasUmaAula.map((d) => NOME_DIA_CURTO[d]).join(', ')}` : 'Nenhum dia com uma aula só'}
        </span>
      </p>

      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[44rem] table-fixed border-collapse text-left text-sm">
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
            {props.linhas.map((l, i) => (
              <tr key={l.rotuloBloco} className={`${l.separaTurno ? 'border-t-4 border-slate-300' : 'border-t border-slate-200'} ${i % 2 === 0 ? 'bg-white' : 'bg-slate-100'}`}>
                <th scope="row" className="px-3 py-2 align-top font-semibold text-slate-800">
                  {l.rotuloBloco}
                  <span className="block text-xs font-normal text-slate-600">{l.horario}</span>
                </th>
                {l.celulas.map((c) => {
                  const erro = erroDoEnvio(c.chave);
                  const valor = valores[c.chave] ?? '';
                  const oferta = valor ? mapaOfertas.get(valor) : undefined;
                  const sit = situacao(c.chave);
                  const conflito = conflitos.get(c.chave);
                  const fora = foraDaPreferencia.has(c.chave);
                  const janela = janelas.has(c.chave);
                  const apontada = apontadas.has(c.chave);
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
                      className={`relative border-l border-slate-200 px-2 py-2 align-top ${apontada && !conflito ? 'outline outline-2 -outline-offset-2 outline-amber-600' : ''} ${conflito ? 'bg-if-vermelho-50 outline outline-2 -outline-offset-2 outline-if-vermelho-700' : ''} ${fora && !conflito ? 'bg-amber-50' : ''} ${janela && !valor ? 'bg-amber-50' : ''} ${sit === 'livre' ? 'bg-if-verde-50' : ''} ${sit === 'bloqueada' ? 'bg-if-vermelho-50' : ''} ${sobre === c.chave ? 'outline outline-2 -outline-offset-2 outline-if-verde-700' : ''}`}
                    >
                      {apontada && <span className="mb-1 block text-xs font-semibold text-amber-900"><span aria-hidden="true">◆ </span>Apontado na conferência</span>}
                      {oferta ? (
                        <>
                          <input type="hidden" name={c.campo} value={valor} />
                          <div
                            draggable
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setCaixaDocente(oferta.professorId);
                            }}
                            title="Clique com o botão direito para ver o horário do docente"
                            onDragStart={(e) => iniciar(e, oferta.id, c.chave)}
                            onDragEnd={() => {
                              setArrastando(null);
                              setSobre(null);
                            }}
                            className="flex cursor-grab select-none items-start justify-between gap-1 rounded border border-if-verde-700 bg-white px-2 py-1 text-xs active:cursor-grabbing"
                          >
                            <span>
                              <span aria-hidden="true">⠿ </span>
                              <span className="font-semibold">{oferta.disciplina}</span>
                              <span className="block text-slate-700">{oferta.professor}</span>
                              {conflito && (
                                <span className="mt-0.5 block font-semibold text-if-vermelho-700">
                                  <span aria-hidden="true">✖ </span>Conflito: {conflito.charAt(0).toLowerCase()}{conflito.slice(1)}
                                </span>
                              )}
                              {fora && (
                                <span className="mt-0.5 block font-semibold text-amber-800">
                                  <span aria-hidden="true">◐ </span>Fora da preferência do professor (referência)
                                </span>
                              )}
                              {recomendadas.get(c.chave)?.map((t) => (
                                <span key={t} className="mt-0.5 block font-semibold text-amber-800">
                                  <span aria-hidden="true">◐ </span>Recomendação: {t}
                                </span>
                              ))}
                            </span>
                            <span className="flex shrink-0 flex-col">
                            <button
                              type="button"
                              onClick={() => setCaixaDocente(oferta.professorId)}
                              aria-label={`Ver horário de ${oferta.professor}`}
                              title="Ver horário do docente (ou clique com o botão direito no cartão)"
                              className="inline-flex size-6 items-center justify-center rounded text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-if-verde-700"
                            >
                              <span aria-hidden="true">◷</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => mudar({ ...valores, [c.chave]: '' })}
                              aria-label={`Remover ${oferta.disciplina} do horário: ${c.rotulo}`}
                              title="Remover deste horário"
                              className="inline-flex size-6 shrink-0 items-center justify-center rounded text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-if-verde-700"
                            >
                              <span aria-hidden="true">✕</span>
                            </button>
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          {janela && (
                            <p className="mb-1 text-xs font-semibold text-amber-800">
                              <span aria-hidden="true">◐ </span>Janela entre aulas da turma
                            </p>
                          )}
                          <label htmlFor={c.campo} className="sr-only">
                            {c.rotulo}
                          </label>
                          <select
                            id={c.campo}
                            name={c.campo}
                            value={valor}
                            onChange={(e) => (e.target.value ? aplicar(e.target.value, c.chave, undefined) : mudar({ ...valores, [c.chave]: '' }))}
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
                        </>
                      )}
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
      {/* Alertas embaixo da grade, fixos na parte de baixo da janela enquanto a grade está na tela: aparecem sem rolar. */}
      <div className="sticky bottom-3 z-20 flex flex-col gap-2 [&>div:empty]:hidden">
        {estado?.mensagem && !editadoDesdeEnvio && <Alerta tipo={estado.sucesso ? 'sucesso' : 'erro'}>{estado.mensagem}</Alerta>}
        <div aria-live="assertive">{aviso && <Alerta tipo="erro">{aviso}</Alerta>}</div>
        <div aria-live="polite">{info && <Alerta tipo="info">{info}</Alerta>}</div>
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

      <details className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <summary className="min-h-11 cursor-pointer font-semibold text-slate-900">Versões salvas ({props.versoes.length})</summary>
        {props.versoes.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">Cada vez que você clica em &quot;Salvar grade&quot;, uma versão fica guardada aqui para consulta e restauração.</p>
        ) : (
          <ul className="mt-2 divide-y divide-slate-200 text-sm">
            {props.versoes.map((v) => (
              <li key={v.numero} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="font-semibold text-slate-900">Versão {v.numero}</span> · {dataHora(v.em)}
                  {v.autor ? ` · ${v.autor}` : ''} · {v.aulas} aula(s)
                  <span className="block text-slate-700">{v.resumo}</span>
                </span>
                <BotaoSecundario type="button" onClick={() => carregarVersao(v)}>
                  Carregar no editor
                </BotaoSecundario>
              </li>
            ))}
          </ul>
        )}
      </details>

      <PainelDocentes
        visao={visaoDocentes}
        blocos={props.blocos}
        dias={props.dias.map((nome, i) => ({ numero: i + 1, curto: nome.slice(0, 3) }))}
      />

      {caixaDocente && visaoDocentes.find((v) => v.id === caixaDocente) && (
        <CaixaDocente
          visao={visaoDocentes.find((v) => v.id === caixaDocente)!}
          blocos={props.blocos}
          dias={props.dias.map((nome, i) => ({ numero: i + 1, curto: nome.slice(0, 3) }))}
          onFechar={() => setCaixaDocente(null)}
        />
      )}
      {erroConferencia && <p role="alert" className="text-sm font-semibold text-if-vermelho-700">{erroConferencia}</p>}
      {conferencia && (
        <CaixaConferencia resultado={conferencia.resultado} em={conferencia.em} periodo={`?ano=${props.anoLetivo}&sem=${props.semestreLetivo}`} onFechar={() => setConferencia(null)} />
      )}
      {espiando && (
        <CaixaOutraTurma
          turmas={props.outrasTurmas}
          blocos={props.blocos}
          dias={props.dias.map((nome, i) => ({ numero: i + 1, curto: nome.slice(0, 3) }))}
          minhaGrade={Object.fromEntries(celulasPlanas.flatMap((c) => { const o = valores[c.chave] ? mapaOfertas.get(valores[c.chave]) : undefined; return o ? [[c.chave, o.professor]] : []; }))}
          onFechar={() => setEspiando(false)}
        />
      )}
    </form>

    <aside aria-label="Pontos de partida e disciplinas" className="min-w-0 space-y-3 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:overflow-y-auto">
      <section aria-labelledby="ajudas" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
        <h2 id="ajudas" className="text-sm font-semibold text-slate-900">
          Pontos de partida
        </h2>
        <p className="mt-0.5 text-xs text-slate-700">Preenchem só os horários vagos, sem salvar: revise e clique em &quot;Salvar grade&quot;.</p>
        <div className="mt-2 space-y-2">
          <div>
            <button type="button" onClick={distribuir} className={classeBotaoPequeno}>
              Distribuir automaticamente
            </button>
            <p className="mt-1 text-xs text-slate-600">Segunda a sexta, sem janelas, respeitando disponibilidades e outras turmas.</p>
          </div>
          {props.anteriores.length > 0 && (
            <div>
              <label htmlFor="grade-anterior" className="block text-xs font-semibold text-slate-800">
                Trazer a grade de
              </label>
              <div className="mt-1 flex gap-2">
                <select id="grade-anterior" value={origemAnterior} onChange={(e) => setOrigemAnterior(e.target.value)} className="min-h-10 min-w-0 flex-1 rounded-md border border-slate-400 bg-white px-2 text-sm text-slate-900 focus:border-if-verde-700 focus:outline-none focus:ring-2 focus:ring-if-verde-700">
                  {props.anteriores.map((a) => (
                    <option key={a.rotulo} value={a.rotulo}>
                      {a.rotulo}
                    </option>
                  ))}
                </select>
                <button type="button" onClick={importarAnterior} className={`${classeBotaoPequeno} !w-auto shrink-0`}>
                  Trazer
                </button>
              </div>
            </div>
          )}
          {props.copiaAnuais && (
            <div className="border-t border-slate-200 pt-2">
              <p className="text-xs font-semibold text-slate-800">Começar pelo 1º semestre</p>
              <FormularioCopiarAnuais turmaId={props.turmaId} anoLetivo={props.anoLetivo} semestreLetivo={props.semestreLetivo} />
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="lista-disciplinas" className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm" onDragOver={(e) => arrastando?.origem && e.preventDefault()} onDrop={aoSoltarNaLista}>
        <h2 id="lista-disciplinas" className="text-sm font-semibold text-slate-900">
          Disciplinas da turma
        </h2>
        <p className="mt-0.5 text-xs text-slate-700">Arraste até o horário desejado; o cartão sai da lista quando completa a carga semanal.</p>
        <details className="mb-2 text-xs text-slate-700">
          <summary className="min-h-8 cursor-pointer text-if-verde-800 underline underline-offset-2">Como usar</summary>
          <p className="mt-1">
            Cada disciplina precisa ter exatamente as aulas semanais da sua carga horária. Horários em verde estão livres; em vermelho (✖) não podem receber a aula (choque com outra turma, professor fora do campus ou indisponível): passe o mouse para ver o motivo. Para tirar uma aula, arraste-a de volta para esta lista ou use o ✕ do cartão. Sem mouse, escolha a disciplina na caixa dos horários vagos.
          </p>
        </details>
        <ul className="grid gap-2">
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
                className="cursor-grab select-none rounded-md border border-if-verde-700 bg-if-verde-50 px-3 py-2 text-sm text-slate-900 active:cursor-grabbing"
              >
                <span aria-hidden="true">⠿ </span>
                <span className="font-semibold">{o.disciplina}</span>
                <span className="block text-xs text-slate-700">{o.professor}</span>
                <span className="block text-xs text-slate-700">{o.previstas > 0 ? `faltam ${faltam} de ${o.previstas} aula(s) por semana` : `${n} aula(s) por semana`}</span>
              </li>
            );
          })}
        </ul>
        {estacionadas.length === 0 && (
          <p className="rounded-md border border-if-verde-700 bg-if-verde-50 p-2 text-sm font-semibold text-if-verde-800">
            <span aria-hidden="true">✔ </span>Todas as disciplinas estão com as aulas semanais completas.
          </p>
        )}
      </section>
    </aside>
    </div>
  );
}

export function FormularioCopiarAnuais(props: Contexto) {
  const router = useRouter();
  const [estado, acao, enviando] = useActionState<EstadoGrade | undefined, FormData>(copiarAnuaisDoPrimeiroSemestre, undefined);
  // Copiou: busca a grade nova do servidor para a tela acompanhar.
  useEffect(() => {
    if (estado?.sucesso) router.refresh();
  }, [estado, router]);
  return (
    <form action={acao} className="mt-1 space-y-2">
      {estado?.mensagem && (
        <p role="status" className={`text-xs ${estado.sucesso ? 'text-if-verde-800' : 'font-semibold text-if-vermelho-700'}`}>
          {estado.mensagem}
        </p>
      )}
      <CamposOcultos {...props} />
      <button type="submit" disabled={enviando} className={classeBotaoPequeno}>
        {enviando ? 'Copiando…' : 'Copiar aulas anuais do 1º semestre'}
      </button>
      <p className="text-xs text-slate-600">Grava direto nos horários ainda vagos (salvo e na grade oficial).</p>
    </form>
  );
}

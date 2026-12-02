/**
 * Recomendações para a montagem da grade sobre a carga de cada docente (não travam o salvamento):
 * 1. Três turnos seguidos: quem dá aula à noite (cursos superiores ou outros) não deve ter manhã e tarde no mesmo dia.
 * 2. Intervalo entre jornadas: depois de aula à noite, não é recomendável a 1ª aula da manhã do dia seguinte.
 * Funções puras; a tela passa as aulas atuais (inclusive as ainda não salvas) e os dias com aula à noite.
 */

export interface BlocoDaGrade {
  id: string;
  turno: string; // 'MANHA' | 'TARDE'
  ordem: number;
}

export type TipoRecomendacao = 'tres-turnos' | 'sem-descanso';

export interface Recomendacao {
  tipo: TipoRecomendacao;
  dia: number;
  texto: string;
}

const NOME_DIA_EXTENSO: Record<number, string> = { 1: 'segunda-feira', 2: 'terça-feira', 3: 'quarta-feira', 4: 'quinta-feira', 5: 'sexta-feira' };

/**
 * `aulas`: chaves "<dia>:<blocoId>" em que o docente dá aula neste sistema (todas as turmas).
 * `noites`: dias da semana (1 a 5) em que ele dá aula à noite fora daqui.
 */
export function recomendacoesDoDocente(aulas: ReadonlySet<string>, noites: ReadonlySet<number>, blocos: readonly BlocoDaGrade[]): Recomendacao[] {
  if (noites.size === 0) return [];
  const turnoDe = new Map(blocos.map((b) => [b.id, b]));
  const doDia = (dia: number) => [...aulas].filter((k) => k.startsWith(`${dia}:`)).map((k) => turnoDe.get(k.slice(k.indexOf(':') + 1))).filter((b): b is BlocoDaGrade => !!b);
  const r: Recomendacao[] = [];
  for (const dia of [1, 2, 3, 4, 5]) {
    const blocosDoDia = doDia(dia);
    if (noites.has(dia) && blocosDoDia.some((b) => b.turno === 'MANHA') && blocosDoDia.some((b) => b.turno === 'TARDE')) {
      r.push({ tipo: 'tres-turnos', dia, texto: `${NOME_DIA_EXTENSO[dia]}: manhã, tarde e noite seguidas (tem aula à noite).` });
    }
    if (noites.has(dia - 1) && blocosDoDia.some((b) => b.turno === 'MANHA' && b.ordem === 1)) {
      r.push({ tipo: 'sem-descanso', dia, texto: `${NOME_DIA_EXTENSO[dia]}: 1ª aula da manhã logo depois de aula à noite na ${NOME_DIA_EXTENSO[dia - 1]}.` });
    }
  }
  return r;
}

export interface DocenteDaVisao {
  id: string;
  nome: string;
  /** Leciona nesta turma (aparece primeiro). */
  daTurma: boolean;
  /** Aulas em OUTRAS turmas: chave "<dia>:<blocoId>" → nome da turma. */
  outras: Readonly<Record<string, string>>;
  /** Células em que não pode receber aula (indisponível ou fora do campus), já expandidas. */
  indisponiveis: readonly string[];
  /** Dias (1 a 5) com aula à noite fora deste sistema. */
  noites: readonly number[];
}

export type OrigemDaCelula = 'esta' | 'outra' | 'indisponivel';

export interface VisaoDoDocente {
  id: string;
  nome: string;
  daTurma: boolean;
  noites: readonly number[];
  /** Ocupação por célula: esta turma (com as alterações ainda não salvas), outra turma ou indisponível. */
  celulas: Map<string, { origem: OrigemDaCelula; texto: string }>;
  aulasNaSemana: number;
  recomendacoes: Recomendacao[];
}

/**
 * Visão consolidada de todos os docentes durante a edição: junta o que já está na grade das outras turmas com o que está
 * sendo montado nesta (`valores`: chave da célula → id da oferta; `professorDaOferta`: id da oferta → id do professor).
 */
export function montarVisaoDocentes(
  docentes: readonly DocenteDaVisao[],
  blocos: readonly BlocoDaGrade[],
  valores: Readonly<Record<string, string>>,
  professorDaOferta: ReadonlyMap<string, { professorId: string; disciplina: string }>,
  nomeDestaTurma: string,
): VisaoDoDocente[] {
  const nestaTurma = new Map<string, Map<string, string>>(); // professor → chave → disciplina
  for (const [chave, ofertaId] of Object.entries(valores)) {
    const o = ofertaId ? professorDaOferta.get(ofertaId) : undefined;
    if (!o) continue;
    if (!nestaTurma.has(o.professorId)) nestaTurma.set(o.professorId, new Map());
    nestaTurma.get(o.professorId)!.set(chave, o.disciplina);
  }
  return docentes.map((d) => {
    const celulas = new Map<string, { origem: OrigemDaCelula; texto: string }>();
    for (const k of d.indisponiveis) celulas.set(k, { origem: 'indisponivel', texto: 'indisponível ou fora do campus' });
    for (const [k, turma] of Object.entries(d.outras)) celulas.set(k, { origem: 'outra', texto: `aula na turma ${turma}` });
    for (const [k, disciplina] of nestaTurma.get(d.id) ?? []) celulas.set(k, { origem: 'esta', texto: `${disciplina} (${nomeDestaTurma})` });
    const aulas = new Set([...celulas].filter(([, v]) => v.origem !== 'indisponivel').map(([k]) => k));
    return { id: d.id, nome: d.nome, daTurma: d.daTurma, noites: d.noites, celulas, aulasNaSemana: aulas.size, recomendacoes: recomendacoesDoDocente(aulas, new Set(d.noites), blocos) };
  });
}

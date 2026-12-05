/**
 * Conferência das grades salvas de TODAS as turmas de um semestre: choques de horário do docente, aulas fora da disponibilidade,
 * recomendações de carga (três turnos seguidos, 1ª aula depois da noite) e a qualidade da grade de cada turma (janelas, dias sem
 * aula, dias com uma aula só). Funções puras; o servidor só busca os dados.
 */
import { chavesDeJanela, diasComUmaAula, diasSemAula, type CelulaDaGrade } from './distribuicao';
import { recomendacoesDoDocente } from './recomendacoes';

export interface BlocoConferencia {
  id: string;
  turno: string; // 'MANHA' | 'TARDE' | 'NOITE'
  ordem: number;
}
export interface TurmaConferencia {
  id: string;
  nome: string;
  noturna: boolean;
}
export interface AulaConferencia {
  turmaId: string;
  dia: number; // 1 = segunda … 5 = sexta
  blocoId: string;
  professorId: string;
  professorNome: string;
  disciplina: string;
}
export interface DisponibilidadeConferencia {
  /** Vazio = sem restrição. */
  diasNoCampus: ReadonlySet<number>;
  /** "<dia>:<blocoId>" → motivo. */
  indisponiveis: ReadonlyMap<string, string>;
}

export type GrupoAchado = 'choque' | 'indisponibilidade' | 'recomendacao' | 'turma';
export interface Achado {
  grupo: GrupoAchado;
  texto: string;
  turmaId?: string;
  /** Horários (`<dia>:<blocoId>`) que o achado aponta, por turma: o editor da grade destaca esses cartões. */
  celulas?: { turmaId: string; chave: string }[];
}

/** Horários que a conferência apontou numa turma (para destacar no editor da grade). */
export function celulasApontadas(resultado: ResultadoConferencia | null | undefined, turmaId: string): Set<string> {
  const r = new Set<string>();
  for (const a of resultado?.achados ?? []) for (const c of a.celulas ?? []) if (c.turmaId === turmaId) r.add(c.chave);
  return r;
}
export interface ResultadoConferencia {
  achados: Achado[];
  turmasConferidas: number;
  aulasConferidas: number;
}

export const NOME_GRUPO: Record<GrupoAchado, string> = {
  choque: 'Choques de horário',
  indisponibilidade: 'Fora da disponibilidade do docente',
  recomendacao: 'Recomendações de carga não seguidas',
  turma: 'Qualidade da grade de cada turma',
};

const DIA: Record<number, string> = { 1: 'segunda-feira', 2: 'terça-feira', 3: 'quarta-feira', 4: 'quinta-feira', 5: 'sexta-feira' };
const NOME_TURNO: Record<string, string> = { MANHA: 'Manhã', TARDE: 'Tarde', NOITE: 'Noite' };

export function conferirSemestre(params: {
  turmas: readonly TurmaConferencia[];
  blocos: readonly BlocoConferencia[];
  aulas: readonly AulaConferencia[];
  disponibilidades: ReadonlyMap<string, DisponibilidadeConferencia>;
}): ResultadoConferencia {
  const { turmas, blocos, aulas, disponibilidades } = params;
  const blocoPorId = new Map(blocos.map((b) => [b.id, b]));
  const turmaPorId = new Map(turmas.map((t) => [t.id, t]));
  const rotuloBloco = (id: string) => {
    const b = blocoPorId.get(id);
    return b ? `${'ABCDEFGH'[b.ordem - 1] ?? b.ordem} ${NOME_TURNO[b.turno] ?? b.turno}` : id;
  };
  const achados: Achado[] = [];
  const chave = (a: { dia: number; blocoId: string }) => `${a.dia}:${a.blocoId}`;

  // 1. Choques: o mesmo docente em duas turmas no mesmo horário.
  const porHorario = new Map<string, AulaConferencia[]>();
  for (const a of aulas) porHorario.set(`${a.professorId}|${chave(a)}`, [...(porHorario.get(`${a.professorId}|${chave(a)}`) ?? []), a]);
  for (const grupo of porHorario.values()) {
    if (new Set(grupo.map((a) => a.turmaId)).size < 2) continue;
    const a = grupo[0]!;
    const onde = grupo.map((x) => `${turmaPorId.get(x.turmaId)?.nome ?? '?'} (${x.disciplina})`).join(' e ');
    achados.push({ grupo: 'choque', texto: `${a.professorNome} tem aulas ao mesmo tempo na ${DIA[a.dia]}, ${rotuloBloco(a.blocoId)}: ${onde}.`, turmaId: a.turmaId, celulas: grupo.map((x) => ({ turmaId: x.turmaId, chave: chave(x) })) });
  }

  // 2. Aulas fora dos dias no campus ou em horário indisponível.
  for (const a of aulas) {
    const d = disponibilidades.get(a.professorId);
    if (!d) continue;
    const turma = turmaPorId.get(a.turmaId)?.nome ?? '?';
    const motivo = d.indisponiveis.get(chave(a));
    if (motivo !== undefined) {
      achados.push({ grupo: 'indisponibilidade', texto: `${a.professorNome} está indisponível na ${DIA[a.dia]}, ${rotuloBloco(a.blocoId)}${motivo ? ` (${motivo})` : ''}, mas tem aula em ${turma} (${a.disciplina}).`, turmaId: a.turmaId, celulas: [{ turmaId: a.turmaId, chave: chave(a) }] });
    } else if (d.diasNoCampus.size > 0 && !d.diasNoCampus.has(a.dia)) {
      achados.push({ grupo: 'indisponibilidade', texto: `${a.professorNome} não está no campus na ${DIA[a.dia]}, mas tem aula em ${turma} (${a.disciplina}).`, turmaId: a.turmaId, celulas: [{ turmaId: a.turmaId, chave: chave(a) }] });
    }
  }

  // 3. Recomendações de carga, por docente: as noites vêm das aulas dos blocos noturnos.
  const porProfessor = new Map<string, AulaConferencia[]>();
  for (const a of aulas) porProfessor.set(a.professorId, [...(porProfessor.get(a.professorId) ?? []), a]);
  for (const lista of porProfessor.values()) {
    const noturnas = lista.filter((a) => blocoPorId.get(a.blocoId)?.turno === 'NOITE');
    const noites = new Set(noturnas.map((a) => a.dia));
    const diurnas = new Set(lista.filter((a) => blocoPorId.get(a.blocoId)?.turno !== 'NOITE').map(chave));
    for (const r of recomendacoesDoDocente(diurnas, noites, blocos)) {
      achados.push({ grupo: 'recomendacao', texto: `${lista[0]!.professorNome}, ${r.texto}` });
    }
  }

  // 4. Qualidade da grade de cada turma (só as que já têm aulas).
  let turmasConferidas = 0;
  for (const t of turmas) {
    const dela = aulas.filter((a) => a.turmaId === t.id);
    if (dela.length === 0) continue;
    turmasConferidas++;
    const usados = blocos.filter((b) => (b.turno === 'NOITE') === t.noturna);
    const celulas: CelulaDaGrade[] = [1, 2, 3, 4, 5].flatMap((dia) =>
      usados.map((b) => ({ chave: `${dia}:${b.id}`, dia, turno: b.turno, ordem: usados.filter((x) => x.turno === b.turno).findIndex((x) => x.id === b.id) })),
    );
    const valores = Object.fromEntries(dela.map((a) => [chave(a), a.professorId]));
    const janelas = chavesDeJanela(valores, celulas);
    for (const k of [...janelas].sort()) {
      const [dia, blocoId] = k.split(':');
      achados.push({ grupo: 'turma', texto: `${t.nome}: janela na ${DIA[Number(dia)]}, ${rotuloBloco(blocoId!)} (horário vago entre aulas).`, turmaId: t.id, celulas: [{ turmaId: t.id, chave: k }] });
    }
    if (!t.noturna) {
      const sem = diasSemAula(valores, celulas);
      if (sem.length) achados.push({ grupo: 'turma', texto: `${t.nome}: sem aula na ${sem.map((d) => DIA[d]).join(', ')} (só períodos especiais deixam dia vago).`, turmaId: t.id });
      const uma = diasComUmaAula(valores, celulas);
      if (uma.length) achados.push({ grupo: 'turma', texto: `${t.nome}: só uma aula na ${uma.map((d) => DIA[d]).join(', ')} (a turma vem ao campus por uma aula).`, turmaId: t.id });
    }
  }

  return { achados, turmasConferidas, aulasConferidas: aulas.length };
}

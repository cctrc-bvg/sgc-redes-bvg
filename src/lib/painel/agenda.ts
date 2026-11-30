/**
 * Agenda do painel. Professor: a semana (aulas, sem-aula, eventos e mudanças). Funções puras e testáveis; o
 * servidor (servidor.ts) só busca os dados.
 */
import { codigoBloco, descreverBloco, formatarData, posicaoNoDia, somarDias, type BlocoDia } from '@/lib/ausencias/regras';
import { diaDaGradeNaData, NOME_DIA_EXTENSO } from '@/lib/grade/regras';

const SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const diaDaSemana = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();

/** Segunda-feira da semana mostrada: a atual de segunda a sexta; no fim de semana, a próxima. */
export function inicioDaSemana(hojeISO: string): string {
  const d = diaDaSemana(hojeISO);
  if (d === 6) return somarDias(hojeISO, 2);
  if (d === 0) return somarDias(hojeISO, 1);
  return somarDias(hojeISO, 1 - d);
}

export interface EventoAgenda {
  inicio: string;
  fim: string;
  titulo: string;
  suspende: boolean;
}

export interface CelulaAgenda {
  diaSemana: number;
  bloco: BlocoDia;
  turma: string;
  disciplina: string;
}

export interface MudancaAgenda {
  dataISO: string;
  turma: string;
  bloco: string;
  tipo: 'substituicao' | 'adiantamento';
  detalhe: string;
}

export interface AulaDoDia {
  horario: string;
  /** Hora de início ("07:30"), para a lista compacta. */
  inicio: string;
  turma: string;
  disciplina: string;
  /** O próprio docente registrou ausência nesta aula. */
  ausente: boolean;
}

export interface DiaDaAgenda {
  dataISO: string;
  rotulo: string;
  ehHoje: boolean;
  /** Motivo de não haver aula (feriado, suspensão); null em dia com grade. */
  semAula: string | null;
  /** Sábado letivo: qual grade vale. */
  gradeDe: string | null;
  eventos: string[];
  /** Período especial em vigor no dia (a grade das turmas dele pode ser outra). */
  periodoEspecial: string | null;
  aulas: AulaDoDia[];
  mudancas: MudancaAgenda[];
}

/** Grade especial vigente numa data (período especial): as turmas listadas deixam a grade normal e seguem estas células. */
export interface EspecialDoDia {
  turmas: ReadonlySet<string>;
  /** Células do próprio docente nessas turmas, no dia da grade. */
  celulas: readonly CelulaAgenda[];
  /** Nome do período, para avisar o docente. */
  periodo: string;
}

export interface EntradaSemana {
  hojeISO: string;
  /** Segunda-feira da semana a mostrar; sem isso, a semana de `hojeISO`. */
  inicio?: string;
  sabados: ReadonlyMap<string, number>;
  eventos: readonly EventoAgenda[];
  /** Células do docente por período "ano.semestre" (a semana pode cruzar o fim de semestre). */
  celulas: ReadonlyMap<string, readonly CelulaAgenda[]>;
  /** Blocos com ausência registrada pelo docente, por data (códigos M1…T4). */
  ausencias: ReadonlyMap<string, ReadonlySet<string>>;
  mudancas: readonly MudancaAgenda[];
  /** Grade especial por data (G14: só nas turmas que têm grade especial no período). */
  especiais?: ReadonlyMap<string, EspecialDoDia>;
}

export const chavePeriodo = (iso: string) => `${iso.slice(0, 4)}.${Number(iso.slice(5, 7)) <= 6 ? 1 : 2}`;

/** Células normais do semestre, trocando as das turmas com grade especial pela grade especial do dia. */
function celulasDoDia(e: EntradaSemana, dataISO: string): readonly CelulaAgenda[] {
  const normais = e.celulas.get(chavePeriodo(dataISO)) ?? [];
  const esp = e.especiais?.get(dataISO);
  if (!esp) return normais;
  return [...normais.filter((c) => !esp.turmas.has(c.turma)), ...esp.celulas];
}

/** Monta a semana do docente: segunda a sexta, mais sábado e domingo quando são letivos ou têm mudança. */
export function montarSemana(e: EntradaSemana): DiaDaAgenda[] {
  const inicio = e.inicio ?? inicioDaSemana(e.hojeISO);
  const datas = [0, 1, 2, 3, 4, 5, 6].map((n) => somarDias(inicio, n));
  const dias: DiaDaAgenda[] = [];
  for (const dataISO of datas) {
    const sabado = [0, 6].includes(diaDaSemana(dataISO)); // sábado ou domingo
    const mudancas = e.mudancas.filter((m) => m.dataISO === dataISO);
    if (sabado && !e.sabados.has(dataISO) && mudancas.length === 0) continue;
    const doDia = e.eventos.filter((ev) => ev.inicio <= dataISO && ev.fim >= dataISO);
    const suspensao = doDia.find((ev) => ev.suspende);
    const grade = suspensao ? null : diaDaGradeNaData(dataISO, e.sabados);
    const ausentes = e.ausencias.get(dataISO) ?? new Set<string>();
    const aulas =
      grade === null
        ? []
        : [...celulasDoDia(e, dataISO)]
            .filter((c) => c.diaSemana === grade)
            .sort((a, b) => posicaoNoDia(a.bloco) - posicaoNoDia(b.bloco))
            .map((c) => ({ horario: descreverBloco(c.bloco), inicio: c.bloco.horaInicio, turma: c.turma, disciplina: c.disciplina, ausente: ausentes.has(codigoBloco(c.bloco)) }));
    dias.push({
      dataISO,
      rotulo: `${SEMANA[diaDaSemana(dataISO)]}, ${formatarData(dataISO).slice(0, 5)}`,
      ehHoje: dataISO === e.hojeISO,
      semAula: suspensao ? suspensao.titulo : grade === null ? 'Sem aula' : null,
      gradeDe: sabado && grade !== null ? NOME_DIA_EXTENSO[grade] : null,
      eventos: doDia.filter((ev) => ev !== suspensao).map((ev) => ev.titulo),
      periodoEspecial: grade === null ? null : (e.especiais?.get(dataISO)?.periodo ?? null),
      aulas,
      mudancas,
    });
  }
  return dias;
}

/** Título do evento: "Tipo: descrição", sem repetir quando a descrição já começa pelo tipo. */
export function tituloDoEvento(nomeTipo: string, descricao: string | null): string {
  if (!descricao) return nomeTipo;
  const base = (t: string) => t.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[^a-z ]/g, '').split(' ').slice(0, 2).join(' ');
  return base(descricao) === base(nomeTipo) ? descricao : `${nomeTipo}: ${descricao}`;
}

/** Eventos dos próximos dias, para a agenda dos demais perfis. */
export function proximosEventos(eventos: readonly EventoAgenda[], hojeISO: string, dias = 30, limite = 6): EventoAgenda[] {
  const ate = somarDias(hojeISO, dias);
  return eventos
    .filter((e) => e.fim >= hojeISO && e.inicio <= ate)
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .slice(0, limite);
}

/** "25/11" ou "25/11 a 28/11". */
export function periodoCurto(e: Pick<EventoAgenda, 'inicio' | 'fim'>): string {
  const a = formatarData(e.inicio).slice(0, 5);
  return e.fim === e.inicio ? a : `${a} a ${formatarData(e.fim).slice(0, 5)}`;
}

export interface DiaDaSemanaCoord {
  dataISO: string;
  rotulo: string;
  ehHoje: boolean;
  ausencias: number;
  /** Ausências do dia ainda sem decisão. */
  pendentes: number;
  eventos: { titulo: string; suspende: boolean }[];
}

/** NR08: a semana (segunda a sexta) da Coordenação, dia a dia: ausências, pendências e eventos do calendário. */
export function resumoDaSemana(
  hojeISO: string,
  ausencias: readonly { dataISO: string; pendente: boolean }[],
  eventos: readonly EventoAgenda[],
): DiaDaSemanaCoord[] {
  const inicio = inicioDaSemana(hojeISO);
  return [0, 1, 2, 3, 4].map((i) => {
    const dataISO = somarDias(inicio, i);
    const doDia = ausencias.filter((a) => a.dataISO === dataISO);
    return {
      dataISO,
      rotulo: `${SEMANA[diaDaSemana(dataISO)]}, ${formatarData(dataISO).slice(0, 5)}`,
      ehHoje: dataISO === hojeISO,
      ausencias: doDia.length,
      pendentes: doDia.filter((a) => a.pendente).length,
      eventos: eventos.filter((e) => e.inicio <= dataISO && dataISO <= e.fim).map((e) => ({ titulo: e.titulo, suspende: e.suspende })),
    };
  });
}

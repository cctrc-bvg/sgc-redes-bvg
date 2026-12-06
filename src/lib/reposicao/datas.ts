/**
 * Datas candidatas para repor uma aula: dias letivos até o prazo em que a turma e o docente têm o mesmo bloco livre
 * na grade normal. É só uma indicação (não considera ausências, substituições e grades especiais já lançadas).
 */
import { diaDaGradeNaData } from '@/lib/grade/regras';

export interface DataCandidata {
  dataISO: string;
  /** Blocos em que a turma e o docente estão livres (códigos como M1, T2). */
  blocos: string[];
}

export function datasCandidatasDeReposicao(e: {
  letivos: readonly string[];
  sabadosLetivos: ReadonlyMap<string, number>;
  /** Blocos que a turma usa (id → código). */
  blocosDaTurma: ReadonlyMap<string, string>;
  /** Células ocupadas da turma e do docente na data (grade do semestre dela): `${diaSemana}|${blocoId}`. */
  ocupadosNaData: (dataISO: string) => { turma: ReadonlySet<string>; docente: ReadonlySet<string> };
  /** Primeiro e último dia aceitos (inclusive). */
  desdeISO: string;
  ateISO: string;
  limite?: number;
}): DataCandidata[] {
  const achadas: DataCandidata[] = [];
  for (const d of e.letivos) {
    if (d < e.desdeISO || d > e.ateISO) continue;
    const dia = diaDaGradeNaData(d, e.sabadosLetivos);
    if (dia === null) continue;
    const { turma, docente } = e.ocupadosNaData(d);
    const livres = [...e.blocosDaTurma].filter(([id]) => !turma.has(`${dia}|${id}`) && !docente.has(`${dia}|${id}`)).map(([, codigo]) => codigo);
    if (livres.length > 0) achadas.push({ dataISO: d, blocos: livres });
    if (achadas.length >= (e.limite ?? 5)) break;
  }
  return achadas;
}

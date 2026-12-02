import { MESES, nomeEtapa, type Intervalo } from '@/lib/calendario/regras';

export interface RecorteImpressao {
  /** Primeiro e último mês (1 a 12) impressos. */
  de: number;
  ate: number;
  /** Ex.: "Etapa N2", "1º semestre", "abril a junho"; null = ano inteiro. */
  titulo: string | null;
  /** Limites em datas (AAAA-MM-DD), para filtrar eventos e sábados. */
  inicio: string;
  fim: string;
}

const mesDe = (iso: string, ano: number, padrao: number) => (Number(iso.slice(0, 4)) === ano ? Number(iso.slice(5, 7)) : padrao);
const lerMes = (v: unknown) => (typeof v === 'string' && /^(?:[1-9]|1[0-2])$/.test(v) ? Number(v) : null);
const dois = (n: number) => String(n).padStart(2, '0');
const ultimoDia = (ano: number, mes: number) => new Date(Date.UTC(ano, mes, 0)).getUTCDate();

/**
 * Que parte do ano imprimir: um mês, um intervalo de meses, um semestre (1 ou 2) ou uma etapa (1 a 4).
 * Etapa e semestre usam as datas cadastradas no calendário; sem elas, o semestre cai em jan–jun / jul–dez e a etapa
 * pedida sem cadastro imprime o ano inteiro. Parâmetros inválidos também imprimem o ano inteiro.
 */
export function recorteDeImpressao(
  params: { de?: string; ate?: string; etapa?: string; sem?: string },
  ano: number,
  etapas: readonly (Intervalo | null)[],
  semestres: readonly (Intervalo | null)[],
): RecorteImpressao {
  const montar = (de: number, ate: number, titulo: string | null): RecorteImpressao => ({
    de,
    ate,
    titulo,
    inicio: `${ano}-${dois(de)}-01`,
    fim: `${ano}-${dois(ate)}-${dois(ultimoDia(ano, ate))}`,
  });
  const anoTodo = montar(1, 12, null);

  if (/^[1-4]$/.test(params.etapa ?? '')) {
    const n = Number(params.etapa);
    const e = etapas[n - 1];
    return e ? montar(mesDe(e.inicio, ano, 1), mesDe(e.fim, ano, 12), `Etapa ${nomeEtapa(n)}`) : anoTodo;
  }
  if (params.sem === '1' || params.sem === '2') {
    const n = Number(params.sem);
    const s = semestres[n - 1];
    if (s) return montar(mesDe(s.inicio, ano, 1), mesDe(s.fim, ano, 12), `${n}º semestre`);
    return n === 1 ? montar(1, 6, '1º semestre') : montar(7, 12, '2º semestre');
  }
  const de = lerMes(params.de);
  if (de !== null) {
    const ate = lerMes(params.ate) ?? de;
    const [a, b] = de <= ate ? [de, ate] : [ate, de];
    return montar(a, b, a === b ? MESES[a - 1] : `${MESES[a - 1]} a ${MESES[b - 1]}`);
  }
  return anoTodo;
}

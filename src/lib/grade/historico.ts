/** Histórico para desfazer e refazer (Ctrl+Z / Ctrl+Y): o estado atual, o que veio antes e o que foi desfeito. */
export interface Historico<T> {
  atual: T;
  passado: readonly T[];
  futuro: readonly T[];
}

export const LIMITE_HISTORICO = 100;

export const novoHistorico = <T,>(atual: T): Historico<T> => ({ atual, passado: [], futuro: [] });

/** Registra uma alteração: o atual vai para o passado e o "refazer" é descartado. Valor igual ao atual é ignorado. */
export function empurrar<T>(h: Historico<T>, novo: T, iguais: (a: T, b: T) => boolean = Object.is): Historico<T> {
  if (iguais(h.atual, novo)) return h;
  return { atual: novo, passado: [...h.passado, h.atual].slice(-LIMITE_HISTORICO), futuro: [] };
}

export function desfazer<T>(h: Historico<T>): Historico<T> {
  if (h.passado.length === 0) return h;
  return { atual: h.passado[h.passado.length - 1], passado: h.passado.slice(0, -1), futuro: [h.atual, ...h.futuro] };
}

export function refazer<T>(h: Historico<T>): Historico<T> {
  if (h.futuro.length === 0) return h;
  return { atual: h.futuro[0], passado: [...h.passado, h.atual], futuro: h.futuro.slice(1) };
}

/** Igualdade de duas grades (chave → ofertaId), ignorando células vazias. */
export function mesmaGrade(a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): boolean {
  const ka = Object.keys(a).filter((k) => a[k]);
  const kb = Object.keys(b).filter((k) => b[k]);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
}

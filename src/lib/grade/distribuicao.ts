import { motivoDeBloqueio, type OfertaArrastavel } from '@/lib/grade/arrastar';

export interface CelulaDaGrade {
  chave: string; // "<dia>:<blocoId>"
  dia: number;
  turno: string;
  ordem: number; // posição do bloco no dia (0, 1, 2…), para preferir aulas seguidas
}

export interface OfertaADistribuir extends OfertaArrastavel {
  id: string;
  faltam: number; // aulas semanais ainda sem horário
}

export interface ResultadoDistribuicao {
  valores: Record<string, string>;
  colocadas: number;
  faltaram: { ofertaId: string; faltam: number }[];
}

/**
 * Distribuição inicial da grade, só nas células vagas (nunca mexe no que já está preenchido).
 * Respeita os bloqueios (choque com outras turmas, dias fora do campus, indisponibilidades) e usa heurísticas simples:
 * - atende primeiro a disciplina com menos horários possíveis;
 * - espalha as aulas em dias diferentes, no máximo 2 por dia e, se forem 2, seguidas;
 * - prefere o turno em que a turma já tem aulas, para não abrir janelas.
 * É um ponto de partida: a Coordenação revisa e ajusta antes de salvar.
 */
export function distribuirAutomaticamente(params: {
  valores: Readonly<Record<string, string>>;
  celulas: readonly CelulaDaGrade[];
  ofertas: readonly OfertaADistribuir[];
  bloqueios: Readonly<Record<string, string>>;
}): ResultadoDistribuicao {
  const valores = { ...params.valores };
  const mapa = new Map(params.ofertas.map((o) => [o.id, o]));
  const porChave = new Map(params.celulas.map((c) => [c.chave, c]));
  const vagas = () => params.celulas.filter((c) => !valores[c.chave]);
  const possiveis = (o: OfertaADistribuir) => vagas().filter((c) => !motivoDeBloqueio(o.id, c.chave, mapa, params.bloqueios));

  const fila = params.ofertas.filter((o) => o.faltam > 0).sort((a, b) => possiveis(a).length / a.faltam - possiveis(b).length / b.faltam);
  const faltaram: ResultadoDistribuicao['faltaram'] = [];
  let colocadas = 0;

  for (const o of fila) {
    let restam = o.faltam;
    while (restam > 0) {
      const candidatas = possiveis(o);
      if (candidatas.length === 0) break;
      const dela = Object.entries(valores).filter(([, v]) => v === o.id).map(([k]) => porChave.get(k)!).filter(Boolean);
      const turnosComAula = new Set(Object.entries(valores).filter(([, v]) => v).map(([k]) => porChave.get(k)?.turno));
      const pontos = (c: CelulaDaGrade) => {
        const noDia = dela.filter((d) => d.dia === c.dia);
        if (noDia.length >= 2) return Infinity;
        let p = noDia.length * 10; // espalhar em dias diferentes
        if (noDia.length === 1) p += noDia.some((d) => d.turno === c.turno && Math.abs(d.ordem - c.ordem) === 1) ? -8 : 20; // 2ª aula do dia: seguida
        if (turnosComAula.size > 0 && !turnosComAula.has(c.turno)) p += 5;
        return p + c.ordem * 0.01;
      };
      const melhor = candidatas.map((c) => ({ c, p: pontos(c) })).filter((x) => x.p !== Infinity).sort((a, b) => a.p - b.p)[0];
      if (!melhor) break;
      valores[melhor.c.chave] = o.id;
      colocadas++;
      restam--;
    }
    if (restam > 0) faltaram.push({ ofertaId: o.id, faltam: restam });
  }
  return { valores, colocadas, faltaram };
}

/**
 * Aplica uma grade de outro período: só nas células vagas e só onde a disciplina pode ficar (sem bloqueio).
 * `anterior`: chave → ofertaId já convertido para as ofertas do período atual.
 */
export function aplicarGradeAnterior(params: {
  valores: Readonly<Record<string, string>>;
  anterior: Readonly<Record<string, string>>;
  ofertas: ReadonlyMap<string, OfertaArrastavel>;
  bloqueios: Readonly<Record<string, string>>;
  /** Aulas semanais previstas por oferta: não traz mais aulas do que a carga horária permite. */
  previstas?: ReadonlyMap<string, number>;
}): { valores: Record<string, string>; aplicadas: number; puladas: number } {
  const valores = { ...params.valores };
  const tem = new Map<string, number>();
  for (const v of Object.values(valores)) if (v) tem.set(v, (tem.get(v) ?? 0) + 1);
  let aplicadas = 0;
  let puladas = 0;
  for (const [chave, ofertaId] of Object.entries(params.anterior)) {
    if (!ofertaId || valores[chave]) continue;
    const limite = params.previstas?.get(ofertaId) ?? 0;
    if (motivoDeBloqueio(ofertaId, chave, params.ofertas, params.bloqueios) || (limite > 0 && (tem.get(ofertaId) ?? 0) >= limite)) {
      puladas++;
      continue;
    }
    valores[chave] = ofertaId;
    tem.set(ofertaId, (tem.get(ofertaId) ?? 0) + 1);
    aplicadas++;
  }
  return { valores, aplicadas, puladas };
}

/** Converte as células do período anterior (por disciplina) para as ofertas do período atual; ignora disciplinas sem oferta agora. */
export function converterGradeAnterior(
  celulas: readonly { chave: string; disciplinaId: string }[],
  ofertaPorDisciplina: ReadonlyMap<string, string>,
): { anterior: Record<string, string>; semOferta: number } {
  const anterior: Record<string, string> = {};
  let semOferta = 0;
  for (const c of celulas) {
    const oferta = ofertaPorDisciplina.get(c.disciplinaId);
    if (oferta) anterior[c.chave] = oferta;
    else semOferta++;
  }
  return { anterior, semOferta };
}

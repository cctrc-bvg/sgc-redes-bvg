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
  /** Horários vagos entre duas aulas da turma no mesmo dia e turno. */
  janelas: number;
  /** Dias em que a turma teria uma única aula (vem ao campus por uma aula só). */
  diasComUmaAula: number[];
  /** Dias da semana sem nenhuma aula (a turma deve ter aula de segunda a sexta; só períodos especiais deixam dia vago). */
  diasSemAula: number[];
}

/**
 * Chaves das janelas: horários vagos entre a primeira e a última aula da turma no mesmo dia. A conta atravessa os turnos
 * (manhã e tarde formam uma sequência só): vago entre a última aula da manhã e a primeira da tarde é janela. O intervalo
 * de almoço não é horário da grade, então manhã cheia seguida de tarde cheia não tem janela.
 */
export function chavesDeJanela(valores: Readonly<Record<string, string>>, celulas: readonly CelulaDaGrade[]): Set<string> {
  const dias = new Map<number, CelulaDaGrade[]>();
  for (const c of celulas) dias.set(c.dia, [...(dias.get(c.dia) ?? []), c]);
  const janelas = new Set<string>();
  for (const g of dias.values()) {
    const seq = [...g].sort((a, b) => a.turno.localeCompare(b.turno) || a.ordem - b.ordem);
    const ocupadas = seq.map((c, i) => (valores[c.chave] ? i : -1)).filter((i) => i >= 0);
    if (ocupadas.length < 2) continue;
    const [min, max] = [ocupadas[0]!, ocupadas[ocupadas.length - 1]!];
    seq.forEach((c, i) => {
      if (i > min && i < max && !valores[c.chave]) janelas.add(c.chave);
    });
  }
  return janelas;
}

/** Dias da grade (segunda a sexta) em que a turma não tem nenhuma aula. */
export function diasSemAula(valores: Readonly<Record<string, string>>, celulas: readonly CelulaDaGrade[]): number[] {
  const comAula = new Set(celulas.filter((c) => valores[c.chave]).map((c) => c.dia));
  return [...new Set(celulas.map((c) => c.dia))].filter((d) => !comAula.has(d)).sort((a, b) => a - b);
}

/** Dias em que a turma tem exatamente uma aula. */
export function diasComUmaAula(valores: Readonly<Record<string, string>>, celulas: readonly CelulaDaGrade[]): number[] {
  const porDia = new Map<number, number>();
  for (const c of celulas) if (valores[c.chave]) porDia.set(c.dia, (porDia.get(c.dia) ?? 0) + 1);
  return [...porDia].filter(([, n]) => n === 1).map(([d]) => d).sort((a, b) => a - b);
}

/**
 * Custo de uma grade para a turma (quanto menor, melhor). Premia o aproveitamento máximo da turma no campus:
 * aulas em TODOS os dias da semana (dia sem aula só em período especial: custo altíssimo), nenhuma janela entre aulas,
 * nenhum dia com uma aula só, aulas distribuídas por igual entre os dias, turnos começando no 1º horário e aulas da
 * mesma disciplina juntas quando caem no mesmo dia.
 */
export function custoDaGrade(valores: Readonly<Record<string, string>>, celulas: readonly CelulaDaGrade[]): number {
  let custo = chavesDeJanela(valores, celulas).size * 40 + diasComUmaAula(valores, celulas).length * 60 + diasSemAula(valores, celulas).length * 500;
  const grupos = new Map<string, CelulaDaGrade[]>();
  const porDia = new Map<number, number>();
  for (const c of celulas) {
    if (valores[c.chave]) porDia.set(c.dia, (porDia.get(c.dia) ?? 0) + 1);
    grupos.set(`${c.dia}|${c.turno}`, [...(grupos.get(`${c.dia}|${c.turno}`) ?? []), c]);
  }
  for (const n of porDia.values()) custo += n * n * 1.5; // equilibra o número de aulas entre os dias
  const diasPorTurno = new Map<number, Set<string>>();
  for (const g of grupos.values()) {
    const ocupadas = g.filter((c) => valores[c.chave]);
    if (ocupadas.length === 0) continue;
    if (Math.min(...ocupadas.map((c) => c.ordem)) > 0) custo += 6; // turno que não começa no 1º horário
    diasPorTurno.set(g[0].dia, (diasPorTurno.get(g[0].dia) ?? new Set()).add(g[0].turno));
    // mesma disciplina duas vezes no dia, mas separadas
    const porOferta = new Map<string, number[]>();
    for (const c of ocupadas) porOferta.set(valores[c.chave], [...(porOferta.get(valores[c.chave]) ?? []), c.ordem]);
    for (const ordens of porOferta.values()) if (ordens.length > 1 && Math.max(...ordens) - Math.min(...ordens) !== ordens.length - 1) custo += 15;
  }
  for (const turnos of diasPorTurno.values()) if (turnos.size > 1) custo += 4; // dia com manhã e tarde
  return custo;
}

/**
 * Distribuição inicial da grade, só nas células vagas (nunca mexe no que já está preenchido).
 * Respeita os bloqueios (choque com outras turmas, dias fora do campus, indisponibilidades) e no máximo 2 aulas da mesma
 * disciplina por dia. Procura o melhor aproveitamento da turma (ver `custoDaGrade`): aulas de segunda a sexta, sem janelas
 * desnecessárias e sem a turma vir ao campus por uma aula só. Primeiro coloca cada aula onde o custo cresce menos; depois tenta realocar e trocar as aulas
 * colocadas por ela enquanto o custo diminuir. É um ponto de partida: a Coordenação revisa e ajusta antes de salvar.
 */
export function distribuirAutomaticamente(params: {
  valores: Readonly<Record<string, string>>;
  celulas: readonly CelulaDaGrade[];
  ofertas: readonly OfertaADistribuir[];
  bloqueios: Readonly<Record<string, string>>;
}): ResultadoDistribuicao {
  const valores: Record<string, string> = { ...params.valores };
  const mapa = new Map(params.ofertas.map((o) => [o.id, o]));
  const porChave = new Map(params.celulas.map((c) => [c.chave, c]));
  const proprias = new Set<string>(); // células preenchidas por esta função
  const pode = (ofertaId: string, c: CelulaDaGrade, ignorar?: string) => {
    if (valores[c.chave] && c.chave !== ignorar) return false;
    if (motivoDeBloqueio(ofertaId, c.chave, mapa, params.bloqueios)) return false;
    const mesmoDia = Object.entries(valores).filter(([k, v]) => v === ofertaId && k !== ignorar && porChave.get(k)?.dia === c.dia).length;
    return mesmoDia < 2;
  };
  const vagasPossiveis = (o: OfertaADistribuir) => params.celulas.filter((c) => pode(o.id, c));

  const fila = params.ofertas.filter((o) => o.faltam > 0).sort((a, b) => vagasPossiveis(a).length / a.faltam - vagasPossiveis(b).length / b.faltam);
  const faltaram: ResultadoDistribuicao['faltaram'] = [];
  let colocadas = 0;
  for (const o of fila) {
    let restam = o.faltam;
    while (restam > 0) {
      let melhor: CelulaDaGrade | null = null;
      let menor = Infinity;
      for (const [i, c] of params.celulas.entries()) {
        if (!pode(o.id, c)) continue;
        valores[c.chave] = o.id;
        const custo = custoDaGrade(valores, params.celulas) + i * 0.001;
        delete valores[c.chave];
        if (custo < menor) {
          menor = custo;
          melhor = c;
        }
      }
      if (!melhor) break;
      valores[melhor.chave] = o.id;
      proprias.add(melhor.chave);
      colocadas++;
      restam--;
    }
    if (restam > 0) faltaram.push({ ofertaId: o.id, faltam: restam });
  }

  // Busca local: realoca ou troca aulas colocadas aqui enquanto o custo da turma diminuir.
  let custoAtual = custoDaGrade(valores, params.celulas);
  for (let passo = 0; passo < 60; passo++) {
    let melhorou = false;
    for (const origem of [...proprias]) {
      const ofertaId = valores[origem];
      if (!ofertaId) continue;
      for (const destino of params.celulas) {
        if (destino.chave === origem) continue;
        const ocupante = valores[destino.chave];
        if (ocupante && !proprias.has(destino.chave)) continue;
        // realocar para vaga, ou trocar com outra aula colocada aqui
        const antes = { o: valores[origem], d: valores[destino.chave] };
        delete valores[origem];
        const cOrigem = porChave.get(origem)!;
        const cabeIda = !ocupante ? pode(ofertaId, destino) : (() => { delete valores[destino.chave]; const r = pode(ofertaId, destino); valores[destino.chave] = ocupante; return r; })();
        const cabeVolta = !ocupante || pode(ocupante, cOrigem);
        if (cabeIda && cabeVolta) {
          if (ocupante) valores[origem] = ocupante;
          valores[destino.chave] = ofertaId;
          const novo = custoDaGrade(valores, params.celulas);
          if (novo < custoAtual - 1e-9) {
            custoAtual = novo;
            melhorou = true;
            proprias.delete(origem);
            proprias.add(destino.chave);
            if (ocupante) proprias.add(origem);
            break;
          }
        }
        // desfaz
        if (antes.d) valores[destino.chave] = antes.d;
        else delete valores[destino.chave];
        valores[origem] = antes.o;
      }
    }
    if (!melhorou) break;
  }
  return {
    valores,
    colocadas,
    faltaram,
    janelas: chavesDeJanela(valores, params.celulas).size,
    diasComUmaAula: diasComUmaAula(valores, params.celulas),
    diasSemAula: diasSemAula(valores, params.celulas),
  };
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

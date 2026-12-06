import 'server-only';
import { prisma } from '@/lib/db';
import { dataDoBanco, dataParaBanco } from '@/lib/ausencias/regras';
import { carregarAno } from '@/lib/calendario/servidor';
import { aulasEsperadas, folgaDeTempo, leituraParaDecisao } from '@/lib/diarios/regras';
import { situacoesAutomaticas } from '@/lib/diarios/servidor';
import { blocosDaTurma, blocosOrdenados, celulasDaTurma } from '@/lib/grade/consultas';
import { chaveCelula } from '@/lib/grade/regras';
import type { ConteudoCelula } from '@/components/quadro-grade';

/**
 * Apoio à decisão sobre uma ausência: para cada turma em que o docente ausente leciona no semestre da data,
 * a grade da turma e a situação das disciplinas dele (ministradas × previstas, atraso, excesso, folga da grade).
 * Usa o mesmo cálculo da progressão automática dos diários (RF08-A), então bate com a tela de Diários.
 */
export async function carregarApoioDaDecisao(a: { professorId: string; dataISO: string; ofertaDaAusenciaId: string; aulasPerdidasNoDia: number; hojeISO: string }) {
  const ano = Number(a.dataISO.slice(0, 4));
  const semestre = Number(a.dataISO.slice(5, 7)) <= 6 ? 1 : 2;
  const [ofertas, periodos, todosBlocos] = await Promise.all([
    prisma.disciplinaOferta.findMany({
      where: { anoLetivo: ano, professorId: a.professorId, OR: [{ semestreLetivo: null }, { semestreLetivo: semestre }] },
      select: {
        id: true,
        turmaId: true,
        semestreLetivo: true,
        aulasPrevistas: true,
        aulasMinistradas: true,
        ministradasManual: true,
        ministradasEm: true,
        diarioEmDia: true,
        disciplina: { select: { nome: true } },
        turma: { select: { id: true, nome: true, codigo: true, noturna: true } },
      },
    }),
    prisma.periodoLetivo.findMany({ where: { anoLetivo: ano } }),
    blocosOrdenados(),
  ]);
  const [automaticas, calendario] = await Promise.all([situacoesAutomaticas(ano, ofertas, a.hojeISO), carregarAno(ano)]);
  const periodo = (s: number) => periodos.find((p) => p.semestreLetivo === s);
  const janela = (s: number | null) => {
    if (s === null) {
      const p1 = periodo(1);
      const p2 = periodo(2);
      return p1 && p2 ? { inicio: dataDoBanco(p1.inicio), fim: dataDoBanco(p2.fim) } : null;
    }
    const p = periodo(s);
    return p ? { inicio: dataDoBanco(p.inicio), fim: dataDoBanco(p.fim) } : null;
  };

  const turmas = new Map<string, (typeof ofertas)[number]['turma']>(ofertas.map((o) => [o.turmaId, o.turma]));
  const resultado = [];
  for (const turma of [...turmas.values()].sort((x, y) => x.codigo.localeCompare(y.codigo, 'pt-BR'))) {
    const celulas = await celulasDaTurma(turma.id, ano, semestre);
    // Quantas aulas a turma já ficou sem no semestre (dispensas e horários sem docente), para não sobrecarregar a mesma turma.
    const dispensas = await prisma.coberturaBloco.count({
      where: { tipo: 'DISPENSA', ausencia: { turmaId: turma.id, dataAula: { gte: dataParaBanco(`${ano}-${semestre === 1 ? '01-01' : '07-01'}`), lte: dataParaBanco(`${ano}-${semestre === 1 ? '06-30' : '12-31'}`) } } },
    });
    const conteudo = new Map<string, ConteudoCelula[]>();
    for (const c of celulas) {
      if (!c.oferta) continue;
      conteudo.set(chaveCelula(c.diaSemana, c.blocoId), [{ titulo: c.oferta.disciplina.nome, detalhe: c.oferta.professor.nome }]);
    }
    const disciplinas = ofertas
      .filter((o) => o.turmaId === turma.id)
      .sort((x, y) => Number(y.id === a.ofertaDaAusenciaId) - Number(x.id === a.ofertaDaAusenciaId) || x.disciplina.nome.localeCompare(y.disciplina.nome, 'pt-BR'))
      .map((o) => {
        const auto = automaticas.get(o.id);
        const ministradas = auto?.efetivas ?? o.aulasMinistradas;
        const j = janela(o.semestreLetivo);
        const esperadas = j ? aulasEsperadas(o.aulasPrevistas, j.inicio, j.fim, a.hojeISO) : null;
        const leitura = leituraParaDecisao({ aulasPrevistas: o.aulasPrevistas, ministradas, diarioEmDia: o.diarioEmDia }, esperadas, auto?.restantes ?? null);
        // Dispensar um dia que ainda não passou tira essas aulas da grade restante: mostra o efeito sobre a folga.
        const dispensaria = o.id === a.ofertaDaAusenciaId && a.dataISO >= a.hojeISO && leitura.folgaDaGrade !== null ? leitura.folgaDaGrade - a.aulasPerdidasNoDia : null;
        // Dias letivos que sobram no período depois da ausência (ou de hoje, se ela já passou): é o tempo para repor.
        const apos = a.dataISO > a.hojeISO ? a.dataISO : a.hojeISO;
        const diasLetivosRestantes = j ? calendario.contagem.letivos.filter((d) => d > apos && d <= j.fim).length : null;
        const folgaConsiderada = dispensaria ?? leitura.folgaDaGrade;
        return {
          id: o.id,
          diasLetivosRestantes,
          tempo: folgaDeTempo(folgaConsiderada, diasLetivosRestantes),
          nome: o.disciplina.nome,
          daAusencia: o.id === a.ofertaDaAusenciaId,
          anual: o.semestreLetivo === null,
          previstas: o.aulasPrevistas,
          ministradas,
          automatico: !o.ministradasManual && auto?.presumido != null,
          restantes: auto?.restantes ?? null,
          ...leitura,
          folgaSeDispensar: dispensaria,
        };
      });
    resultado.push({ turma, dispensas, blocos: blocosDaTurma(todosBlocos, turma.noturna), conteudo, disciplinas });
  }
  return { ano, semestre, turmas: resultado };
}

export interface CandidatoASubstituto {
  id: string;
  nome: string;
  daTurma: boolean;
  /** Aulas que ele já tem na data (grade do dia). */
  aulasNoDia: number;
  /** Horários desta ausência em que ele está livre. */
  livreEm: number;
  /** Substituições que já fez no semestre (distribuir o peso entre os docentes). */
  substituicoesNoSemestre: number;
}

/**
 * Quem pode ocupar os horários e quanto já foi pedido a cada um: aulas no dia e substituições do semestre.
 * Mantém a ordem das sugestões (quem leciona na turma primeiro).
 */
export async function carregarCandidatos(a: {
  candidatos: readonly { id: string; nome: string; daTurma: boolean; livreEm: number }[];
  aulasDoDia: readonly { professorId: string; blocoId: string }[];
  dataISO: string;
}): Promise<CandidatoASubstituto[]> {
  if (a.candidatos.length === 0) return [];
  const ano = Number(a.dataISO.slice(0, 4));
  const primeiro = Number(a.dataISO.slice(5, 7)) <= 6;
  const inicio = dataParaBanco(`${ano}-${primeiro ? '01-01' : '07-01'}`);
  const fim = dataParaBanco(`${ano}-${primeiro ? '06-30' : '12-31'}`);
  const grupos = await prisma.coberturaBloco.groupBy({
    by: ['substitutoId'],
    where: { tipo: 'SUBSTITUICAO', substitutoId: { in: a.candidatos.map((c) => c.id) }, ausencia: { dataAula: { gte: inicio, lte: fim } } },
    _count: { _all: true },
  });
  const feitas = new Map(grupos.map((g) => [g.substitutoId, g._count._all]));
  return a.candidatos.map((c) => ({
    ...c,
    aulasNoDia: a.aulasDoDia.filter((x) => x.professorId === c.id).length,
    substituicoesNoSemestre: feitas.get(c.id) ?? 0,
  }));
}

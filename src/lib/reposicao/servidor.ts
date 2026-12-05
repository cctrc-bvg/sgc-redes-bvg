import 'server-only';
import { prisma } from '@/lib/db';
import { codigoBloco, dataDoBanco, dataParaBanco } from '@/lib/ausencias/regras';
import { blocosDaTurma, blocosOrdenados } from '@/lib/grade/consultas';
import { datasCandidatasDeReposicao, type DataCandidata } from './datas';
import { carregarAno } from '@/lib/calendario/servidor';
import { prazoDeReposicao, somarDiasISO, type PrazoReposicao } from '@/lib/calendario/regras';
import { situacaoReposicao, STATUS_COM_REPOSICAO, type SituacaoReposicao } from './regras';

export interface LinhaReposicao {
  id: string;
  dataAula: string;
  docente: string;
  docenteId: string;
  disciplina: string;
  turma: string;
  situacao: SituacaoReposicao;
  prazo: PrazoReposicao | null;
  vencida: boolean;
  reposicaoEm: string | null;
  origem: 'DOCENTE' | 'COORDENACAO' | null;
  observacao: string | null;
  anexos: { id: string; nome: string; tamanho: number }[];
}

const ORDEM: Record<SituacaoReposicao, number> = { 'aguarda-ciencia': 0, pendente: 1, agendada: 2, reposta: 3 };

/**
 * Reposições dos últimos 120 dias: as dispensas ainda sem reposição (pendentes ou agendadas), as informadas e as
 * repostas. `docenteId` limita ao docente (quem não é Coordenação vê só as suas).
 */
export async function listarReposicoes(hojeISO: string, docenteId?: string): Promise<LinhaReposicao[]> {
  const desde = dataParaBanco(somarDiasISO(hojeISO, -120));
  const ausencias = await prisma.ausenciaDocente.findMany({
    where: {
      dataAula: { gte: desde },
      ...(docenteId ? { professorAusenteId: docenteId } : {}),
      OR: [{ status: { in: [...STATUS_COM_REPOSICAO] } }, { reposicaoEm: { not: null } }],
    },
    select: {
      id: true,
      dataAula: true,
      status: true,
      reposicaoEm: true,
      reposicaoOrigem: true,
      reposicaoObservacao: true,
      reposicaoCienteEm: true,
      professorAusente: { select: { id: true, nome: true } },
      oferta: { select: { disciplina: { select: { nome: true } }, turma: { select: { codigo: true } } } },
      anexosReposicao: { select: { id: true, nome: true, tamanho: true }, orderBy: { criadoEm: 'asc' } },
    },
  });
  const anos = [...new Set(ausencias.map((a) => dataDoBanco(a.dataAula).slice(0, 4)))];
  const calendarios = new Map(await Promise.all(anos.map(async (a) => [a, await carregarAno(Number(a))] as const)));
  const linhas = ausencias.map((a) => {
    const dataAula = dataDoBanco(a.dataAula);
    const cal = calendarios.get(dataAula.slice(0, 4))!;
    const reposicaoEm = a.reposicaoEm ? dataDoBanco(a.reposicaoEm) : null;
    const situacao = situacaoReposicao({ status: a.status, reposicaoEm, reposicaoCienteEm: a.reposicaoCienteEm });
    const prazo = prazoDeReposicao(dataAula, cal.contagem.letivos, cal.etapas);
    return {
      id: a.id,
      dataAula,
      docente: a.professorAusente.nome,
      docenteId: a.professorAusente.id,
      disciplina: a.oferta.disciplina.nome,
      turma: a.oferta.turma.codigo,
      situacao,
      prazo,
      vencida: !reposicaoEm && prazo !== null && prazo.prazo < hojeISO,
      reposicaoEm,
      origem: a.reposicaoOrigem,
      observacao: a.reposicaoObservacao,
      anexos: a.anexosReposicao,
    };
  });
  return linhas.sort((x, y) => ORDEM[x.situacao] - ORDEM[y.situacao] || (x.prazo?.prazo ?? '9').localeCompare(y.prazo?.prazo ?? '9') || x.dataAula.localeCompare(y.dataAula));
}

/** Datas candidatas para repor cada aula pendente (grade normal da turma e do docente, até o prazo). */
export async function datasParaRepor(
  hojeISO: string,
  pendentes: readonly { id: string; dataAula: string; prazo: PrazoReposicao | null }[],
): Promise<Map<string, DataCandidata[]>> {
  const resultado = new Map<string, DataCandidata[]>();
  if (pendentes.length === 0) return resultado;
  const ausencias = await prisma.ausenciaDocente.findMany({
    where: { id: { in: pendentes.map((p) => p.id) } },
    select: { id: true, turmaId: true, professorAusenteId: true, turma: { select: { noturna: true } } },
  });
  const [blocos, ...calendarios] = await Promise.all([
    blocosOrdenados(),
    ...[...new Set(pendentes.map((p) => p.dataAula.slice(0, 4)))].map((a) => carregarAno(Number(a))),
  ]);
  const porAno = new Map(calendarios.map((c) => [String(c.ano), c]));
  for (const p of pendentes) {
    const a = ausencias.find((x) => x.id === p.id);
    const cal = porAno.get(p.dataAula.slice(0, 4));
    if (!a || !cal || !p.prazo) continue;
    // Janela a partir de amanhã (ou do dia seguinte à aula, se for depois) até o prazo.
    const desde = somarDiasISO(hojeISO > p.dataAula ? hojeISO : p.dataAula, 1);
    const semestre = Number(desde.slice(5, 7)) <= 6 ? 1 : 2;
    const [turma, docente] = await Promise.all([
      prisma.gradeHorario.findMany({ where: { turmaId: a.turmaId, anoLetivo: Number(desde.slice(0, 4)), semestreLetivo: semestre }, select: { diaSemana: true, blocoId: true } }),
      prisma.gradeHorario.findMany({ where: { oferta: { professorId: a.professorAusenteId }, anoLetivo: Number(desde.slice(0, 4)), semestreLetivo: semestre }, select: { diaSemana: true, blocoId: true } }),
    ]);
    resultado.set(
      p.id,
      datasCandidatasDeReposicao({
        letivos: cal.contagem.letivos,
        sabadosLetivos: new Map(cal.sabados.map((s) => [s.data, s.diaSemanaReferente])),
        blocosDaTurma: new Map(blocosDaTurma(blocos, a.turma.noturna).map((b) => [b.id, codigoBloco(b)])),
        ocupadosTurma: new Set(turma.map((c) => `${c.diaSemana}|${c.blocoId}`)),
        ocupadosDocente: new Set(docente.map((c) => `${c.diaSemana}|${c.blocoId}`)),
        desdeISO: desde,
        ateISO: p.prazo.prazo,
      }),
    );
  }
  return resultado;
}

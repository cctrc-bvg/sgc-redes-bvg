import 'server-only';
import { prisma } from '@/lib/db';
import { dataParaBanco, hojeEmFortaleza, periodoDaData } from '@/lib/ausencias/regras';
import { diariosComGradeCurta } from '@/lib/diarios/servidor';
import { listarReposicoes } from '@/lib/reposicao/servidor';

export interface PontoDeAtencao {
  chave: string;
  titulo: string;
  total: number;
  detalhe: string;
  /** Tela de ação e a permissão que dá acesso a ela. */
  href: string;
  permissao: 'ausencias:registrar' | 'diarios:ver-todos';
}

/**
 * Pontos de atenção do ano para a Direção e a CTP: só números (sem nomes de docentes nem motivos, LGPD), cada um
 * ligado à tela onde a Coordenação age. Só entram os que têm algo a tratar.
 */
export async function carregarPontosDeAtencao(ano: number): Promise<PontoDeAtencao[]> {
  const hoje = hojeEmFortaleza();
  const { anoLetivo: anoAtual, semestreLetivo } = periodoDaData(hoje);
  const doAno = { gte: dataParaBanco(`${ano}-01-01`), lte: dataParaBanco(`${ano}-12-31`) };
  const [semDecisao, reposicoes, atrasados, dispensasPorTurma] = await Promise.all([
    prisma.ausenciaDocente.count({ where: { status: 'PENDENTE_DECISAO', dataAula: { ...doAno, gte: dataParaBanco(hoje) } } }),
    ano === anoAtual ? listarReposicoes(hoje) : Promise.resolve([]),
    prisma.disciplinaOferta.count({ where: { anoLetivo: ano, aulasPrevistas: { gt: 0 }, diarioEmDia: false } }),
    prisma.ausenciaDocente.groupBy({ by: ['turmaId'], where: { status: 'TURMA_DISPENSADA', dataAula: doAno }, _count: { _all: true }, orderBy: { _count: { turmaId: 'desc' } }, take: 3 }),
  ]);
  const gradeCurta = ano === anoAtual ? await diariosComGradeCurta(ano, semestreLetivo, hoje) : 0;
  const vencidas = reposicoes.filter((r) => r.vencida).length;
  const turmas = dispensasPorTurma.length ? await prisma.turma.findMany({ where: { id: { in: dispensasPorTurma.map((d) => d.turmaId) } }, select: { id: true, codigo: true } }) : [];
  const codigo = new Map(turmas.map((t) => [t.id, t.codigo]));
  const maisDispensas = dispensasPorTurma.filter((d) => d._count._all >= 3);

  const pontos: PontoDeAtencao[] = [
    { chave: 'sem-decisao', titulo: 'Ausências futuras sem decisão', total: semDecisao, detalhe: 'Horários ainda sem substituição, adiantamento ou dispensa.', href: '/ausencias', permissao: 'ausencias:registrar' },
    { chave: 'reposicao-vencida', titulo: 'Reposições com prazo vencido', total: vencidas, detalhe: 'Aulas dispensadas ou ocupadas por outro docente que passaram de 15 dias letivos ou do fim da etapa sem reposição.', href: '/reposicoes', permissao: 'ausencias:registrar' },
    { chave: 'diario-atrasado', titulo: 'Diários marcados como atrasados', total: atrasados, detalhe: 'Disciplinas com o diário em atraso no sistema acadêmico.', href: '/diarios', permissao: 'diarios:ver-todos' },
    { chave: 'grade-curta', titulo: 'Disciplinas com a grade curta', total: gradeCurta, detalhe: 'A grade restante não fecha a carga horária prevista no semestre.', href: '/diarios', permissao: 'diarios:ver-todos' },
    { chave: 'turmas-dispensadas', titulo: 'Turmas com 3 ou mais dispensas no ano', total: maisDispensas.length, detalhe: maisDispensas.map((d) => `${codigo.get(d.turmaId) ?? 'turma'}: ${d._count._all}`).join(' · '), href: '/ausencias', permissao: 'ausencias:registrar' },
  ];
  return pontos.filter((p) => p.total > 0);
}

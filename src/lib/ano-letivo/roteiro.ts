/** Roteiro "Preparar o ano letivo": o estado de cada passo, na ordem em que devem ser feitos. Regras puras. */
import { DIAS_LETIVOS_ANO, DIAS_POR_ETAPA } from '@/lib/calendario/regras';

export type EstadoDoPasso = 'feito' | 'atencao' | 'falta';

export interface DadosDoRoteiro {
  ano: number;
  /** Eventos cadastrados no calendário (feriados, recessos…). */
  eventos: number;
  etapasCadastradas: number;
  semestresCadastrados: number;
  /** Dias letivos por etapa (null = etapa sem datas). */
  porEtapa: (number | null)[];
  diasLetivos: number;
  turmasAtivas: number;
  turmasSemAnoDoCurso: number;
  disciplinasAtivas: number;
  disciplinasSemProfessor: number;
  /** Turmas ativas sem nenhuma aula na grade, por semestre letivo (1 e 2). */
  turmasSemGrade: [number, number];
  canaisComEmail: number;
  canaisTotal: number;
  docentesSemAcesso: number;
}

export interface PassoDoRoteiro {
  id: string;
  titulo: string;
  estado: EstadoDoPasso;
  detalhe: string;
  href: string;
  botao: string;
}

export function montarRoteiro(d: DadosDoRoteiro): PassoDoRoteiro[] {
  const passos: PassoDoRoteiro[] = [];
  const add = (p: PassoDoRoteiro) => passos.push(p);

  add({
    id: 'calendario',
    titulo: 'Marcar o calendário (feriados, recessos, encontros, avaliações finais)',
    estado: d.eventos === 0 ? 'falta' : 'feito',
    detalhe: d.eventos === 0 ? `Nenhum evento em ${d.ano}. Use "Criar ${d.ano} a partir de ${d.ano - 1}" e ajuste com o calendário oficial do campus.` : `${d.eventos} evento(s) cadastrado(s).`,
    href: `/calendario/editor?ano=${d.ano}`,
    botao: 'Abrir o editor',
  });

  const periodos = d.etapasCadastradas === 4 && d.semestresCadastrados === 2;
  add({
    id: 'etapas',
    titulo: 'Definir as etapas N1–N4 e os semestres',
    estado: periodos ? 'feito' : 'falta',
    detalhe: periodos ? 'As quatro etapas e os dois semestres têm datas.' : `Faltam datas: ${4 - d.etapasCadastradas} etapa(s) e ${2 - d.semestresCadastrados} semestre(s). Use "Calcular pelos dias letivos".`,
    href: `/calendario/etapas?ano=${d.ano}&calcular=1`,
    botao: 'Calcular as etapas',
  });

  const completas = d.porEtapa.length === 4 && d.porEtapa.every((n) => n === DIAS_POR_ETAPA);
  add({
    id: 'dias-letivos',
    titulo: `Fechar os ${DIAS_LETIVOS_ANO} dias letivos (${DIAS_POR_ETAPA} por etapa)`,
    estado: !periodos ? 'falta' : completas && d.diasLetivos === DIAS_LETIVOS_ANO ? 'feito' : 'atencao',
    detalhe: !periodos
      ? 'Depende das etapas.'
      : completas && d.diasLetivos === DIAS_LETIVOS_ANO
        ? 'Todas as etapas estão na meta.'
        : `Hoje: ${d.diasLetivos} dias letivos (${d.porEtapa.map((n, i) => `N${i + 1} ${n ?? '—'}`).join(', ')}). Marque sábados letivos ou ajuste o calendário.`,
    href: `/calendario?ano=${d.ano}`,
    botao: 'Ver o calendário',
  });

  add({
    id: 'turmas',
    titulo: 'Conferir as turmas e as médias de refeição',
    estado: d.turmasAtivas === 0 ? 'falta' : d.turmasSemAnoDoCurso > 0 ? 'atencao' : 'feito',
    detalhe: d.turmasAtivas === 0 ? 'Nenhuma turma ativa.' : d.turmasSemAnoDoCurso > 0 ? `${d.turmasSemAnoDoCurso} turma(s) sem o ano do curso definido.` : `${d.turmasAtivas} turma(s) ativa(s).`,
    href: '/turmas',
    botao: 'Abrir turmas',
  });

  add({
    id: 'usuarios',
    titulo: 'Conferir quem leciona e tem acesso',
    estado: d.docentesSemAcesso > 0 ? 'atencao' : 'feito',
    detalhe: d.docentesSemAcesso > 0 ? `${d.docentesSemAcesso} docente(s) com oferta em ${d.ano - 1} sem acesso ativo ou que não leciona mais.` : 'Os docentes das ofertas do ano anterior continuam com acesso.',
    href: '/usuarios',
    botao: 'Abrir usuários',
  });

  add({
    id: 'ofertas',
    titulo: 'Distribuir as disciplinas aos professores',
    estado: d.disciplinasAtivas === 0 ? 'falta' : d.disciplinasSemProfessor === 0 ? 'feito' : 'falta',
    detalhe:
      d.disciplinasAtivas === 0
        ? 'Nenhuma disciplina ativa na matriz.'
        : d.disciplinasSemProfessor === 0
          ? 'Todas as disciplinas da matriz têm professor.'
          : `${d.disciplinasSemProfessor} disciplina(s) sem professor. Dá para copiar de ${d.ano - 1} e ajustar.`,
    href: `/ofertas?ano=${d.ano}`,
    botao: 'Abrir ofertas',
  });

  for (const sem of [1, 2] as const) {
    const faltam = d.turmasSemGrade[sem - 1]!;
    const outro = d.turmasSemGrade[sem === 1 ? 1 : 0]!;
    add({
      id: `grade-${sem}`,
      titulo: `Montar a grade do ${sem}º semestre`,
      estado: d.turmasAtivas === 0 ? 'falta' : faltam === 0 ? 'feito' : 'falta',
      detalhe:
        faltam === 0
          ? `Todas as turmas têm aulas na grade do ${sem}º semestre.`
          : `${faltam} turma(s) sem aula no ${sem}º semestre${sem === 2 && outro === 0 ? ' (o 1º já está pronto: no editor, "Copiar aulas anuais do 1º semestre" adianta o 2º)' : ''}. Sem a grade, ausências e refeições não funcionam.`,
      href: `/grade?ano=${d.ano}&sem=${sem}`,
      botao: `Abrir a grade do ${sem}º sem.`,
    });
  }

  add({
    id: 'comunicacao',
    titulo: 'Cadastrar os e-mails dos setores e líderes de turma',
    estado: d.canaisTotal > 0 && d.canaisComEmail === d.canaisTotal ? 'feito' : 'atencao',
    detalhe: `${d.canaisComEmail} de ${d.canaisTotal} canal(is) com e-mail. As mensagens prontas saem sem destinatário nos canais em branco.`,
    href: '/comunicacao',
    botao: 'Abrir comunicação',
  });
  return passos;
}

export const resumoDoRoteiro = (p: readonly PassoDoRoteiro[]) => ({ feitos: p.filter((x) => x.estado === 'feito').length, total: p.length });

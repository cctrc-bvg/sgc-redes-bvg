/**
 * Modelos dos documentos da Resolução 142/IFCE (PEI-AC) que a equipe produz e anexa ao processo no SEI.
 * Só definição dos campos: o preenchimento acontece no navegador e NADA é enviado nem gravado no servidor
 * (dados de saúde de estudantes, em geral menores, só poderão ser guardados depois do RIPD).
 */

export type TipoCampo = 'texto' | 'area' | 'data' | 'selecao';

export interface CampoDocumento {
  id: string;
  rotulo: string;
  tipo: TipoCampo;
  /** Instrução do modelo oficial, mostrada abaixo do campo. */
  dica?: string;
  /** Quem costuma preencher, quando o modelo indica. */
  quem?: string;
  opcoes?: readonly string[];
  /** Valor inicial (ex.: campus e curso, que o servidor pode trocar). */
  padrao?: string;
}

export interface SecaoDocumento {
  titulo: string;
  campos: CampoDocumento[];
}

export interface ModeloDocumento {
  slug: string;
  titulo: string;
  /** "Anexo VII" etc. */
  anexo: string;
  /** Artigos da Resolução que fundamentam o documento. */
  artigos: string;
  /** Uma linha para a lista de documentos. */
  resumo: string;
  quemPreenche: string;
  /** Quando produzir (prazo ou momento do fluxo). */
  quando: string;
  secoes: SecaoDocumento[];
  /** Linhas de assinatura impressas ao final. */
  assinaturas: string[];
}

const IDENTIFICACAO: SecaoDocumento = {
  titulo: 'Identificação',
  campos: [
    { id: 'campus', rotulo: 'Campus', tipo: 'texto', padrao: 'Boa Viagem' },
    { id: 'curso', rotulo: 'Curso', tipo: 'texto', padrao: 'Técnico Integrado em Redes de Computadores' },
  ],
};

/** Orientação curta para campos que se repetem entre os modelos e não têm instrução própria. */
const DICA_PADRAO: Readonly<Record<string, string>> = {
  estudante: 'Nome completo, como na matrícula.',
  componente: 'Disciplina para a qual o plano vale.',
  docente: 'Quem ministra o componente.',
  matricula: 'Número de matrícula do estudante.',
  semestre: 'Ex.: 2027.1',
  data: 'Data do preenchimento.',
  etapa: 'Etapa a que o parecer se refere.',
  atendimento: 'Como o estudante é atendido (ex.: horário de atendimento, monitoria).',
  dificuldades: 'O que dificultou a aprendizagem, sem diagnóstico.',
  responsavel: 'Quem coordena o conselho de classe.',
  novos: 'O que mudar ou acrescentar daqui para frente.',
  qualidade: 'Marque a opção que vale para quem assina.',
  decisao: 'Escolha uma das opções; a recusa deve ser respeitada.',
  local: 'Cidade onde o documento é assinado.',
  nivel: 'Nível de ensino do estudante.',
};

/** Resumo do que é cada seção, mostrado no topo dela no editor. */
export const DESCRICAO_SECAO: Readonly<Record<string, string>> = {
  Identificação: 'Campus e curso; já vêm preenchidos e podem ser trocados.',
  Dados: 'Quem é o estudante e a que o documento se refere.',
  'Histórico e necessidades': 'Quem é o estudante e o que ele precisa para aprender. Escreva em termos pedagógicos.',
  'Adaptações razoáveis e/ou acessibilidades curriculares': 'O que muda no componente: objetivos, conteúdos, metodologia e avaliação.',
  Parecer: 'A avaliação do período, em texto corrido.',
  Relatório: 'A evolução do estudante e o que fazer a seguir.',
  Declarante: 'Quem assina e se concorda com o acompanhamento.',
};

const campo = (id: string, rotulo: string, tipo: TipoCampo = 'texto', extra: Partial<CampoDocumento> = {}): CampoDocumento => ({ id, rotulo, tipo, dica: DICA_PADRAO[id], ...extra });

export const MODELOS: readonly ModeloDocumento[] = [
  {
    slug: 'pei-ac',
    titulo: 'Plano Educacional Individualizado de Acessibilidade Curricular (PEI-AC)',
    anexo: 'Anexo VII',
    artigos: 'Arts. 10, 13 a 15, 21 a 24 e 38',
    resumo: 'O plano do estudante em cada componente curricular, por período letivo.',
    quemPreenche: 'Histórico e necessidades: CTP, Assistência Estudantil e NAPNE. Adaptações: o docente do componente.',
    quando: 'Semestral; as adaptações vão à Coordenação em até 30 dias da identificação do estudante (Art. 38).',
    secoes: [
      IDENTIFICACAO,
      {
        titulo: 'Dados',
        campos: [
          campo('estudante', 'Nome do estudante'),
          campo('componente', 'Componente curricular'),
          campo('periodo', 'Ano e semestre/trimestre', 'texto', { dica: 'Ex.: 2027.1' }),
          campo('docente', 'Docente'),
        ],
      },
      {
        titulo: 'Histórico e necessidades',
        campos: [
          campo('historico', 'Histórico (antes e na instituição)', 'area', { quem: 'CTP, Assistência Estudantil e NAPNE', dica: 'Resumo da trajetória, para o professor ter uma visão geral.' }),
          campo('necessidades', 'Necessidades educacionais específicas', 'area', {
            quem: 'CTP, Assistência Estudantil e NAPNE',
            dica: 'O que ele precisa para aprender (ex.: material ampliado, leitor de tela). Sem diagnóstico nem CID (Art. 11).',
          }),
          campo('conhecimentos', 'Conhecimentos, habilidades, capacidades e interesses', 'area', { quem: 'CTP, Assistência Estudantil, NAPNE e docente', dica: 'O que sabe, do que gosta, afinidades.' }),
          campo('dificuldades', 'Dificuldades apresentadas', 'area', { quem: 'CTP, Assistência Estudantil, NAPNE e docente' }),
        ],
      },
      {
        titulo: 'Adaptações razoáveis e/ou acessibilidades curriculares',
        campos: [
          campo('objetivos', 'Objetivos específicos', 'area', { quem: 'Docente', dica: 'A partir dos objetivos previstos para o componente curricular.' }),
          campo('conteudos', 'Conteúdos programáticos', 'area', { quem: 'Docente', dica: 'É possível priorizar ou substituir conteúdos, conforme a necessidade.' }),
          campo('metodologia', 'Metodologia', 'area', { quem: 'Docente', dica: 'Recursos e estratégias diferentes, em sala e no atendimento.' }),
          campo('avaliacao', 'Avaliação', 'area', { quem: 'Docente', dica: 'Instrumentos usados e como; ofereça formas variadas de expressão.' }),
        ],
      },
      {
        titulo: 'Parecer',
        campos: [campo('parecer', 'Parecer', 'area', { quem: 'Docente', dica: 'Avanços, dificuldades, propostas (com e sem êxito) e objetivos da próxima etapa.' })],
      },
    ],
    assinaturas: ['Docente', 'Coordenador(a) de Curso', 'NAPNE', 'CTP (responsável)', 'Assistência Estudantil (responsável)'],
  },
  {
    slug: 'parecer-descritivo',
    titulo: 'Parecer Descritivo',
    anexo: 'Anexo VIII',
    artigos: 'Arts. 19 e 20',
    resumo: 'O parecer do docente sobre o estudante ao fim de cada etapa.',
    quemPreenche: 'O docente responsável pelo PEI-AC.',
    quando: 'Ao término de cada etapa; segue ao CAEE.',
    secoes: [
      IDENTIFICACAO,
      {
        titulo: 'Dados',
        campos: [
          campo('estudante', 'Nome do estudante'),
          campo('matricula', 'Matrícula'),
          campo('semestre', 'Semestre'),
          campo('data', 'Data', 'data'),
          campo('etapa', 'Etapa', 'selecao', { opcoes: ['1ª etapa', '2ª etapa', '3ª etapa', '4ª etapa'] }),
        ],
      },
      {
        titulo: 'Parecer',
        campos: [
          campo('atendimento', 'Tipo de atendimento', 'area'),
          campo('avancos', 'Avanços do estudante no período', 'area', { dica: 'Conhecimentos, sociabilidade e amadurecimento (Art. 20, I).' }),
          campo('dificuldades', 'Dificuldades ou retrocessos', 'area', { dica: 'Da especificidade ou de outros fatores (Art. 20, II).' }),
        ],
      },
    ],
    assinaturas: ['Docente', 'Estudante'],
  },
  {
    slug: 'relatorio-conselho-classe',
    titulo: 'Relatório do Conselho de Classe',
    anexo: 'Anexo XII',
    artigos: 'Arts. 45 e 61',
    resumo: 'O relatório do conselho de classe sobre o estudante acompanhado pelo PEI-AC.',
    quemPreenche: 'Um membro da Equipe do PEI-AC, no conselho de classe.',
    quando: 'A cada conselho de classe; obrigatório se o estudante não atingiu os objetivos mínimos (Art. 45).',
    secoes: [
      IDENTIFICACAO,
      {
        titulo: 'Dados',
        campos: [campo('estudante', 'Nome do estudante'), campo('responsavel', 'Responsável pelo conselho'), campo('periodo', 'Período letivo'), campo('data', 'Data', 'data')],
      },
      {
        titulo: 'Relatório',
        campos: [
          campo('avancos', 'Avanços do estudante no período', 'area', { dica: 'Conhecimentos, formação integral, sociabilidade e amadurecimento.' }),
          campo('dificuldades', 'Dificuldades e/ou retrocessos', 'area'),
          campo('fatores', 'Fatores externos que possam estar influenciando o processo escolar', 'area', { dica: 'Registre e informe aos responsáveis quando o NAPNE julgar necessário.' }),
          campo('pertinencia', 'Pertinência dos encaminhamentos iniciais frente à demanda do estudante', 'area', { dica: 'Avaliação docente sistemática dos procedimentos adotados.' }),
          campo('novos', 'Novos encaminhamentos necessários', 'area'),
        ],
      },
    ],
    assinaturas: ['Responsável pelo conselho', 'Presentes (anexar a lista)'],
  },
  {
    slug: 'termo-napne',
    titulo: 'Termo de Atendimento/Acompanhamento do NAPNE',
    anexo: 'Anexo III',
    artigos: 'Art. 6º, § 1º',
    resumo: 'A concordância (ou recusa) do estudante ou responsável com o acompanhamento.',
    quemPreenche: 'NAPNE e Coordenação de Curso; assinado por quem consente.',
    quando: 'Antes do acompanhamento. O estudante pode recusar o apoio (Lei 13.146/15, art. 4º).',
    secoes: [
      IDENTIFICACAO,
      {
        titulo: 'Declarante',
        campos: [
          campo('declarante', 'Nome de quem assina', 'texto', { dica: 'O estudante (se maior) ou o responsável legal. RG e CPF ficam à mão.' }),
          campo('qualidade', 'Na qualidade de', 'selecao', { opcoes: ['Estudante matriculado', 'Responsável legal'] }),
          campo('estudante', 'Nome do estudante (se o declarante for o responsável)'),
          campo('periodo', 'Período'),
          campo('decisao', 'Declaro estar ciente e', 'selecao', { opcoes: ['CONCORDO', 'NÃO CONCORDO'] }),
          campo('local', 'Local'),
          campo('data', 'Data', 'data'),
        ],
      },
    ],
    assinaturas: ['Estudante', 'Responsável legal', 'Coordenador(a) de Curso', 'Coordenador(a)/Representante do NAPNE', 'Testemunha 1', 'Testemunha 2'],
  },
  {
    slug: 'identificacao-espontanea',
    titulo: 'Identificação espontânea do estudante com necessidade específica',
    anexo: 'Anexo II',
    artigos: 'Arts. 5º, b, e 6º, b',
    resumo: 'O pedido do estudante ou da família à Direção de Ensino e à Coordenação de Curso.',
    quemPreenche: 'O estudante ou o responsável.',
    quando: 'A qualquer tempo; segue por ofício no SEI à Diretoria de Ensino e à Coordenação de Curso.',
    secoes: [
      IDENTIFICACAO,
      {
        titulo: 'Dados',
        campos: [
          campo('estudante', 'Estudante'),
          campo('semestre', 'Semestre/ano'),
          campo('nivel', 'Nível', 'selecao', { opcoes: ['Técnico integrado', 'Subsequente', 'Concomitante', 'Superior', 'Pós-graduação', 'FIC'] }),
          campo('motivo', 'Motivo do encaminhamento', 'area', { dica: 'Descreva a necessidade de apoio; diagnóstico e CID não são exigidos.' }),
          campo('local', 'Local'),
          campo('data', 'Data', 'data'),
        ],
      },
    ],
    assinaturas: ['Estudante ou responsável'],
  },
];

export const modeloPorSlug = (slug: string): ModeloDocumento | undefined => MODELOS.find((m) => m.slug === slug);

/** O processo do PEI-AC (Resolução 142/IFCE): etapas e prazos, para consulta. Não guarda dados de estudantes. */

export interface EtapaProcesso {
  rotulo: string;
  quem: string;
  detalhe: string;
  artigos: string;
  /** Documento (modelo) que a etapa produz, se houver. */
  modelo?: string;
  /** Ponto de decisão do fluxo, para o fluxograma. */
  desvio?: { pergunta: string; sim: string; nao: string };
}

export const ETAPAS_PROCESSO: readonly EtapaProcesso[] = [
  { rotulo: 'Identificação', quem: 'CCA, estudante/família ou qualquer servidor', detalhe: 'Na matrícula, de forma espontânea ou por indicação de servidores e colaboradores.', artigos: 'Art. 5º', modelo: 'identificacao-espontanea' },
  { rotulo: 'Comunicação', quem: 'CCA e Coordenação', detalhe: 'Ofício no SEI à Direção Geral, Diretoria de Ensino, Coordenações, NAPNE, CTP e setores de Psicologia, Enfermagem e Serviço Social.', artigos: 'Arts. 6º e 7º' },
  { rotulo: 'Termo de atendimento', quem: 'NAPNE e Coordenação', detalhe: 'O estudante ou responsável concorda ou recusa o acompanhamento; a recusa deve ser respeitada.', artigos: 'Art. 6º, § 1º', modelo: 'termo-napne', desvio: { pergunta: 'Aceita o acompanhamento?', sim: 'Segue para o comitê (CAEE).', nao: 'A recusa deve ser respeitada.' } },
  { rotulo: 'Comitê (CAEE)', quem: 'Direção Geral e Diretoria de Ensino', detalhe: 'Portaria com coordenador, profissional da saúde, NAPNE, CTP, Serviço Social e os docentes do estudante.', artigos: 'Art. 8º' },
  { rotulo: 'Acolhimento', quem: 'CAEE', detalhe: 'Escuta, histórico escolar e instrumentais (Anexos IV, V e VI, que ficam no SEI com acesso restrito).', artigos: 'Arts. 9º e 10' },
  { rotulo: 'PEI-AC', quem: 'Docente com apoio do CAEE', detalhe: 'Um plano por componente curricular e período; apresentado ao estudante e à família.', artigos: 'Arts. 13 a 15', modelo: 'pei-ac' },
  { rotulo: 'Acompanhamento', quem: 'Docente, NAPNE, CTP, CAE e Coordenação', detalhe: 'Encontros bimestrais, atendimentos e horário de atendimento no PIT/RIT.', artigos: 'Arts. 17 a 29' },
  { rotulo: 'Parecer descritivo', quem: 'Docente', detalhe: 'Ao fim de cada etapa, enviado ao CAEE.', artigos: 'Arts. 19 e 20', modelo: 'parecer-descritivo' },
  { rotulo: 'Conselho de classe', quem: 'Equipe do PEI-AC', detalhe: 'Avalia a evolução; obrigatório se não atingiu os objetivos mínimos.', artigos: 'Art. 45', modelo: 'relatorio-conselho-classe', desvio: { pergunta: 'Atingiu os objetivos mínimos?', sim: 'Segue o acompanhamento.', nao: 'O conselho de classe é obrigatório.' } },
  { rotulo: 'Certificação', quem: 'Coordenação, NAPNE e Gestão de Ensino', detalhe: 'Certificação diferenciada ou terminalidade específica, com anuência do estudante ou responsável.', artigos: 'Arts. 48 a 63' },
];

/** Slugs dos modelos na ordem em que o processo os produz (para "próximo documento" e para imprimir em ordem). */
export const ORDEM_DOS_MODELOS: readonly string[] = ETAPAS_PROCESSO.flatMap((e) => (e.modelo ? [e.modelo] : []));

export type UnidadePrazo = 'dias' | 'dias úteis' | 'dias letivos' | 'por etapa' | 'bimestral' | 'semestral';

export interface PrazoProcesso {
  descricao: string;
  quem: string;
  valor?: number;
  unidade: UnidadePrazo;
  artigo: string;
  /** Contagem a partir de uma data de referência: "depois" (ex.: após identificar o estudante) ou "antes" (ex.: antes da aula). */
  sentido?: 'antes' | 'depois';
}

export const PRAZOS_PROCESSO: readonly PrazoProcesso[] = [
  { descricao: 'Entregar à Coordenação os procedimentos de acessibilidade curricular (ofício SEI), após identificar o estudante', quem: 'Docente', valor: 30, unidade: 'dias', artigo: 'Art. 38', sentido: 'depois' },
  { descricao: 'Pedir ao NAPNE adaptação de material ou tradução, antes da aula', quem: 'Docente', valor: 15, unidade: 'dias úteis', artigo: 'Art. 47, § 1º', sentido: 'antes' },
  { descricao: 'Pedir ao NAPNE acompanhamento em visita técnica ou atividade de ensino, antes da data', quem: 'Docente', valor: 20, unidade: 'dias úteis', artigo: 'Art. 47, § 2º', sentido: 'antes' },
  { descricao: 'Pedir monitor ou profissional de apoio não usual para uma avaliação, antes da data', quem: 'Docente', valor: 5, unidade: 'dias úteis', artigo: 'Art. 43, § 1º', sentido: 'antes' },
  { descricao: 'Pedir apoio da Coordenação ou do NAPNE ao tempo extra de avaliação (mínimo de 30 minutos), antes da data', quem: 'Docente', valor: 5, unidade: 'dias letivos', artigo: 'Art. 43, VII', sentido: 'antes' },
  { descricao: 'Emitir o parecer descritivo de cada estudante', quem: 'Docente', unidade: 'por etapa', artigo: 'Art. 19' },
  { descricao: 'Reunir gestão de ensino, docentes, NAPNE, CAE, CTP e Coordenação para replanejar', quem: 'Coordenação', unidade: 'bimestral', artigo: 'Art. 28, parágrafo único, b' },
  { descricao: 'Construir (e revisar) o PEI-AC; arquivar o relatório de acompanhamento no SEI com acesso restrito', quem: 'Docente, CAEE e NAPNE/CTP', unidade: 'semestral', artigo: 'Arts. 10, c, e 23, § 2º' },
];

export function textoPrazo(p: PrazoProcesso): string {
  if (p.valor === undefined) return p.unidade === 'por etapa' ? 'a cada etapa' : p.unidade;
  return `${p.valor} ${p.unidade}`;
}

const somarDiasISO = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const fimDeSemana = (iso: string) => [0, 6].includes(new Date(`${iso}T12:00:00Z`).getUTCDay());

/**
 * Data-limite de um prazo a partir de uma data de referência. "dias" conta dias corridos; "dias úteis" e "dias letivos" contam só de
 * segunda a sexta (feriados e recessos NÃO são descontados: a Coordenação confere no calendário). Sem prazo numérico, devolve null.
 */
export function dataLimite(referencia: string, p: PrazoProcesso): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(referencia) || p.valor === undefined || !p.sentido) return null;
  const passo = p.sentido === 'depois' ? 1 : -1;
  if (p.unidade === 'dias') return somarDiasISO(referencia, passo * p.valor);
  if (p.unidade !== 'dias úteis' && p.unidade !== 'dias letivos') return null;
  let d = referencia;
  for (let n = 0; n < p.valor; ) {
    d = somarDiasISO(d, passo);
    if (!fimDeSemana(d)) n++;
  }
  return d;
}

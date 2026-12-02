/**
 * Filtros da tela de auditoria (puros, testáveis). Parâmetros de URL inválidos são ignorados.
 */
import { validarDataISO } from '@/lib/alimentacao-engine';

export const POR_PAGINA = 50;

export interface FiltrosAuditoria {
  acao?: string;
  usuarioId?: string;
  de?: string; // AAAA-MM-DD
  ate?: string;
  pagina: number;
}

const dataOk = (v: unknown): v is string => {
  if (typeof v !== 'string') return false;
  try {
    validarDataISO(v);
    return true;
  } catch {
    return false;
  }
};

export function lerFiltrosAuditoria(params: Record<string, string | undefined>): FiltrosAuditoria {
  const acao = params.acao && /^[A-Z_]{3,60}$/.test(params.acao) ? params.acao : undefined;
  const usuarioId = params.usuario && /^[a-z0-9-]{1,40}$/i.test(params.usuario) ? params.usuario : undefined;
  let de = dataOk(params.de) ? params.de : undefined;
  let ate = dataOk(params.ate) ? params.ate : undefined;
  if (de && ate && de > ate) [de, ate] = [ate, de];
  const n = Number(params.pagina);
  const pagina = Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
  return { acao, usuarioId, de, ate, pagina };
}

/** Condição `where` do Prisma para AuditLog. Datas no fuso de Fortaleza, "até" inclusivo. */
export function condicaoAuditoria(f: FiltrosAuditoria) {
  const createdAt: { gte?: Date; lt?: Date } = {};
  if (f.de) createdAt.gte = new Date(`${f.de}T00:00:00-03:00`);
  if (f.ate) {
    const fim = new Date(`${f.ate}T00:00:00-03:00`);
    fim.setUTCDate(fim.getUTCDate() + 1);
    createdAt.lt = fim;
  }
  return {
    ...(f.acao ? { acao: f.acao } : {}),
    ...(f.usuarioId ? { userId: f.usuarioId } : {}),
    ...(f.de || f.ate ? { createdAt } : {}),
  };
}

/** Query string para trocar de página mantendo os filtros. */
export function urlDaPagina(f: FiltrosAuditoria, pagina: number): string {
  const q = new URLSearchParams();
  if (f.acao) q.set('acao', f.acao);
  if (f.usuarioId) q.set('usuario', f.usuarioId);
  if (f.de) q.set('de', f.de);
  if (f.ate) q.set('ate', f.ate);
  if (pagina > 1) q.set('pagina', String(pagina));
  const s = q.toString();
  return `/auditoria${s ? `?${s}` : ''}`;
}

/** Nomes das ações registradas pelo sistema (as desconhecidas aparecem pelo código). */
export const NOME_ACAO: Record<string, string> = {
  LOGIN: 'Entrou no sistema',
  LOGIN_FALHOU: 'Tentativa de login falhou',
  LOGOUT: 'Saiu do sistema',
  TROCOU_SENHA: 'Trocou a própria senha',
  REDEFINIU_SENHA: 'Redefiniu senha de usuário',
  CRIOU_USUARIO: 'Cadastrou usuário',
  EDITOU_USUARIO: 'Editou usuário',
  DESATIVOU_USUARIO: 'Desativou usuário',
  REATIVOU_USUARIO: 'Reativou usuário',
  IMPORTOU_USUARIOS: 'Importou usuários por planilha',
  CRIOU_DISCIPLINA: 'Cadastrou disciplina',
  EDITOU_DISCIPLINA: 'Editou disciplina',
  DESATIVOU_DISCIPLINA: 'Desativou disciplina',
  REATIVOU_DISCIPLINA: 'Reativou disciplina',
  EXCLUIU_DISCIPLINA: 'Excluiu disciplina',
  IMPORTOU_DISCIPLINAS: 'Importou disciplinas por planilha',
  CRIOU_TURMA: 'Cadastrou turma',
  EDITOU_TURMA: 'Editou turma',
  DESATIVOU_TURMA: 'Desativou turma',
  REATIVOU_TURMA: 'Reativou turma',
  EXCLUIU_TURMA: 'Excluiu turma',
  DISTRIBUIU_DISCIPLINAS: 'Distribuiu disciplinas (ofertas)',
  EDITOU_GRADE: 'Editou a grade',
  COPIOU_GRADE_ANUAIS: 'Copiou anuais para o outro semestre',
  CADASTROU_SABADO_LETIVO: 'Cadastrou sábado letivo',
  EXCLUIU_SABADO_LETIVO: 'Excluiu sábado letivo',
  REGISTROU_AUSENCIA: 'Registrou ausência docente',
  DECIDIU_AUSENCIA: 'Decidiu cobertura de ausência',
  DESFEZ_DECISAO_AUSENCIA: 'Desfez a decisão de cobertura de ausência',
  EMITIU_FICHAS_PPI_TURMA: 'Emitiu as fichas de PPI de uma turma',
  CANCELOU_AUSENCIA: 'Cancelou registro de ausência',
  CONVIDOU_SUBSTITUTO: 'Convidou docente para substituição',
  ACEITOU_CONVITE: 'Aceitou convite de substituição',
  RECUSOU_CONVITE: 'Recusou convite de substituição',
  DEU_CIENCIA_ALIMENTACAO: 'Deu ciência de aviso de refeição',
  AJUSTOU_QUANTIDADE_ALIMENTACAO: 'Ajustou quantidade de refeição',
  ADICIONOU_REFEICAO: 'Acrescentou refeição',
  CANCELOU_ACRESCIMO_REFEICAO: 'Cancelou acréscimo de refeição',
  REGISTROU_ENVIO_WHATSAPP: 'Registrou envio de WhatsApp',
  ENVIOU_WHATSAPP_AUTOMATICO: 'Enviou WhatsApp automático',
  EDITOU_CANAL_WHATSAPP: 'Editou canal de comunicação',
  REGISTROU_ENVIO_MENSAGEM: 'Registrou envio de mensagem',
  CRIOU_MODELO_MENSAGEM: 'Criou texto-padrão',
  CRIOU_EVENTO_CALENDARIO: 'Cadastrou evento no calendário',
  EDITOU_EVENTO_CALENDARIO: 'Editou evento do calendário',
  REMOVEU_EVENTO_CALENDARIO: 'Removeu evento do calendário',
  DEFINIU_ETAPAS: 'Definiu etapas e semestres',
  EXPORTOU_LISTAGEM: 'Exportou listagem em planilha',
  EDITOU_MODELO_MENSAGEM: 'Editou texto-padrão',
  REMOVEU_MODELO_MENSAGEM: 'Removeu texto-padrão',
  RESTAUROU_MODELOS_MENSAGEM: 'Restaurou textos-padrão',
  ALTEROU_PREFERENCIA_CONTATO: 'Alterou preferência de contato',
  CRIOU_PROCESSO: 'Cadastrou processo/atendimento',
  EDITOU_PROCESSO: 'Editou processo/atendimento',
  MOVEU_PROCESSO: 'Moveu processo de etapa',
  EXCLUIU_PROCESSO: 'Excluiu processo/atendimento',
  ATUALIZOU_DIARIO: 'Atualizou situação de diário',
  COBROU_DIARIO: 'Enviou lembrete de diário',
  DEFINIU_PERIODO_LETIVO: 'Definiu calendário do semestre',
  CRIOU_SOLICITACAO_PPI: 'Criou solicitação de PPI',
  LANCOU_ATIVIDADE_PPI: 'Lançou atividade de PPI',
  REMOVEU_ATIVIDADE_PPI: 'Removeu atividade de PPI',
  APROVOU_ATIVIDADE_PPI: 'Aprovou atividade de PPI',
  GLOSOU_ATIVIDADE_PPI: 'Glosou atividade de PPI',
  DECIDIU_PPI: 'Decidiu solicitação de PPI',
  REGISTROU_PPE: 'Registrou PPE',
  DEFINIU_MODALIDADE_PPE: 'Definiu modalidade de PPE',
  SALVOU_PEI: 'Salvou PEI',
  CLONOU_CRONOGRAMA_PEI: 'Copiou cronograma de PEI',
  MUDOU_SITUACAO_PPE: 'Mudou situação de PPE',
  EXCLUIU_PPE: 'Excluiu PPE',
  IMPORTOU_OFERTAS: 'Importou ofertas por planilha',
  IMPORTOU_SABADOS_LETIVOS: 'Importou sábados letivos por planilha',
  IMPORTOU_GRADE: 'Importou a grade horária por planilha',
  IMPORTOU_CALENDARIO: 'Importou o calendário acadêmico por planilha',
};

export function descreverAcao(acao: string): string {
  return NOME_ACAO[acao] ?? acao;
}

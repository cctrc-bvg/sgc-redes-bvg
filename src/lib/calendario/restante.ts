import 'server-only';
import { carregarAno } from '@/lib/calendario/servidor';
import { formatarData, hojeEmFortaleza } from '@/lib/ausencias/regras';

/**
 * Quanto tempo letivo resta: dias letivos de hoje até o fim do semestre (1 ou 2) ou do ano letivo (semestre ausente).
 * Devolve uma frase pronta, ou null quando o calendário do ano não define o fim do período.
 */
export async function frasePrazoLetivo(ano: number, semestre?: 1 | 2): Promise<string | null> {
  const cal = await carregarAno(ano);
  const janela = semestre ? cal.semestres[semestre - 1] : (cal.semestres[1] ?? cal.semestres[0]);
  if (!janela) return null;
  const hoje = hojeEmFortaleza();
  const nome = semestre ? `o fim de ${ano}.${semestre}` : `o fim do ano letivo ${ano}`;
  if (hoje > janela.fim) return `O período já terminou em ${formatarData(janela.fim)}.`;
  const dias = cal.contagem.letivos.filter((d) => d >= hoje && d <= janela.fim).length;
  return `Restam ${dias} dia(s) letivo(s) até ${nome} (${formatarData(janela.fim)})${dias <= 15 ? ': prazo curto, planeje os encontros e a entrega com antecedência' : ''}.`;
}

/**
 * Teste de carga leve das importações por planilha (500 linhas, o máximo por envio).
 * Mede leitura (.csv e .xlsx), validação e gravação de usuários, e o custo do hash das senhas provisórias.
 * Não passa pelo navegador nem pelo servidor Next: chama as mesmas funções das telas.
 *
 * Uso (banco de TESTE, nunca o de produção; os usuários criados são apagados no fim):
 *   DATABASE_URL=postgresql://.../sgc_e2e NODE_OPTIONS=--conditions=react-server \
 *     nice -n 15 ionice -c 2 -n 7 npx tsx scripts/carga-importacao.ts [linhas=500] [hashes=8]
 */
import bcrypt from 'bcryptjs';
import ExcelJS from 'exceljs';
import { PrismaClient } from '@prisma/client';
import { COLUNAS_USUARIO, planejarImportacaoUsuarios } from '../src/lib/importacao/usuarios';
import { lerArquivo } from '../src/lib/importacao/planilha';
import { mapearColunas } from '../src/lib/importacao/tabela';

const N = Number(process.argv[2] ?? 500);
const HASHES = Number(process.argv[3] ?? 8);
const PREFIXO = `carga.${Date.now()}.`;
const mb = () => `${(process.memoryUsage().rss / 1048576).toFixed(0)} MB`;
const medir = async <T>(rotulo: string, f: () => Promise<T> | T): Promise<T> => {
  const t = Date.now();
  const r = await f();
  console.log(`${rotulo.padEnd(54)} ${String(Date.now() - t).padStart(7)} ms   (memória ${mb()})`);
  return r;
};

async function main() {
  const linhas = Array.from({ length: N }, (_, i) => [`Pessoa Carga ${i + 1}`, `${PREFIXO}${i + 1}@exemplo.edu.br`, 'Professor', '', '']);
  const cabecalho = ['Nome completo', 'E-mail', 'Perfil', 'SIAPE', 'WhatsApp'];

  const csv = [cabecalho, ...linhas].map((l) => l.join(',')).join('\n');
  const wb = new ExcelJS.Workbook();
  const aba = wb.addWorksheet('Dados');
  aba.addRow(cabecalho);
  linhas.forEach((l) => aba.addRow(l));
  const xlsx = Buffer.from(await wb.xlsx.writeBuffer());
  console.log(`Planilha de ${N} linhas: .csv ${(csv.length / 1024).toFixed(0)} KB, .xlsx ${(xlsx.length / 1024).toFixed(0)} KB\n`);

  const tCsv = await medir('Ler .csv', () => lerArquivo(new File([csv], 'usuarios.csv', { type: 'text/csv' })));
  const tXlsx = await medir('Ler .xlsx', () => lerArquivo(new File([new Uint8Array(xlsx)], 'usuarios.xlsx')));
  if ('erro' in tCsv || 'erro' in tXlsx) throw new Error('erro de leitura: ' + JSON.stringify([tCsv, tXlsx]));
  const mapa = await medir('Mapear colunas', () => mapearColunas(tXlsx, COLUNAS_USUARIO));
  const plano = await medir('Validar as linhas (prévia)', () =>
    planejarImportacaoUsuarios({ registros: mapa.registros, emailsExistentes: new Set(), siapesExistentes: new Set() }),
  );
  console.log(`  → ${plano.criar.length} a criar, ${plano.linhas.filter((l) => l.situacao === 'erro').length} com erro\n`);

  const t = Date.now();
  for (let i = 0; i < HASHES; i++) await bcrypt.hash(`Provisoria-${i}-Xy9`, 12);
  const por = (Date.now() - t) / HASHES;
  console.log(`Hash bcryptjs custo 12: ${por.toFixed(0)} ms cada → ${N} senhas ≈ ${((por * N) / 1000).toFixed(0)} s (${(por * N / 60000).toFixed(1)} min)\n`);

  if (!process.env.DATABASE_URL) return console.log('Sem DATABASE_URL: pulei a gravação.');
  const prisma = new PrismaClient();
  const hash = await bcrypt.hash('x', 4);
  try {
    const criados = await medir(`Gravar ${plano.criar.length} usuários numa transação (hash fixo)`, () =>
      prisma.$transaction(plano.criar.map((d) => prisma.user.create({ data: { ...d, leciona: true, siape: d.siape ?? null, whatsapp: d.whatsapp ?? null, passwordHash: hash, deveTrocarSenha: true }, select: { id: true } }))),
    );
    console.log(`  → ${criados.length} criados`);
  } finally {
    const apagados = await prisma.user.deleteMany({ where: { email: { startsWith: PREFIXO } } });
    console.log(`Limpeza: ${apagados.count} usuários de teste apagados.`);
    await prisma.$disconnect();
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});

import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

test('Inclusão (PEI-AC): modelo preenchido no navegador, sem enviar nada ao servidor', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/inclusao');
  await expect(page.getByRole('heading', { level: 1, name: 'Inclusão: PEI-AC' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Plano Educacional Individualizado/ })).toBeVisible();
  await expect(page.locator('section[aria-labelledby="prazos"] tbody tr')).not.toHaveCount(0);

  await page.getByRole('link', { name: /Plano Educacional Individualizado/ }).click();
  await expect(page).toHaveURL(/\/inclusao\/documentos\/pei-ac$/);
  const envios: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') envios.push(`${r.method()} ${r.url()}`);
  });
  await page.getByLabel('Nome do estudante').fill('Estudante Exemplo Quatro');
  await page.getByLabel('Objetivos específicos').fill('Reconhecer endereços IPv4 com apoio de material ampliado.');
  const previa = page.getByRole('article', { name: 'Prévia do documento' });
  await expect(previa).toContainText('Estudante Exemplo Quatro');
  await expect(previa).toContainText('Reconhecer endereços IPv4');
  await expect(previa).toContainText('Anexo VII');
  await expect(previa.getByText('Docente', { exact: true }).last()).toBeVisible();
  expect(envios, 'nada deve ser enviado ao servidor ao preencher').toEqual([]);

  // Ao recarregar, nada foi guardado.
  await page.reload();
  await expect(page.getByLabel('Nome do estudante')).toHaveValue('');
  await page.goto('/inclusao/documentos/nao-existe');
  await expect(page.getByRole('heading', { level: 1, name: /Não encontramos/ })).toBeVisible();
});

test('CCA e Coordenação emitem fichas de PPI por estudante e em lote; a CCA não vê o restante da PPI', async ({ page, browser }) => {
  await entrar(page, 'cca');
  await page.goto('/ppi/fichas');
  await expect(page.getByRole('heading', { level: 1, name: 'Fichas de PPI' })).toBeVisible();
  await page.getByLabel('Turma').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Ver estudantes' }).click();
  await expect(page.locator('main table tbody tr')).not.toHaveCount(0);

  await page.locator('main table tbody tr').first().getByRole('link', { name: /Emitir ficha/ }).click();
  await expect(page).toHaveURL(/\/ppi\/[^/]+\/ficha$/);
  await expect(page.getByRole('heading', { name: 'SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)' })).toBeVisible();
  await expect(page.getByText('Total validado')).toBeVisible();

  await page.goBack();
  await page.getByRole('link', { name: 'Fichas de toda a turma (um arquivo)' }).click();
  await expect(page).toHaveURL(/\/ppi\/fichas\/lote\?turma=/);
  const fichas = page.getByRole('region', { name: /^Ficha de PPI de / });
  expect(await fichas.count()).toBeGreaterThan(0);

  // A CCA continua sem a PPI completa.
  for (const rota of ['/ppi', '/ppi/nova', '/ppi/resumo-cca']) {
    await page.goto(rota);
    await expect(page, rota).toHaveURL(/aviso=sem-permissao/);
  }

  // A Coordenação também emite.
  const contexto = await browser.newContext();
  const coord = await contexto.newPage();
  await entrar(coord, 'coordenacao');
  await coord.goto('/ppi');
  await coord.getByRole('link', { name: 'Fichas por turma' }).click();
  await expect(coord).toHaveURL(/\/ppi\/fichas$/);
  await coord.goto('/ppi/resumo-cca');
  await expect(coord.getByRole('link', { name: /Emitir fichas dos estudantes/ })).toBeVisible();
  await contexto.close();
});

test('telas de cadastro têm a barra de ações com ajuda e glossário em destaque', async ({ page }) => {
  await entrar(page, 'coordenacao');
  for (const [rota, rotulo] of [['/usuarios', 'Ações de usuários'], ['/turmas', 'Ações de turmas'], ['/disciplinas', 'Ações de disciplinas'], ['/ofertas', 'Ações de ofertas']] as const) {
    await page.goto(rota);
    const barra = page.getByRole('navigation', { name: rotulo });
    await expect(barra, rota).toBeVisible();
    await expect(barra.getByRole('link', { name: 'Como funciona esta tela' })).toHaveAttribute('href', '/ajuda/cadastros');
    await expect(barra.getByRole('link', { name: 'Glossário' })).toHaveAttribute('href', '/ajuda/glossario');
    await expect(barra.getByRole('link', { name: /Exportar \.xlsx/ })).toBeVisible();
    // O link solto do layout não aparece duas vezes.
    await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);
  }
  await page.goto('/usuarios');
  await expect(page.getByRole('navigation', { name: 'Ações de usuários' }).getByRole('link', { name: 'Cadastrar usuário' })).toBeVisible();
});

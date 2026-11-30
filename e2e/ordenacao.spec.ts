import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// NR09: clicar no título da coluna ordena (▲, ▼, padrão) e mantém a busca.
test('ordenar Usuários por nome: crescente, decrescente e volta ao padrão', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/usuarios');
  const nomes = async () => (await page.locator('tbody tr th a').allTextContents()).map((n) => n.trim());
  const cabecalho = page.getByRole('columnheader', { name: /^Nome/ });

  await cabecalho.getByRole('link').click();
  await expect(page).toHaveURL(/ordem=nome$/);
  await expect(cabecalho).toHaveAttribute('aria-sort', 'ascending');
  const asc = await nomes();
  expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b, 'pt-BR', { sensitivity: 'base' })));

  await cabecalho.getByRole('link').click();
  await expect(page).toHaveURL(/ordem=-nome/);
  await expect(cabecalho).toHaveAttribute('aria-sort', 'descending');
  expect(await nomes()).toEqual([...asc].reverse());

  await cabecalho.getByRole('link').click();
  await expect(page).not.toHaveURL(/ordem=/);
  await expect(cabecalho).not.toHaveAttribute('aria-sort', /.+/);
});

test('a ordem sobrevive à busca e ordem inválida é ignorada', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/usuarios?ordem=-nome');
  await page.getByLabel('Buscar por nome, e-mail ou perfil').fill('exemplo');
  await page.getByRole('button', { name: 'Buscar' }).click();
  await expect(page).toHaveURL(/ordem=-nome/);
  await expect(page).toHaveURL(/q=exemplo/);

  const r = await page.goto('/turmas?ordem=senha');
  expect(r?.status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Turmas' })).toBeVisible();
  await page.getByRole('columnheader', { name: /Estudantes ativos/ }).getByRole('link').click();
  await expect(page.getByRole('columnheader', { name: /Estudantes ativos/ })).toHaveAttribute('aria-sort', 'ascending');
});

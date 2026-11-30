import { expect, test, type Page } from '@playwright/test';
import { entrar } from './apoio';

/** Abre o editor da primeira turma da lista da Grade (dados de demonstração). */
async function abrirEditor(page: Page) {
  await page.goto('/grade');
  await page.locator('a[href^="/grade/turma/"]').first().click();
  await page.getByRole('link', { name: 'Editar grade' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Editar grade/ })).toBeVisible();
}

const remover = (page: Page) => page.getByRole('button', { name: /^Remover .* do horário/ }).first();

test.describe('Editor da grade: carga exata, desfazer e rascunho', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page, 'coordenacao');
    await abrirEditor(page);
  });

  test('tirar uma aula bloqueia o salvamento; desfazer (botão e Ctrl+Z) libera de novo', async ({ page }) => {
    const salvar = page.getByRole('button', { name: 'Salvar grade' });
    await expect(salvar).toBeEnabled();

    await remover(page).click();
    await expect(salvar).toBeDisabled();
    await expect(page.locator('#pendencias-carga')).toContainText('exatamente as aulas semanais');

    await page.getByRole('button', { name: /Desfazer/ }).click();
    await expect(salvar).toBeEnabled();
    await expect(page.locator('#pendencias-carga')).toHaveCount(0);

    await remover(page).click();
    await expect(salvar).toBeDisabled();
    await page.keyboard.press('Control+z');
    await expect(salvar).toBeEnabled();

    // Refazer devolve a remoção.
    await page.getByRole('button', { name: /Refazer/ }).click();
    await expect(salvar).toBeDisabled();
    await page.getByRole('button', { name: /Desfazer/ }).click();
  });

  test('o rascunho é guardado sozinho, reaparece ao recarregar e pode ser descartado', async ({ page }) => {
    await remover(page).click();
    await expect(page.getByRole('toolbar').getByRole('status')).toContainText('Rascunho salvo automaticamente', { timeout: 20_000 });

    await page.reload();
    const aviso = page.getByRole('region', { name: 'Rascunho encontrado' });
    await expect(aviso).toBeVisible();
    await aviso.getByRole('button', { name: 'Retomar o rascunho' }).click();
    await expect(page.getByRole('button', { name: 'Salvar grade' })).toBeDisabled(); // a aula tirada voltou ao rascunho
    await page.getByRole('button', { name: /Desfazer/ }).click();

    // Descarta o que sobrou, para não deixar rascunho para os outros roteiros.
    await remover(page).click();
    await expect(page.getByRole('toolbar').getByRole('status')).toContainText('Rascunho salvo automaticamente', { timeout: 20_000 });
    await page.reload();
    await page.getByRole('region', { name: 'Rascunho encontrado' }).getByRole('button', { name: 'Descartar o rascunho' }).click();
    await expect(page.getByRole('region', { name: 'Rascunho encontrado' })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Rascunho encontrado' })).toHaveCount(0);
  });

  test('sem alterações, salvar não cria versão nova', async ({ page }) => {
    const versoes = page.getByText(/^Versões salvas \(\d+\)$/);
    const antes = await versoes.innerText();
    await page.getByRole('button', { name: 'Salvar grade' }).click();
    await expect(page.getByText('Nenhuma alteração para salvar.')).toBeVisible();
    await expect(versoes).toHaveText(antes);
  });
});

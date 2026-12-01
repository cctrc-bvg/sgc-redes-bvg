import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// Declaração coletiva: cadastrada uma vez, entra nas atividades de cada estudante da turma com PPI.
test.describe('PPI: declarações coletivas', () => {
  test('Coordenação cadastra, o estudante recebe, exclui por matrícula e anula', async ({ page }) => {
    await entrar(page, 'coordenacao');
    // Cria uma solicitação nova numa turma cadastrada (as de demonstração usam nomes de turma livres).
    const matricula = String(Date.now()).padEnd(12, '0').slice(0, 12);
    const nome = `Estudante Coletiva ${matricula}`;
    await page.goto('/ppi/nova');
    await page.getByLabel('Nome do estudante').fill(nome);
    await page.getByLabel('Matrícula').fill(matricula);
    await page.getByLabel('Turma', { exact: true }).selectOption({ index: 1 });
    await page.getByRole('button', { name: 'Criar solicitação' }).click();
    await expect(page).toHaveURL(/\/ppi\/(?!nova)[^/]+$/);
    const urlSolicitacao = new URL(page.url()).pathname;

    const descricao = `Visita técnica coletiva E2E ${Date.now()}`;
    await page.goto('/ppi/declaracoes');
    await page.getByLabel('Turma', { exact: true }).selectOption({ index: 1 });
    await page.getByLabel('Categoria do Manual 2022').selectOption({ index: 1 });
    await page.getByLabel('Atividade').fill(descricao);
    await page.getByLabel('Data').fill('2026-03-10');
    await page.getByRole('button', { name: 'Cadastrar e aprovar' }).click();
    await expect(page.locator('main')).toContainText('Declaração aprovada e lançada em');

    // A atividade aparece na solicitação, marcada como coletiva, sem botão de remover.
    await page.goto(urlSolicitacao);
    const atividade = page.locator('tr', { hasText: descricao });
    await expect(atividade).toContainText('coletiva');
    await expect(atividade.getByRole('button', { name: /^Remover/ })).toHaveCount(0);

    // Excluir a matrícula tira a atividade deste estudante.
    await page.goto('/ppi/declaracoes');
    const cartao = page.locator('li', { hasText: descricao });
    await cartao.getByLabel('Matrículas de quem não participou').fill(matricula);
    await cartao.getByRole('button', { name: 'Salvar exclusões' }).click();
    await expect(cartao).toContainText('recalculada');
    await page.goto(urlSolicitacao);
    await expect(page.locator('tr', { hasText: descricao })).toHaveCount(0);

    // Anular exige motivo e deixa a declaração anulada.
    await page.goto('/ppi/declaracoes');
    const c2 = page.locator('li', { hasText: descricao });
    await c2.getByRole('button', { name: 'Anular declaração' }).click();
    await expect(c2).toContainText('mín. 10 caracteres');
    await c2.getByLabel('Motivo da anulação').fill('Cadastrada por engano (teste E2E).');
    await c2.getByRole('button', { name: 'Anular declaração' }).click();
    await expect(page.locator('li', { hasText: descricao })).toContainText('Anulada');
  });

  test('docente envia para aprovação e não vê as ações da Coordenação', async ({ page }) => {
    await entrar(page, 'professor');
    await page.goto('/ppi/declaracoes');
    await expect(page.getByRole('heading', { level: 1, name: 'PPI: declarações coletivas' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Enviar para aprovação' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Anular declaração' })).toHaveCount(0);
    // Quem não tem a permissão não entra.
    await page.context().clearCookies();
    await entrar(page, 'cae');
    await page.goto('/ppi/declaracoes');
    await expect(page.getByRole('heading', { level: 1, name: 'PPI: declarações coletivas' })).toHaveCount(0);
  });
});

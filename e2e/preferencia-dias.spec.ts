import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// Ano e semestre próprios (2027.1) para não colidir com períodos da demonstração.
const ANO = 2027;

const iso = (dias: number) => {
  const d = new Date(Date.now() - 3 * 3600_000); // Fortaleza
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
};

test('Coordenação abre o período, a docente informa a preferência e a Coordenação acata', async ({ page, browser }) => {
  // 1. A Coordenação abre o período para todos.
  await entrar(page, 'coordenacao');
  await page.goto('/grade/preferencias/periodos');
  await page.getByLabel('Preferência para o ano').fill(String(ANO));
  await page.locator('#semestreLetivo').selectOption('1');
  await page.getByLabel('Aberto a partir de').fill(iso(-1));
  await page.getByLabel('Até').fill(iso(20));
  await page.getByLabel('Aviso aos docentes (opcional)').fill('Teste E2E: informe até o prazo.');
  await page.getByRole('button', { name: 'Abrir período' }).click();
  await expect(page.getByText('Período aberto.')).toBeVisible();

  // 2. A docente informa os dias que prefere no campus.
  const contexto = await browser.newContext();
  const prof = await contexto.newPage();
  await entrar(prof, 'professor');
  await prof.goto('/grade/preferencias');
  await expect(prof.getByText('Teste E2E: informe até o prazo.')).toBeVisible();
  const form = prof.locator('form').filter({ has: prof.getByRole('button', { name: 'Salvar preferência' }) }).first();
  await form.getByLabel('Segunda').check();
  await form.getByLabel('Terça').check();
  await form.getByLabel('Quarta').check();
  await form.getByLabel('Observação (opcional)').fill('Aulas em outro curso às quintas e sextas.');
  await form.getByRole('button', { name: 'Salvar preferência' }).click();
  await expect(prof.getByText('Preferência registrada.')).toBeVisible();
  await contexto.close();

  // 3. A Coordenação vê a preferência pendente e decide.
  await page.goto(`/grade/disponibilidade?ano=${ANO}&sem=1`);
  await page.getByRole('navigation', { name: 'Professores' }).getByRole('link', { name: /Ana Exemplo Lima/ }).click();
  const pref = page.getByRole('region', { name: 'Preferência informada pelo professor' });
  await expect(pref).toContainText('Segunda');
  await expect(pref).toContainText('Aulas em outro curso às quintas e sextas.');
  await expect(pref).toContainText('Situação: pendente');
  await pref.getByLabel('Justificativa (opcional)').fill('Chefia imediata concordou.');
  await pref.getByRole('button', { name: /^Acatar/ }).click();
  await expect(page.getByRole('region', { name: 'Preferência informada pelo professor' })).toContainText('Chefia imediata concordou.');
  await expect(page.getByRole('navigation', { name: 'Professores' }).getByRole('link', { name: /Ana Exemplo Lima/ })).toContainText('3 dia(s) no campus');
});

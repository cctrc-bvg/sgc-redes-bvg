import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// Roda por último (ordem alfabética): cria uma turma e uma disciplina que ficam no banco de teste.
test('turma noturna: disciplina avulsa, grade nos blocos da noite e noites deduzidas no docente', async ({ page }) => {
  test.setTimeout(240_000);
  await entrar(page, 'coordenacao');
  const sufixo = Date.now().toString(36).slice(-4).toUpperCase();
  const nomeTurma = `Superior Noturno ${sufixo}`;
  const nomeDisciplina = `Redes Superior ${sufixo}`;

  // 1. Turma noturna (sem ano do curso).
  await page.goto('/turmas/nova');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Nome da turma').fill(nomeTurma);
  await page.getByLabel('Código').fill(`SUP-${sufixo}`);
  await page.getByLabel('Turma noturna').check();
  await page.getByLabel('Estudantes ativos').fill('20');
  for (const m of await page.getByLabel(/\(média\)$/).all()) await m.fill('0');
  await page.getByRole('button', { name: 'Cadastrar turma' }).click();
  await expect(page.getByText(nomeTurma, { exact: true })).toBeVisible();

  // 2. Disciplina avulsa (fora da matriz de Redes): 120 h anuais = 3 aulas por semana.
  await page.goto('/disciplinas/nova');
  await page.waitForLoadState('networkidle');
  await page.getByLabel('Nome da disciplina').fill(nomeDisciplina);
  await page.getByLabel('Carga horária total (horas)').fill('120');
  await page.getByLabel(/^Disciplina avulsa/).check();
  await page.getByRole('button', { name: 'Cadastrar disciplina' }).click();
  await expect(page.getByText(nomeDisciplina, { exact: true })).toBeVisible();

  // 3. Lotação: a avulsa aparece na distribuição da turma noturna; o docente é a Ana.
  await page.goto('/ofertas');
  await page.locator('li', { hasText: nomeTurma }).getByRole('link', { name: /Distribuir disciplinas/ }).click();
  await page.waitForLoadState('networkidle');
  const escolha = page.getByLabel(new RegExp(`^${nomeDisciplina}`));
  const valorAna = await escolha.locator('option', { hasText: 'Ana Exemplo Lima' }).first().getAttribute('value');
  await escolha.selectOption(valorAna!);
  await page.getByRole('button', { name: 'Salvar distribuição' }).click();
  await expect(page.getByRole('status').or(page.getByRole('alert')).filter({ hasText: /salv|distribu/i }).first()).toBeVisible();

  // 4. Grade da turma noturna: só os blocos da noite (A 18:30 a D 22:00); segunda, terça e quarta no bloco A.
  await page.goto('/grade');
  await page.locator('li', { hasText: nomeTurma }).locator('a[href^="/grade/turma/"]').first().click();
  await page.getByRole('link', { name: 'Editar grade' }).click();
  await page.waitForLoadState('networkidle');
  await expect(page.getByLabel(/^Segunda, A Noite \(18:30–19:19\)/)).toBeVisible();
  await expect(page.getByLabel(/^Segunda, D Noite \(21:10–22:00\)/)).toBeVisible();
  await expect(page.getByLabel(/Manhã/)).toHaveCount(0);
  for (const dia of ['Segunda', 'Terça', 'Quarta']) await page.getByLabel(new RegExp(`^${dia}, A Noite`)).selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Salvar grade' }).click();
  await expect(page.getByText(/Grade salva|salva/i).first()).toBeVisible();

  // 5. As noites da Ana vêm daí: aparecem no painel da turma diurna, sem nenhum campo manual na Disponibilidade.
  await page.goto('/grade');
  await page.locator('a[href^="/grade/turma/"]').first().click();
  await page.getByRole('link', { name: 'Editar grade' }).click();
  await page.waitForLoadState('networkidle');
  const painel = page.locator('section[aria-labelledby="docentes-titulo"]');
  await painel.getByRole('button', { name: /^Mostrar horários dos docentes$/ }).click();
  await painel.getByRole('button', { name: /^Todos/ }).click();
  await expect(painel.locator('ul > li', { hasText: 'Ana Exemplo Lima' }).first()).toContainText('noite: Seg, Ter, Qua');
  await page.goto('/grade/disponibilidade');
  await page.getByRole('link', { name: /Ana Exemplo Lima/ }).first().click();
  await expect(page.getByRole('group', { name: 'Aulas à noite' })).toHaveCount(0);

  // 6. A conferência aponta a recomendação (1ª aula da manhã de quinta depois da noite de quarta).
  await abrirEditorDiurno(page);
  await page.getByRole('button', { name: 'Conferir todas as turmas' }).click();
  const caixa = page.getByRole('dialog', { name: 'Conferência das grades do semestre' });
  await expect(caixa).toContainText('Ana Exemplo Lima, quinta-feira: 1ª aula da manhã logo depois de aula à noite na quarta-feira');
});

async function abrirEditorDiurno(page: import('@playwright/test').Page) {
  await page.goto('/grade');
  await page.locator('a[href^="/grade/turma/"]').first().click();
  await page.getByRole('link', { name: 'Editar grade' }).click();
  await page.waitForLoadState('networkidle');
}

import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

async function abrirEditor(page: import('@playwright/test').Page) {
  await page.goto('/grade');
  await page.locator('a[href^="/grade/turma/"]').first().click();
  await page.getByRole('link', { name: 'Editar grade' }).click();
  await expect(page.getByRole('heading', { level: 1, name: /^Editar grade/ })).toBeVisible();
}

test('editor da grade: alertas fixos embaixo e visão consolidada dos docentes com recomendações', async ({ page }) => {
  test.setTimeout(120_000);
  await entrar(page, 'coordenacao');
  await abrirEditor(page);

  // Os alertas ficam numa faixa embaixo da grade que acompanha a janela (sticky), não acima dela.
  const doca = page.locator('form div.sticky.bottom-3');
  await expect(doca).toHaveCount(1);
  expect(await doca.evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
  const grade = await page.locator('form table').first().boundingBox();
  const caixa = await doca.boundingBox();
  expect(caixa!.y, 'a faixa de alertas vem depois da grade').toBeGreaterThanOrEqual(grade!.y);

  // Painel de horários dos docentes.
  const painel = page.locator('section[aria-labelledby="docentes-titulo"]');
  await expect(painel.getByRole('heading', { name: 'Horários dos docentes' })).toBeVisible();
  // Começa recolhido; abre e fecha por botão.
  const alternar = painel.getByRole('button', { name: /horários dos docentes$/ });
  await expect(alternar).toHaveAttribute('aria-expanded', 'false');
  await expect(painel.getByRole('button', { name: /^Todos/ })).toBeHidden();
  await alternar.click();
  await expect(alternar).toHaveAttribute('aria-expanded', 'true');
  const cartoes = painel.locator('ul > li');
  const daTurma = await cartoes.count();
  expect(daTurma).toBeGreaterThan(0);
  await painel.getByRole('button', { name: /^Todos/ }).click();
  expect(await cartoes.count()).toBeGreaterThanOrEqual(daTurma);
  await painel.getByRole('button', { name: /^Desta turma/ }).click();
  await painel.getByRole('searchbox', { name: 'Buscar docente' }).fill('zzzz-ninguem');
  await expect(painel).toContainText('Nenhum docente neste filtro.');
  await painel.getByRole('searchbox', { name: 'Buscar docente' }).fill('');
  // Enter na busca não pode salvar a grade.
  await painel.getByRole('searchbox', { name: 'Buscar docente' }).press('Enter');
  await expect(page.getByRole('heading', { level: 1, name: /^Editar grade/ })).toBeVisible();

  // As aulas à noite não são mais informadas à mão: vêm da grade das turmas noturnas (ver turno-noite.spec.ts).
  await page.goto('/grade/disponibilidade');
  await page.getByRole('link', { name: /Ana Exemplo Lima/ }).first().click();
  await expect(page.getByRole('heading', { name: 'Horários indisponíveis' }).or(page.getByText('Horários indisponíveis').first())).toBeVisible();
  await expect(page.getByRole('group', { name: 'Aulas à noite' })).toHaveCount(0);
});

test('editor da grade: botão "Conferir todas as turmas" varre o semestre e mostra o resultado numa caixa', async ({ page }) => {
  test.setTimeout(90_000);
  await entrar(page, 'coordenacao');
  await abrirEditor(page);
  await page.waitForLoadState('networkidle');
  await page.getByRole('button', { name: 'Conferir todas as turmas' }).click();
  const caixa = page.getByRole('dialog', { name: 'Conferência das grades do semestre' });
  await expect(caixa).toBeVisible();
  await expect(caixa.getByRole('status')).toContainText(/turma\(s\) e \d+ aula\(s\)/);
  for (const t of ['Choques de horário', 'Fora da disponibilidade do docente', 'Recomendações de carga não seguidas', 'Qualidade da grade de cada turma']) {
    await expect(caixa.getByRole('region', { name: t })).toBeVisible();
  }
  await caixa.getByRole('button', { name: /^Fechar/ }).click();
  await expect(caixa).toHaveCount(0);
});

test('editor da grade: botão direito no cartão abre o horário do docente numa caixa flutuante; espiar outra turma', async ({ page }) => {
  test.setTimeout(90_000);
  await entrar(page, 'coordenacao');
  await abrirEditor(page);

  // Botão direito num cartão de disciplina.
  const cartao = page.locator('div[draggable="true"]', { hasText: /\S/ }).first();
  await cartao.click({ button: 'right' });
  const caixa = page.getByRole('dialog', { name: /^Horário de / });
  await expect(caixa).toBeVisible();
  expect(await caixa.evaluate((e) => getComputedStyle(e).position)).toBe('fixed');
  // Fica direto no <body> (um ancestral com transform quebraria o `fixed`) e dentro da janela.
  expect(await caixa.evaluate((e) => e.parentElement === document.body)).toBe(true);
  const quadro = await caixa.boundingBox();
  expect(quadro!.x + quadro!.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await expect(caixa.locator('table')).toHaveCount(1);
  // Fecha pelo botão e, de novo, pelo Esc.
  await caixa.getByRole('button', { name: /^Fechar/ }).click();
  await expect(caixa).toHaveCount(0);
  await cartao.getByRole('button', { name: /^Ver horário de / }).click();
  await expect(caixa).toBeVisible();
  await caixa.getByRole('button', { name: /^Fechar/ }).focus();
  await page.keyboard.press('Escape');
  await expect(caixa).toHaveCount(0);

  // Espiar outra turma do curso.
  await page.getByRole('button', { name: 'Espiar outra turma' }).click();
  const espia = page.getByRole('dialog', { name: 'Espiar outra turma' });
  await expect(espia).toBeVisible();
  await expect(espia.locator('table')).toHaveCount(1);
  const opcoes = await espia.locator('select option').count();
  expect(opcoes).toBeGreaterThan(0);
  await espia.getByRole('button', { name: /^Fechar/ }).click();
  await expect(espia).toHaveCount(0);
});

test('página da Grade: a Coordenação vê o resumo da conferência das grades salvas', async ({ page }) => {
  test.setTimeout(90_000);
  await entrar(page, 'coordenacao');
  await page.goto('/grade');
  const resumo = page.getByRole('region', { name: /^Conferência das grades salvas/ });
  await expect(resumo).toBeVisible();
  await expect(resumo).toContainText(/ponto\(s\) para olhar|nada a corrigir/);
});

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

  // Aulas à noite do docente (Disponibilidade) viram recomendações e aparecem na visão.
  const nome = (await cartoes.first().locator('p.font-semibold').first().textContent())!.trim();
  await page.goto('/grade/disponibilidade');
  await page.getByRole('link', { name: new RegExp(nome) }).first().click();
  const noite = page.getByRole('group', { name: 'Aulas à noite' });
  await expect(noite).toBeVisible();
  await page.waitForLoadState('networkidle');
  for (const caixaDia of await noite.getByRole('checkbox').all()) await caixaDia.check();
  await page.getByRole('button', { name: 'Salvar disponibilidade' }).click();
  await expect(page.getByText(`Disponibilidade de ${nome} salva.`)).toBeVisible();

  await abrirEditor(page);
  await page.locator('section[aria-labelledby="docentes-titulo"]').getByRole('button', { name: /^Mostrar horários dos docentes$/ }).click();
  const cartao = page.locator('section[aria-labelledby="docentes-titulo"] ul > li', { hasText: nome }).first();
  await expect(cartao).toContainText('noite: Seg, Ter, Qua, Qui, Sex');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(cartao.locator('td[title="aula à noite (fora deste sistema)"]')).toHaveCount(5);
  await expect(page.getByText(/Recomendações de carga dos docentes: \d+/)).toBeVisible();

  // Desfaz, para não deixar noite marcada para os outros roteiros.
  await page.goto('/grade/disponibilidade');
  await page.getByRole('link', { name: new RegExp(nome) }).first().click();
  await page.waitForLoadState('networkidle'); // sem isso, desmarcar antes da hidratação do React não vale
  for (const caixaDia of await page.getByRole('group', { name: 'Aulas à noite' }).getByRole('checkbox').all()) await caixaDia.uncheck();
  await page.getByRole('button', { name: 'Salvar disponibilidade' }).click();
  await expect(page.getByText(`Disponibilidade de ${nome} salva.`)).toBeVisible();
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

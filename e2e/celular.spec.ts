import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// NR10: as telas do docente cabem em 375 px, sem rolagem horizontal da página (tabelas largas rolam dentro da própria caixa).
test.use({ viewport: { width: 375, height: 740 }, isMobile: true, hasTouch: true });

const TELAS = ['/painel', '/grade/minha', '/ausencias/informar', '/grade/preferencias', '/diarios', '/ppe', '/calendario', '/ajuda', '/reposicoes'];

test('telas do docente não estouram a largura no celular', async ({ page }) => {
  test.setTimeout(180_000);
  await entrar(page, 'professor');
  const estouros: string[] = [];
  for (const rota of TELAS) {
    await page.goto(rota);
    const { rolagem, largura } = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, largura: document.documentElement.clientWidth }));
    if (rolagem > largura) estouros.push(`${rota}: ${rolagem}px para ${largura}px`);
  }
  expect(estouros).toEqual([]);
});

// Telas da Coordenação (Inclusão/PEI-AC, PPI, grade, cadastros) também cabem no celular.
const TELAS_COORDENACAO = [
  '/inclusao',
  '/inclusao/documentos/pei-ac',
  '/inclusao/documentos/parecer-descritivo',
  '/ppi',
  '/ppi/nova',
  '/ppi/declaracoes',
  '/grade',
  '/turmas',
  '/ofertas',
  '/turmas/importar',
  // Apoio à decisão: as tabelas largas rolam dentro da própria caixa, não na página.
  '/relatorios',
  '/diarios',
  '/reposicoes',
  '/alimentacao',
  '/grade/disponibilidade',
  '/usuarios/importar',
];

test('telas da Coordenação (Inclusão, PPI, grade, cadastros) não estouram a largura no celular', async ({ page }) => {
  test.setTimeout(240_000);
  await entrar(page, 'coordenacao');
  const estouros: string[] = [];
  for (const rota of TELAS_COORDENACAO) {
    await page.goto(rota);
    const { rolagem, largura } = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, largura: document.documentElement.clientWidth }));
    if (rolagem > largura) estouros.push(`${rota}: ${rolagem}px para ${largura}px`);
  }
  expect(estouros).toEqual([]);
});

test('detalhe da ausência (grade e situação das disciplinas do docente) cabe no celular', async ({ page }) => {
  test.setTimeout(120_000);
  await entrar(page, 'coordenacao');
  await page.goto('/ausencias');
  const link = page.locator('a[href^="/ausencias/"]:not([href="/ausencias/nova"]):not([href^="/ausencias/informar"])').first();
  test.skip((await link.count()) === 0, 'sem ausências nos dados de demonstração');
  await link.click();
  await expect(page.locator('section[aria-labelledby="apoio"]')).toBeVisible();
  const { rolagem, largura } = await page.evaluate(() => ({ rolagem: document.documentElement.scrollWidth, largura: document.documentElement.clientWidth }));
  expect({ rolagem, largura }, `a página estourou a largura (${rolagem}px para ${largura}px)`).toEqual({ rolagem: largura, largura });
});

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

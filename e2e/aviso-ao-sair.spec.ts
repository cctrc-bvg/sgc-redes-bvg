import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

// NR06: formulário preenchido e não enviado pergunta antes de fechar a página; sem alteração, não pergunta.
test('formulário alterado pergunta antes de fechar; sem alteração, fecha direto', async ({ browser }) => {
  const contexto = await browser.newContext();
  const alterada = await contexto.newPage();
  await entrar(alterada, 'coordenacao');
  await alterada.goto('/comunicacao/nova');
  const assunto = alterada.getByRole('region', { name: 'Mensagem avulsa' }).getByLabel('Assunto');
  await assunto.fill('Rascunho que não deve se perder');
  await assunto.click(); // o Chromium só pergunta se a página recebeu um gesto real da pessoa

  const pergunta = alterada.waitForEvent('dialog', { timeout: 10_000 });
  await alterada.close({ runBeforeUnload: true });
  const dialogo = await pergunta;
  expect(dialogo.type()).toBe('beforeunload');
  await dialogo.dismiss(); // "Ficar na página"
  expect(alterada.isClosed()).toBe(false);
  await expect(assunto).toHaveValue('Rascunho que não deve se perder');
  await contexto.close();

  // Sem nada digitado, fecha sem perguntar (outro contexto: fechar a única página do primeiro derruba o resto).
  const contexto2 = await browser.newContext();
  const limpa = await contexto2.newPage();
  await entrar(limpa, 'coordenacao');
  await limpa.goto('/comunicacao/nova');
  await limpa.getByRole('region', { name: 'Mensagem avulsa' }).getByLabel('Assunto').click();
  let perguntou = false;
  limpa.on('dialog', async (d) => {
    perguntou = true;
    await d.accept();
  });
  const fechou = limpa.waitForEvent('close', { timeout: 10_000 });
  await limpa.close({ runBeforeUnload: true });
  await fechou;
  expect(perguntou).toBe(false);
  await contexto2.close();
});

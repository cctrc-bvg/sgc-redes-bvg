import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

test('importação de usuários: prévia, confirmação e senha provisória', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/usuarios/importar');
  await expect(page.getByRole('heading', { level: 1, name: 'Importar usuários por planilha' })).toBeVisible();

  const email = `e2e.${Date.now()}@exemplo.edu.br`;
  const csv = `Nome completo,E-mail,Perfil\nPessoa Teste E2E,${email},Professor\n`;
  await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'usuarios.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8') });
  await page.getByRole('button', { name: 'Analisar planilha' }).click();

  // Prévia: nada gravado ainda.
  const previa = page.locator('section[aria-labelledby="passo3"]');
  await expect(previa).toContainText('1 novo(s)');
  await expect(previa).toContainText('0 com erro');
  await page.goto('/usuarios');
  await expect(page.getByText(email)).toHaveCount(0);

  // Envia de novo e confirma.
  await page.goto('/usuarios/importar');
  await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'usuarios.csv', mimeType: 'text/csv', buffer: Buffer.from(csv, 'utf-8') });
  await page.getByRole('button', { name: 'Analisar planilha' }).click();
  await page.getByRole('button', { name: 'Confirmar importação' }).click();
  const senhas = page.locator('section[aria-labelledby="senhas"]');
  await expect(senhas).toContainText(email);

  await page.goto('/usuarios');
  await expect(page.getByText(email)).toBeVisible();
});

test('importação de usuários: a prévia informa o tempo e mais de 100 pessoas novas é recusado sem gravar nada', async ({ page }) => {
  await entrar(page, 'coordenacao');
  const prefixo = `lote.${Date.now()}`;
  const csvDe = (n: number) => `Nome completo,E-mail,Perfil\n${Array.from({ length: n }, (_, i) => `Pessoa Lote ${i + 1},${prefixo}.${i + 1}@exemplo.edu.br,Professor`).join('\n')}\n`;
  const enviar = async (n: number) => {
    await page.goto('/usuarios/importar');
    await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'usuarios.csv', mimeType: 'text/csv', buffer: Buffer.from(csvDe(n), 'utf-8') });
    await page.getByRole('button', { name: 'Analisar planilha' }).click();
  };

  // Dentro do limite: a mensagem da prévia traz a estimativa de gravação.
  await enviar(3);
  await expect(page.getByText(/Prévia pronta: 3 usuário\(s\) novo\(s\)\..*a gravação leva cerca de 3 segundo/)).toBeVisible();

  // Acima do limite: recusa com a orientação de dividir, sem botão de confirmar.
  await enviar(101);
  await expect(page.getByText(/101 pessoas novas e o máximo por envio é 100/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Confirmar importação' })).toHaveCount(0);
  await page.goto('/usuarios');
  await expect(page.getByText(`${prefixo}.1@exemplo.edu.br`)).toHaveCount(0);
});

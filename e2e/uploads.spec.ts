import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

/** ZIP que declara 50 MB descompactados (o conteúdo é falso: nada chega a ser aberto). */
function zipBomba(): Buffer {
  const nome = Buffer.from('xl/a.xml');
  const central = Buffer.alloc(46 + nome.length);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt32LE(50 * 1024 * 1024, 24);
  central.writeUInt16LE(nome.length, 28);
  nome.copy(central, 46);
  const fim = Buffer.alloc(22);
  fim.writeUInt32LE(0x06054b50, 0);
  fim.writeUInt16LE(1, 10);
  fim.writeUInt32LE(central.length, 12);
  return Buffer.concat([central, fim]);
}

test.describe('Uploads de planilha', () => {
  test.beforeEach(async ({ page }) => {
    await entrar(page, 'coordenacao');
    await page.goto('/usuarios/importar');
  });

  test('explica o preenchimento e leva ao guia', async ({ page }) => {
    await expect(page.locator('main')).toContainText('sem mudar os títulos das colunas');
    await expect(page.locator('main')).toContainText('nunca apaga o que já está cadastrado');
    await page.getByRole('link', { name: 'Guia completo' }).click();
    await expect(page).toHaveURL(/\/ajuda\/planilhas/);
    await expect(page.locator('main')).toContainText('Preencher a planilha');
    await expect(page.locator('main')).toContainText('Em que ordem cadastrar um ano');
  });

  test('.xlsx que não é planilha é recusado com mensagem clara', async ({ page }) => {
    await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'falso.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('isto é só texto') });
    await page.getByRole('button', { name: 'Analisar planilha' }).click();
    await expect(page.locator('main')).toContainText('não é uma planilha .xlsx válida');
  });

  test('.txt não é aceito', async ({ page }) => {
    await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'dados.txt', mimeType: 'text/plain', buffer: Buffer.from('Nome completo;E-mail;Perfil\n') });
    await page.getByRole('button', { name: 'Analisar planilha' }).click();
    await expect(page.locator('main')).toContainText('Formato não aceito');
  });

  test('planilha que explode ao abrir (zip bomb) é recusada', async ({ page }) => {
    await page.getByLabel(/^Arquivo/).setInputFiles({ name: 'bomba.xlsx', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: zipBomba() });
    await page.getByRole('button', { name: 'Analisar planilha' }).click();
    await expect(page.locator('main')).toContainText('não pôde ser aberta com segurança');
  });

  test('arquivo acima de 1 MB é barrado no navegador, antes de enviar', async ({ page }) => {
    const campo = page.getByLabel(/^Arquivo/);
    await campo.setInputFiles({ name: 'grande.csv', mimeType: 'text/csv', buffer: Buffer.alloc(1024 * 1024 + 10, 'a') });
    await expect(page.getByRole('alert').filter({ hasText: 'passa de 1 MB' })).toBeVisible();
    expect(await campo.evaluate((e: HTMLInputElement) => e.files?.length ?? 0)).toBe(0);
  });
});

test('reposição: anexo acima de 5 MB é barrado no navegador', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/reposicoes');
  const resumo = page.locator('summary', { hasText: 'Registrar reposição' }).first();
  test.skip((await resumo.count()) === 0, 'Sem aula dispensada nos dados de demonstração.');
  await resumo.click();
  const form = resumo.locator('xpath=..').locator('form').first();
  const campo = form.getByLabel(/^Formulário de reposição/);
  await campo.setInputFiles({ name: 'grande.pdf', mimeType: 'application/pdf', buffer: Buffer.concat([Buffer.from('%PDF-'), Buffer.alloc(5 * 1024 * 1024)]) });
  await expect(form).toContainText('passa de 5 MB');
  expect(await campo.evaluate((e: HTMLInputElement) => e.files?.length ?? 0)).toBe(0);
});

test('reposição: erro de arquivo não apaga a data e a observação já digitadas', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/reposicoes');
  const resumo = page.locator('summary', { hasText: 'Registrar reposição' }).first();
  test.skip((await resumo.count()) === 0, 'Sem aula dispensada nos dados de demonstração.');
  await resumo.click();
  const form = resumo.locator('xpath=..').locator('form').first();
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date());
  await form.getByLabel('Data em que a aula foi reposta').fill(hoje);
  await form.getByLabel(/^Observação/).fill('Reposição no laboratório (teste E2E)');
  await form.getByLabel(/^Formulário de reposição/).setInputFiles({ name: 'x.pdf', mimeType: 'application/pdf', buffer: Buffer.from('não é pdf') });
  await form.getByRole('button', { name: 'Registrar reposição' }).click();
  await expect(page.locator('main')).toContainText('Envie um arquivo PDF, JPG ou PNG.');
  await expect(form.getByLabel('Data em que a aula foi reposta')).toHaveValue(hoje);
  await expect(form.getByLabel(/^Observação/)).toHaveValue('Reposição no laboratório (teste E2E)');
});

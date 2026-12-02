import { expect, test } from '@playwright/test';
import { entrar } from './apoio';

test('Inclusão (PEI-AC): painel com abas, fluxograma navegável e modelo preenchido no navegador, com rascunho local', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/inclusao');
  await expect(page.getByRole('heading', { level: 1, name: 'Inclusão: PEI-AC' })).toBeVisible();
  await expect(page.getByRole('tablist', { name: 'Seções da Inclusão' }).getByRole('tab')).toHaveCount(4);
  await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveAttribute('href', '/ajuda/inclusao');
  await expect(page.getByRole('link', { name: 'Glossário' })).toHaveAttribute('href', '/ajuda/glossario');
  await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);

  // Fluxograma: clicar numa etapa mostra o detalhe, a decisão e o modelo.
  await page.getByRole('tab', { name: 'Processo' }).click();
  await page.getByRole('button', { name: /Termo de atendimento/ }).click();
  const detalhe = page.getByRole('region', { name: /^Etapa 3: Termo de atendimento/ });
  await expect(detalhe).toContainText('Aceita o acompanhamento?');
  await expect(detalhe.getByRole('link', { name: /Preencher Anexo/ })).toBeVisible();
  await page.getByRole('button', { name: /Comitê/ }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('region', { name: /^Etapa 5: Acolhimento/ })).toBeVisible();

  await page.getByRole('tab', { name: 'Prazos' }).click();
  await expect(page.locator('section[aria-labelledby="prazos"] tbody tr')).not.toHaveCount(0);

  await page.getByLabel('Data da identificação do estudante').fill('2027-03-10');
  await expect(page.getByRole('status').filter({ hasText: 'Entregar até' })).toContainText('09/04/2027');

  await page.getByRole('tab', { name: 'Documentos' }).click();
  await page.getByRole('link', { name: /Preencher Anexo VII —/ }).click();
  await expect(page).toHaveURL(/\/inclusao\/documentos\/pei-ac$/);
  const envios: string[] = [];
  page.on('request', (r) => {
    if (r.method() !== 'GET') envios.push(`${r.method()} ${r.url()}`);
  });
  await page.getByRole('button', { name: /Dados/ }).click();
  await page.getByRole('textbox', { name: 'Nome do estudante' }).fill('Estudante Exemplo Quatro');
  await page.getByRole('button', { name: 'Como preencher: Nome do estudante' }).click();
  await expect(page.getByText('Nome completo, como na matrícula.')).toBeVisible();
  await page.getByRole('button', { name: /Adaptações razoáveis/ }).click();
  await page.getByRole('textbox', { name: /^Objetivos específicos/ }).fill('Reconhecer endereços IPv4 com apoio de material ampliado.');
  const previa = page.getByRole('article', { name: 'Prévia do documento' });
  await expect(previa).toContainText('Estudante Exemplo Quatro');
  await expect(previa).toContainText('Reconhecer endereços IPv4');
  await expect(previa).toContainText('Anexo VII');
  await expect(previa.getByText('Docente', { exact: true }).last()).toBeVisible();
  expect(envios, 'nada deve ser enviado ao servidor ao preencher').toEqual([]);

  // Cópia em arquivo: baixa e reabre, sem passar pelo servidor.
  const [baixado] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Salvar cópia no computador' }).click()]);
  const caminho = await baixado.path();
  expect(baixado.suggestedFilename()).toBe('rascunho-pei-ac.json');
  await page.getByRole('button', { name: 'Apagar rascunho' }).click();
  await page.getByRole('button', { name: /Adaptações razoáveis/ }).click();
  await expect(page.getByRole('textbox', { name: /^Objetivos específicos/ })).toHaveValue('');
  await page.getByLabel('Arquivo de cópia do rascunho').setInputFiles(caminho!);
  await expect(page.getByRole('textbox', { name: /^Objetivos específicos/ })).toHaveValue(/IPv4/);
  expect(envios, 'nada deve ser enviado ao servidor').toEqual([]);

  // Fluxo: segue para o próximo documento do processo e imprime em lote (um arquivo ou um por documento).
  await expect(page.getByRole('link', { name: /^Próximo documento do processo: Anexo/ })).toBeVisible();
  await page.getByRole('link', { name: 'Imprimir vários documentos' }).click();
  await expect(page).toHaveURL(/\/inclusao\/documentos\/lote$/);
  await expect(page.getByText('campo(s) preenchido(s)').first()).toBeVisible();
  await page.evaluate(() => {
    const w = window as unknown as { __n: number[] };
    w.__n = [];
    window.print = () => void w.__n.push(document.querySelectorAll('article').length);
  });
  await page.getByRole('button', { name: 'Marcar todos', exact: true }).click();
  await page.getByRole('button', { name: /Imprimir selecionados em um arquivo/ }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __n: number[] }).__n)).toEqual([5]);
  await page.getByRole('button', { name: /^Imprimir Anexo VII(?!I)/ }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __n: number[] }).__n)).toEqual([5, 1]);
  await page.goBack();
  await page.getByRole('button', { name: /Adaptações razoáveis/ }).click();

  // O rascunho fica só no navegador: sobrevive ao recarregamento e some ao apagar.
  await expect(page.getByText(/Rascunho guardado neste navegador/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Rascunho recuperado/)).toBeVisible();
  await expect(page.getByRole('textbox', { name: /^Objetivos específicos/ })).toHaveValue(/IPv4/);
  await page.getByRole('button', { name: 'Apagar rascunho' }).click();
  await page.reload();
  await page.getByRole('button', { name: /Dados/ }).click();
  await expect(page.getByRole('textbox', { name: 'Nome do estudante' })).toHaveValue('');
  expect(envios, 'nada deve ser enviado ao servidor').toEqual([]);
  await page.goto('/inclusao/documentos/nao-existe');
  await expect(page.getByRole('heading', { level: 1, name: /Não encontramos/ })).toBeVisible();
});

test('CCA e Coordenação emitem fichas de PPI por estudante e em lote; a CCA não vê o restante da PPI', async ({ page, browser }) => {
  await entrar(page, 'cca');
  await page.goto('/ppi/fichas');
  await expect(page.getByRole('heading', { level: 1, name: 'Fichas de PPI' })).toBeVisible();
  await page.getByLabel('Turma').selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Ver estudantes' }).click();
  await expect(page.locator('main table tbody tr')).not.toHaveCount(0);

  await page.locator('main table tbody tr').first().getByRole('link', { name: /Emitir ficha/ }).click();
  await expect(page).toHaveURL(/\/ppi\/[^/]+\/ficha$/);
  await expect(page.getByRole('heading', { name: 'SOLICITAÇÃO DE PRÁTICA PROFISSIONAL INTEGRADA (PPI)' })).toBeVisible();
  await expect(page.getByText('Total validado')).toBeVisible();

  await page.goBack();
  await page.getByRole('link', { name: 'Fichas de toda a turma (um arquivo)' }).click();
  await expect(page).toHaveURL(/\/ppi\/fichas\/lote\?turma=/);
  const fichas = page.getByRole('region', { name: /^Ficha de PPI de / });
  expect(await fichas.count()).toBeGreaterThan(0);

  // A CCA continua sem a PPI completa.
  for (const rota of ['/ppi', '/ppi/nova', '/ppi/resumo-cca']) {
    await page.goto(rota);
    await expect(page, rota).toHaveURL(/aviso=sem-permissao/);
  }

  // A Coordenação também emite.
  const contexto = await browser.newContext();
  const coord = await contexto.newPage();
  await entrar(coord, 'coordenacao');
  await coord.goto('/ppi');
  await coord.getByRole('link', { name: 'Fichas por turma' }).click();
  await expect(coord).toHaveURL(/\/ppi\/fichas$/);
  await coord.goto('/ppi/resumo-cca');
  await expect(coord.getByRole('link', { name: /Emitir fichas dos estudantes/ })).toBeVisible();
  await contexto.close();
});

test('telas de cadastro têm a barra de ações com ajuda e glossário em destaque', async ({ page }) => {
  await entrar(page, 'coordenacao');
  for (const [rota, rotulo] of [['/usuarios', 'Ações de usuários'], ['/turmas', 'Ações de turmas'], ['/disciplinas', 'Ações de disciplinas'], ['/ofertas', 'Ações de ofertas']] as const) {
    await page.goto(rota);
    const barra = page.getByRole('navigation', { name: rotulo });
    await expect(barra, rota).toBeVisible();
    await expect(barra.getByRole('link', { name: 'Como funciona esta tela' })).toHaveAttribute('href', '/ajuda/cadastros');
    await expect(barra.getByRole('link', { name: 'Glossário' })).toHaveAttribute('href', '/ajuda/glossario');
    await expect(barra.getByRole('link', { name: /Exportar \.xlsx/ })).toBeVisible();
    // O link solto do layout não aparece duas vezes.
    await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);
  }
  await page.goto('/usuarios');
  await expect(page.getByRole('navigation', { name: 'Ações de usuários' }).getByRole('link', { name: 'Cadastrar usuário' })).toBeVisible();
});

test('Calendário e Grade seguem o mesmo padrão: Como funciona esta tela e Glossário na barra', async ({ page }) => {
  await entrar(page, 'coordenacao');
  for (const [rota, rotulo, topico] of [['/calendario', 'Ações do calendário', 'calendario'], ['/grade', 'Ações da grade horária', 'grade']] as const) {
    await page.goto(rota);
    const barra = page.getByRole('navigation', { name: rotulo });
    await expect(barra.getByRole('link', { name: 'Como funciona esta tela' })).toHaveAttribute('href', `/ajuda/${topico}`);
    await expect(barra.getByRole('link', { name: 'Glossário' })).toHaveAttribute('href', '/ajuda/glossario');
    await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);
  }
});

test('Preparar o ano: primeiro escolhe o ano (corrente em destaque, com o progresso); depois mostra os passos', async ({ page }) => {
  await entrar(page, 'coordenacao');
  await page.goto('/ano-letivo');
  await expect(page.getByRole('heading', { level: 1, name: 'Preparar o ano letivo' })).toBeVisible();
  await expect(page.getByText('Etapa 1 de 2')).toBeVisible();
  await expect(page.getByText('Ano corrente')).toHaveCount(1);
  await expect(page.locator('progress')).toHaveCount(3);
  await expect(page.getByText('1º semestre').first()).toBeVisible();
  await expect(page.getByText('2º semestre').first()).toBeVisible();
  // Anos em sequência e "Acrescentar ano" na barra.
  const anos = (await page.getByRole('heading', { level: 2 }).allTextContents()).filter((t) => /^\d{4}$/.test(t)).map(Number);
  expect(anos).toEqual([...anos].sort((a, b) => a - b));
  await page.getByText('Acrescentar ano').click();
  await page.getByLabel('Qual ano?').fill('2029');
  await page.getByRole('button', { name: 'Preparar', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Preparar o ano letivo 2029' })).toBeVisible();
  await page.goBack();
  await page.getByRole('link', { name: /^(Começar|Continuar|Revisar) \d{4}$/ }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: /^Preparar o ano letivo \d{4}$/ })).toBeVisible();
  await expect(page.getByText('Etapa 2 de 2')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);
  await expect(page.getByText('Montar a grade do 1º semestre').first()).toBeVisible();
  await expect(page.getByText('Montar a grade do 2º semestre').first()).toBeVisible();
  await page.getByRole('link', { name: 'trocar o ano' }).click();
  await expect(page.getByText('Etapa 1 de 2')).toBeVisible();
});

test('Minha grade: o docente imprime a grade exibida (página de impressão em PDF)', async ({ page }) => {
  await entrar(page, 'professor');
  await page.goto('/grade/minha?ano=2026&sem=2');
  await page.getByRole('link', { name: 'Imprimir / salvar em PDF' }).click();
  await expect(page).toHaveURL(/\/grade\/minha\/imprimir\?ano=2026&sem=2$/);
  await expect(page.getByRole('heading', { level: 1, name: /^Grade horária de .* — 2026\.2$/ })).toBeVisible();
  await expect(page.locator('table')).toHaveCount(1);
});

test('PPI, PPE, Processos, Ausências, Comunicação e Diários: barra padrão com ajuda e glossário', async ({ page }) => {
  await entrar(page, 'coordenacao');
  for (const [rota, rotulo, topico] of [
    ['/ppi', 'Ações de PPI', 'ppi'],
    ['/ppe', 'Ações de PPE', 'ppe'],
    ['/processos', 'Ações de processos', 'processos'],
    ['/ausencias', 'Ações de ausências', 'ausencias'],
    ['/comunicacao', 'Ações de comunicação', 'comunicacao'],
    ['/diarios', 'Ações de diários', 'diarios'],
  ] as const) {
    await page.goto(rota);
    const barra = page.getByRole('navigation', { name: rotulo });
    await expect(barra, rota).toBeVisible();
    await expect(barra.getByRole('link', { name: 'Como funciona esta tela' })).toHaveAttribute('href', `/ajuda/${topico}`);
    await expect(barra.getByRole('link', { name: 'Glossário' })).toHaveAttribute('href', '/ajuda/glossario');
    await expect(page.getByRole('link', { name: 'Como funciona esta tela' })).toHaveCount(1);
  }
  await page.goto('/ppi');
  await expect(page.getByRole('navigation', { name: 'Ações de PPI' }).getByRole('link', { name: 'Nova solicitação' })).toBeVisible();
  await page.goto('/ausencias');
  await expect(page.getByRole('navigation', { name: 'Ações de ausências' }).getByRole('link', { name: 'Registrar ausência' })).toBeVisible();
});

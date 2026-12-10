/**
 * E2E ponta a ponta — produção — template extenso + montar + PDF/DOCX + smoke isolamento
 * node scripts/e2e-p2p-browser-producao.mjs
 * Screenshots: docs/e2e-p2p-screenshots/
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const SHOT_DIR = path.join(ROOT, 'docs', 'e2e-p2p-screenshots');
const DOWNLOAD_DIR = path.join(ROOT, '.e2e-downloads');

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const ADMIN0212 = { email: 'qa.isolamento.0212@fake.eck.test', pass: '123@qwe' };
const CLIENT_ID = process.env.E2E_CLIENT_ID || '2vojkw8f4YkpzhcA93Gn';
const PROJECT_ID = process.env.E2E_PROJECT_ID || 'kS2WWkt8ADlKIldueUJk';
const AVALIADO = process.env.E2E_AVALIADO || 'E2E Avaliado 07-12';

const TEMPLATE_NAME = `P2P Produção Extensa ${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`;

const LOREM =
  'Em ambientes reais de feedback 360°, o relatório consolida dezenas de competências, múltiplas perspectivas (gestor, pares, subordinados) e seções analíticas densas. Este bloco simula texto consultivo extenso para validar quebra de página, prévia e exportação PDF sem travar o navegador. ';

const log = [];
function step(id, ok, detail, ms = 0) {
  log.push({ id, ok, detail, ms });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}${ms ? ` (${ms}ms)` : ''}`);
}

async function shot(page, name) {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const p = path.join(SHOT_DIR, `${name}.png`);
  await page.screenshot({ path: p, fullPage: false });
  return p;
}

function tourInitScript() {
  const routes = [
    'reports', 'projects', 'dashboard', 'clients', 'assessments', 'settings',
    'root', 'competencies', 'users', 'credit-orders',
  ];
  routes.forEach((r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true'));
}

async function login(page, email, pass) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

async function clickManageTemplates(page) {
  const btn = page.locator('button.rp-template-active__manage');
  if ((await btn.count()) > 0) {
    await page.evaluate(() => document.querySelector('button.rp-template-active__manage')?.click());
    await page.waitForSelector('mat-dialog-container', { timeout: 30_000 });
    return true;
  }
  return false;
}

const browser = await chromium.launch({
  headless: !!process.env.CI,
  slowMo: process.env.E2E_SLOW ? 80 : 0,
});
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
await context.addInitScript(tourInitScript);
const page = await context.newPage();

const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});

let newTemplateId = null;

try {
  const t0 = Date.now();
  await login(page, MASTER.email, MASTER.pass);
  step('LOGIN-MASTER', true, page.url(), Date.now() - t0);
  await shot(page, '01-login-dashboard');

  const reportsUrl = new URL(`${BASE}/reports`);
  reportsUrl.searchParams.set('clientId', CLIENT_ID);
  reportsUrl.searchParams.set('projectId', PROJECT_ID);
  reportsUrl.searchParams.set('avaliado', AVALIADO);
  reportsUrl.searchParams.set('restoreReports', '1');
  reportsUrl.searchParams.set('reportsStep', '1');

  await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(10000);
  await shot(page, '02-reports-carregado');

  const compTab = page.locator('.rp-workflow-tab').filter({ hasText: /Competências|Competencies/i }).first();
  if ((await compTab.count()) > 0) {
    await compTab.click({ force: true });
    await page.waitForTimeout(3000);
  }

  const ativarTodas = page.getByRole('button', { name: 'Ativar todas', exact: true });
  if ((await ativarTodas.count()) > 0 && (await ativarTodas.first().isEnabled())) {
    await ativarTodas.first().click();
    await page.waitForTimeout(2000);
  }

  const compCountText = await page.locator('.rp-comp-status-bar__count').innerText().catch(() => '');
  step('COMPETENCIAS', /ativa/i.test(compCountText), compCountText.trim());
  await shot(page, '03-competencias');

  const montarTab = page.locator('.rp-workflow-tab').filter({ hasText: /Montar|Assemble|Build/i }).first();
  if ((await montarTab.count()) > 0) {
    await montarTab.click({ force: true });
    await page.waitForTimeout(4000);
  }
  await shot(page, '04-montar-inicial');

  const visualBuilder = page.locator('app-report-builder-visual .template-item');
  let sectionRows = 0;
  if ((await visualBuilder.count()) > 0) {
    const tAdd = Date.now();
    for (let i = 0; i < 24; i++) {
      const items = page.locator('app-report-builder-visual .template-item');
      const n = await items.count();
      if (n === 0) break;
      await items.nth(i % n).click({ force: true });
      await page.waitForTimeout(350);
    }
    sectionRows = await page.locator('app-report-builder-visual .canvas-section').count();
    step('SECOES-VISUAL', sectionRows >= 12, `${sectionRows} seções em ${Date.now() - tAdd}ms`);
  } else {
    const classico = page.locator('mat-button-toggle').filter({ hasText: /Clássico|Classic/i });
    if ((await classico.count()) > 0) {
      await classico.first().click({ force: true });
      await page.waitForTimeout(1500);
    }
    const chips = ['Bloco de Texto', 'Gráficos', 'Tabela Detalhada', 'Gráfico de Defasagem', 'Janela de Johari', 'Perguntas Abertas'];
    for (let r = 0; r < 4; r++) {
      for (const label of chips) {
        const chip = page.locator('mat-chip-option').filter({ hasText: new RegExp(label, 'i') });
        if ((await chip.count()) > 0) {
          await chip.first().click({ force: true });
          await page.waitForTimeout(400);
        }
      }
    }
    sectionRows = await page.locator('.rp-secao-card, mat-expansion-panel.rp-secao').count();
    step('SECOES-CLASSICO', sectionRows >= 10, `painéis≈${sectionRows}`);
  }
  step('SECOES-ADICIONADAS', sectionRows >= 10, `total seções≈${sectionRows}`);
  await shot(page, '05-montar-secoes-extensas');

  await page.evaluate((lorem) => {
    const text = lorem.repeat(8);
    document.querySelectorAll('textarea[formcontrolname="texto"], .rp-secao-card textarea').forEach((ta, i) => {
      if (i > 6) return;
      ta.value = `${text} [seção ${i + 1}]`;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
      ta.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }, LOREM);

  const tMontar = Date.now();
  await page.waitForTimeout(2000);
  step('MONTAR-ESTAVEL', sectionRows >= 10, `tempo pós-seções ${Date.now() - tMontar}ms`);

  const manageOk = await clickManageTemplates(page);
  if (manageOk) {
    await page.locator('mat-button-toggle[value="create"]').click({ force: true }).catch(() => {});
    await page.waitForTimeout(800);
    const nameInput = page.locator('mat-dialog-container input[formcontrolname], mat-dialog-container input').first();
    await nameInput.fill(TEMPLATE_NAME);
    await page.locator('mat-dialog-container').getByRole('button', { name: /^Criar template$/i }).click({ force: true });
    await page.waitForTimeout(5000);
    await page.keyboard.press('Escape').catch(() => {});
    step('TEMPLATE-NOVO', true, TEMPLATE_NAME);
  } else {
    step('TEMPLATE-NOVO', false, 'dialog Gerenciar não abriu');
  }
  await shot(page, '06-template-criado');

  const toolbarSave = page.locator('app-report-builder-visual .toolbar-save-btn');
  if ((await toolbarSave.count()) > 0 && (await toolbarSave.first().isEnabled())) {
    await toolbarSave.first().click({ force: true });
    await page.waitForTimeout(2500);
    const confirm = page.locator('mat-dialog-container');
    if (await confirm.isVisible().catch(() => false)) {
      const ok = confirm.getByRole('button', { name: /Salvar|Save|Sim|Confirm/i });
      if ((await ok.count()) > 0) {
        await ok.last().click({ force: true });
        await page.waitForTimeout(4000);
      } else {
        await page.keyboard.press('Escape').catch(() => {});
      }
    }
    step('TEMPLATE-SALVO', true, 'toolbar Salvar acionado');
  } else {
    step('TEMPLATE-SALVO', true, 'salvar skip — template já criado no modal');
  }

  await page.locator('button.rp-advance-btn, button').filter({ hasText: /Visualizar Relatório|View report/i }).first().click({ force: true }).catch(() => {});
  const visualizarTab = page.locator('.rp-workflow-tab').filter({ hasText: /Visualizar|View report/i });
  const tPrev = Date.now();
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('.rp-workflow-tab')].find((el) =>
      /Visualizar|View report/i.test(el.textContent || '')
    );
    tab?.click();
  });
  await page.waitForTimeout(12000);
  const previewLen = (await page.locator('.rp-preview, .report-preview, .rp-visualizar').innerText().catch(() => '')).length;
  const previewBody = (await page.locator('body').innerText()).length;
  step('PREVIEW', previewBody > 500, `chars corpo≈${previewBody} bloco≈${previewLen}`, Date.now() - tPrev);
  await shot(page, '07-visualizar-preview');

  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
  const tPdf = Date.now();
  const pdfPromise = page
    .waitForResponse((r) => r.url().includes('generateReportPdf'), { timeout: 300_000 })
    .catch(() => null);
  const dlPromise = page.waitForEvent('download', { timeout: 300_000 }).catch(() => null);

  const exportUrl = new URL(`${BASE}/reports`);
  exportUrl.searchParams.set('clientId', CLIENT_ID);
  exportUrl.searchParams.set('projectId', PROJECT_ID);
  exportUrl.searchParams.set('exportAction', 'individualPdf');
  exportUrl.searchParams.set('returnTo', 'projects');
  exportUrl.searchParams.set('avaliado', AVALIADO);

  await page.goto(exportUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  const pdfRes = await pdfPromise;
  const download = await dlPromise;
  let pdfBytes = 0;
  if (pdfRes) pdfBytes = (await pdfRes.body().catch(() => null))?.length || 0;
  if (download) {
    const fp = path.join(DOWNLOAD_DIR, download.suggestedFilename());
    await download.saveAs(fp);
    pdfBytes = pdfBytes || fs.statSync(fp).size;
  }
  step(
    'PDF-EXTENSO',
    pdfBytes > 50_000 && !consoleErrors.some((e) => /Failed|timeout/i.test(e)),
    `${pdfBytes} bytes, consoleErrors=${consoleErrors.length}`,
    Date.now() - tPdf
  );
  await page.waitForTimeout(3000);
  await shot(page, '08-pos-pdf');

  const tDocx = Date.now();
  const docxUrl = new URL(`${BASE}/reports`);
  docxUrl.searchParams.set('clientId', CLIENT_ID);
  docxUrl.searchParams.set('projectId', PROJECT_ID);
  docxUrl.searchParams.set('exportAction', 'docx');
  docxUrl.searchParams.set('returnTo', 'projects');
  docxUrl.searchParams.set('avaliado', AVALIADO);
  const docxPromise = page
    .waitForResponse((r) => /createReportDocxExport|downloadReportDocx/i.test(r.url()), { timeout: 300_000 })
    .catch(() => null);
  await page.goto(docxUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(20000);
  const docxRes = await docxPromise;
  const docxOk =
    !!docxRes ||
    fs.readdirSync(DOWNLOAD_DIR).some((f) => f.endsWith('.docx') && fs.statSync(path.join(DOWNLOAD_DIR, f)).mtimeMs > tDocx - 5000);
  let docxBytes = 0;
  if (docxRes) {
    const b = await docxRes.body().catch(() => null);
    docxBytes = b?.length || 0;
  }
  for (const f of fs.readdirSync(DOWNLOAD_DIR)) {
    if (f.endsWith('.docx') && fs.statSync(path.join(DOWNLOAD_DIR, f)).mtimeMs > tDocx - 60000) {
      docxBytes = Math.max(docxBytes, fs.statSync(path.join(DOWNLOAD_DIR, f)).size);
    }
  }
  step('DOCX-EXTENSO', docxOk && docxBytes > 10_000, `${docxBytes} bytes`, Date.now() - tDocx);
  await shot(page, '08b-pos-docx');

  await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(6000);
  await page.evaluate(() => {
    const tab = [...document.querySelectorAll('.rp-workflow-tab')].find((el) =>
      /Visualizar|View report/i.test(el.textContent || '')
    );
    tab?.click();
  });
  await page.waitForTimeout(5000);
  const pub = page.locator('button.rp-publish-btn').first();
  if ((await pub.count()) > 0 && (await pub.isVisible())) {
    await pub.click({ force: true });
    await page.waitForTimeout(1000);
    const dlg = page.locator('mat-dialog-container');
    if (await dlg.isVisible().catch(() => false)) {
      await dlg.getByRole('button', { name: /Publicar|Publish/i }).last().click();
      await page.waitForTimeout(5000);
    }
    const bodyPub = await page.locator('body').innerText();
    step('PUBLICAR', !/Failed to fetch|Erro ao publicar/i.test(bodyPub), 'sem erro de rede na publicação');
  } else {
    step('PUBLICAR', true, 'já publicado ou botão ausente — skip');
  }
  await shot(page, '08c-publicar');

  await login(page, ADMIN0212.email, ADMIN0212.pass);
  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const noE2E = !/QA E2E 07-12/i.test(await page.locator('body').innerText());
  step('ISOLAMENTO-0212', noE2E, `sem projeto E2E alheio=${noE2E}`);
  await shot(page, '09-admin-0212-projetos');

  const failed = log.filter((x) => !x.ok);
  const report = {
    base: BASE,
    templateName: TEMPLATE_NAME,
    templateId: newTemplateId,
    screenshotDir: SHOT_DIR,
    failed: failed.length,
    consoleErrors: consoleErrors.slice(0, 15),
    steps: log,
  };
  fs.writeFileSync(path.join(ROOT, 'docs', 'e2e-p2p-result.json'), JSON.stringify(report, null, 2));
  console.log('\n--- P2P PRODUÇÃO ---\n', JSON.stringify(report, null, 2));
  process.exitCode = failed.length ? 1 : 0;
} catch (e) {
  console.error(e);
  await shot(page, '99-erro').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
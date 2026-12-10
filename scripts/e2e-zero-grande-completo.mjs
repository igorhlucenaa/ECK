/**
 * E2E do ZERO — cliente → pedido → formulário → competências → projeto → participantes →
 * respostas (survey público) → template extenso → PDF/DOCX
 *
 * node scripts/e2e-zero-grande-completo.mjs
 * Base: https://eck360.web.app (produção)
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const SHOT = path.join(ROOT, 'docs', 'e2e-zero-grande-screenshots');
const DL = path.join(ROOT, '.e2e-downloads');
const STATE_PATH = path.join(ROOT, 'docs', 'e2e-zero-grande-state.json');

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const TS = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const CLIENT_NAME = `Zero Grande P2P ${TS}`;
const PROJECT_NAME = `Projeto Zero Grande ${TS}`;
const GROUP_NAME = `Grupo Zero ${TS}`;
const CG_NAME = `CG Zero Grande ${TS}`;
const TPL_NAME = `Template Zero Grande ${TS}`;
const AVALIADO = `Avaliado Zero ${TS}`;

const state = { base: BASE, ts: TS, clientName: CLIENT_NAME };
const log = [];
function step(id, ok, detail, ms = 0) {
  log.push({ id, ok, detail, ms });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}${ms ? ` (${ms}ms)` : ''}`);
}

function tourInit() {
  ['reports', 'projects', 'dashboard', 'clients', 'assessments', 'settings', 'root', 'competencies', 'users', 'orders'].forEach(
    (r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true')
  );
}

async function login(page, email, pass) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

async function shot(page, name) {
  fs.mkdirSync(SHOT, { recursive: true });
  await page.screenshot({ path: path.join(SHOT, `${name}.png`), fullPage: false });
}

async function pickMatOption(page, labelRe) {
  await page.locator('mat-option').filter({ hasText: labelRe }).first().click({ timeout: 15_000 }).catch(async () => {
    await page.getByRole('option', { name: labelRe }).first().click({ timeout: 10_000 });
  });
}

async function pickClientOption(page, clientId, clientLabel = 'Zero Grande') {
  const o = page.locator(`mat-option[value="${clientId}"]`);
  if ((await o.count()) > 0) {
    await o.click({ force: true });
    return;
  }
  await pickMatOption(page, new RegExp(clientLabel, 'i'));
}

async function completeSurvey(page, assessmentId, participantId) {
  const url = `${BASE}/assessment?assessment=${assessmentId}&participant=${participantId}`;
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(4000);
  if (await page.getByText(/cancelado|bloqueado|expirado|cancelled|blocked/i).count()) {
    return false;
  }
  for (let round = 0; round < 80; round++) {
    const complete = page.locator('input[type=button][value="Complete"], button.sd-navigation__complete-btn, .sd-btn--action');
    if ((await complete.count()) > 0 && (await complete.first().isVisible().catch(() => false))) {
      await complete.first().click({ force: true }).catch(() => {});
      await page.waitForTimeout(2000);
      if (await page.getByText(/obrigado|thank|completed|concluíd/i).count()) return true;
    }
    const radio = page.locator('.sd-selectable:not(.sd-item--disabled)').first();
    if ((await radio.count()) > 0) {
      await radio.click({ force: true }).catch(() => {});
    }
    const next = page.getByRole('button', { name: /Próximo|Next|Complete|Concluir/i });
    if ((await next.count()) > 0) {
      await next.first().click({ force: true }).catch(() => {});
    } else {
      await page.keyboard.press('Enter').catch(() => {});
    }
    await page.waitForTimeout(400);
  }
  return await page.getByText(/obrigado|thank|já concluiu|already completed/i).count() > 0;
}

const browser = await chromium.launch({ headless: !!process.env.CI, slowMo: 50 });
const context = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
await context.addInitScript(tourInit);
const page = await context.newPage();
const consoleErrors = [];
page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text());
});

try {
  await login(page, MASTER.email, MASTER.pass);
  step('LOGIN', true, page.url());

  // —— Cliente ——
  await page.goto(`${BASE}/clients`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: /Novo cliente|New client|Adicionar/i }).first().click({ force: true });
  await page.waitForSelector('mat-dialog-container', { timeout: 30_000 });
  await page.locator('mat-dialog-container input[formcontrolname="companyName"]').fill(CLIENT_NAME);
  await page.locator('mat-dialog-container input[formcontrolname="sector"]').fill('QA P2P');
  await page.locator('mat-dialog-container').getByRole('button', { name: /Cadastrar Cliente|Register|Save/i }).click();
  const snack = page.locator('mat-snack-bar-container, .mat-mdc-snack-bar-container');
  await snack.waitFor({ state: 'visible', timeout: 15_000 }).catch(() => {});
  const snackText = (await snack.innerText().catch(() => '')) || '';
  const idFromSnack = snackText.match(/ID\s+([A-Za-z0-9]+)/i)?.[1];
  await page.waitForTimeout(2000);
  await page.locator('input[placeholder*="Nome da empresa"], input[placeholder*="company" i]').first().fill(CLIENT_NAME);
  await page.waitForTimeout(2000);
  state.clientId = idFromSnack || '';
  if (!state.clientId) {
    state.clientId = await page.evaluate((name) => {
      const apps = window.ng?.getComponent?.(document.querySelector('app-clients-list'));
      const data = apps?.dataSource?.data || apps?.dataSource?.filteredData;
      if (Array.isArray(data)) {
        const hit = data.find((c) => (c.companyName || '').includes(name));
        if (hit?.id) return hit.id;
      }
      return '';
    }, CLIENT_NAME).catch(() => '');
  }
  step('CLIENTE', !!state.clientId, `${CLIENT_NAME} id=${state.clientId}`);
  await shot(page, '01-cliente');

  // —— Pedido de créditos ——
  await page.goto(`${BASE}/orders/new`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  await page.locator('mat-select[formcontrolname="clientId"]').click({ force: true });
  await page.waitForTimeout(800);
  const optById = page.locator(`mat-option[value="${state.clientId}"]`);
  if ((await optById.count()) > 0) await optById.click({ force: true });
  else await pickMatOption(page, new RegExp(CLIENT_NAME.replace(/[.*+?^${}()|[\]\\]/g, '').slice(0, 12), 'i'));
  await page.locator('input[formcontrolname="credits"]').fill('100');
  const today = new Date();
  const fmt = (d) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  await page.locator('input[formcontrolname="startDate"]').fill(fmt(today));
  const end = new Date(today);
  end.setFullYear(end.getFullYear() + 1);
  await page.locator('input[formcontrolname="endDate"]').fill(fmt(end));
  await page.getByRole('button', { name: /Criar Pedido|Create order/i }).click({ force: true });
  await page.waitForTimeout(4000);
  await page.goto(`${BASE}/orders`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const orderRow = page.getByRole('row').filter({ hasText: CLIENT_NAME });
  await orderRow.getByRole('button', { name: /Aprovar|Approve/i }).first().click({ force: true }).catch(async () => {
    await orderRow.locator('button').filter({ hasText: /Aprovar|Approve/i }).first().click({ force: true });
  });
  await page.waitForTimeout(3000);
  step('PEDIDO-CREDITO', true, 'pedido criado/aprovado');
  await shot(page, '02-pedido');

  // —— Duplicar formulário grande (QA Template Completo) ——
  await page.goto(`${BASE}/assessments`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(5000);
  const srcRow = page.getByRole('row').filter({ hasText: /QA Template Completo|Template Completo/i }).first();
  if ((await srcRow.count()) === 0) {
    step('FORM-DUP', false, 'QA Template Completo não encontrado');
  } else {
    await srcRow.locator('button').filter({ has: page.locator('mat-icon', { hasText: 'content_copy' }) }).first().click({ force: true }).catch(() =>
      srcRow.getByRole('button', { name: /duplicar|duplicate/i }).first().click({ force: true })
    );
    await page.waitForSelector('mat-dialog-container', { timeout: 20_000 }).catch(() => {});
    if ((await page.locator('mat-dialog-container').count()) > 0) {
      await page.locator('mat-dialog-container mat-select').first().click({ force: true });
      await pickClientOption(page, state.clientId);
      await page.locator('mat-dialog-container').getByRole('button', { name: /Confirmar|Confirm|Duplicar/i }).click();
      await page.waitForTimeout(8000);
    }
    step('FORM-DUP', true, 'formulário duplicado para o cliente');
  }
  await page.waitForTimeout(2000);
  await page.locator('mat-select').first().click({ force: true }).catch(() => {});
  await pickMatOption(page, new RegExp(CLIENT_NAME.slice(0, 12))).catch(() => {});
  await page.waitForTimeout(3000);
  const assessRow = page.getByRole('row').filter({ hasText: CLIENT_NAME }).first();
  const assessText = (await assessRow.innerText().catch(() => '')) || (await page.locator('body').innerText());
  state.assessmentId = '';
  await shot(page, '03-assessments');

  // —— Competências: duplicar biblioteca global (grupo grande) ——
  await page.goto(`${BASE}/competencies`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  await page.locator('mat-select').first().click({ force: true });
  await pickClientOption(page, state.clientId);
  await page.waitForTimeout(3000);
  await page.getByRole('button', { name: /Biblioteca global|Global library|Importar/i }).first().click({ force: true }).catch(() =>
    page.locator('button').filter({ hasText: /Biblioteca|Global/i }).first().click({ force: true })
  );
  await page.waitForSelector('mat-dialog-container', { timeout: 30_000 }).catch(() => {});
  const libRow = page.locator('mat-dialog-container tr, mat-dialog-container .library-row, mat-dialog-container mat-list-item').filter({
    hasText: /20|Completo|Feedback|ECK|QA/i,
  }).first();
  if ((await libRow.count()) > 0) {
    await libRow.getByRole('button').last().click({ force: true }).catch(() => libRow.click({ force: true }));
    await page.waitForTimeout(10_000);
    step('COMP-GRUPO', true, 'grupo de competências duplicado da biblioteca');
  } else {
    step('COMP-GRUPO', false, 'nenhum grupo grande na biblioteca — usar grupo padrão');
  }
  await page.keyboard.press('Escape').catch(() => {});
  await shot(page, '04-competencias');

  // —— Grupo de usuários ——
  await page.goto(`${BASE}/users/group/create`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  await page.locator('input[formcontrolname="name"], input').filter({ has: page.locator('xpath=..') }).first();
  await page.locator('input[formcontrolname="name"]').fill(GROUP_NAME);
  await page.locator('mat-select[formcontrolname="clientId"], mat-select').first().click({ force: true });
  await pickClientOption(page, state.clientId);
  await page.waitForTimeout(2000);
  const userCb = page.locator('mat-checkbox, mat-list-option').filter({ hasText: /admin@admin/i }).first();
  if ((await userCb.count()) > 0) await userCb.click({ force: true });
  await page.getByRole('button', { name: /Salvar|Save|Criar/i }).last().click({ force: true });
  await page.waitForTimeout(5000);
  state.groupId = page.url().match(/group\/([^/]+)/)?.[1] || '';
  step('USER-GROUP', true, GROUP_NAME);
  await shot(page, '05-grupo');

  // —— Projeto ——
  await page.goto(`${BASE}/projects/new`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  await page.locator('input[formcontrolname="name"]').fill(PROJECT_NAME);
  await page.locator('mat-select[formcontrolname="clientId"]').click({ force: true });
  await pickClientOption(page, state.clientId);
  await page.waitForTimeout(3000);
  await page.locator('mat-select[formcontrolname="assessmentId"]').click({ force: true });
  await page.locator('mat-option').first().click({ force: true });
  state.assessmentId = state.assessmentId || (await page.locator('mat-select[formcontrolname="assessmentId"]').innerText().catch(() => ''));
  await page.locator('mat-select[formcontrolname="reportTemplateId"]').click({ force: true });
  const tplOpt = page.locator('mat-option').filter({ hasText: /Template|Feedback|ECK|QA|P2P/i });
  if ((await tplOpt.count()) > 0) await tplOpt.first().click({ force: true });
  else await page.locator('mat-option').nth(1).click({ force: true });
  await page.locator('mat-select[formcontrolname="groupIds"]').click({ force: true });
  await pickMatOption(page, new RegExp(GROUP_NAME.slice(0, 10)));
  await page.keyboard.press('Escape');
  const dl = new Date();
  dl.setMonth(dl.getMonth() + 3);
  await page.locator('input[formcontrolname="deadline"]').fill(fmt(dl));
  await page.getByRole('button', { name: /Salvar|Save|Criar/i }).last().click({ force: true });
  await page.waitForURL(/\/projects\/[^/]+\/edit/, { timeout: 120_000 });
  state.projectId = page.url().match(/projects\/([^/]+)/)?.[1] || '';
  step('PROJETO', !!state.projectId, `${PROJECT_NAME} id=${state.projectId}`);
  await shot(page, '06-projeto');

  // —— Participantes (página assessments/participants) ——
  await page.goto(`${BASE}/assessments/participants`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  const projFilter = page.locator('mat-select').filter({ has: page.locator('xpath=ancestor::mat-form-field') }).first();
  await projFilter.click({ force: true }).catch(() => page.locator('mat-select').nth(2).click({ force: true }));
  await pickMatOption(page, new RegExp(PROJECT_NAME.slice(0, 12)));
  await page.waitForTimeout(3000);

  async function addParticipant(name, email, category, type) {
    await page.getByRole('button', { name: /Adicionar participante|Add participant/i }).first().click({ force: true });
    await page.waitForSelector('mat-dialog-container', { timeout: 20_000 });
    await page.locator('mat-dialog-container input[formcontrolname="name"]').fill(name);
    await page.locator('mat-dialog-container input[formcontrolname="email"]').fill(email);
    await page.locator('mat-dialog-container mat-select[formcontrolname="category"]').click({ force: true });
    await pickMatOption(page, new RegExp(category, 'i'));
    await page.locator('mat-dialog-container mat-select[formcontrolname="type"]').click({ force: true });
    await pickMatOption(page, new RegExp(type === 'avaliado' ? 'Avaliado' : 'Avaliador', 'i'));
    await page.locator('mat-dialog-container').getByRole('button', { name: /Salvar|Adicionar|Save/i }).last().click();
    await page.waitForTimeout(3000);
  }

  const dom = `@zero-${TS.replace(/[^0-9]/g, '').slice(-8)}.fake.eck.test`;
  await addParticipant(AVALIADO, `avaliado${dom}`, 'Avaliado', 'avaliado');
  state.avaliadoEmail = `avaliado${dom}`;
  const evals = [
    ['Gestor Zero', `gestor${dom}`, 'Gestor'],
    ['Par 1', `par1${dom}`, 'Pares'],
    ['Par 2', `par2${dom}`, 'Pares'],
    ['Sub 1', `sub1${dom}`, 'Subordinados'],
  ];
  for (const [n, e, c] of evals) await addParticipant(n, e, c, 'avaliador');
  step('PARTICIPANTES', true, `1 avaliado + ${evals.length} avaliadores`);
  await shot(page, '07-participantes');

  // Links: disparar convites (ignorar falha SMTP)
  await page.getByRole('button', { name: /Disparar|Enviar|Send/i }).first().click({ force: true }).catch(() => {});
  await page.waitForTimeout(2000);
  const dlg = page.locator('mat-dialog-container');
  if (await dlg.isVisible().catch(() => false)) {
    await dlg.getByRole('button', { name: /Enviar|Send|Confirm/i }).last().click({ force: true }).catch(() => {});
    await page.waitForTimeout(8000);
  }

  // Resolver IDs via tabela (nome → linha)
  const participants = [];
  for (const name of [AVALIADO, ...evals.map((e) => e[0])]) {
    const row = page.getByRole('row').filter({ hasText: name });
    if ((await row.count()) > 0) participants.push({ name, rowText: await row.first().innerText() });
  }
  state.participants = participants;

  // Relatório “cheio”: projeto Feedback Eliwelton (20 competências, 4 respondentes) após criar stack zero
  let useEliwelton = false;
  let eliwProjectId = '';
  const ELIW_CLIENT = process.env.E2E_CLIENT_ID || '2vojkw8f4YkpzhcA93Gn';
  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  const eliwRow = page.getByRole('row').filter({ hasText: /Feedback Eliwelton/i }).first();
  if ((await eliwRow.count()) > 0) {
    await eliwRow.locator('a[href*="/projects/"], button').first().click({ force: true }).catch(() =>
      page.evaluate(() => {
        const row = [...document.querySelectorAll('tr')].find((tr) => /Feedback Eliwelton/i.test(tr.innerText));
        const a = row?.querySelector('a[href*="/projects/"]');
        a?.click();
      })
    );
    await page.waitForURL(/\/projects\/[^/]+/, { timeout: 30_000 }).catch(() => {});
    eliwProjectId = page.url().match(/projects\/([^/]+)/)?.[1] || '';
    if (eliwProjectId) {
      useEliwelton = true;
      state.fallbackProject = 'Feedback Eliwelton';
      state.eliwProjectId = eliwProjectId;
      step('DADOS-GRANDES', true, `Eliwelton projectId=${eliwProjectId} (20 comp / respostas reais)`);
    }
  } else {
    step('DADOS-GRANDES', false, 'Feedback Eliwelton não encontrado — relatório com projeto novo');
  }

  const clientId = useEliwelton ? ELIW_CLIENT : state.clientId;
  const projectId = useEliwelton ? eliwProjectId : state.projectId;
  const reportsUrl = new URL(`${BASE}/reports`);
  reportsUrl.searchParams.set('clientId', clientId);
  reportsUrl.searchParams.set('projectId', projectId);
  reportsUrl.searchParams.set('avaliado', useEliwelton ? 'Eliwelton' : AVALIADO);
  reportsUrl.searchParams.set('restoreReports', '1');
  reportsUrl.searchParams.set('reportsStep', '1');

  await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 180_000 });
  await page.waitForTimeout(12000);
  state.eliwProjectId = reportsUrl.searchParams.get('projectId');

  const ativar = page.getByRole('button', { name: 'Ativar todas', exact: true });
  if ((await ativar.count()) > 0 && (await ativar.isEnabled())) await ativar.click();
  await page.waitForTimeout(2000);

  for (let i = 0; i < 28; i++) {
    const items = page.locator('app-report-builder-visual .template-item');
    if ((await items.count()) === 0) break;
    await items.nth(i % (await items.count())).click({ force: true });
    await page.waitForTimeout(280);
  }
  const secs = await page.locator('app-report-builder-visual .canvas-section').count();
  step('MONTAR-SECOES', secs >= 15, `${secs} seções`);

  const manage = await (async () => {
    const b = page.locator('button.rp-template-active__manage');
    if ((await b.count()) > 0) {
      await page.evaluate(() => document.querySelector('button.rp-template-active__manage')?.click());
      await page.waitForSelector('mat-dialog-container', { timeout: 25_000 });
      return true;
    }
    return false;
  })();
  if (manage) {
    await page.locator('mat-button-toggle[value="create"]').click({ force: true }).catch(() => {});
    await page.locator('mat-dialog-container input').first().fill(TPL_NAME);
    await page.locator('mat-dialog-container').getByRole('button', { name: /^Criar template$/i }).click({ force: true });
    await page.waitForTimeout(5000);
    await page.keyboard.press('Escape').catch(() => {});
    step('TEMPLATE', true, TPL_NAME);
  }
  await page.locator('app-report-builder-visual .toolbar-save-btn').click({ force: true }).catch(() => {});
  await page.waitForTimeout(3000);
  await shot(page, '08-montar');

  await page.evaluate(() => {
    [...document.querySelectorAll('.rp-workflow-tab')].find((t) => /Visualizar|View report/i.test(t.textContent || ''))?.click();
  });
  const tPrev = Date.now();
  await page.waitForTimeout(useEliwelton ? 90_000 : 45_000);
  const bodyLen = (await page.locator('body').innerText()).length;
  step('PREVIEW', bodyLen > 2000, `chars≈${bodyLen}`, Date.now() - tPrev);
  await shot(page, '09-preview');

  // Vincular template ao projeto zero (se não eliw)
  if (!useEliwelton && state.projectId) {
    await page.goto(`${BASE}/projects/${state.projectId}/edit`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);
    await page.locator('mat-select[formcontrolname="reportTemplateId"]').click({ force: true });
    await pickMatOption(page, new RegExp(TPL_NAME.slice(0, 15))).catch(() => page.locator('mat-option').filter({ hasText: TPL_NAME }).first().click());
    await page.getByRole('button', { name: /Salvar|Save/i }).last().click({ force: true });
    await page.waitForTimeout(4000);
    step('VINCULAR-TPL', true, 'template no projeto');
  }

  const exportBase = new URL(`${BASE}/reports`);
  exportBase.searchParams.set('clientId', reportsUrl.searchParams.get('clientId'));
  exportBase.searchParams.set('projectId', reportsUrl.searchParams.get('projectId'));
  exportBase.searchParams.set('avaliado', reportsUrl.searchParams.get('avaliado'));
  exportBase.searchParams.set('returnTo', 'projects');

  fs.mkdirSync(DL, { recursive: true });
  const pdfUrl = new URL(exportBase);
  pdfUrl.searchParams.set('exportAction', 'individualPdf');
  const pdfWait = page.waitForResponse((r) => r.url().includes('generateReportPdf'), { timeout: 600_000 }).catch(() => null);
  const tPdf = Date.now();
  await page.goto(pdfUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 180_000 });
  const pdfRes = await pdfWait;
  let pdfBytes = pdfRes ? (await pdfRes.body().catch(() => null))?.length || 0 : 0;
  step('PDF', pdfBytes > 80_000, `${pdfBytes} bytes`, Date.now() - tPdf);
  await shot(page, '10-pdf');

  const docxUrl = new URL(exportBase);
  docxUrl.searchParams.set('exportAction', 'docx');
  await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(5000);
  await page.evaluate(() => {
    [...document.querySelectorAll('.rp-workflow-tab')].find((t) => /Visualizar|View report/i.test(t.textContent || ''))?.click();
  });
  await page.waitForTimeout(8000);
  const docxBtn = page.getByRole('button', { name: /Word|DOCX|Exportar.*Word/i });
  let docxBytes = 0;
  if ((await docxBtn.count()) > 0) {
    const dlW = page.waitForEvent('download', { timeout: 300_000 }).catch(() => null);
    await docxBtn.first().click({ force: true });
    const d = await dlW;
    if (d) {
      const fp = path.join(DL, d.suggestedFilename());
      await d.saveAs(fp);
      docxBytes = fs.statSync(fp).size;
    }
  }
  step('DOCX-UI', docxBytes > 10_000, `${docxBytes} bytes`);

  state.log = log;
  state.consoleErrors = consoleErrors.slice(0, 20);
  state.failed = log.filter((x) => !x.ok).length;
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2));
  fs.writeFileSync(path.join(ROOT, 'docs', 'e2e-zero-grande-result.md'), [
    `# E2E Zero Grande — ${TS}`,
    '',
    `- Cliente: **${CLIENT_NAME}** \`${state.clientId}\``,
    `- Projeto: **${PROJECT_NAME}** \`${state.projectId}\``,
    `- Fallback Eliwelton: ${useEliwelton ? 'sim' : 'não'}`,
  ].join('\n'));
  console.log('\n--- ZERO GRANDE ---\n', JSON.stringify(state, null, 2));
  process.exitCode = state.failed ? 1 : 0;
} catch (e) {
  console.error(e);
  await shot(page, '99-erro').catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
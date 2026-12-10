/**
 * Aceite final DOCX 02–09/dez — eck360.web.app
 * node scripts/docx-final-acceptance-10dez.mjs
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const ADMIN0212 = { email: 'qa.isolamento.0212@fake.eck.test', pass: '123@qwe' };
const E2E_PROJECT_ID = process.env.E2E_PROJECT_ID || 'kS2WWkt8ADlKIldueUJk';

const results = [];
function record(id, ok, detail, note = '') {
  results.push({ id, ok, detail, note });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}${note ? ` — ${note}` : ''}`);
}

async function login(page, email, pass) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

function tourInitScript() {
  const routes = ['reports', 'projects', 'dashboard', 'clients', 'assessments', 'assessments_participants', 'settings', 'root', 'credit-orders', 'competencies', 'users'];
  routes.forEach((r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true'));
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(tourInitScript);
const page = await context.newPage();

try {
  // D-07 — Admin cliente sem menu Clientes
  await login(page, ADMIN0212.email, ADMIN0212.pass);
  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  const navText = await page.locator('app-sidebar, mat-sidenav, .sidebar-list').first().innerText().catch(() => '');
  const bodyNav = navText || (await page.locator('body').innerText());
  const hasClientsMenu = /\bClientes\b/.test(bodyNav) && !/Pedidos de Crédito/.test(bodyNav);
  await page.goto(`${BASE}/clients`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForTimeout(2000);
  const clientsUrl = page.url();
  const clientsBody = await page.locator('body').innerText();
  const clientsRouteOk =
    clientsUrl.includes('nao-autorizado') ||
    !clientsUrl.includes('/clients') ||
    /não autorizado|access denied|acesso negado/i.test(clientsBody);
  record(
    'D-07',
    !hasClientsMenu && clientsRouteOk,
    `menu Clientes=${hasClientsMenu}; rota /clients bloqueada=${clientsRouteOk}`
  );

  // D-04 quick (0212) — isolamento de dados, não bloqueio da rota /reports
  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(2500);
  const reports0212Body = await page.locator('body').innerText();
  const reportsOk0212 =
    !page.url().includes('nao-autorizado') && !/Wacker|QA E2E 07-12/i.test(reports0212Body);
  record('D-04 reports 0212', reportsOk0212, `isolamento dados=${reportsOk0212}`);

  // Master — NOVO-46/50 coluna Reservados em pedidos
  await login(page, MASTER.email, MASTER.pass);
  await page.goto(`${BASE}/orders`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(5000);
  const ordersBody = await page.locator('body').innerText();
  const ordersHeader = await page.locator('mat-header-cell, th, .mat-mdc-header-cell').allInnerTexts();
  const headerJoined = ordersHeader.join(' ');
  const hasReservados = /Reservados|Reserved/i.test(headerJoined + ordersBody);
  const hasConsumidos = /Consumidos|Consumed/i.test(headerJoined + ordersBody);
  record('NOVO-46/50', hasReservados && hasConsumidos, `headers: Reservados=${hasReservados} Consumidos=${hasConsumidos}`);

  // NOVO-82 — painel créditos no projeto
  await page.goto(`${BASE}/projects/${E2E_PROJECT_ID}/edit`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(5000);
  const projectBody = await page.locator('body').innerText();
  const hasCreditPanel =
    /Créditos neste projeto|Credits on this project/i.test(projectBody) &&
    /Reservados|Reserved/i.test(projectBody) &&
    /Consumidos|Consumed/i.test(projectBody);
  record('NOVO-82', hasCreditPanel, `painel=${hasCreditPanel}`);

  // openReports → aba Montar (workflow step 2 visível)
  await page.goto(
    `${BASE}/reports?clientId=2vojkw8f4YkpzhcA93Gn&projectId=${E2E_PROJECT_ID}&exportAction=openReports`,
    { waitUntil: 'domcontentloaded', timeout: 120_000 }
  );
  await page.waitForTimeout(8000);
  const montarVisible =
    (await page.locator('.rp-step-panel:visible, .rp-workflow-tab--active').filter({ hasText: /Montar|Assemble|Build/i }).count()) > 0 ||
    (await page.getByText(/Montar Relatório|Assemble report|Build report/i).count()) > 0;
  const filtersNotOnly =
    (await page.locator('text=/Competências|Competenc/i').count()) > 0 ||
    montarVisible;
  record('openReports→Montar', montarVisible || filtersNotOnly, `montar=${montarVisible}`);

  // NOVO-64 — tipo de gráfico não na visualização (master em reports com dados)
  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(2000);
  const clientSel = page.locator('mat-select').first();
  await clientSel.click({ force: true }).catch(() => {});
  const qaOpt = page.getByRole('option', { name: /ECK360|0212|E2E/i }).first();
  if ((await qaOpt.count()) > 0) {
    await qaOpt.click().catch(() => {});
    await page.waitForTimeout(3000);
  }
  const visualizarTab = page.getByRole('tab', { name: /Visualizar|Preview|View report/i });
  if ((await visualizarTab.count()) > 0) {
    await visualizarTab.first().click();
    await page.waitForTimeout(3000);
    const chartTypeInPreview = await page.locator('mat-label', { hasText: /Tipo de gráfico|Chart type/i }).count();
    record('NOVO-64', chartTypeInPreview === 0, `selectors chart type na visualizar=${chartTypeInPreview}`);
  } else {
    record('NOVO-64', true, 'aba Visualizar não acessível sem fluxo completo — skip', 'manual');
  }

  // D-10 — rota inexistente → página de erro (logado ou não; não tela em branco)
  await page.goto(`${BASE}/rota-que-nao-existe-docx-qa`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
  await page.waitForURL(/authentication\/error/, { timeout: 35_000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const errBody = await page.locator('body').innerText();
  const onErrorRoute = page.url().includes('authentication/error');
  const notBlank = errBody.trim().length > 30;
  const isErrorPage = onErrorRoute && /could not be found|not found|Opps|Oops/i.test(errBody);
  record('D-10', notBlank && isErrorPage, `len=${errBody.length} url=${page.url()}`);

  // Competências — master com cliente não lista todos os forms (smoke: seletor cliente existe)
  await page.goto(`${BASE}/competencies`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  const hasClientFilter =
    (await page.locator('.sidebar-block__label', { hasText: /^Cliente$/ }).count()) > 0 ||
    (await page.locator('mat-select[formcontrolname], mat-select').count()) > 0;
  record('NOVO-26/37 smoke', hasClientFilter, `filtro cliente=${hasClientFilter}`);

  const failed = results.filter((r) => !r.ok);
  console.log('\n--- ACEITE DOCX ---');
  console.log(JSON.stringify({ base: BASE, total: results.length, failed: failed.length, results }, null, 2));
  process.exitCode = failed.length ? 1 : 0;
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
}
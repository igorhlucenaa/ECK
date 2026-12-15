/**
 * Reteste permissões Admin Cliente — produção
 * node scripts/admin-client-permissions-browser.mjs
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const ADMIN0212 = { email: 'qa.isolamento.0212@fake.eck.test', pass: '123@qwe' };
const SAMARA = { email: 'opaz.samara+qal.admin@gmail.com', pass: '123@qwe' };

const results = [];

function record(id, ok, detail) {
  results.push({ id, ok, detail });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}`);
}

async function login(page, creds, label) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(creds.email);
  await page.locator('input[formcontrolname="password"]').fill(creds.pass);
  await page.locator('button.login-btn[type="submit"]').click();
  try {
    await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 25_000 });
    return true;
  } catch {
    record(`LOGIN-${label}`, false, 'permaneceu na tela de login');
    return false;
  }
}

async function consolePermissionErrors(page) {
  const errors = [];
  page.on('console', (msg) => {
    const t = msg.text();
    if (/insufficient permissions|permission.denied|Missing or insufficient/i.test(t)) {
      errors.push(t.slice(0, 200));
    }
  });
  return errors;
}

async function hasSnackPermissionDenied(page) {
  const snack = page.locator('.mat-mdc-snack-bar-container');
  if ((await snack.count()) === 0) return false;
  const text = await snack.first().innerText();
  return /permission|permissão|insufficient|carregar|error|erro/i.test(text);
}

async function testAdminFlows(page, prefix) {
  await page.goto(`${BASE}/users`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(5000);
  const usersUrl = page.url();
  const usersOk = usersUrl.includes('/users') && !usersUrl.includes('nao-autorizado');
  const usersSnack = await hasSnackPermissionDenied(page);
  const usersBody = await page.locator('body').innerText();
  const usersPermText = /insufficient permissions/i.test(usersBody);
  record(
    `${prefix}-users`,
    usersOk && !usersSnack && !usersPermText,
    `url=${usersUrl}; snack=${usersSnack}; textoPerm=${usersPermText}`
  );

  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(6000);
  const projSnack = await hasSnackPermissionDenied(page);
  const projBody = await page.locator('body').innerText();
  const hasProjectRows = /Deadline|Responses|Respostas|Cliente|Client/i.test(projBody);
  record(
    `${prefix}-projects`,
    !projSnack && hasProjectRows,
    `snack=${projSnack}; conteúdoLista=${hasProjectRows}`
  );

  await page.goto(`${BASE}/assessments/participants`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(6000);
  const partSnack = await hasSnackPermissionDenied(page);
  const partBody = await page.locator('body').innerText();
  const partLoaded = !/insufficient permissions/i.test(partBody);
  record(
    `${prefix}-participants-invite`,
    !partSnack && partLoaded,
    `snack=${partSnack}; loaded=${partLoaded}`
  );

  await page.goto(`${BASE}/settings`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(5000);
  const remSnack = await hasSnackPermissionDenied(page);
  const remReachable =
    page.url().includes('/settings') &&
    !page.url().includes('nao-autorizado') &&
    !page.url().includes('/authentication/error');
  const remBody = await page.locator('body').innerText();
  const remUi = /lembrete|reminder|cliente|client/i.test(remBody);
  record(
    `${prefix}-reminders`,
    remReachable && !remSnack && remUi,
    `url=${page.url()}; snack=${remSnack}; ui=${remUi}`
  );

  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  const sendBtn = page.locator('button.act-btn--send').first();
  if ((await sendBtn.count()) > 0) {
    await sendBtn.click();
    await page.locator('mat-dialog-container, .si-shell').first().waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(3000);
    const dlgText = await page.locator('mat-dialog-container, .si-shell').first().innerText();
    const dlgPerm = /insufficient permissions/i.test(dlgText);
    const dlgSnack = await hasSnackPermissionDenied(page);
    record(
      `${prefix}-send-modal`,
      !dlgPerm && !dlgSnack,
      `modalAbriu=true; permNoTexto=${dlgPerm}; snack=${dlgSnack}`
    );
    await page.keyboard.press('Escape');
  } else {
    record(`${prefix}-send-modal`, true, 'sem botão send (sem projeto na lista — skip)');
  }
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  ['reports', 'projects', 'dashboard', 'clients', 'assessments', 'settings', 'root', 'users'].forEach((r) =>
    localStorage.setItem(`eck_tour_completed_${r}`, 'true')
  );
});
const page = await context.newPage();
const consoleErrors = await consolePermissionErrors(page);

try {
  if (await login(page, ADMIN0212, '0212')) {
    record('LOGIN-0212', true, 'autenticado');
    await testAdminFlows(page, '0212');
  }

  if (await login(page, SAMARA, 'samara')) {
    record('LOGIN-samara', true, 'autenticado');
    await testAdminFlows(page, 'samara');
  }
} finally {
  await browser.close();
}

if (consoleErrors.length > 0) {
  console.log('\nConsole permission-related:', consoleErrors.slice(0, 5));
}

const failed = results.filter((r) => !r.ok);
console.log(`\n--- ${results.length - failed.length}/${results.length} OK ---`);
if (failed.length) {
  process.exitCode = 1;
  failed.forEach((f) => console.log(`  FAIL ${f.id}: ${f.detail}`));
}
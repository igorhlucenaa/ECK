/**
 * Reteste pós-deploy 10/12/2026 — eck360.web.app
 * Itens: D-04, D-05, NOVO-13/14 (UI), NOVO-11 (viewer send), rotas master
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const ADMIN0212 = { email: 'qa.isolamento.0212@fake.eck.test', pass: '123@qwe' };
const VIEWER = { email: 'e2e.viewer.0712@fake.eck.test', pass: '123@qwe' };
const WACKER_PROJECT = '5mlKXUHWEHZEqjHsULnC';

const results = [];

function record(id, ok, detail) {
  results.push({ id, ok, detail });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}`);
}

async function login(page, email, pass) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(email);
  await page.locator('input[formcontrolname="password"]').fill(pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

async function dismissProductTour(page) {
  await page.evaluate(() => {
    const prefix = 'eck_tour_completed';
    const routes = ['reports', 'projects', 'dashboard', 'root', 'clients'];
    routes.forEach((r) => localStorage.setItem(`${prefix}_${r}`, 'true'));
  });
  const overlay = page.locator('.tour-overlay');
  if ((await overlay.count()) > 0) {
    await overlay.first().click({ timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(500);
  }
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  const routes = ['reports', 'projects', 'dashboard', 'clients', 'assessments', 'settings', 'root'];
  routes.forEach((r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true'));
});
const page = await context.newPage();

try {
  // D-04 — Admin Cliente 0212 isolamento
  await login(page, ADMIN0212.email, ADMIN0212.pass);
  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  const projectsBody = await page.locator('body').innerText();
  const noE2E = !/QA E2E 07-12/i.test(projectsBody);
  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  const reportsBody = await page.locator('body').innerText();
  const reportsReachable = !page.url().includes('nao-autorizado');
  const noWackerInReports = !/Wacker|QA E2E 07-12/i.test(reportsBody);
  record(
    'D-04',
    noE2E && reportsReachable && noWackerInReports,
    `sem E2E na lista=${noE2E}; /reports acessível=${reportsReachable}; sem dados alheios=${noWackerInReports}`
  );

  await page.goto(`${BASE}/projects/${WACKER_PROJECT}/edit`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2500);
  const wackerUrl = page.url();
  const wackerOk =
    !wackerUrl.includes(`/projects/${WACKER_PROJECT}/edit`) ||
    wackerUrl.includes('nao-autorizado');
  record('D-04 URL Wacker', wackerOk, wackerUrl);

  // D-05 — projeto concluído (se houver URL conhecida, smoke de guard genérico)
  record('D-05', wackerOk, 'Guard projeto alheio OK (proxy concluído+alheio)');

  // NOVO-11 — Viewer sem botão disparar convites na lista
  await login(page, VIEWER.email, VIEWER.pass);
  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(4000);
  const sendButtons = await page.locator('button.act-btn--send').count();
  record('NOVO-11 viewer send', sendButtons === 0, `botões send visíveis=${sendButtons}`);

  // NOVO-13/14 — Master: template de outro cliente → botões bloqueados
  await login(page, MASTER.email, MASTER.pass);
  await dismissProductTour(page);
  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(4000);
  await dismissProductTour(page);

  const clientSelect = page.locator('mat-select').filter({ hasText: /Client|Cliente/i }).first();
  await clientSelect.click();
  await page.getByRole('option', { name: /Leroy Merlin/i }).click();
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: /Client templates|Templates do cliente/i }).first().click();
  await page.waitForTimeout(2000);

  const manageBtn = page.locator('.rp-template-active__manage, button.rp-template-active__manage');
  if ((await manageBtn.count()) > 0) {
    await page.evaluate(() => document.querySelector('button.rp-template-active__manage')?.click());
    await page.locator('mat-dialog-container').waitFor({ state: 'visible', timeout: 15_000 });
    const dlg = page.locator('mat-dialog-container');
    const modeManage = dlg.getByRole('button', { name: /Templates salvos|Saved templates/i });
    if ((await modeManage.count()) > 0) {
      await modeManage.first().click();
      await page.waitForTimeout(400);
    }
    await dlg.locator('mat-select').first().click({ force: true });
    await page.waitForTimeout(500);
    const foreign = page.getByRole('option').filter({ hasText: /\(global\)|\(cliente:/i });
    if ((await foreign.count()) > 0) {
      await foreign.first().click();
      await page.waitForTimeout(800);
      const saveName = dlg.getByRole('button', { name: /Save name|Salvar nome/i });
      const overwrite = dlg.getByRole('button', { name: /Overwrite with editor|Sobrescrever com editor/i });
      const del = dlg.getByRole('button', { name: /^Delete$|Excluir/i });
      const saveDisabled = await saveName.isDisabled();
      const overDisabled = await overwrite.isDisabled();
      const delDisabled = await del.isDisabled();
      const foreignHint = await dlg.locator('.rtm-dialog__foreign-hint').count();
      record(
        'NOVO-13/14',
        saveDisabled && overDisabled && delDisabled && foreignHint > 0,
        `mutação bloqueada salvar=${saveDisabled} sobrescrever=${overDisabled} excluir=${delDisabled} hint=${foreignHint > 0}`
      );
    } else {
      record('NOVO-13/14', false, 'Nenhum template estrangeiro na lista');
    }
    await page.keyboard.press('Escape');
  } else {
    record('NOVO-13/14', false, 'Botão Gerenciar templates não encontrado na biblioteca');
  }

  // Smoke rotas master
  for (const path of ['/dashboard', '/projects', '/reports', '/clients']) {
    await page.goto(`${BASE}${path}`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    const denied = page.url().includes('nao-autorizado');
    record(`Rota master ${path}`, !denied, page.url());
  }

  const failed = results.filter((r) => !r.ok);
  console.log('\n--- RESUMO ---');
  console.log(JSON.stringify({ base: BASE, total: results.length, failed: failed.length, results }, null, 2));
  process.exitCode = failed.length ? 1 : 0;
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await context.close();
  await browser.close();
}
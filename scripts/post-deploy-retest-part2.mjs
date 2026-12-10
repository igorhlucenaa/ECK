/**
 * Reteste pós-deploy parte 2 — NOVO-13/14, participantes, lembretes
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const results = [];

function record(id, ok, detail) {
  results.push({ id, ok, detail });
  console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${detail}`);
}

async function login(page) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(MASTER.email);
  await page.locator('input[formcontrolname="password"]').fill(MASTER.pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

/** Playwright click é bloqueado pelo overlay/tour em alguns botões Angular — use DOM click. */
async function openManageTemplatesDialog(page) {
  await page.evaluate(() => {
    document.querySelector('button.rp-template-active__manage')?.click();
  });
  await page.locator('mat-dialog-container').waitFor({ state: 'visible', timeout: 20_000 });
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  const routes = [
    'reports',
    'projects',
    'dashboard',
    'clients',
    'assessments',
    'assessments_participants',
    'settings',
    'root',
  ];
  routes.forEach((r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true'));
});
const page = await context.newPage();

try {
  await login(page);

  // --- NOVO-13/14 ---
  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(3000);
  const overlay = page.locator('.tour-overlay');
  if ((await overlay.count()) > 0) {
    await overlay.click({ timeout: 2000 }).catch(() => {});
    await page.waitForTimeout(500);
  }

  await page.locator('mat-select').first().click({ force: true });
  await page.getByRole('option', { name: /Leroy Merlin/i }).click();
  await page.waitForTimeout(2000);

  await page.getByRole('button', { name: /Templates do cliente|Client templates/i }).first().click();
  await page.waitForTimeout(2500);

  const montarTab = page.getByRole('tab', { name: /Montar|Assemble report|Build report/i });
  if ((await montarTab.count()) > 0) {
    await montarTab.first().click();
    await page.waitForTimeout(1500);
  }

  const manageBtn = page.locator('button.rp-template-active__manage');
  if ((await manageBtn.count()) === 0) {
    record('NOVO-13/14', false, 'Botão .rp-template-active__manage ausente');
  } else {
  await openManageTemplatesDialog(page);

  const dlg = page.locator('mat-dialog-container');
  const modeManage = dlg.getByRole('button', { name: /Templates salvos|Saved templates/i });
  if ((await modeManage.count()) > 0) {
    await modeManage.first().click();
    await page.waitForTimeout(500);
  }

  await dlg.locator('mat-select').first().click({ force: true });
  await page.waitForTimeout(800);
  const options = page.locator('mat-option');
  const count = await options.count();
  let foreignPicked = false;
  let pickedLabel = '';
  for (let i = 0; i < count; i++) {
    const text = await options.nth(i).innerText();
    if (/\(global\)|\(cliente:/i.test(text)) {
      pickedLabel = text.trim();
      await options.nth(i).click();
      foreignPicked = true;
      break;
    }
  }
  await page.waitForTimeout(1000);

  if (foreignPicked) {
    const saveName = dlg.getByRole('button', { name: /Salvar nome|Save name/i });
    const overwrite = dlg.getByRole('button', { name: /Sobrescrever com editor|Overwrite with editor/i });
    const del = dlg.getByRole('button', { name: /^Excluir$|^Delete$/i });
    const saveDisabled = await saveName.isDisabled();
    const overDisabled = await overwrite.isDisabled();
    const delDisabled = await del.isDisabled();
  const foreignHint = await dlg.locator('.rtm-dialog__foreign-hint').count();
    record(
      'NOVO-13/14',
      saveDisabled && overDisabled && delDisabled && foreignHint > 0,
      `template="${pickedLabel}" mutação bloqueada salvar=${saveDisabled} sobrescrever=${overDisabled} excluir=${delDisabled} hint=${foreignHint > 0}`
    );
  } else {
    record('NOVO-13/14', false, `Nenhuma opção (global)/(cliente:) entre ${count} templates`);
  }
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  await page.keyboard.press('Escape');
  }

  // --- Participantes: hint convite (NOVO-11 parcial) ---
  await page.goto(`${BASE}/assessments/participants`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(3000);
  await page.locator('mat-select').filter({ has: page.locator('mat-label') }).first().click({ force: true }).catch(() => {});
  const clientOpts = page.getByRole('option', { name: /0212|QA ECK/i });
  if ((await clientOpts.count()) > 0) {
    await clientOpts.first().click();
    await page.waitForTimeout(3000);
  }
  const body = await page.locator('body').innerText();
  const noModels = /Nenhum modelo disponível|No templates available/i.test(body);
  record('NOVO-11 globais', !noModels || body.includes('global'), `sem modelos=${noModels}`);

  // --- Lembretes: projetos concluídos fora da lista (NOVO-87 parcial) ---
  await page.goto(`${BASE}/settings`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
  await page.waitForTimeout(2000);
  const remBody = await page.locator('body').innerText();
  record(
    'NOVO-87 page',
    /Lembrete|Reminder|lembrete automático|automatic reminder/i.test(remBody),
    `url=${page.url()}`
  );

  console.log('\n--- RESUMO PARTE 2 ---');
  console.log(JSON.stringify({ base: BASE, results }, null, 2));
  process.exitCode = results.some((r) => !r.ok) ? 1 : 0;
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
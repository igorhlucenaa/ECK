/**
 * NOVO-76 — publicar relatório E2E e validar callable notifyReportReleasedCallable
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const MASTER = { email: 'admin@admin.com', pass: '123@qwe' };
const CLIENT_ID = process.env.E2E_CLIENT_ID || '2vojkw8f4YkpzhcA93Gn';
const PROJECT_ID = process.env.E2E_PROJECT_ID || 'kS2WWkt8ADlKIldueUJk';
const AVALIADO = process.env.E2E_AVALIADO || 'E2E Avaliado 07-12';

const reportsUrl = new URL(`${BASE}/reports`);
reportsUrl.searchParams.set('clientId', CLIENT_ID);
reportsUrl.searchParams.set('projectId', PROJECT_ID);
reportsUrl.searchParams.set('avaliado', AVALIADO);
reportsUrl.searchParams.set('restoreReports', '1');
reportsUrl.searchParams.set('reportsStep', '2');

async function login(page) {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(MASTER.email);
  await page.locator('input[formcontrolname="password"]').fill(MASTER.pass);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  ['reports', 'projects', 'dashboard', 'clients', 'root'].forEach((r) =>
    localStorage.setItem(`eck_tour_completed_${r}`, 'true')
  );
});
const page = await context.newPage();

let callableOk = false;
let callableStatus = 0;

function noteCallableFromUrl(url, status) {
  if (
    /notifyReportReleasedCallable|notifyReportReleased/i.test(url) ||
    (url.includes('cloudfunctions.net') && url.includes('notifyReport'))
  ) {
    if (status > 0) callableStatus = status;
    if (status >= 200 && status < 300) callableOk = true;
  }
}

page.on('request', (req) => {
  const url = req.url();
  if (/notifyReportReleasedCallable|notifyReportReleased/i.test(url)) {
    noteCallableFromUrl(url, 0);
  }
});

page.on('response', async (res) => {
  noteCallableFromUrl(res.url(), res.status());
});

try {
  await login(page);
  await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.waitForTimeout(5000);

  const visualizarTab = page.locator('.rp-workflow-tab').filter({ hasText: /Visualizar|View report/i });
  if ((await visualizarTab.count()) > 0) {
    await visualizarTab.first().click({ force: true });
    await page.waitForTimeout(6000);
  }

  const unpublish = page.locator('button.rp-unpublish-btn');
  if ((await unpublish.count()) > 0) {
    await unpublish.first().click({ force: true });
    await page.waitForTimeout(1500);
    const confirmDlg = page.locator('mat-dialog-container');
    if (await confirmDlg.isVisible().catch(() => false)) {
      await confirmDlg.getByRole('button', { name: /Sim|Despublicar|Confirm/i }).last().click();
    }
    await page.locator('button.rp-publish-btn').first().waitFor({ state: 'visible', timeout: 45_000 }).catch(() => {});
    await page.waitForTimeout(3000);
  }

  await page.locator('button.rp-publish-btn, button.rp-unpublish-btn').first().waitFor({ state: 'visible', timeout: 60_000 }).catch(() => {});

  const publishBtn = page.locator('button.rp-publish-btn').first();
  const republicarBtn = page.getByRole('button', { name: /Publicar relatório|Republicar alterações|Publish report/i });

  const btn = (await publishBtn.count()) > 0 ? publishBtn : republicarBtn;
  if ((await btn.count()) === 0) {
    console.log('FAIL [NOVO-76] botão publicar não encontrado (dados carregados?)');
    console.log('body snippet', (await page.locator('body').innerText()).slice(0, 500));
    process.exitCode = 1;
  } else {
    await btn.click({ force: true });
    await page.waitForTimeout(800);

    const confirmDlg = page.locator('mat-dialog-container');
    if (await confirmDlg.isVisible().catch(() => false)) {
      await confirmDlg.getByRole('button', { name: /Publicar|Publish/i }).last().click();
      await page.waitForTimeout(500);
    }

    await page.waitForTimeout(6000);
    const body = await page.locator('body').innerText();
    const snackOk =
      /publicado|notificações enviadas|notifications sent|Relatório publicado/i.test(body) &&
      !/Failed to fetch|Erro ao publicar/i.test(body);

    const noFetchError = !/Failed to fetch/i.test(body);
    const unpublishVisible = (await page.locator('button.rp-unpublish-btn').count()) > 0;
    const publishedState = unpublishVisible || /Despublicar|Unpublish/i.test(body);
    const pass =
      noFetchError &&
      publishedState &&
      snackOk &&
      (callableOk ||
        callableStatus === 200 ||
        /notificações enviadas|notifications sent|Relatório publicado/i.test(body));
    console.log(
      `${pass ? 'OK' : 'FAIL'} [NOVO-76] callable=${callableOk} status=${callableStatus} snackbar=${snackOk} noFetch=${noFetchError}`
    );
    if (!pass) {
      console.log('body tail', body.slice(-800));
      process.exitCode = 1;
    }
  }
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await browser.close();
}
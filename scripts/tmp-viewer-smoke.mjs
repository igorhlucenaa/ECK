/**
 * Smoke perfil viewer (conta rev61 ou E2E_VIEWER_EMAIL).
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4200';
const EMAIL = process.env.E2E_VIEWER_EMAIL || 'qa.viewer.rev61@admin.com';
const PASS = process.env.E2E_PASS || '123@qwe';
const E2E_CLIENT = process.env.E2E_CLIENT_ID || '2vojkw8f4YkpzhcA93Gn';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(EMAIL);
  await page.locator('input[formcontrolname="password"]').fill(PASS);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), {
    timeout: 120_000,
  });

  await page.goto(`${BASE}/users`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const usersDenied = /Acesso negado|access denied/i.test(await page.locator('body').innerText());

  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(5000);
  const projectsText = await page.locator('body').innerText();
  const e2eRowCount = await page.getByText(/E2E Projeto 07-12/i).count();
  const seesE2EProject = e2eRowCount > 0 || /E2E Projeto 07-12|QA E2E 07-12/i.test(projectsText);

  const reportsUrl = `${BASE}/reports?clientId=${E2E_CLIENT}&projectId=kS2WWkt8ADlKIldueUJk&avaliado=E2E%20Avaliado%2007-12&restoreReports=1&reportsStep=2`;
  await page.goto(reportsUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(6000);

  const visualizarBtn = page.getByRole('button', { name: /Visualizar Relatório/i });
  if (await visualizarBtn.count()) {
    await visualizarBtn.first().click({ timeout: 15_000 }).catch(() => {});
  }
  const stepVisualizar = page.getByRole('button', { name: /^Visualizar$/i });
  if (await stepVisualizar.count()) {
    await stepVisualizar.first().click({ timeout: 10_000 }).catch(() => {});
  }
  await page.waitForTimeout(18_000);

  const reportsText = await page.locator('body').innerText();
  const reportsDenied = /Acesso negado|access denied/i.test(reportsText);
  const canOpenReports = /Relatórios|Reports/i.test(reportsText) && !reportsDenied;
  const seesE2E = /QA E2E 07-12/i.test(reportsText);

  await page.waitForTimeout(3000);
  const deepText = await page.locator('body').innerText();
  const seesPublishedPreview =
    /E2E Competência Teste|Relatório Feedback 360|Introdução ao Relatório/i.test(deepText);
  const reportPending = /não publicado|aguardando|pendente para visualização/i.test(deepText);
  const hasPublishBtn = (await page.getByRole('button', { name: /Publicar relatório/i }).count()) > 0;
  const viewerCannotPublish = !hasPublishBtn;

  const ok =
    usersDenied &&
    canOpenReports &&
    viewerCannotPublish &&
    seesE2EProject &&
    seesPublishedPreview &&
    !reportPending;

  console.log(
    JSON.stringify(
      {
        ok,
        email: EMAIL,
        usersDenied,
        reportsDenied,
        canOpenReports,
        seesE2EProject,
        e2eRowCount,
        seesE2EInReports: seesE2E,
        seesPublishedPreview,
        reportPending,
        viewerCannotPublish,
        reportsDeepHint: deepText.slice(0, 400).replace(/\s+/g, ' '),
      },
      null,
      2
    )
  );
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}
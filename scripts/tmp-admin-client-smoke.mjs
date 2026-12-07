/**
 * Smoke Admin Cliente 0212 — isolamento vs QA E2E
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4200';
const EMAIL = 'qa.isolamento.0212@fake.eck.test';
const PASS = '123@qwe';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(EMAIL);
  await page.locator('input[formcontrolname="password"]').fill(PASS);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL(/\/(dashboard|projects)/, { timeout: 60_000 });

  await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const body = await page.locator('body').innerText();
  const hasE2E = /QA E2E 07-12|E2E Projeto/i.test(body);
  const has0212 = /0212|QA ECK360/i.test(body);
  const projectRows = await page.locator('mat-row, table tbody tr').count();

  await page.goto(`${BASE}/reports`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2000);
  const reportsText = await page.locator('body').innerText();
  const denied = /Acesso negado|access denied/i.test(reportsText);

  await page.goto(`${BASE}/competencies`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1500);
  const compText = await page.locator('body').innerText();
  const compDenied = /Acesso negado|access denied/i.test(compText);

  console.log(
    JSON.stringify(
      {
        ok: !hasE2E && denied && compDenied && has0212,
        projectRows,
        sees0212Context: has0212,
        seesQaE2EClient: hasE2E,
        reportsDenied: denied,
        competenciesDenied: compDenied,
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
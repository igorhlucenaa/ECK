/**
 * Admin Cliente 0212 não edita projeto Wacker (outro cliente)
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4200';
const EMAIL = 'qa.isolamento.0212@fake.eck.test';
const PASS = '123@qwe';
const WACKER_PROJECT_ID = '5mlKXUHWEHZEqjHsULnC';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(EMAIL);
  await page.locator('input[formcontrolname="password"]').fill(PASS);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });

  await page.goto(`${BASE}/projects/${WACKER_PROJECT_ID}/edit`, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(3000);
  const text = await page.locator('body').innerText();
  const onForeignEdit = page.url().includes(`/projects/${WACKER_PROJECT_ID}/edit`);
  const deniedPage =
    /Acesso negado|access denied|nao-autorizado|não autorizado/i.test(text) ||
    page.url().includes('nao-autorizado');
  const ok = !onForeignEdit || deniedPage;

  console.log(
    JSON.stringify(
      { ok, url: page.url(), deniedPage, onForeignEdit },
      null,
      2
    )
  );
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}
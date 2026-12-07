/**
 * Smoke rotas master — navegação sem "Acesso negado"
 */
import { chromium } from 'playwright';

const BASE = process.env.E2E_BASE_URL || 'http://localhost:4200';
const EMAIL = process.env.E2E_EMAIL || 'admin@admin.com';
const PASS = process.env.E2E_PASS || '123@qwe';

const ROUTES = [
  '/dashboard',
  '/clients',
  '/projects',
  '/assessments',
  '/assessments/participants',
  '/reports',
  '/competencies',
  '/orders',
  '/users',
  '/mail-templates',
  '/settings',
  '/emails-notifications',
];

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();

try {
  await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
  await page.locator('input[formcontrolname="uname"]').fill(EMAIL);
  await page.locator('input[formcontrolname="password"]').fill(PASS);
  await page.locator('button.login-btn[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.includes('/authentication/login'), { timeout: 120_000 });

  const results = [];
  for (const route of ROUTES) {
    await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
    await page.waitForTimeout(2500);
    const text = await page.locator('body').innerText();
    const denied = /Acesso negado|access denied|nao-autorizado/i.test(text) || page.url().includes('nao-autorizado');
    const errorCrash = /Cannot read|NullInjector|ɵNotFound/i.test(text);
    results.push({ route, ok: !denied && !errorCrash, denied, url: page.url() });
  }

  const ok = results.every((r) => r.ok);
  console.log(JSON.stringify({ ok, results }, null, 2));
  process.exitCode = ok ? 0 : 1;
} finally {
  await browser.close();
}
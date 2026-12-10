/**
 * Relatório grande — projeto Feedback Eliwelton (20 comp, respostas reais) + template extenso + PDF/DOCX
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const SHOT = path.join(ROOT, 'docs', 'e2e-eliw-grande-screenshots');
const DL = path.join(ROOT, '.e2e-downloads');
const BASE = process.env.E2E_BASE_URL || 'https://eck360.web.app';
const CLIENT_ID = process.env.E2E_CLIENT_ID || '2vojkw8f4YkpzhcA93Gn';
const AVALIADO = 'Eliwelton';

const browser = await chromium.launch({ headless: !!process.env.CI });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 900 } });
await ctx.addInitScript(() => {
  ['reports', 'projects', 'dashboard', 'root'].forEach((r) => localStorage.setItem(`eck_tour_completed_${r}`, 'true'));
});
const page = await ctx.newPage();
const log = [];
const ce = [];
page.on('console', (m) => m.type() === 'error' && ce.push(m.text()));

await page.goto(`${BASE}/authentication/login`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
await page.locator('input[formcontrolname="uname"]').fill('admin@admin.com');
await page.locator('input[formcontrolname="password"]').fill('123@qwe');
await page.locator('button.login-btn[type="submit"]').click();
await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 120_000 });

await page.goto(`${BASE}/projects`, { waitUntil: 'domcontentloaded', timeout: 90_000 });
await page.waitForTimeout(8000);
let projectId = process.env.E2E_ELIW_PROJECT_ID || '';
if (!projectId) {
  projectId = await page.evaluate(() => {
    const cmp = window.ng?.getComponent?.(document.querySelector('app-projects-list'));
    const rows = cmp?.dataSource?.data || cmp?.projects || [];
    const hit = rows.find((p) => /Feedback Eliwelton|Eliwelton/i.test(p.name || p.projectName || ''));
    return hit?.id || '';
  }).catch(() => '');
}
if (!projectId) {
  const search = page.locator('input[placeholder*="projeto" i], input[placeholder*="project" i]').first();
  if ((await search.count()) > 0) await search.fill('Eliwelton');
  await page.waitForTimeout(2500);
  projectId = await page.evaluate(() => {
    const cmp = window.ng?.getComponent?.(document.querySelector('app-projects-list'));
    const rows = cmp?.dataSource?.filteredData || cmp?.dataSource?.data || [];
    const hit = rows.find((p) => /Eliwelton/i.test(JSON.stringify(p)));
    return hit?.id || '';
  });
}
log.push(['PROJETO-ELIW', !!projectId, projectId]);

const reportsUrl = new URL(`${BASE}/reports`);
reportsUrl.searchParams.set('clientId', CLIENT_ID);
reportsUrl.searchParams.set('projectId', projectId);
reportsUrl.searchParams.set('avaliado', AVALIADO);
reportsUrl.searchParams.set('restoreReports', '1');
reportsUrl.searchParams.set('reportsStep', '1');
await page.goto(reportsUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 180_000 });
await page.waitForTimeout(15000);

const ativar = page.getByRole('button', { name: 'Ativar todas', exact: true });
if ((await ativar.count()) > 0) await ativar.first().click({ force: true });
await page.waitForTimeout(3000);

for (let i = 0; i < 24; i++) {
  const items = page.locator('app-report-builder-visual .template-item');
  const n = await items.count();
  if (!n) break;
  await items.nth(i % n).click({ force: true });
  await page.waitForTimeout(300);
}
const secs = await page.locator('app-report-builder-visual .canvas-section').count();
log.push(['SECOES', secs >= 10, String(secs)]);

fs.mkdirSync(SHOT, { recursive: true });
await page.screenshot({ path: path.join(SHOT, 'montar.png') });

await page.evaluate(() => {
  [...document.querySelectorAll('.rp-workflow-tab')].find((t) => /Visualizar|View report/i.test(t.textContent || ''))?.click();
});
const t0 = Date.now();
await page.waitForTimeout(120_000);
const bodyLen = (await page.locator('body').innerText()).length;
log.push(['PREVIEW', bodyLen > 5000, `chars=${bodyLen} ms=${Date.now() - t0}`]);
await page.screenshot({ path: path.join(SHOT, 'preview.png') });

fs.mkdirSync(DL, { recursive: true });
const pdfUrl = new URL(reportsUrl);
pdfUrl.searchParams.delete('reportsStep');
pdfUrl.searchParams.set('exportAction', 'individualPdf');
pdfUrl.searchParams.set('returnTo', 'projects');
const pdfW = page.waitForResponse((r) => r.url().includes('generateReportPdf'), { timeout: 600_000 }).catch(() => null);
const tPdf = Date.now();
await page.goto(pdfUrl.toString(), { waitUntil: 'domcontentloaded', timeout: 180_000 });
const pdfRes = await pdfW;
const pdfBytes = pdfRes ? (await pdfRes.body().catch(() => null))?.length || 0 : 0;
log.push(['PDF', pdfBytes > 100_000, `${pdfBytes} bytes ${Date.now() - tPdf}ms`]);

await page.goto(reportsUrl.toString().replace('reportsStep=1', 'reportsStep=2'), { waitUntil: 'domcontentloaded', timeout: 120_000 }).catch(() => {});
await page.waitForTimeout(8000);
await page.evaluate(() => {
  [...document.querySelectorAll('.rp-workflow-tab')].find((t) => /Visualizar|View report/i.test(t.textContent || ''))?.click();
});
await page.waitForTimeout(5000);
const docxBtn = page.getByRole('button', { name: /Word|DOCX|\.docx/i });
let docxBytes = 0;
if ((await docxBtn.count()) > 0) {
  const d = await page.waitForEvent('download', { timeout: 300_000 }).catch(() => null);
  await docxBtn.first().click({ force: true });
  const dl = await d;
  if (dl) {
    const fp = path.join(DL, dl.suggestedFilename());
    await dl.saveAs(fp);
    docxBytes = fs.statSync(fp).size;
  }
}
log.push(['DOCX', docxBytes > 50_000, `${docxBytes} bytes`]);

const out = { base: BASE, projectId, clientId: CLIENT_ID, log, consoleErrors: ce.slice(0, 10) };
fs.writeFileSync(path.join(ROOT, 'docs', 'e2e-eliw-grande-result.json'), JSON.stringify(out, null, 2));
log.forEach(([id, ok, d]) => console.log(`${ok ? 'OK' : 'FAIL'} [${id}] ${d}`));
await browser.close();
process.exitCode = log.some((x) => !x[1]) ? 1 : 0;
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
await context.addInitScript(() => {
  ['reports', 'projects', 'dashboard', 'root'].forEach((r) =>
    localStorage.setItem(`eck_tour_completed_${r}`, 'true')
  );
});
const page = await context.newPage();
await page.goto('https://eck360.web.app/authentication/login', { waitUntil: 'domcontentloaded' });
await page.locator('input[formcontrolname="uname"]').fill('admin@admin.com');
await page.locator('input[formcontrolname="password"]').fill('123@qwe');
await page.locator('button.login-btn[type="submit"]').click();
await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 60_000 });
await page.goto('https://eck360.web.app/reports', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(4000);
await page.locator('mat-select').first().click({ force: true });
await page.getByRole('option', { name: /Leroy/i }).click();
await page.waitForTimeout(2000);
await page.getByRole('button', { name: /Templates do cliente|Client templates/i }).first().click();
await page.waitForTimeout(3000);
const info = await page.evaluate(() => ({
  banners: [...document.querySelectorAll('.rp-template-library-banner, .rp-step-panel__title')].map((e) =>
    e.textContent?.trim()
  ),
  manageCount: document.querySelectorAll('button.rp-template-active__manage').length,
  buttons: [...document.querySelectorAll('button')]
    .map((b) => b.textContent?.trim())
    .filter((t) => t && /template|Gerenciar|Manage/i.test(t)),
  tabs: [...document.querySelectorAll('[role=tab]')].map((t) => ({
    text: t.textContent?.trim(),
    selected: t.getAttribute('aria-selected'),
  })),
}));
console.log('before click', JSON.stringify(info, null, 2));
const consoleLogs = [];
page.on('console', (msg) => consoleLogs.push(msg.text()));
await page.evaluate(() => {
  document.querySelector('button.rp-template-active__manage')?.click();
});
await page.waitForTimeout(2000);
const dialogVisible = await page
  .locator('mat-dialog-container')
  .waitFor({ state: 'visible', timeout: 10_000 })
  .then(() => true)
  .catch(() => false);
console.log('dialogVisible', dialogVisible);
console.log('console errors', consoleLogs.filter((l) => /error/i.test(l)).slice(0, 5));
if (dialogVisible) {
  const dlgText = await page.locator('mat-dialog-container').innerText();
  console.log('dlg snippet', dlgText.slice(0, 400));
}
await browser.close();
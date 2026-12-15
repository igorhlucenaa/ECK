import { chromium } from 'playwright';
const BASE = 'https://eck360.web.app';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
await page.goto(`${BASE}/authentication/login`);
await page.locator('input[formcontrolname="uname"]').fill('opaz.samara+qal.admin@gmail.com');
await page.locator('input[formcontrolname="password"]').fill('123@qwe');
await page.locator('button.login-btn').click();
await page.waitForURL((u) => !u.pathname.includes('/login'), { timeout: 30000 });
await page.goto(`${BASE}/projects`);
await page.waitForTimeout(8000);
const sends = await page.locator('button.act-btn--send').count();
const rows = await page.locator('table tbody tr').count();
const participants = await page.locator('button.act-btn--primary').count();
console.log(JSON.stringify({ sends, rows, participants, url: page.url() }));
if (participants > 0) {
  await page.locator('button.act-btn--primary').first().click();
  await page.waitForTimeout(5000);
  const dlg = page.locator('mat-dialog-container');
  const open = (await dlg.count()) > 0;
  const text = open ? await dlg.first().innerText() : '';
  console.log(
    'participantsModal',
    JSON.stringify({
      open,
      perm: /insufficient permissions/i.test(text),
      len: text.length,
    })
  );
}
if (sends > 0) {
  await page.locator('button.act-btn--send').first().click();
  await page.waitForTimeout(5000);
  const dlg = page.locator('mat-dialog-container');
  const text = (await dlg.count()) > 0 ? await dlg.first().innerText() : '';
  console.log(
    'sendModal',
    JSON.stringify({ perm: /insufficient permissions/i.test(text), hasTemplate: /template|modelo/i.test(text) })
  );
}
await browser.close();
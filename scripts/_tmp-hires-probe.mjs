import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-hires-probe',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 }, deviceScaleFactor: 3 });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
for (const id of ['pause', 'x2', 'x4']) {
  const b = await page.locator(`[data-hr-time="${id}"]`).first().boundingBox();
  if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
  await page.waitForTimeout(120);
}
await page.mouse.move(40, 300); await page.waitForTimeout(600);
const clip = await page.locator('[data-hudslot="time"]').first().boundingBox();
await page.screenshot({ path: 'test-results/time-socket-fix/hires.png', clip });
// also dump each button's box for reference
for (const id of ['pause','x2','x4']) {
  const b = await page.locator(`[data-hr-time="${id}"]`).first().boundingBox();
  console.log(id, JSON.stringify(b));
}
console.log('clip', JSON.stringify(clip));
await browser.close();

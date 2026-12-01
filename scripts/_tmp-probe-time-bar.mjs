import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-probe-time-bar',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 } });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);

// Preload hover/pressed webps: sweep the pointer across all four buttons once.
for (const id of ['pause', 'x2', 'x4']) {
  const b = await page.locator(`[data-hr-time="${id}"]`).first().boundingBox();
  if (b) await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 3 });
  await page.waitForTimeout(120);
}
await page.waitForTimeout(800);

const clip = await page.locator('[data-hudslot="time"]').first().boundingBox();
await page.screenshot({ path: 'test-results/time-socket-fix/v3-time.png', clip });

await page.locator('[data-hr-time="x2"]').first().click().catch(() => {});
await page.waitForTimeout(1200);
// move the pointer off the bar so :hover doesn't swap the asset
await page.mouse.move(40, 300);
await page.waitForTimeout(300);
await page.screenshot({ path: 'test-results/time-socket-fix/v3-x2-emerald.png', clip });

// Variant: black glow — dark aura hugging the socket instead of emerald
await page.evaluate(() => {
  document.querySelectorAll('[data-hr-time="x2"]').forEach((b) => {
    b.style.filter = 'brightness(1.08) drop-shadow(0 0 6px rgba(0,0,0,0.95)) drop-shadow(0 0 14px rgba(0,0,0,0.7))';
  });
});
await page.waitForTimeout(250);
await page.screenshot({ path: 'test-results/time-socket-fix/v3-x2-black.png', clip });

// Variant: outer gold glow — warm gold aura, matches brass trim
await page.evaluate(() => {
  document.querySelectorAll('[data-hr-time="x2"]').forEach((b) => {
    b.style.filter = 'brightness(1.12) drop-shadow(0 0 5px rgba(255, 224, 150, 0.95)) drop-shadow(0 0 14px rgba(226, 169, 62, 0.75))';
  });
});
await page.waitForTimeout(250);
await page.screenshot({ path: 'test-results/time-socket-fix/v3-x2-gold.png', clip });

await browser.close();
console.log('done');

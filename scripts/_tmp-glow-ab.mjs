import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-glow-ab',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
const clip = await page.locator('[data-hudslot="time"]').first().boundingBox();
await page.screenshot({ path: 'test-results/time-socket-fix/ab-with-glow.png', clip });
await page.evaluate(() => {
  document.querySelectorAll('[data-hr-time] button').forEach(b => { b.style.filter = 'none'; });
});
await page.waitForTimeout(300);
await page.screenshot({ path: 'test-results/time-socket-fix/ab-no-glow.png', clip });
await browser.close(); console.log('done');

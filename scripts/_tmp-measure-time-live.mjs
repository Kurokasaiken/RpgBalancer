import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-measure-time-live',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudreal-time]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(3000);
const root = await page.locator('[data-hudreal-time]').first().boundingBox();
console.log('ROOT', JSON.stringify(root));
// ogni elemento figlio misurabile
const kids = await page.evaluate(() => {
  const el = document.querySelector('[data-hudreal-time]');
  const out = [];
  for (const n of el.querySelectorAll('*')) {
    const r = n.getBoundingClientRect();
    if (r.width > 4 && r.height > 4) {
      const tag = n.tagName.toLowerCase();
      const id = n.getAttribute('data-hr-time') || n.getAttribute('aria-label') || '';
      const bg = getComputedStyle(n).backgroundImage.slice(0, 80);
      out.push({ tag, id, x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1), bg });
    }
  }
  return out;
});
for (const k of kids) console.log(JSON.stringify(k));
await page.screenshot({ path: 'test-results/time-socket-fix/live-measure.png', clip: { x: root.x - 30, y: root.y - 30, width: root.width + 60, height: root.height + 60 } });
await browser.close();

import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-probe-sizes',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 } });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
const clip = await page.locator('[data-hudslot="time"]').first().boundingBox();
const setD = (d) => page.evaluate((d) => {
  document.querySelectorAll('[data-hr-time="pause"],[data-hr-time="x2"],[data-hr-time="x4"]').forEach((b) => {
    const r = b.getBoundingClientRect();
    const w0 = +b.dataset.w0 || (b.dataset.w0 = r.width, +b.dataset.w0);
    const h0 = +b.dataset.h0 || (b.dataset.h0 = r.height, +b.dataset.h0);
    b.style.width = d + 'px'; b.style.height = d + 'px';
    b.style.left = (b.offsetLeft + (w0 - d) / 2) + 'px';
    b.style.top = (b.offsetTop + (h0 - d) / 2) + 'px';
  });
}, d);
// current rowD rendered ≈43.7; target rim Øs: 36,38,40 design => rowD = rim/0.707 * 0.91 render-scale
for (const [name, rim] of [['rim36',36],['rim38',38],['rim40',40]]) {
  const d = (rim / 0.707) * (43.7 / 48.14);
  await setD(d);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `test-results/time-socket-fix/${name}.png`, clip });
}
await browser.close();
console.log('done');

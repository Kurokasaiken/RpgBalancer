import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-probe-scale',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 } });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
const clip = await page.locator('[data-hudslot="time"]').first().boundingBox();
const setScale = (k) => page.evaluate((k) => {
  document.querySelectorAll('[data-hr-time="pause"],[data-hr-time="x1"],[data-hr-time="x2"],[data-hr-time="x4"]').forEach((b) => {
    const r = b.getBoundingClientRect();
    const host = b.parentElement.getBoundingClientRect();
    // store base once
    if (!b.dataset.bw) { b.dataset.bw = b.offsetWidth; b.dataset.bh = b.offsetHeight; b.dataset.bl = b.offsetLeft; b.dataset.bt = b.offsetTop; }
    const bw = +b.dataset.bw, bh = +b.dataset.bh, bl = +b.dataset.bl, bt = +b.dataset.bt;
    const w = bw * k, h = bh * k;
    b.style.width = w + 'px'; b.style.height = h + 'px';
    b.style.left = (bl + (bw - w) / 2) + 'px'; b.style.top = (bt + (bh - h) / 2) + 'px';
  });
}, k);
for (const [name, k] of [['s16', 1.6/1.35], ['s18', 1.8/1.35], ['s20', 2.0/1.35]]) {
  await setScale(k);
  await page.waitForTimeout(250);
  await page.screenshot({ path: `test-results/time-socket-fix/scale-${name}.png`, clip });
}
await browser.close();
console.log('done');

import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-dbg2',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 } });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
const info = await page.evaluate(() => {
  const host = document.querySelector('[data-hudslot="time"]');
  const hr = host.getBoundingClientRect();
  return [...document.querySelectorAll('[data-hr-time]')].map(b => {
    const r = b.getBoundingClientRect();
    return { id: b.dataset.hrTime, w: +r.width.toFixed(1), h: +r.height.toFixed(1), cx: +(r.x - hr.x + r.width/2).toFixed(1) };
  });
});
console.log(JSON.stringify(info));
await browser.close();

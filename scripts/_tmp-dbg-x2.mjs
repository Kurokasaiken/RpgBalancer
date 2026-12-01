import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: '_tmp-dbg-x2',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 500 } });
await page.goto('http://localhost:5173/hud-compose?view=overview&comp=time', { waitUntil: 'domcontentloaded', timeout: 30000 });
await page.locator('[data-hudslot="time"]').waitFor({ state: 'visible', timeout: 20000 });
await page.waitForTimeout(4000);
const dump = () => page.evaluate(() => [...document.querySelectorAll('[data-hr-time]')].map(b => {
  const cs = getComputedStyle(b);
  return { id: b.dataset.hrTime, bg: cs.backgroundImage.slice(0,80), sz: cs.backgroundSize, w: cs.width, h: cs.height, filt: cs.filter.slice(0,60), vis: cs.visibility, op: cs.opacity };
}));
console.log('BEFORE', JSON.stringify(await dump(), null, 0));
await page.locator('[data-hr-time="x2"]').first().click().catch(e => console.log('click err', e.message));
await page.waitForTimeout(500);
console.log('AFTER', JSON.stringify(await dump(), null, 0));
await browser.close();

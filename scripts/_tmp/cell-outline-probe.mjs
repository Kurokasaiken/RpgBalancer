import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'cell-outline-probe',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1672, height: 941 }, deviceScaleFactor: 3 });
await page.goto('http://localhost:5173/game', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForSelector('[data-hr-res="gold"]', { state: 'attached', timeout: 30000 });
await page.addStyleTag({ content: `
  [data-testid="game-boot-screen"]{display:none!important}
  [data-hr-res]{outline:2px solid magenta!important; outline-offset:0}
  [data-hr-res] > div:first-child{outline:1px solid cyan!important}
` });
await page.waitForTimeout(800);
const clip = await page.evaluate(() => {
  const el = document.querySelector('[data-hr-res="gold"]');
  const r = el.getBoundingClientRect();
  return { x: Math.max(0, r.x - 60), y: Math.max(0, r.y - 20), width: r.width + 120, height: r.height + 40 };
});
await page.screenshot({ path: 'test-results/plan137-danger-marks/gold-cell-outlined.png', clip });
const clipW = await page.evaluate(() => {
  const el = document.querySelector('[data-hr-res="wood"]');
  const r = el.getBoundingClientRect();
  return { x: Math.max(0, r.x - 60), y: Math.max(0, r.y - 20), width: r.width + 120, height: r.height + 40 };
});
await page.screenshot({ path: 'test-results/plan137-danger-marks/wood-cell-outlined.png', clip: clipW });
console.log('gold clip', JSON.stringify(clip));
await browser.close();

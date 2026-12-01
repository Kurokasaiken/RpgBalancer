import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'compose-danger-shot',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5173/hud-compose', { waitUntil: 'networkidle', timeout: 30000 });
await page.waitForSelector('[data-hr-res="food"]', { state: 'attached', timeout: 15000 });
await page.evaluate(async () => {
  const m = await import('/src/store/useMinimalGameplay.ts');
  m.useMinimalGameplayStore.setState((s) => ({ state: { ...s.state, food: 0, maxFood: 27, isPaused: true } }));
});
await page.waitForFunction(() => !!document.querySelector('[data-danger-triangle]'), null, { timeout: 8000 });
await page.waitForTimeout(700);
const clip = await page.evaluate(() => {
  const el = document.querySelector('[data-hudslot="resources"]');
  const r = el.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
});
await page.screenshot({ path: 'test-results/plan137-danger-marks/compose-resources.png', clip });
await browser.close();
console.log('done');

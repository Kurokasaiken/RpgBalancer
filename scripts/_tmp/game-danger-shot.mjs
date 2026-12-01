import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'game-danger-shot',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1672, height: 941 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5173/game', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForSelector('[data-hr-res="food"]', { state: 'attached', timeout: 30000 });
await page.evaluate(async () => {
  const m = await import('/src/store/useMinimalGameplay.ts');
  m.useMinimalGameplayStore.setState((s) => ({ state: { ...s.state, food: 0, maxFood: 27, isPaused: true } }));
});
await page.waitForFunction(() => !!document.querySelector('[data-danger-underline]'), null, { timeout: 8000 });
await page.addStyleTag({ content: '[data-testid="game-boot-screen"]{display:none!important}' });
await page.waitForTimeout(900);
const clip = await page.evaluate(() => {
  const el = document.querySelector('[data-hr-res="food"]');
  const r = el.getBoundingClientRect();
  return { x: Math.max(0, r.x - 300), y: Math.max(0, r.y - 16), width: 680, height: r.height + 40 };
});
await page.screenshot({ path: 'test-results/plan137-danger-marks/game-slim-danger.png', clip });
console.log('clip', JSON.stringify(clip));
await browser.close();
console.log('done');

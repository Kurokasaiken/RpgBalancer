import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const nudges = JSON.parse(process.argv[2] || '{}'); // {gold: px, wood: px}
const tag = process.argv[3] || 'x';
const { browser } = await launchProbeBrowser({ purpose: 'cell-nudge-probe',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1672, height: 941 }, deviceScaleFactor: 2 });
await page.goto('http://localhost:5173/game', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForSelector('[data-hr-res="gold"]', { state: 'attached', timeout: 30000 });
await page.evaluate(async () => {
  const m = await import('/src/store/useMinimalGameplay.ts');
  m.useMinimalGameplayStore.setState((s) => ({ state: { ...s.state, food: 0, maxFood: 27, isPaused: true } }));
});
await page.addStyleTag({ content: `[data-testid="game-boot-screen"]{display:none!important}` });
await page.evaluate((n) => {
  for (const [id, dx] of Object.entries(n)) {
    const cell = document.querySelector(`[data-hr-res="${id}"]`);
    if (cell) cell.style.transform = `translateX(${dx}px)`;
  }
}, nudges);
await page.waitForTimeout(800);
const clip = await page.evaluate(() => {
  const el = document.querySelector('[data-hr-res="food"]');
  const r = el.getBoundingClientRect();
  return { x: Math.max(0, r.x - 300), y: Math.max(0, r.y - 16), width: 680, height: r.height + 40 };
});
await page.screenshot({ path: `test-results/plan137-danger-marks/nudge-${tag}.png`, clip });
await browser.close();
console.log('done', tag);

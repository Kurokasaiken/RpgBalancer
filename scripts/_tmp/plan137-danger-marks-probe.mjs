// PLAN-137 witness: danger marks (thin underline + open-stroke triangle) on the
// resource cells. Forces food=0 on the live store so `tone==='danger'` is real,
// then captures the cell region on /hud-compose (full bar) and /game (slim bar).
// Usage: node scripts/_tmp/plan137-danger-marks-probe.mjs [--url http://localhost:5173]
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import fs from 'node:fs';

const BASE = process.argv.includes('--url') ? process.argv[process.argv.indexOf('--url') + 1] : 'http://localhost:5173';
const OUT = 'test-results/plan137-danger-marks';
fs.mkdirSync(OUT, { recursive: true });

const { browser } = await launchProbeBrowser({ purpose: 'plan137-danger-marks-probe',  args: ['--enable-unsafe-swiftshader'] });
const errors = [];

const forceDanger = async (page) => page.evaluate(async () => {
  const m = await import('/src/store/useMinimalGameplay.ts');
  const store = m.useMinimalGameplayStore;
  store.setState((s) => ({ state: { ...s.state, food: 0, maxFood: 27, isPaused: true } }));
});

// /hud-compose — full bar (non-compact)
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
  const perr = [];
  page.on('pageerror', (e) => perr.push(String(e)));
  await page.goto(`${BASE}/hud-compose`, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('[data-hudslot="resources"]', { timeout: 15000 });
  await forceDanger(page);
  await page.waitForSelector('[data-danger-underline]', { timeout: 8000 });
  await page.waitForTimeout(400);
  const chip = await page.$('[data-hr-res="food"]');
  const slot = await page.$('[data-hudslot="resources"]');
  if (chip) await chip.screenshot({ path: `${OUT}/compose-food-chip.png` });
  if (slot) await slot.screenshot({ path: `${OUT}/compose-resources.png` });
  const info = await page.evaluate(() => {
    const c = document.querySelector('[data-hr-res="food"]');
    const tri = c?.querySelector('[data-danger-underline]');
    const ul = c?.querySelector('[data-danger-underline]');
    const r = (el) => el ? el.getBoundingClientRect() : null;
    return { chip: r(c), tri: r(tri), ul: r(ul) };
  });
  console.log('compose rects:', JSON.stringify(info, null, 1));
  if (perr.length) errors.push(`compose: ${perr.join(' | ')}`);
  await page.close();
}

// /game — slim compact bar inside GameTopChrome
{
  const page = await browser.newPage({ viewport: { width: 1672, height: 941 }, deviceScaleFactor: 2 });
  const perr = [];
  page.on('pageerror', (e) => perr.push(String(e)));
  await page.goto(`${BASE}/game`, { waitUntil: 'networkidle', timeout: 60000 });
  try {
    await page.waitForSelector('[data-hr-res="food"]', { timeout: 30000 });
    await forceDanger(page);
    await page.waitForSelector('[data-danger-underline]', { timeout: 8000 });
    await page.waitForTimeout(400);
    const chip = await page.$('[data-hr-res="food"]');
    if (chip) await chip.screenshot({ path: `${OUT}/game-food-chip.png` });
    const bar = await page.$('[data-hudslot="resources"], [data-testid="chrome-resources"]');
    if (bar) await bar.screenshot({ path: `${OUT}/game-resources.png` });
    const info = await page.evaluate(() => {
      const c = document.querySelector('[data-hr-res="food"]');
      const tri = c?.querySelector('[data-danger-underline]');
      const ul = c?.querySelector('[data-danger-underline]');
      const r = (el) => el ? el.getBoundingClientRect() : null;
      return { chip: r(c), tri: r(tri), ul: r(ul) };
    });
    console.log('game rects:', JSON.stringify(info, null, 1));
  } catch (e) {
    errors.push(`game: ${String(e).split('\n')[0]}`);
  }
  if (perr.length) errors.push(`game page errors: ${perr.join(' | ')}`);
  await page.close();
}

await browser.close();
if (errors.length) { console.log('ERRORS:\n' + errors.join('\n')); process.exitCode = 1; }
else console.log('OK');

import { launchProbeBrowser } from './lib/probe-launch.mjs';
import fs from 'node:fs';
const OUT = 'test-results/plan137-stash-gate';
fs.mkdirSync(OUT, { recursive: true });
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-stash-filter-gemini-witness',  headless: true, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
p.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 200)));
await p.goto('http://localhost:5173/game?poiDemo=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForTimeout(3000);
for (let i = 0; i < 40; i++) {
  if (await p.evaluate(() => !!document.querySelector('[data-map-ready]')).catch(() => false)) break;
  await p.waitForTimeout(1000);
}
await p.evaluate(() => { const v = document.querySelector('[data-testid="game-boot-screen"]'); if (v) v.style.display = 'none'; });
await p.evaluate(() => document.querySelector('[data-nav-id="villageStash"]')?.click());
await p.waitForTimeout(1200);
const panel = await p.$('[data-hud-panel="villageStash"]');
if (!panel) throw new Error('stash panel not open');
await p.waitForTimeout(1000);
const pb = await panel.boundingBox();
await p.screenshot({ path: `${OUT}/witness-game-stash-panel-current-hidpi.png`, clip: { x: Math.max(0, pb.x - 8), y: Math.max(0, pb.y - 8), width: pb.width + 16, height: pb.height + 16 } });
let fb = await (await p.$('[data-testid="stash-filters"]')).boundingBox();
await p.screenshot({ path: `${OUT}/witness-stash-filter-glow-zoom.png`, clip: { x: Math.max(0, fb.x - 16), y: Math.max(0, fb.y - 16), width: fb.width + 32, height: fb.height + 32 } });
await p.locator('[data-testid="stash-filter-consumable"]').click({ timeout: 10000 });
await p.waitForTimeout(500);
fb = await (await p.$('[data-testid="stash-filters"]')).boundingBox();
await p.screenshot({ path: `${OUT}/witness-stash-filter-glow-zoom-consumable.png`, clip: { x: Math.max(0, fb.x - 16), y: Math.max(0, fb.y - 16), width: fb.width + 32, height: fb.height + 32 } });
const report = await p.evaluate(() => {
  const q = (s) => document.querySelector(s);
  const rect = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
  const style = (el) => el ? { bg: getComputedStyle(el).backgroundImage, filter: getComputedStyle(el).filter, boxShadow: getComputedStyle(el).boxShadow, w: getComputedStyle(el).width, h: getComputedStyle(el).height } : null;
  const imgs = [...document.querySelectorAll('[data-testid="stash-filters"] img')].map((i) => ({ id: i.dataset.stashFilterIcon, src: i.getAttribute('src'), natural: [i.naturalWidth, i.naturalHeight], complete: i.complete, rect: rect(i) }));
  return {
    all: style(q('[data-testid="stash-filter-all"]')),
    equipment: style(q('[data-testid="stash-filter-equipment"]')),
    consumable: style(q('[data-testid="stash-filter-consumable"]')),
    activeTestId: [...document.querySelectorAll('[data-testid^="stash-filter-"]')].filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.dataset.testid),
    imgs,
    filtersRect: rect(q('[data-testid="stash-filters"]')),
    errors: [...document.querySelectorAll('[data-testid="stash-filters"] img')].filter((i) => !i.complete || !i.naturalWidth).length,
  };
});
fs.writeFileSync(`${OUT}/witness-stash-filter-gemini-report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await b.close();

#!/usr/bin/env node
/**
 * PLAN-143 T-009 diagnostic — CDP CPU profile of the deterministic mock trailer.
 * Measures what occupies the JS main thread during the real sequence and writes
 * the raw V8 profile plus compact aggregates for evidence. Headless/background only.
 */
import { mkdirSync, writeFileSync } from 'fs';
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const url = process.argv[2] ?? 'http://localhost:5173/game?poiDemo=0';
const outDir = process.argv[3] ?? 'test-results/plan143-events-trailer-profile';
mkdirSync(outDir, { recursive: true });

const { browser } = await launchProbeBrowser({
  purpose: 'plan143 trailer CPU profile',
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(() => localStorage.removeItem('invasion_v1'));

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('[data-map-ready]', { timeout: 120000 });
await page.waitForSelector('[data-testid="game-boot-screen"]', { state: 'detached', timeout: 30000 }).catch(() => {});
await page.waitForFunction(() => !!window.__idleVillageTestHooks?.gameAssetsWarm, { timeout: 10000 });
await page.evaluate(() => window.__idleVillageTestHooks?.gameAssetsWarm);
await page.waitForFunction(() => performance.getEntriesByName('world-event-card-warm:end').length > 0, { timeout: 10000 });
await page.waitForFunction(() => document.querySelectorAll('[data-map-quest-poi-target]').length >= 2, { timeout: 15000 });
await page.waitForTimeout(500);

/* Same natural warm path as the witness: open/close the quiet panel once. */
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel][data-open]', { timeout: 5000 });
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel]', { state: 'detached', timeout: 5000 }).catch(() => {});
await page.keyboard.press('d');
await page.waitForSelector('[data-testid="director-panel"] [data-action-id="invasion"]', { timeout: 8000 });

const cdp = await page.context().newCDPSession(page);
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 100 });
await page.evaluate(() => {
  window.__trailerFrameSamples = [];
  window.__trailerMarks = {};
  let last = performance.now();
  const loop = (t) => {
    window.__trailerFrameSamples?.push({ t, delta: t - last });
    last = t;
    if (window.__trailerFrameSamples) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
});
await cdp.send('Profiler.start');
await page.click('[data-testid="director-panel"] [data-action-id="invasion"]');
await page.evaluate(() => { window.__trailerMarks.click = performance.now(); });
await page.waitForFunction(() => {
  const row = document.querySelector('[data-events-panel-row][data-event-id="mock-invasion"]');
  return !!row && getComputedStyle(row).opacity === '1';
}, { timeout: 25000 });
await page.evaluate(() => { window.__trailerMarks.row = performance.now(); });
const { profile } = await cdp.send('Profiler.stop');
const sampled = await page.evaluate(() => {
  const out = { samples: window.__trailerFrameSamples ?? [], marks: window.__trailerMarks ?? {} };
  window.__trailerFrameSamples = null;
  return out;
});
writeFileSync(`${outDir}/cpu-profile.json`, JSON.stringify(profile));
writeFileSync(`${outDir}/frames.json`, JSON.stringify(sampled, null, 2));

const total = profile.samples?.length ?? 1;
const self = new Map();
const byFile = new Map();
for (const n of profile.nodes ?? []) {
  const cf = n.callFrame;
  const file = (cf.url || '(v8/native)').replace(/^.*\/(src|node_modules|\.vite)/, '$1').slice(0, 110);
  const key = `${cf.functionName || '(anon)'} @ ${file}:${cf.lineNumber + 1}`;
  const hits = n.hitCount ?? 0;
  self.set(key, (self.get(key) ?? 0) + hits);
  byFile.set(file, (byFile.get(file) ?? 0) + hits);
}
const printRows = (title, rows) => {
  console.log(`\n${title}`);
  for (const [k, h] of rows) console.log(`${String(h).padStart(5)} (${((h / total) * 100).toFixed(1)}%) ${k}`);
};
printRows('TOP SELF-TIME FUNCTIONS', [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30));
printRows('TOP FILES', [...byFile.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15));
const click = sampled.marks.click ?? 0;
const longs = sampled.samples.filter((s) => s.delta > 50).map((s) => [Math.round((s.t - click) * 10) / 10, Math.round(s.delta * 10) / 10]);
console.log(`\nLONG FRAMES rel-click ${JSON.stringify(longs)}`);
console.log(`PROFILE_OUT ${outDir}`);
await browser.close();

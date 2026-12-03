/**
 * R-418 witness — invasion shroud at fully closed state on /game.
 * Captures the viewport after the 0.9s curtain transition has completed.
 * Usage: node scripts/probes/r418-shroud-closure-witness.mjs [baseUrl]
 */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = 'test-results/r418-shroud-closure';
mkdirSync(OUT, { recursive: true });

const { browser } = await launchProbeBrowser({
  purpose: 'r418-shroud-closure-witness',
  args: ['--use-angle=metal', '--enable-unsafe-swiftshader'],
});
const report = {};

for (const [w, h] of [[1440, 900], [1024, 900], [390, 844]]) {
  const tag = `${w}x${h}`;
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('[console.error] ' + m.text().slice(0, 250)); });
  try {
    await page.goto(`${BASE}/game`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    let booted = false;
    for (let i = 0; i < 100; i++) {
      booted = await page.evaluate(() => document.querySelector('[data-boot-phase]') === null && !!document.querySelector('canvas'));
      if (booted) break;
      await page.waitForTimeout(1000);
    }
    if (!booted) throw new Error('boot never became ready');
    await page.waitForFunction(() => typeof window.__idleVillageTestHooks?.startInvasion === 'function', null, { timeout: 15000 });
    await page.evaluate(() => window.__idleVillageTestHooks.startInvasion());
    await page.waitForTimeout(1700);
    const facts = await page.evaluate(() => {
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const halves = [...document.querySelectorAll('[data-testid^="world-surface-event-shroud-half"]')].map((el) => ({
        id: el.getAttribute('data-testid'), rect: rect(el), closed: el.className.includes('closed'),
      }));
      return {
        halves,
        images: [...document.querySelectorAll('.ws-event-shroud__image')].map((img) => ({
          complete: img.complete, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight,
          transform: getComputedStyle(img).transform, origin: getComputedStyle(img).transformOrigin,
        })),
      };
    });
    await page.screenshot({ path: `${OUT}/closed-${tag}.png`, timeout: 120000 });
    report[tag] = { booted, ...facts, errors };
  } catch (err) {
    report[tag] = { error: String(err).slice(0, 500), errors };
  }
  await page.close();
}

writeFileSync(`${OUT}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();

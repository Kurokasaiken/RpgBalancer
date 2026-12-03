/**
 * R-416 witness — roster in the Stash painting, row plates, minimize off.
 * Headless /game at 1440×900 and 1280×800 (DPR 2), roster + stash co-open.
 * Usage: node scripts/probes/r416-roster-witness.mjs [baseUrl]
 * Evidence: test-results/r416-roster-stash-frame/
 */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = 'test-results/r416-roster-stash-frame';
mkdirSync(OUT, { recursive: true });

const { browser } = await launchProbeBrowser({ purpose: 'r416-roster-witness', args: ['--use-angle=metal', '--enable-unsafe-swiftshader'] });
const report = {};
for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  await page.goto(`${BASE}/game`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  let booted = false;
  for (let i = 0; i < 80; i++) {
    const ok = await page.evaluate(() => document.querySelector('[data-boot-phase]') === null && !!document.querySelector('canvas') && document.querySelectorAll('[data-nav-id]').length > 0);
    if (ok) { booted = true; break; }
    await page.waitForTimeout(1500);
  }
  if (!booted) { report[`${w}x${h}`] = { booted: false, errors }; await page.close(); continue; }
  for (const id of ['roster', 'villageStash']) {
    const open = await page.evaluate((pid) => !!document.querySelector(`[data-stage-panel="${pid}"][data-stage-presentation="expanded"]`), id);
    if (!open) await page.evaluate((pid) => document.querySelector(`[data-nav-id="${pid}"]`)?.click(), id);
    await page.waitForTimeout(900);
  }
  await page.waitForTimeout(1200);

  const facts = await page.evaluate(() => {
    const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; };
    const shell = document.querySelector('[data-testid="roster-stash-panel"]');
    const stash = document.querySelector('[data-hud-panel="villageStash"]');
    const rows = [...document.querySelectorAll('[data-density="compact"]')];
    const badgeInsideRow = [...document.querySelectorAll('[data-hero-level-shield]')].map((b) => {
      const card = b.closest('[data-hero-level-slot]')?.parentElement?.querySelector('[data-density="compact"]');
      const br = b.getBoundingClientRect();
      const cr = card?.getBoundingClientRect();
      return cr ? { top: Math.round(br.top - cr.top), bottomOverflow: Math.round(br.bottom - cr.bottom) } : null;
    });
    return {
      shell: rect(shell),
      shellSrc: shell?.querySelector('img')?.getAttribute('src') ?? null,
      stash: rect(stash),
      minimizeButtons: document.querySelectorAll('[data-stage-minimize]').length,
      rowCount: rows.length,
      firstRow: rect(rows[0]),
      rowsZone: rect(document.querySelector('[data-testid="roster-stash-rows"]')),
      badgeInsideRow,
      statusIcons: [...document.querySelectorAll('[data-roster-status-icon]')].map((e) => e.getAttribute('data-roster-status-icon')),
    };
  });
  await page.screenshot({ path: `${OUT}/game-${w}x${h}.png` });
  const shellEl = await page.$('[data-testid="roster-stash-panel"]');
  if (shellEl) await shellEl.screenshot({ path: `${OUT}/roster-${w}x${h}.png` });
  const stashEl = await page.$('[data-hud-panel="villageStash"]');
  if (stashEl) await stashEl.screenshot({ path: `${OUT}/stash-${w}x${h}.png` });
  report[`${w}x${h}`] = { booted, ...facts, errors };
  await page.close();
}
await browser.close();
writeFileSync(`${OUT}/witness.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));

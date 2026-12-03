#!/usr/bin/env node
/**
 * PLAN-143 T-002/T-003 visual witness — quiet Nice Day hero on `/game`.
 * Captures the real collapsed Events bar after boot, verifies that the quiet
 * empty state uses the registered three-layer hero art, and writes a compact
 * verdict for the visual gate. Headless/background by contract.
 */
import { mkdirSync, writeFileSync } from 'fs';
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const url = process.argv[2] ?? 'http://localhost:5173/game?poiDemo=0';
const outDir = process.argv[3] ?? 'test-results/plan143-quiet-hero';
mkdirSync(outDir, { recursive: true });

const failures = [];
const ok = (name, cond, detail = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures.push(name);
};

const { browser } = await launchProbeBrowser({
  purpose: 'plan143 quiet hero visual witness',
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') pageErrors.push(msg.text());
});
await page.addInitScript(() => localStorage.removeItem('invasion_v1'));

await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('[data-map-ready]', { timeout: 120000 });
await page.waitForSelector('[data-testid="game-boot-screen"]', { state: 'detached', timeout: 30000 }).catch(() => {});
await page.waitForTimeout(700);

await page.screenshot({ path: `${outDir}/quiet-full.png` });
const state = await page.evaluate(() => {
  const bar = document.querySelector('[data-hudreal-events-bar]');
  const layers = [...document.querySelectorAll('[data-events-hero-layer]')].map((img) => ({
    layer: img.getAttribute('data-events-hero-layer'),
    src: img.getAttribute('src'),
    transform: getComputedStyle(img).transform,
    rect: img.getBoundingClientRect().toJSON(),
    complete: img.complete,
    naturalWidth: img.naturalWidth,
    naturalHeight: img.naturalHeight,
  }));
  const title = document.querySelector('[data-events-bar-title]');
  return {
    eventId: bar?.getAttribute('data-event-id') ?? null,
    hero: bar?.getAttribute('data-events-hero') ?? null,
    emptyHero: bar?.getAttribute('data-events-empty-hero') ?? null,
    emptyBattle: bar?.hasAttribute('data-events-empty-battle') ?? false,
    castleRow: !!document.querySelector('[data-event-id="castle-siege"]'),
    barRect: bar?.getBoundingClientRect().toJSON() ?? null,
    titleText: title?.textContent ?? '',
    layers,
  };
});
ok('quiet-empty-hero-registered', state.eventId === 'none' && state.emptyHero === 'nice-day' && !state.castleRow, JSON.stringify({ eventId: state.eventId, emptyHero: state.emptyHero, castleRow: state.castleRow }));
ok('quiet-three-layers-loaded', state.layers.map((l) => l.layer).join(',') === 'body,velo,painting' && state.layers.every((l) => l.complete && l.naturalWidth > 1000), JSON.stringify(state.layers.map((l) => [l.layer, l.naturalWidth, l.naturalHeight])));
ok('quiet-copy-live', /Nothing on the horizon|Nessun evento/.test(state.titleText), state.titleText);

if (state.barRect) {
  const clip = {
    x: Math.max(0, state.barRect.x - 40),
    y: Math.max(0, state.barRect.y - 80),
    width: Math.min(1440 - Math.max(0, state.barRect.x - 40), state.barRect.width + 190),
    height: Math.min(900, state.barRect.height + 160),
  };
  await page.screenshot({ path: `${outDir}/quiet-bar-closeup.png`, clip });
  console.log('SHOT quiet-bar-closeup');
}

const verdict = { ok: failures.length === 0, failures, state, pageErrors };
writeFileSync(`${outDir}/verdict.json`, JSON.stringify(verdict, null, 1));
ok('zero-page-errors', pageErrors.length === 0, JSON.stringify(pageErrors.slice(0, 3)));
await browser.close();
if (failures.length) process.exit(1);

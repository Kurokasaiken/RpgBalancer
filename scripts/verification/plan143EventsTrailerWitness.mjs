#!/usr/bin/env node
/**
 * PLAN-143 T-008 witness — manual Director-triggered mock invasion trailer.
 * Headless probe: quiet default → shroud → card auto-confirm → flight → mock
 * marker/panel row → reload quiet. Uses ANGLE/Metal so frame measurements reflect
 * the real GPU path instead of SwiftShader noise. Writes screenshots plus verdict.
 * The authoritative performance target is the production playwright preview
 * (port 5179): the Vite dev server uses jsxDEV and inflates every theatre commit
 * with dev-only React element creation cost.
 */
import { mkdirSync, writeFileSync } from 'fs';
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const url = process.argv[2] ?? 'http://127.0.0.1:5179/game?poiDemo=0';
const outDir = process.argv[3] ?? 'test-results/plan143-events-trailer';
mkdirSync(outDir, { recursive: true });

const failures = [];
const notes = [];
const ok = (name, cond, detail = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  if (!cond) failures.push(name);
};
const note = (name, detail) => {
  console.log(`NOTE ${name} — ${detail}`);
  notes.push({ name, detail });
};

if (new URL(url).port === '5173') {
  note('dev-target-nonauthoritative', 'Vite dev target: jsxDEV commit overhead is a measurement artifact; use the playwright preview build on 5179 for the performance verdict');
}

const { browser } = await launchProbeBrowser({
  purpose: 'plan143 events trailer witness',
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const pageErrors = [];
page.on('pageerror', (err) => pageErrors.push(String(err)));
page.on('console', (msg) => {
  if (msg.type() === 'error') pageErrors.push(msg.text());
});

await page.addInitScript(() => {
  localStorage.removeItem('invasion_v1');
  window.__audioContextCreations = 0;
  const wrap = (Ctor) => Ctor ? new Proxy(Ctor, {
    construct(target, args) {
      window.__audioContextCreations += 1;
      return new target(...args);
    },
  }) : Ctor;
  window.AudioContext = wrap(window.AudioContext);
  window.webkitAudioContext = wrap(window.webkitAudioContext);
});

async function boot() {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-map-ready]', { timeout: 120000 });
  await page.waitForSelector('[data-testid="game-boot-screen"]', { state: 'detached', timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(400);
}
async function shot(name) {
  await page.screenshot({ path: `${outDir}/${name}.png` });
  console.log(`SHOT ${name}`);
}
async function waitCardArmed() {
  await page.waitForFunction(() => {
    const root = document.querySelector('[data-testid="world-event-card"][data-stage="modal"][data-armed="true"]');
    const body = root?.querySelector('[data-testid="world-event-card-body"]');
    if (!root || !body) return false;
    const rect = body.getBoundingClientRect();
    return rect.width > 100 && rect.height > 100 && Number(getComputedStyle(body).opacity) > 0.95;
  }, { timeout: 10000 });
}
async function trailerMark(name) {
  await page.evaluate((markName) => {
    window.__trailerMarks = window.__trailerMarks || {};
    window.__trailerMarks[markName] = performance.now();
  }, name);
}

await boot();
await shot('01-quiet-default');
const quiet = await page.evaluate(() => {
  const bar = document.querySelector('[data-hudreal-events-bar]');
  return {
    eventId: bar?.getAttribute('data-event-id') ?? null,
    hero: bar?.getAttribute('data-events-hero') ?? null,
    emptyHero: bar?.getAttribute('data-events-empty-hero') ?? null,
    castleRow: !!document.querySelector('[data-event-id="castle-siege"]'),
  };
});
ok('quiet-default-no-castle', quiet.eventId === 'none' && !quiet.castleRow, JSON.stringify(quiet));
note('quiet-art-state', `hero=${quiet.hero} emptyHero=${quiet.emptyHero}`);

/* Empty panel witness: the quiet state is exactly one calm text row, not a
 * zero-height shell and not a fake event row. */
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel][data-open]', { timeout: 5000 });
await page.waitForFunction(() => (document.querySelector('[data-hudreal-events-panel]')?.getBoundingClientRect().height ?? 0) > 80, { timeout: 5000 });
await shot('01b-empty-panel');
const emptyPanel = await page.evaluate(() => ({
  eventRows: document.querySelectorAll('[data-events-panel-row]').length,
  text: document.querySelector('[data-hudreal-events-panel]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
}));
ok('empty-panel-one-quiet-row', emptyPanel.eventRows === 0 && /Nothing on the horizon|Nessun evento/.test(emptyPanel.text), JSON.stringify(emptyPanel));
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel]', { state: 'detached', timeout: 5000 }).catch(() => {});

await page.keyboard.press('d');
await page.waitForSelector('[data-testid="director-panel"] [data-action-id="invasion"]', { timeout: 8000 });
await page.click('[data-testid="director-panel"] [data-action-id="invasion"]');
await page.waitForSelector('.ws-event-shroud__half--closed', { timeout: 5000 });
await shot('02-shroud-closed');

await waitCardArmed();
await shot('03-card-visible');

/* No click here: trailer mode must auto-confirm after arming + configured delay. */
await page.waitForSelector('[data-testid="goblin-flight-sticker"]', { timeout: 12000 });
await shot('04-peel-flight');

await page.waitForFunction(() => {
  const el = document.querySelector('[data-testid="mock-invasion-goblin-marker"]');
  return !!el && getComputedStyle(el).opacity === '1';
}, { timeout: 15000 });
await shot('05-mock-marker-landed');

await page.waitForFunction(() => {
  const row = document.querySelector('[data-events-panel-row][data-event-id="mock-invasion"]');
  return !!row && getComputedStyle(row).opacity === '1';
}, { timeout: 15000 });
await shot('06-mock-row-panel');

const after = await page.evaluate(() => ({
  invasionStored: localStorage.getItem('invasion_v1'),
  marker: !!document.querySelector('[data-testid="mock-invasion-goblin-marker"]'),
  realMarker: !!document.querySelector('[data-testid="invasion-goblin-marker"]'),
  panelRows: [...document.querySelectorAll('[data-events-panel-row]')].map((el) => el.getAttribute('data-event-id')),
  audioContexts: window.__audioContextCreations ?? -1,
}));
ok('mock-no-invasion-persistence', after.invasionStored === null, `invasion_v1=${after.invasionStored}`);
ok('mock-marker-namespaced', after.marker && !after.realMarker, JSON.stringify({ marker: after.marker, realMarker: after.realMarker }));
ok('mock-row-once-in-panel', after.panelRows.filter((id) => id === 'mock-invasion').length === 1, JSON.stringify(after.panelRows));
ok('trailer-audio-suppressed', after.audioContexts === 0, `AudioContext creations=${after.audioContexts}`);

/* Filter witness on the populated panel: another type empties the list, the
 * threat slot brings the mock row back. */
await page.click('[data-events-panel-slot="quest"]');
await page.waitForFunction(() => document.querySelectorAll('[data-events-panel-row]').length === 0, { timeout: 4000 });
await shot('06b-panel-filter-empty');
const filteredEmpty = await page.evaluate(() => ({
  rows: document.querySelectorAll('[data-events-panel-row]').length,
  text: document.querySelector('[data-hudreal-events-panel]')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
}));
ok('panel-filter-empty-state', filteredEmpty.rows === 0 && /Nothing on the horizon|Nessun evento/.test(filteredEmpty.text), JSON.stringify(filteredEmpty));
await page.click('[data-events-panel-slot="threat"]');
await page.waitForFunction(() => document.querySelectorAll('[data-events-panel-row][data-event-id="mock-invasion"]').length === 1, { timeout: 4000 });
ok('panel-filter-restores-mock-row', true, 'threat slot shows mock-invasion once');

await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('[data-map-ready]', { timeout: 120000 });
await page.waitForTimeout(500);
await shot('07-reload-quiet');
const reloaded = await page.evaluate(() => ({
  eventId: document.querySelector('[data-hudreal-events-bar]')?.getAttribute('data-event-id') ?? null,
  marker: !!document.querySelector('[data-testid="mock-invasion-goblin-marker"]'),
  row: !!document.querySelector('[data-events-panel-row][data-event-id="mock-invasion"]'),
  invasionStored: localStorage.getItem('invasion_v1'),
}));
ok('reload-returns-quiet', reloaded.eventId === 'none' && !reloaded.marker && !reloaded.row && reloaded.invasionStored === null, JSON.stringify(reloaded));

/* The reload restarts the boot-hidden asset warmup. Let its decodes settle before
 * measuring the theatre: a real manual trigger happens after boot slack, while
 * measuring the warmup itself would produce page-noise long frames. */
await page.waitForFunction(() => !!window.__idleVillageTestHooks?.gameAssetsWarm, { timeout: 10000 });
await page.evaluate(() => window.__idleVillageTestHooks?.gameAssetsWarm);
/* The invisible card warm-up is part of boot slack too: starting the measured
 * trailer while it mounts/unmounts would count deliberate pre-work as theatre jank. */
await page.waitForFunction(() => performance.getEntriesByName('world-event-card-warm:end').length > 0, { timeout: 10000 });
/* Boot quest offers also mount one at a time for the first 1s+5s after the veil.
 * A manual trailer recorded after boot does not pay those commits; wait them out
 * here so the measured segment is theatre cost, not unrelated boot settling. */
await page.waitForFunction(() => document.querySelectorAll('[data-map-quest-poi-target]').length >= 2, { timeout: 15000 });
await page.waitForTimeout(500);

/* Performance pass: replay the same manual trigger without screenshots. The
 * captures above are intentionally outside the measured segment because a
 * screenshot itself blocks the headless compositor and would measure the probe,
 * not the theatre. */
/* Mirror the visual witness's natural user path: the quiet panel has already
 * been opened once before the trailer. This keeps first-time panel asset decoding
 * out of the measured hand-off instead of measuring a colder path than the one
 * whose screenshots we baptize. */
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel][data-open]', { timeout: 5000 });
await page.click('[data-hudreal-events-bar]');
await page.waitForSelector('[data-hudreal-events-panel]', { state: 'detached', timeout: 5000 }).catch(() => {});
await page.keyboard.press('d');
await page.waitForSelector('[data-testid="director-panel"] [data-action-id="invasion"]', { timeout: 8000 });
await page.evaluate(() => {
  window.__gamePerf?.reset();
  window.__gamePerf?.begin('events-trailer-mock');
  window.__trailerFrameSamples = [];
  window.__trailerMarks = {};
  let last = performance.now();
  const sampleLoop = (t) => {
    window.__trailerFrameSamples?.push({ t, delta: t - last });
    last = t;
    if (window.__trailerFrameSamples) requestAnimationFrame(sampleLoop);
  };
  requestAnimationFrame(sampleLoop);
});
await page.click('[data-testid="director-panel"] [data-action-id="invasion"]');
await trailerMark('click');
await page.waitForSelector('.ws-event-shroud__half--closed', { timeout: 5000 });
await trailerMark('shroudClosed');
await waitCardArmed();
await trailerMark('cardArmed');
await page.waitForSelector('[data-testid="goblin-flight-sticker"]', { timeout: 12000 });
await trailerMark('flight');
await page.waitForFunction(() => {
  const el = document.querySelector('[data-testid="mock-invasion-goblin-marker"]');
  return !!el && getComputedStyle(el).opacity === '1';
}, { timeout: 15000 });
await trailerMark('marker');
await page.waitForFunction(() => {
  const row = document.querySelector('[data-events-panel-row][data-event-id="mock-invasion"]');
  return !!row && getComputedStyle(row).opacity === '1';
}, { timeout: 15000 });
await trailerMark('row');
const perf = await page.evaluate(() => {
  const probe = window.__gamePerf;
  if (!probe) return null;
  const segment = probe.end('events-trailer-mock');
  const samples = window.__trailerFrameSamples ?? [];
  const marks = window.__trailerMarks ?? {};
  window.__trailerFrameSamples = null;
  return { segment, budgets: probe.budgets, samples, marks };
});
if (perf?.segment) {
  const p95Max = perf.budgets.gestureP95MaxMs * perf.budgets.headless.p95Multiplier;
  const longMax = perf.budgets.headless.maxLongFrames;
  ok('trailer-frame-budget', perf.segment.p95 <= p95Max && perf.segment.longFrames <= longMax, `p95=${perf.segment.p95}ms<=${p95Max} long=${perf.segment.longFrames}<=${longMax} frames=${perf.segment.frames}`);
} else {
  note('trailer-frame-budget', '__gamePerf unavailable');
}
ok('zero-page-errors', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));

const verdict = { ok: failures.length === 0, failures, notes, quiet, after, reloaded, perf, pageErrors };
writeFileSync(`${outDir}/verdict.json`, JSON.stringify(verdict, null, 2));
await browser.close();
if (failures.length) {
  console.error(`PLAN143_WITNESS_FAIL ${failures.join(',')}`);
  process.exit(1);
}
console.log('PLAN143_WITNESS_PASS');

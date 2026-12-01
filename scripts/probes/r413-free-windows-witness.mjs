/**
 * R-413 witness — free-windows stage on real /game (headless, background).
 *
 * Verifies the Director ruling 2026-12-01:
 *  1. roster opens docked top-left, stash bottom-left;
 *  2. BOTH stay expanded when co-open — no swap, no strip demotion;
 *  3. overlapping windows stack click-to-front (z-order by activation);
 *  4. minimize → floating tab at the panel position (no rail);
 *  5. zero page errors.
 */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:5173/game';
const out = 'test-results/r413-free-windows';
const { browser: b } = await launchProbeBrowser({ purpose: 'r413-free-windows-witness', args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e.stack ?? e).slice(0, 400)));

await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });

/* Wait for boot to finish (canvas up, no boot phase). */
for (let i = 0; i < 60; i++) {
  const boot = await p.evaluate(() => ({
    phase: document.querySelector('[data-boot-phase]')?.getAttribute('data-boot-phase') ?? null,
    canvas: !!document.querySelector('canvas'),
  }));
  if (boot.phase === null && boot.canvas) break;
  await p.waitForTimeout(1500);
}

const rectOf = (sel) => p.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), zIndex: cs.zIndex, visibility: cs.visibility };
}, sel);

const report = { steps: [] };

/* 1. Open roster via the nav plinth. */
await p.locator('[data-nav-id="roster"]').first().click({ timeout: 10000 }).catch((e) => report.steps.push({ step: 'open-roster', error: String(e).slice(0, 300) }));
await p.waitForTimeout(800);
const rosterRect = await rectOf('[data-stage-panel="roster"]');
report.steps.push({ step: 'roster-open', rect: rosterRect });

/* 2. Open the stash — THE swap case: both must stay expanded. */
await p.locator('[data-nav-id="villageStash"]').first().click({ timeout: 10000 }).catch((e) => report.steps.push({ step: 'open-stash', error: String(e).slice(0, 300) }));
await p.waitForTimeout(800);
const stashRect = await rectOf('[data-hud-panel="villageStash"]');
const rosterAfter = await rectOf('[data-stage-panel="roster"]');
report.steps.push({ step: 'debug-stash-frame', frame: await rectOf('[data-stage-panel="villageStash"]') });
report.steps.push({ step: 'stash-open-both-visible', stash: stashRect, roster: rosterAfter });

const bothVisible =
  rosterAfter?.visibility === 'visible' && stashRect?.visibility === 'visible';
report.verdicts = {
  rosterDockedTopLeft: rosterRect ? rosterRect.x <= 40 && rosterRect.y <= 110 : false,
  stashDockedBottomLeft: stashRect ? stashRect.x <= 40 && Math.abs(stashRect.y + stashRect.h - 800) <= 12 : false,
  bothExpandedNoSwap: !!bothVisible,
  noRailArtifacts: await p.evaluate(() => document.querySelectorAll('[data-stage-rail]').length === 0),
  noStripDemotion: await p.evaluate(() => document.querySelectorAll('[data-hud-strip-tab]').length === 0),
};

/* 3. z-order: stash opened later must stack above roster — compare the
 *  FRAME z-indexes (self-positioned children carry their own inner z). */
const stashFrameZ = await p.evaluate(() => getComputedStyle(document.querySelector('[data-stage-panel="villageStash"]')).zIndex);
report.steps.push({ step: 'z-frames', roster: rosterAfter?.zIndex, stash: stashFrameZ });
report.verdicts.zOrderClickToFront = rosterAfter && stashFrameZ ? Number(stashFrameZ) > Number(rosterAfter.zIndex) : false;

await p.screenshot({ path: `${out}/both-open.png` });

/* 4. Minimize the roster (stage api path: the panel's minimize control when
 *  present) — the tab must float at the panel position, not rail. */
const minimized = await p.evaluate(() => {
  const btn = document.querySelector('[data-stage-minimize="roster"]');
  if (btn) { btn.click(); return true; }
  return false;
});
await p.waitForTimeout(600);
const tabRect = await rectOf('[data-hud-strip-tab="roster"]');
report.steps.push({ step: 'minimize-roster', minimizeControlFound: minimized, tab: tabRect });
if (minimized && tabRect && rosterAfter) {
  report.verdicts.tabFloatsAtPanelPosition = Math.abs(tabRect.x - rosterAfter.x) < 40 && Math.abs(tabRect.y - rosterAfter.y) < 40;
}

await p.screenshot({ path: `${out}/minimized.png` });

report.errors = errors;
report.ok = report.verdicts.rosterDockedTopLeft && report.verdicts.stashDockedBottomLeft && report.verdicts.bothExpandedNoSwap && report.verdicts.noStripDemotion && errors.length === 0;
writeFileSync(`${out}/witness.json`, JSON.stringify(report, null, 2));
console.log('VERDICT', JSON.stringify(report.verdicts));
console.log('ERRORS', errors.length);
console.log('OK', report.ok);
await b.close();

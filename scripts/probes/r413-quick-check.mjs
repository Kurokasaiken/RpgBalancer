/**
 * R-413 witness (self-contained) — free-windows stage on real /game, headless.
 * Verifies Director ruling 2026-12-01:
 *  1. roster docks top-left, stash bottom-left;
 *  2. BOTH stay expanded when co-open — no swap, no strip demotion;
 *  3. click-to-front z-order;
 *  4. minimize → panel hidden (not unmounted) + floating tab AT the panel's
 *     own position (no rail);
 *  5. zero page errors.
 */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const { browser: b } = await launchProbeBrowser({ purpose: 'r413-quick-check', args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
p.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
await p.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded', timeout: 45000 });
let booted = false;
for (let i = 0; i < 80; i++) {
  const boot = await p.evaluate(() => ({
    phase: document.querySelector('[data-boot-phase]')?.getAttribute('data-boot-phase') ?? null,
    canvas: !!document.querySelector('canvas'),
    nav: document.querySelectorAll('[data-nav-id]').length,
  }));
  if (boot.phase === null && boot.canvas && boot.nav > 0) { booted = true; break; }
  await p.waitForTimeout(1500);
}
if (!booted) { console.log('BOOT FAIL'); await b.close(); process.exit(1); }

// open roster + stash (DOM click — nav hit-testing is chrome-level, not stage behavior)
await p.evaluate(() => document.querySelector('[data-nav-id="roster"]')?.click());
await p.waitForTimeout(800);
await p.evaluate(() => document.querySelector('[data-nav-id="villageStash"]')?.click());
await p.waitForTimeout(900);

const snap = await p.evaluate(() => {
  const rectOf = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  };
  const zOf = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    let node = el;
    while (node && node !== document.body) {
      const z = getComputedStyle(node).zIndex;
      if (z !== 'auto') return Number(z);
      node = node.parentElement;
    }
    return 0;
  };
  const vis = (sel) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el).visibility : 'absent';
  };
  return {
    rosterFrame: rectOf('[data-stage-panel="roster"]'),
    stashPanel: rectOf('[data-hud-panel="villageStash"]'),
    rosterZ: zOf('[data-stage-panel="roster"]'),
    stashZ: zOf('[data-hud-panel="villageStash"]'),
    rosterVis: vis('[data-stage-panel="roster"]'),
    stashVis: vis('[data-hud-panel="villageStash"]'),
  };
});

const v = {};
v.rosterDockedTopLeft = !!snap.rosterFrame && snap.rosterFrame.x <= 40 && snap.rosterFrame.y <= 110;
v.stashDockedBottomLeft = !!snap.stashPanel && snap.stashPanel.x <= 40 && (snap.stashPanel.y + snap.stashPanel.h) >= 780;
v.bothExpandedNoSwap = snap.rosterVis === 'visible' && snap.stashVis === 'visible';

// z-order click-to-front: press roster body, expect roster z to rise above stash
if (snap.rosterFrame) {
  await p.mouse.click(snap.rosterFrame.x + 160, snap.rosterFrame.y + 120);
  await p.waitForTimeout(500);
}
const zAfter = await p.evaluate(() => {
  const zOf = (sel) => {
    const el = document.querySelector(sel);
    if (!el) return null;
    let node = el;
    while (node && node !== document.body) {
      const z = getComputedStyle(node).zIndex;
      if (z !== 'auto') return Number(z);
      node = node.parentElement;
    }
    return 0;
  };
  return { roster: zOf('[data-stage-panel="roster"]'), stash: zOf('[data-hud-panel="villageStash"]') };
});
v.zOrderClickToFront = zAfter.roster != null && zAfter.stash != null && zAfter.roster > zAfter.stash;

// minimize roster via real mouse click on the minimize button
const btnRect = await p.evaluate(() => {
  const el = document.querySelector('[data-stage-minimize="roster"]');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
if (btnRect) {
  await p.mouse.click(btnRect.x, btnRect.y);
  await p.waitForTimeout(700);
}
const after = await p.evaluate(() => {
  const frame = document.querySelector('[data-stage-panel="roster"]');
  const tab = document.querySelector('[data-hud-strip-tab="roster"]');
  const tabRect = tab ? tab.getBoundingClientRect() : null;
  const stashEl = document.querySelector('[data-hud-panel="villageStash"]');
  return {
    rosterPresentation: frame?.getAttribute('data-stage-presentation') ?? 'absent',
    rosterHidden: frame ? getComputedStyle(frame).visibility === 'hidden' : false,
    tabExists: !!tab,
    tabRect: tabRect ? { x: Math.round(tabRect.x), y: Math.round(tabRect.y) } : null,
    stashVisible: stashEl ? getComputedStyle(stashEl).visibility !== 'hidden' : false,
  };
});
v.minimizeHidesPanel = after.rosterHidden && after.rosterPresentation === 'strip';
v.minimizeProducesFloatingTab = after.tabExists;
/* Floating tab must sit at the panel's OWN position (roster docked at
 * 24,92 — a rail tab would be pinned at a zone edge x≈0 full-height strip). */
v.tabAtPanelPositionNoRail = !!after.tabRect && after.tabRect.x <= 60 && after.tabRect.y <= 130;
v.stashUnaffectedByRosterMinimize = after.stashVisible;
v.zeroPageErrors = errors.length === 0;

mkdirSync('test-results/r413-free-windows', { recursive: true });
await p.screenshot({ path: 'test-results/r413-free-windows/witness.png' });
writeFileSync('test-results/r413-free-windows/verdicts.json', JSON.stringify({ v, snap, zAfter, after, firstError: errors[0] ?? null }, null, 2));
console.log(JSON.stringify({ v, snap, zAfter, after, firstError: errors[0] ?? null }, null, 1));
await b.close();

/**
 * R-417 / PLAN-142 witness — roster clarity, stash rich anchored card with Use,
 * painted roster nav pictogram. Headless /game at 1440×900 and 1280×800.
 * Usage: node scripts/probes/r417-hud-witness.mjs [baseUrl]
 * Evidence: test-results/r417-hud-roster-stash/
 */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5173';
const OUT = 'test-results/r417-hud-roster-stash';
mkdirSync(OUT, { recursive: true });

const rectOf = (el) => {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
};

const { browser } = await launchProbeBrowser({
  purpose: 'r417-hud-roster-stash-witness',
  args: ['--use-angle=metal', '--enable-unsafe-swiftshader'],
});
const report = {};

for (const [w, h] of [[1440, 900], [1280, 800]]) {
  const tag = `${w}x${h}`;
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 300)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('[console.error] ' + m.text().slice(0, 250)); });
  try {
    await page.goto(`${BASE}/game`, { waitUntil: 'domcontentloaded', timeout: 60000 });
    let booted = false;
    for (let i = 0; i < 100; i++) {
      booted = await page.evaluate(() => document.querySelector('[data-boot-phase]') === null && !!document.querySelector('canvas') && document.querySelectorAll('[data-nav-id]').length > 0);
      if (booted) break;
      await page.waitForTimeout(1000);
    }
    if (!booted) throw new Error('boot never became ready');

    // Wait for one expedition hook, open its planner through the same test seam
    // the e2e suite uses, then open roster+stash. With exactly one planner open,
    // /game auto-binds the stash ledger to that planner.
    await page.waitForFunction(() => Boolean(window.__idleVillageTestHooks?.expedition && Object.keys(window.__idleVillageTestHooks.expedition).length > 0), null, { timeout: 30000 });
    const poiId = await page.evaluate(() => Object.keys(window.__idleVillageTestHooks.expedition)[0]);
    await page.evaluate((pid) => window.__idleVillageTestHooks.expedition[pid].openDetail(), poiId);
    await page.waitForSelector('[data-stage-panel="questDetail"][data-stage-presentation="expanded"], [data-testid="quest-expedition-detail"]', { state: 'attached', timeout: 15000 });

    for (const id of ['roster', 'villageStash']) {
      const open = await page.evaluate((pid) => !!document.querySelector(`[data-stage-panel="${pid}"][data-stage-presentation="expanded"], [data-hud-panel="${pid}"]`), id);
      if (!open) await page.evaluate((pid) => document.querySelector(`[data-nav-id="${pid}"]`)?.click(), id);
      await page.waitForTimeout(800);
    }
    await page.waitForSelector('[data-testid="stash-shelf"][data-stash-mode="interactive"]', { timeout: 15000 });
    await page.waitForTimeout(900);

    const cleanStashEl = await page.$('[data-hud-panel="villageStash"]');
    if (cleanStashEl) await cleanStashEl.screenshot({ path: `${OUT}/stash-grid-${tag}.png`, timeout: 120000 });

    // Hover the first real shelf item: the rich card is portaled and shows Use
    // because the quest planner is bound.
    const firstItem = await page.evaluate(() => {
      const el = document.querySelector('[data-testid^="stash-item-"]');
      return el?.getAttribute('data-testid') ?? null;
    });
    if (!firstItem) throw new Error('no stash item visible');
    await page.hover(`[data-testid="${firstItem}"]`);
    await page.waitForSelector('[data-testid="stash-item-card"]', { timeout: 8000 });
    await page.waitForTimeout(450);

    const facts = await page.evaluate(() => {
      const rr = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      };
      const card = document.querySelector('[data-testid="stash-item-card"]');
      const useButton = card?.querySelector('[data-testid="stash-item-use"]') ?? null;
      const navRoster = document.querySelector('[data-nav-id="roster"]');
      const navImg = navRoster?.querySelector('img');
      const firstRow = document.querySelector('[data-worker-id][data-density="compact"]');
      return {
        navRoster: rr(navRoster),
        navRosterImg: navImg?.getAttribute('src') ?? null,
        navRosterEngravedCompany: !!navRoster?.querySelector('[data-engraved="nav-company"]'),
        rosterShell: rr(document.querySelector('[data-testid="roster-stash-panel"]')),
        firstRow: rr(firstRow),
        staminaBolt: !!document.querySelector('[data-stat-icon="stamina"][data-engraved="ico-bolt"]'),
        staminaTextLabel: !!document.querySelector('[data-stat-label="stamina"]'),
        levelShield: (() => {
          const shield = document.querySelector('[data-hero-level-shield]');
          return shield ? { text: shield.textContent ?? '', numericOnly: /^\d+$/.test((shield.textContent ?? '').trim()) } : null;
        })(),
        cardLateral: (() => {
          if (!card) return null;
          const panel = document.querySelector('[data-hud-panel="villageStash"]');
          if (!panel) return null;
          const cr = card.getBoundingClientRect();
          const pr = panel.getBoundingClientRect();
          const overlaps = cr.left < pr.right && cr.right > pr.left && cr.top < pr.bottom && cr.bottom > pr.top;
          return { overlapsPanel: overlaps, cardLeft: Math.round(cr.left), panelRight: Math.round(pr.right) };
        })(),
        statusIcons: [...document.querySelectorAll('[data-roster-status-icon]')].map((e) => e.getAttribute('data-roster-status-icon')),
        stashMode: document.querySelector('[data-testid="stash-shelf"]')?.getAttribute('data-stash-mode') ?? null,
        card: rr(card),
        cardText: card?.textContent?.slice(0, 500) ?? '',
        cardHasUse: !!useButton && !useButton.disabled,
        qtyBadges: document.querySelectorAll('[data-qty-badge]').length,
      };
    });

    report[tag] = { booted, poiId, firstItem, ...facts, errors };
    const cardEl = await page.$('[data-testid="stash-item-card"]');
    if (cardEl) await cardEl.screenshot({ path: `${OUT}/stash-card-${tag}.png`, timeout: 120000 });
    const rosterEl = await page.$('[data-testid="roster-stash-panel"]');
    if (rosterEl) await rosterEl.screenshot({ path: `${OUT}/roster-${tag}.png`, timeout: 120000 });
    const stashEl = await page.$('[data-hud-panel="villageStash"]');
    if (stashEl) await stashEl.screenshot({ path: `${OUT}/stash-${tag}.png`, timeout: 120000 });
    const navEl = await page.$('[data-nav-id="roster"]');
    if (navEl) await navEl.screenshot({ path: `${OUT}/nav-roster-${tag}.png`, timeout: 120000 });
    await page.screenshot({ path: `${OUT}/game-${tag}.png`, timeout: 120000 });

    // Runtime proof: Use performs the same assignment authority as the cell click.
    const useButton = page.locator('[data-testid="stash-item-use"]');
    const beforeSlots = await page.locator('[data-testid^="loadout-item-"]').count();
    if (await useButton.count()) {
      await useButton.click();
      await page.waitForTimeout(700);
    }
    const afterSlots = await page.locator('[data-testid^="loadout-item-"]').count();

    report[tag] = { ...report[tag], beforeSlots, afterSlots, useAssigned: afterSlots > beforeSlots, errors };
  } catch (err) {
    report[tag] = { ...(report[tag] ?? {}), fatal: String(err).slice(0, 500), errors };
    try { await page.screenshot({ path: `${OUT}/fatal-${tag}.png`, timeout: 30000 }); } catch {}
  }
  await page.close();
}

await browser.close();
writeFileSync(`${OUT}/witness.json`, JSON.stringify(report, null, 2));
writeFileSync(`${OUT}/measurements.json`, JSON.stringify(report, null, 2));
for (const tag of ['1440x900', '1280x800']) {
  try {
    const { copyFileSync } = await import('node:fs');
    copyFileSync(`${OUT}/nav-roster-${tag}.png`, `${OUT}/nav-${tag}.png`);
  } catch {}
}
console.log(JSON.stringify(report, null, 2));
const bad = Object.values(report).some((r) => r.fatal || r.errors?.length || !r.cardHasUse || !r.useAssigned || r.navRosterImg !== '/assets/ui/nav/nav-roster-painted-128.webp' || r.navRosterEngravedCompany || !r.staminaBolt || r.staminaTextLabel || !r.levelShield?.numericOnly || r.cardLateral?.overlapsPanel !== false || r.stashMode !== 'interactive');
process.exit(bad ? 1 : 0);

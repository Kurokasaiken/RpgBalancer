/**
 * R-412 witness — roster inside the painted Stash-frame shell on real /game.
 *
 * Headless/background probe. Captures the roster + stash stack at 1440×900
 * and 1280×800, measures the asset-derived rows zone against the live rows,
 * and fails on page errors or a collapsed/missing roster. WebGL uses ANGLE
 * Metal on this machine: still real WebGL2, without the SwiftShader CPU burn.
 */
import fs from 'node:fs';
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const outDir = 'test-results/roster-stash-panel-r412';
fs.mkdirSync(outDir, { recursive: true });
const only = process.argv.find((a) => a.startsWith('--only='))?.slice('--only='.length) ?? null;

const { browser } = await launchProbeBrowser({
  purpose: 'r412 roster stash shell witness',
  args: ['--use-angle=metal'],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push('[pageerror] ' + String(e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console.error] ' + m.text().slice(0, 250)); });

async function bootOpen(tag, width, height) {
  await page.setViewportSize({ width, height });
  await page.goto('http://localhost:5173/game?layers=', { waitUntil: 'domcontentloaded', timeout: 60000 });
  let bootReady = false;
  for (let i = 0; i < 150; i++) {
    bootReady = await page.evaluate(() => !!document.querySelector('[data-map-ready]'));
    if (bootReady) break;
    await page.waitForTimeout(1000);
  }
  if (!bootReady) throw new Error(`map never became ready at ${tag}`);
  await page.waitForTimeout(1000);
  await page.keyboard.press('r');
  await page.waitForTimeout(500);
  await page.keyboard.press('v');
  await page.waitForTimeout(1400);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
}

async function measure(tag) {
  const data = await page.evaluate(() => {
    const rectOf = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: +r.x.toFixed(1), y: +r.y.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) };
    };
    const panelData = (id) => {
      const candidates = [...document.querySelectorAll(`[data-stage-panel="${id}"], [data-hud-panel="${id}"]`)];
      const panel = candidates
        .map((el) => ({ el, r: el.getBoundingClientRect(), cs: getComputedStyle(el) }))
        .filter((x) => x.cs.visibility !== 'hidden' && x.r.width > 1 && x.r.height > 1)
        .sort((a, b) => (b.r.width * b.r.height) - (a.r.width * a.r.height))[0]?.el ?? candidates[0];
      return {
        rect: rectOf(panel),
        presentation: panel?.getAttribute('data-stage-presentation') ?? null,
        zone: panel?.getAttribute('data-stage-zone') ?? null,
        visible: panel ? getComputedStyle(panel).visibility : null,
      };
    };
    const rosterPanel = document.querySelector('[data-stage-panel="roster"]');
    const shell = rosterPanel?.querySelector('[data-testid="roster-stash-panel"]');
    const rowsZone = rosterPanel?.querySelector('[data-testid="roster-stash-rows"]');
    const controls = rosterPanel?.querySelector('[data-testid="roster-stash-controls"]');
    const close = rosterPanel?.querySelector('[data-panel-close]');
    const list = rosterPanel?.querySelector('[data-resident-count]');
    const rows = [...(rosterPanel?.querySelectorAll('[data-worker-id][data-density="compact"]') ?? [])].map((el) => {
      const r = el.getBoundingClientRect();
      const lr = list?.getBoundingClientRect();
      const visible = !!lr && r.bottom > lr.top + 1 && r.top < lr.bottom - 1;
      return { id: el.getAttribute('data-worker-id'), ...rectOf(el), visible };
    });
    const shellRect = shell?.getBoundingClientRect();
    const rowZoneRect = rowsZone?.getBoundingClientRect();
    const first = rows[0];
    return {
      mapReady: !!document.querySelector('[data-map-ready]'),
      bootPresent: !!document.querySelector('[data-boot-phase]'),
      roster: panelData('roster'),
      stash: panelData('villageStash'),
      shell: shell ? { ...rectOf(shell), aspect: shellRect ? +(shellRect.width / shellRect.height).toFixed(3) : null } : null,
      rowsZone: rowsZone ? rectOf(rowsZone) : null,
      controls: controls ? rectOf(controls) : null,
      close: close ? { ...rectOf(close), roundSize: getComputedStyle(close).width } : null,
      list: list ? { ...rectOf(list), maxHeight: getComputedStyle(list).maxHeight, clientHeight: list.clientHeight, scrollHeight: list.scrollHeight } : null,
      rows: rows.slice(0, 8),
      visibleRows: rows.filter((r) => r.visible).length,
      rowPitch: rows.length > 1 ? +(rows[1].y - rows[0].y).toFixed(1) : null,
      rowsInsideZone: !!(first && rowZoneRect && first.x >= rowZoneRect.left - 1 && first.y >= rowZoneRect.top - 1 && first.x + first.w <= rowZoneRect.right + 1),
      frameManifest: rosterPanel?.querySelector('[data-frame-manifest]')?.getAttribute('data-frame-manifest') ?? null,
    };
  });
  fs.writeFileSync(`${outDir}/measure-${tag}.json`, JSON.stringify(data, null, 2));
  const rp = data.roster.rect;
  if (rp) {
    const bottom = data.stash.rect ? data.stash.rect.y + data.stash.rect.h : rp.y + rp.h;
    const clip = { x: 0, y: Math.max(0, rp.y - 10), width: Math.min(520, rp.x + rp.w + 24), height: Math.min(page.viewportSize().height, bottom - rp.y + 20) };
    await page.screenshot({ path: `${outDir}/leftwing-${tag}.png`, clip, timeout: 120000 });
    await page.screenshot({ path: `${outDir}/roster-${tag}.png`, clip: { x: Math.max(0, rp.x - 8), y: Math.max(0, rp.y - 8), width: rp.w + 20, height: rp.h + 20 }, timeout: 120000 });
  }
  return { viewport: tag, ...data };
}

const requested = only ? [only] : ['1440x900', '1280x800'];
const results = [];
for (const tag of requested) {
  const [w, h] = tag.split('x').map(Number);
  await bootOpen(tag, w, h);
  results.push(await measure(tag));
}
await browser.close();

const summary = results.map((r) => ({ ...r, errors }));
fs.writeFileSync(`${outDir}/measurements.json`, JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.map((r) => ({
  viewport: r.viewport,
  roster: r.roster.rect,
  stash: r.stash.rect,
  shell: r.shell,
  rowsZone: r.rowsZone,
  visibleRows: r.visibleRows,
  rowPitch: r.rowPitch,
  rowsInsideZone: r.rowsInsideZone,
  close: r.close,
  frameManifest: r.frameManifest,
})), null, 2));
console.log('ERRORS', errors.length);
process.exit(summary.some((r) => r.roster.presentation !== 'expanded' || !r.shell || r.visibleRows < 4 || !r.rowsInsideZone) || errors.length ? 1 : 0);

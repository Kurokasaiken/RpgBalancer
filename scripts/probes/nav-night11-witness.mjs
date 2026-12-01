#!/usr/bin/env node
/* SP-6 witness probe: captures /game with the Night 11 nav, measures the live
 * silhouette footprint and verifies round-seat hit points. Headless WebGL only.
 * Fresh boot per viewport: resize boots proved flaky in Chromium/Pixi, while the
 * visual contract under test is the stable rendered frame at each target size. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const outDir = process.argv[2] ?? 'test-results/plan137-nav-night11';
const viewports = [
  { name: '1672x941', width: 1672, height: 941 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '2000x1024', width: 2000, height: 1024 },
];
mkdirSync(outDir, { recursive: true });
const { browser } = await launchProbeBrowser({ purpose: 'nav-night11-witness',  headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const errors = [];

const measure = (targetPage) => targetPage.evaluate(() => {
  const nav = document.querySelector('[data-hudreal-nav]');
  const slot = document.querySelector('[data-hudslot="nav"]');
  const img = nav?.querySelector('img');
  const buttons = [...nav.querySelectorAll('button[data-nav-id]')].map((b) => {
    const r = b.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    return {
      id: b.getAttribute('data-nav-id'), ariaPressed: b.getAttribute('aria-pressed'), disabled: b.disabled,
      label: b.getAttribute('aria-label'), rect: { x: r.x, y: r.y, w: r.width, h: r.height },
      ctl: b.getAttribute('data-ctl'), hit: hit?.closest?.('[data-nav-id]')?.getAttribute('data-nav-id') ?? hit?.tagName ?? null,
      hitPath: document.elementsFromPoint(cx, cy).slice(0, 5).map((el) => `${el.tagName}${el.getAttribute('data-nav-id') ? `#${el.getAttribute('data-nav-id')}` : ''}${el.getAttribute('data-hr-nav') ? `@${el.getAttribute('data-hr-nav')}` : ''}`),
      cornerHits: [[r.left + 1, r.top + 1], [r.right - 1, r.top + 1], [r.left + 1, r.bottom - 1], [r.right - 1, r.bottom - 1]].map(([x, y]) => document.elementFromPoint(x, y)?.closest?.('[data-nav-id]')?.getAttribute('data-nav-id') ?? null),
      bg: getComputedStyle(b).backgroundImage.slice(0, 140),
    };
  });
  const recenter = nav.querySelector('[data-hr-nav="recenter"]');
  const rr = recenter.getBoundingClientRect();
  const r = nav.getBoundingClientRect();
  const sr = slot.getBoundingClientRect();
  return {
    nav: { x: r.x, y: r.y, w: r.width, h: r.height, bottom: r.bottom },
    slot: { x: sr.x, y: sr.y, w: sr.width, h: sr.height },
    asset: img?.getAttribute('src'), natural: img ? { w: img.naturalWidth, h: img.naturalHeight } : null,
    className: nav.className, controls: nav.hasAttribute('data-hud-controls'), buttons,
    recenter: { x: rr.x, y: rr.y, w: rr.width, h: rr.height, label: recenter.getAttribute('aria-label') },
    viewport: { w: innerWidth, h: innerHeight },
  };
});

const results = [];
async function boot(vp) {
  const bootPage = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 1 });
  bootPage.on('pageerror', (e) => errors.push(String(e).slice(0, 220)));
  bootPage.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 220)); });
  await bootPage.goto('http://127.0.0.1:5173/game?tod=night', { waitUntil: 'domcontentloaded', timeout: 120000 });
  await bootPage.waitForSelector('[data-map-ready]', { state: 'attached', timeout: 180000 });
  await bootPage.waitForTimeout(1800);
  return bootPage;
}
for (const vp of viewports) {
  let info;
  let witnessPage = await boot(vp);
  try {
    info = await measure(witnessPage);
  } catch (error) {
    // A Vite/HMR reload or renderer restart can destroy the execution context.
    // The witness must be visual evidence, not a browser stress test: reboot the
    // page once at the target viewport and measure the stable fresh frame.
    await witnessPage.close().catch(() => {});
    witnessPage = await boot(vp);
    info = await measure(witnessPage);
  }
  await witnessPage.screenshot({ path: `${outDir}/game-night11-${vp.name}.png`, fullPage: false, timeout: 120000 });
  results.push({ ...info, viewport: vp, errors: [...errors] });
  writeFileSync(`${outDir}/nav-night11-measurements.json`, JSON.stringify(results, null, 2));
  await witnessPage.close().catch(() => {});
}
await browser.close();
writeFileSync(`${outDir}/nav-night11-measurements.json`, JSON.stringify(results, null, 2));
console.log(JSON.stringify(results.map((r) => ({ viewport: r.viewport.name, nav: r.nav, asset: r.asset, buttons: r.buttons.map((b) => [b.id, b.hit, b.hitPath?.slice(0, 3), b.ctl]), errors: r.errors.length })), null, 1));

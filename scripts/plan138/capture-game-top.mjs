#!/usr/bin/env node
/* PLAN-138 direction — headless /game capture after boot, with and without the
 * Events bar, for offline composition of hero-banner placement versions.
 * Waits for [data-testid=game-boot-screen] to disappear (the T0 witness was taken on the
 * boot screen). Background/headless only. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const outDir = 'test-results/plan138-direction';
mkdirSync(outDir, { recursive: true });
// --viewport WxH --prefix <name> (defaults keep the original single-capture behaviour)
const vpArg = process.argv.find((a, i) => process.argv[i - 1] === '--viewport') ?? '1440x900';
const [VW, VH] = vpArg.split('x').map(Number);
const suffix = vpArg === '1440x900' ? '' : `-${vpArg}`;
const { browser } = await launchProbeBrowser({ purpose: 'plan138 capture-game-top', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: VW, height: VH } });
await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-hudslot="events"] img', { timeout: 90000 });
await page.waitForFunction(() => {
  const b = document.querySelector('[data-testid="game-boot-screen"]');
  if (!b) return true;
  const s = getComputedStyle(b);
  return s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0;
}, null, { timeout: 120000 });
await page.waitForTimeout(2500);
const geo = await page.evaluate(() => {
  const img = document.querySelector('[data-hudslot="events"] img[src*="battle-empty"]')
    ?? document.querySelector('[data-hudslot="events"] img');
  const slot = img?.closest('[data-hudslot]') ?? document.querySelector('[data-hudslot="events"]');
  if (!img || !slot) return { img: null, slot: null, below: [] };
  const r = img.getBoundingClientRect();
  const s = slot.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const below = [];
  for (let y = r.bottom + 4; y < innerHeight && below.length < 8; y += 20) {
    const el = document.elementFromPoint(cx, y);
    const tag = el ? `${el.tagName}${el.id ? '#' + el.id : ''}${el.dataset?.hudslot ? '@' + el.dataset.hudslot : ''}${el.dataset?.testid ? '[' + el.dataset.testid + ']' : ''}` : 'null';
    below.push({ y: Math.round(y), tag });
  }
  return { img: { x: r.x, y: r.y, w: r.width, h: r.height, src: img.getAttribute('src') }, slot: { x: s.x, y: s.y, w: s.width, h: s.height }, below };
});
await page.screenshot({ path: `${outDir}/game-with-events${suffix}.png` });
await page.addStyleTag({ content: '[data-hudslot="events"]{visibility:hidden !important}' });
await page.waitForTimeout(400);
await page.screenshot({ path: `${outDir}/game-no-events${suffix}.png` });
writeFileSync(`${outDir}/capture-geometry${suffix}.json`, JSON.stringify(geo, null, 1));
console.log(JSON.stringify(geo, null, 1));
await browser.close();

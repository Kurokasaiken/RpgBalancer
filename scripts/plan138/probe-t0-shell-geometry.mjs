#!/usr/bin/env node
/* PLAN-138 T0 — shell geometry measurement on /game (headless, background).
 * Measures B_max / headroomTopCss per artifact-r019 formulas, pure CSS px:
 *   B_max = nextChromeTopCss - shellFrameBottomCss
 *   shellFrame{Top,Bottom}Css = imgRectCss.top + frameRectPx.{top,bottom} * k
 *   k = imgRectCss.height / rasterHeightPx(250)
 *   headroomTopCss = shellFrameTopCss - occupancyTopCss (occupancy top = 0)
 * Design-px conversion via eventsFit = imgRectCss.width / 419.5. */
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const outDir = 'test-results/plan138-t0-spike';
mkdirSync(outDir, { recursive: true });
const FRAME_RECT = { top: 23, bottom: 248 }; // shell-frame-rect.json
const RASTER_H = 250;
const DESIGN_W = 419.5;

const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const results = [];
for (const vp of [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '2000x1024', width: 2000, height: 1024 },
]) {
  const page = await browser.newPage({ viewport: vp });
  await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-hudslot="events"] img', { timeout: 60000 });
  await page.waitForTimeout(1200);
  const m = await page.evaluate(({ FR, RH, DW }) => {
    const img = document.querySelector('[data-hudslot="events"] img[src*="battle-empty"]')
      ?? document.querySelector('[data-hudslot="events"] img');
    const band = document.querySelector('[data-testid="game-top-chrome"]');
    const ir = img.getBoundingClientRect();
    const br = band.getBoundingClientRect();
    const k = ir.height / RH;
    const shellFrameTopCss = ir.top + FR.top * k;
    const shellFrameBottomCss = ir.top + FR.bottom * k;
    // what's below the bar: sample elementFromPoint at bar center-x, walking down
    const cx = ir.left + ir.width / 2;
    const below = [];
    for (let y = ir.bottom + 4; y < innerHeight && below.length < 6; y += 24) {
      const el = document.elementFromPoint(cx, y);
      const tag = el ? `${el.tagName}${el.dataset?.testid ? '#' + el.dataset.testid : ''}${el.dataset?.hudslot ? '@' + el.dataset.hudslot : ''}${el.className && typeof el.className === 'string' ? '.' + String(el.className).split(' ')[0].slice(0, 30) : ''}` : 'null';
      if (!below.includes(tag)) below.push(tag);
    }
    const eventsFit = ir.width / DW;
    return {
      imgRectCss: { x: ir.x, y: ir.y, w: ir.width, h: ir.height },
      bandRectCss: { x: br.x, y: br.y, w: br.width, h: br.height },
      eventsFit: +eventsFit.toFixed(4),
      k: +k.toFixed(4),
      shellFrameTopCss: +shellFrameTopCss.toFixed(2),
      shellFrameBottomCss: +shellFrameBottomCss.toFixed(2),
      viewportH: innerHeight,
      below,
    };
  }, { FR: FRAME_RECT, RH: RASTER_H, DW: DESIGN_W });
  m.viewport = vp.name;
  results.push(m);
  await page.screenshot({ path: `${outDir}/witness-${vp.name}.png` });
  await page.close();
}
await browser.close();
writeFileSync(`${outDir}/shell-geometry.json`, JSON.stringify(results, null, 1));
console.log(JSON.stringify(results, null, 1));

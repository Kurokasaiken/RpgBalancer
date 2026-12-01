#!/usr/bin/env node
/* PLAN-135/138 — headless probe: real /game camera (__worldCam) + Events bar rect
 * at the contract viewports, so the offline map-session tool can draw the bar
 * footprint in world coordinates. Headless only (CTR-foreground-001). */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const outDir = 'test-results/plan135-bar-footprint';
mkdirSync(outDir, { recursive: true });

const VIEWPORTS = [
  { name: '1440x900', width: 1440, height: 900 },
  { name: '2000x1024', width: 2000, height: 1024 },
];

const { browser } = await launchProbeBrowser({ purpose: 'probe-bar-footprint',  headless: true, args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const results = {};
for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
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
    const cam = window.__worldCam;
    const slot = document.querySelector('[data-hudslot="events"]');
    const img = slot?.querySelector('img');
    const r = img ? img.getBoundingClientRect() : slot?.getBoundingClientRect();
    return {
      cam: cam ? { panX: cam.panX, panY: cam.panY, zoom: cam.zoom, canvasW: cam.width, canvasH: cam.height } : null,
      barCss: r ? { x: r.x, y: r.y, w: r.width, h: r.height } : null,
    };
  });
  const { cam, barCss } = geo;
  const barWorld = cam && barCss
    ? {
        x0: cam.panX + barCss.x / cam.zoom,
        y0: cam.panY + barCss.y / cam.zoom,
        x1: cam.panX + (barCss.x + barCss.w) / cam.zoom,
        y1: cam.panY + (barCss.y + barCss.h) / cam.zoom,
      }
    : null;
  results[vp.name] = { viewport: vp, ...geo, barWorld };
  console.log(JSON.stringify(results[vp.name]));
  await page.close();
}
writeFileSync(`${outDir}/bar-footprint.json`, JSON.stringify(results, null, 1));
await browser.close();

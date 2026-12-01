/* MS-3 fit simulation support: capture /game HUD-only with real alpha
   (world canvas hidden) + the live resting camera transform. Headless. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import fs from 'node:fs';

const OUT = 'test-results/plan135-ms3';
const url = 'http://localhost:5173/game';
const { browser } = await launchProbeBrowser({ purpose: 'capture-hud-alpha',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(url, { waitUntil: 'domcontentloaded' });
await page.waitForFunction(() => window.__worldCam && document.querySelector('canvas'), null, { timeout: 150000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: 'test-results/plan135-ms3/live-game-full-1440.png' });
const cam = await page.evaluate(() => window.__worldCam);
fs.writeFileSync(`${OUT}/live-camera.json`, JSON.stringify(cam, null, 2));
// hide every canvas (world pixi) and make page background transparent
await page.evaluate(() => {
  document.querySelectorAll('canvas').forEach((c) => { c.style.visibility = 'hidden'; });
  // world-anchored DOM overlays (POI/village markers) are map content, not fixed chrome
  document.querySelectorAll('[data-world-anchor], [data-poi-anchor], [data-village-anchor], [data-map-anchor]').forEach((el) => { el.style.visibility = 'hidden'; });

  document.documentElement.style.background = 'transparent';
  document.body.style.background = 'transparent';
});
await page.waitForTimeout(400);
await page.screenshot({ path: `${OUT}/hud-alpha-1440.png`, omitBackground: true });
await browser.close();
console.log('captured', JSON.stringify(cam));

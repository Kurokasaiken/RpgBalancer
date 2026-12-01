/* PLAN-135 prova a pezzi: real /game HUD chrome with alpha, headless.
   Waits past the boot veil and the title screen (the old capture-hud-alpha.mjs
   photographed the boot veil). Hides the world canvas and POI markers. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import fs from 'node:fs';

const OUT = 'test-results/plan135-pieces';
const url = 'http://localhost:5173/game';
const sizes = (process.argv[2] || '1440x900,2000x1024').split(',').map((s) => s.split('x').map(Number));
const { browser } = await launchProbeBrowser({ purpose: 'capture-hud-alpha-v2',  headless: true, args: ['--enable-unsafe-swiftshader'] });
for (const [w, h] of sizes) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, locale: 'en-US' });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  const t0 = Date.now();
  // either the title screen appears, or the game HUD mounts
  for (;;) {
    if (Date.now() - t0 > 240000) throw new Error(`timeout ${w}x${h}`);
    const title = await page.$('[data-testid="title-screen"]');
    if (title) {
      const btn = await title.$('nav button:not([disabled])');
      if (btn) { await btn.click(); await page.waitForTimeout(1500); continue; }
    }
    const ready = await page.evaluate(() => !document.querySelector('[data-testid="game-boot-screen"]')
      && !document.querySelector('[data-testid="title-screen"]')
      && !!window.__worldCam && !!document.querySelector('canvas')
      && !!document.querySelector('[data-hud-corner]'));
    if (ready) break;
    await page.waitForTimeout(1000);
  }
  await page.waitForTimeout(4000);
  await page.screenshot({ path: `${OUT}/live-game-full-${w}.png` });
  const cam = await page.evaluate(() => window.__worldCam);
  fs.writeFileSync(`${OUT}/live-camera-${w}.json`, JSON.stringify(cam, null, 2));
  const hidden = await page.evaluate(() => {
    let n = 0;
    document.querySelectorAll('canvas').forEach((c) => { c.style.visibility = 'hidden'; n++; });
    document.querySelectorAll('[data-poi-zoom], [data-world-anchor], [data-poi-anchor], [data-village-anchor], [data-map-anchor], [data-testid="quest-journey-route"]').forEach((el) => { el.style.visibility = 'hidden'; n++; });
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return n;
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/hud-alpha-${w}.png`, omitBackground: true });
  console.log('captured', w, h, 'hidden', hidden, 'ms', Date.now() - t0, JSON.stringify(cam));
  await ctx.close();
}
await browser.close();

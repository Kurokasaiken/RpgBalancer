/* PLAN-138 — rects of the top HUD slots on /game after boot (headless). */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'plan138 probe-hud-top-rects', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] });
const out = {};
for (const vp of [{ width: 1440, height: 900 }, { width: 2000, height: 971 }]) {
  const page = await browser.newPage({ viewport: vp });
  await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('[data-hudslot="events"] img', { timeout: 90000 });
  await page.waitForFunction(() => { const b = document.querySelector('[data-testid="game-boot-screen"]'); if (!b) return true; const s = getComputedStyle(b); return s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0; }, null, { timeout: 120000 });
  await page.waitForTimeout(1500);
  out[`${vp.width}x${vp.height}`] = await page.evaluate(() => {
    const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; };
    const slots = {};
    document.querySelectorAll('[data-hudslot]').forEach((el) => { slots[el.dataset.hudslot] = r(el); });
    const imgs = {};
    document.querySelectorAll('[data-hudslot] img').forEach((el) => { const k = el.closest('[data-hudslot]').dataset.hudslot + ':' + (el.getAttribute('src') || '').split('/').slice(-2).join('/'); imgs[k] = r(el); });
    return { slots, imgs };
  });
  await page.close();
}
console.log(JSON.stringify(out, null, 1));
await browser.close();

import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-stash-filter-click-diagnose',  headless: true, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
p.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0, 180)));
await p.goto('http://localhost:5173/game?poiDemo=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForTimeout(2500);
for (let i = 0; i < 25; i++) { if (await p.evaluate(() => !!document.querySelector('[data-map-ready]')).catch(() => false)) break; await p.waitForTimeout(1000); }
await p.evaluate(() => { const v = document.querySelector('[data-testid="game-boot-screen"]'); if (v) v.style.display = 'none'; });
await p.evaluate(() => document.querySelector('[data-nav-id="villageStash"]')?.click());
await p.waitForTimeout(1000);
const snap = async (label) => console.log(label, await p.evaluate(() => ({
  panel: !!document.querySelector('[data-hud-panel="villageStash"]'),
  filters: [...document.querySelectorAll('[data-testid^="stash-filter-"]')].map((x) => ({ id: x.getAttribute('data-testid'), pressed: x.getAttribute('aria-pressed'), text: x.textContent, rect: (() => { const r = x.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })() })),
  bodyHasAll: document.body.innerHTML.includes('stash-filter-all'),
})));
await snap('before');
const c = await p.$('[data-testid="stash-filter-consumable"]');
console.log('handle', !!c);
if (c) {
  const bb = await c.boundingBox(); console.log('bb', bb);
  await c.click({ trial: true }).catch((e) => console.log('trial err', String(e).slice(0, 100)));
  await c.click().catch((e) => console.log('click err', String(e).slice(0, 100)));
}
await p.waitForTimeout(800);
await snap('after');
await b.close();

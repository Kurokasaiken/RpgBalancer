import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-diag-stash-click',  headless: true, args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
p.on('console', (m) => { if (['error','warning'].includes(m.type())) console.log('CONSOLE', m.type(), m.text().slice(0,500)); });
p.on('pageerror', (e) => console.log('PAGEERROR', String(e).slice(0,1000)));
p.on('framenavigated', (f) => { if (f===p.mainFrame()) console.log('NAVIGATED', f.url()); });
await p.goto('http://localhost:5173/game?poiDemo=1', { waitUntil: 'domcontentloaded', timeout: 60000 });
await p.waitForTimeout(3000);
for (let i = 0; i < 20; i++) { if (await p.evaluate(() => !!document.querySelector('[data-map-ready]')).catch(()=>false)) break; await p.waitForTimeout(500); }
await p.evaluate(() => { const v = document.querySelector('[data-testid="game-boot-screen"]'); if (v) v.style.display = 'none'; });
await p.evaluate(() => document.querySelector('[data-nav-id="villageStash"]')?.click());
await p.waitForTimeout(1500);
const before = await p.evaluate(() => ({
 url: location.href,
 panel: !!document.querySelector('[data-hud-panel="villageStash"]'),
 filters: !!document.querySelector('[data-testid="stash-filters"]'),
 all: !!document.querySelector('[data-testid="stash-filter-all"]'),
 consumable: !!document.querySelector('[data-testid="stash-filter-consumable"]'),
 body: document.body.innerText.slice(0,300),
}));
console.log('BEFORE', JSON.stringify(before,null,2));
const btn = p.locator('[data-testid="stash-filter-consumable"]');
console.log('count btn', await btn.count());
try { await btn.click({ timeout: 5000, force: true }); console.log('clicked'); } catch(e) { console.log('CLICKERR', String(e).slice(0,500)); }
await p.waitForTimeout(1200);
const after = await p.evaluate(() => ({
 url: location.href,
 panel: !!document.querySelector('[data-hud-panel="villageStash"]'),
 filters: !!document.querySelector('[data-testid="stash-filters"]'),
 all: !!document.querySelector('[data-testid="stash-filter-all"]'),
 consumable: !!document.querySelector('[data-testid="stash-filter-consumable"]'),
 rootChildren: document.getElementById('root')?.childElementCount,
 rootHtml: document.getElementById('root')?.innerHTML.slice(0,500),
 errorOverlay: !!document.querySelector('vite-error-overlay'),
 body: document.body.innerText.slice(0,500),
}));
console.log('AFTER', JSON.stringify(after,null,2));
await b.close();

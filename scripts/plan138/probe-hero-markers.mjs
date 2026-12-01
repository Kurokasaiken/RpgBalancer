/* PLAN-138 — headless check of public/tools/hero-markers with real mouse input.
 * Places a point and an area, drags the point, exports JSON, checks the css coordinates
 * against the position the mouse was at. Background only. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
const out = 'test-results/plan138-direction/tool';
mkdirSync(out, { recursive: true });
const { browser } = await launchProbeBrowser({ purpose: 'plan138 probe-hero-markers' });
const page = await browser.newPage({ viewport: { width: 1700, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const TYPES = { '.html': 'text/html', '.png': 'image/png' };
await page.route('http://tool.local/**', (route) => {
  const rel = new URL(route.request().url()).pathname.replace(/^\//, '') || 'index.html';
  try { route.fulfill({ status: 200, contentType: TYPES[extname(rel)] || 'application/octet-stream', body: readFileSync('public/tools/hero-markers/' + rel) }); }
  catch { route.fulfill({ status: 404, body: 'not found' }); }
});
await page.goto('http://tool.local/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__heroMarkersReady === true, null, { timeout: 30000 });
await page.evaluate(() => localStorage.removeItem('hero-markers-v1'));
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__heroMarkersReady === true);
// the whole bar must be inside the viewport for real mouse input: zoom 3
await page.$eval('#zoom', (el) => { el.value = 3; el.dispatchEvent(new Event('input', { bubbles: true })); });
await page.waitForTimeout(200);
const box = await page.$eval('#cv', (c) => { const r = c.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height }; });
// css -> page coords using the tool's own mapping
const at = (cx, cy) => page.evaluate(([cx, cy]) => { const t = window.__heroMarkers; const p = t.toDisp(cx, cy); const r = document.getElementById('cv').getBoundingClientRect(); return { x: r.x + p.x, y: r.y + p.y }; }, [cx, cy]);
// name colour 1 (rosso) and place a point at css (330, 60): below the frame, where the tip is
await page.fill('#colors .crow:nth-child(1) input', 'sbuffo del binario');
let p = await at(330, 60); await page.mouse.click(p.x, p.y);
// colour 3 (giallo) area from css (200,-20) to (300,10): above the frame
await page.click('#colors .crow:nth-child(3) .sw');
await page.fill('#colors .crow:nth-child(3) input', 'fumo sopra');
await page.click('#modeRect');
let a = await at(200, -20), b = await at(300, 10);
await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move(b.x, b.y, { steps: 6 }); await page.mouse.up();
// drag point 1 to css (350, 62)
await page.click('#modePoint');
p = await at(330, 60); let q = await at(350, 62);
await page.mouse.move(p.x, p.y); await page.mouse.down(); await page.mouse.move(q.x, q.y, { steps: 6 }); await page.mouse.up();
await page.waitForTimeout(200);
const json = JSON.parse(await page.$eval('#out', (el) => el.value));
writeFileSync(`${out}/markers-export.json`, JSON.stringify(json, null, 1));
await page.screenshot({ path: `${out}/markers-tool.png`, fullPage: false });
const pt = json.marker.find((m) => m.tipo === 'punto'), rc = json.marker.find((m) => m.tipo === 'area');
const near = (v, t, tol = 1.5) => Math.abs(v - t) <= tol;
const checks = {
  count: json.marker.length === 2,
  pointMoved: near(pt.xCss, 350) && near(pt.yCss, 62),
  pointLabel: pt.significato === 'sbuffo del binario' && pt.colore === 'rosso',
  rect: near(rc.xCss, 200) && near(rc.yCss, -20) && near(rc.larghezzaCss, 100) && near(rc.altezzaCss, 30),
  rectLabel: rc.significato === 'fumo sopra' && rc.colore === 'giallo',
};
console.log(JSON.stringify({ errors, checks, pt, rc }, null, 1));
await browser.close();

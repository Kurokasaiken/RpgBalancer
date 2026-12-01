/* PLAN-138 — headless check of public/tools/hero-transition: loads, no errors,
 * moves the controls, exports settings + processed PNG, so the python applier can
 * be checked against the tool (same math). Background only. */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { extname } from 'node:path';
const out = 'test-results/plan138-direction/tool';
mkdirSync(out, { recursive: true });
const { browser } = await launchProbeBrowser({ purpose: 'plan138 probe-hero-transition-tool' });
const page = await browser.newPage({ viewport: { width: 1500, height: 1300 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
// Serve public/tools/hero-transition from disk (no dev server needed).
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
await page.route('http://tool.local/**', (route) => {
  const rel = new URL(route.request().url()).pathname.replace(/^\//, '') || 'index.html';
  try { route.fulfill({ status: 200, contentType: TYPES[extname(rel)] || 'application/octet-stream', body: readFileSync('public/tools/hero-transition/' + rel) }); }
  catch { route.fulfill({ status: 404, body: 'not found' }); }
});
await page.goto('http://tool.local/index.html', { waitUntil: 'load' });
await page.waitForFunction(() => window.__heroTransitionReady === true, null, { timeout: 30000 });
await page.screenshot({ path: `${out}/tool-default.png`, fullPage: true });
const set = async (id, v) => page.$eval('#' + id, (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, v);
await set('vStart', 175); await set('vEnd', 320); await set('vStr', 0.9); await set('vGam', 2.0); await set('hS', 0.35); await set('hC', 240); await set('hW', 60);
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/tool-adjusted.png`, fullPage: true });
const settings = await page.$eval('#out', (el) => el.value);
writeFileSync(`${out}/settings.json`, settings);
const dataUrl = await page.evaluate(() => {
  // re-run the export path: same canvas the download button uses
  const btn = document.getElementById('dl');
  let captured = null; const orig = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { captured = this.href; };
  btn.click(); HTMLAnchorElement.prototype.click = orig; return captured;
});
writeFileSync(`${out}/tool-processed.png`, Buffer.from(dataUrl.split(',')[1], 'base64'));
console.log(JSON.stringify({ errors, settingsBytes: settings.length }, null, 1));
await browser.close();

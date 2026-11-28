#!/usr/bin/env node
/* PLAN-137 sky generation driver: send prompt (+optional style ref) to Gemini web
 * via CDP :9222 headless-attached tab reuse, wait for generated image, save it.
 * Usage: node scripts/plan135/gemini-image-gen.mjs <prompt.txt> <out.png> [ref.png]
 * NOTE: attaches to the ALREADY OPEN background Canary session — never opens foreground.
 */
import { chromium } from 'playwright';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const [promptFile, out, ref] = process.argv.slice(2);
if (!promptFile || !out) { console.error('usage: <prompt.txt> <out.png> [ref.png]'); process.exit(2); }
mkdirSync(dirname(out), { recursive: true });
const PROMPT = "Crea un'immagine.\n\n" + readFileSync(promptFile, 'utf8');

let b = null;
for (let attempt = 1; attempt <= 4; attempt++) {
  try { b = await chromium.connectOverCDP({ endpointURL: 'http://127.0.0.1:9222', timeout: 90000 }); break; }
  catch (e) { console.log('connect attempt', attempt, 'failed, retrying…'); await new Promise(r => setTimeout(r, 8000)); }
}
if (!b) { console.log('NO_CONNECT'); process.exit(1); }
let page = null;
for (const ctx of b.contexts()) for (const p of ctx.pages()) if (!page && /gemini\.google\.com/.test(p.url())) page = p;
if (!page) { console.log('NO_TAB'); process.exit(1); }
console.log('tab:', page.url().slice(0, 70));

try {
  await page.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded', timeout: 60000 });
} catch (e) {
  console.log('goto timeout, continuing on current tab state');
}
await page.waitForTimeout(5000);
try { await page.getByRole('button', { name: /^Chiudi$/ }).first().click({ timeout: 3000 }); } catch {}
await page.waitForTimeout(1000);

if (ref) {
  let attached = false;
  for (const inp of await page.locator('input[type=file]').all()) {
    try { await inp.setInputFiles(ref, { timeout: 3000 }); attached = true; break; } catch {}
  }
  if (!attached) {
    try {
      await page.locator('button[aria-label*="Caricamento" i], button[aria-label*="upload" i], button[aria-label*="Aggiungi" i]').first().click({ timeout: 4000 });
      await page.waitForTimeout(1200);
      await page.locator('input[type=file]').first().setInputFiles(ref);
      attached = true;
    } catch (e) { console.log('attach failed:', String(e).slice(0, 120)); }
  }
  console.log('attached:', attached);
  await page.waitForTimeout(4000);
}

const composer = page.locator('[contenteditable=true]').first();
await composer.click();
await page.evaluate((text) => {
  const el = document.querySelector('[contenteditable=true]');
  el.focus();
  document.execCommand('insertText', false, text);
}, PROMPT);
await page.waitForTimeout(800);
await page.keyboard.press('Enter');
console.log('sent, waiting…');

const deadline = Date.now() + 420000;
await page.waitForTimeout(15000);
let lastCount = -1, stableTicks = 0;
while (Date.now() < deadline) {
  const count = await page.evaluate(() => [...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img, img')]
    .filter(i => i.src && i.naturalWidth > 200 && (i.src.startsWith('blob:') || i.src.includes('googleusercontent') || i.src.includes('ggpht'))).length);
  if (count > 0 && count === lastCount) { if (++stableTicks >= 4) break; }
  else { stableTicks = 0; lastCount = count; }
  await page.waitForTimeout(4000);
}
console.log('images found:', lastCount);

const saved = await page.evaluate(() => {
  const els = [...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img')].filter(e => e.naturalWidth > 200);
  const el = els[els.length - 1] || [...document.querySelectorAll('img')].filter(i => i.src && i.naturalWidth > 400 && i.src.startsWith('blob:')).pop();
  if (!el) return null;
  const c = document.createElement('canvas'); c.width = el.naturalWidth; c.height = el.naturalHeight;
  c.getContext('2d').drawImage(el, 0, 0);
  return { w: c.width, h: c.height, data: c.toDataURL('image/png').split(',')[1] };
});
if (!saved) { console.log('NO_IMAGE'); process.exit(2); }
writeFileSync(out, Buffer.from(saved.data, 'base64'));
console.log('saved', out, saved.w + 'x' + saved.h);
console.log('chat url:', page.url());
process.exit(0);

/**
 * R-417 nav roster fork — ChatGPT web transport generation.
 * node _tmp-r417-cgptgen.mjs <variant-id> <prompt-file>
 */
import { chromium } from 'playwright';
import { readFileSync, writeFileSync } from 'fs';

const [variantId, promptFile] = process.argv.slice(2);
const REF = '/tmp/stash-emblem-crop.png';
const OUT = `/Users/faustoboni/progetti_personali/RPG/.mw/runs/r417-nav-roster-fork/${variantId}.png`;
const promptText = readFileSync(promptFile, 'utf8');

const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'))[0];
if (!p) { console.error('no chatgpt tab'); process.exit(1); }

await p.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(6000);

// attach reference directly through the hidden image file input
const imgInput = p.locator('input[type="file"][accept*="image"]').first();
try {
  await imgInput.setInputFiles(REF, { timeout: 8000 });
  console.log('attached via image input');
} catch (e) {
  console.log('image input failed, trying any input:', String(e).slice(0, 80));
  try {
    await p.locator('input[type="file"]').first().setInputFiles(REF, { timeout: 5000 });
    console.log('attached via generic input');
  } catch (e2) {
    console.log('ATTACH-FAIL'); process.exit(2);
  }
}
// wait for the attachment chip to appear
await p.waitForTimeout(5000);

const composer = p.locator('#prompt-textarea, div[contenteditable="true"]').first();
await composer.click({ timeout: 8000 });
await p.keyboard.insertText(promptText);
await p.waitForTimeout(500);
await p.locator('button[aria-label="Invia"], button[data-testid="send-button"]').first().click({ timeout: 5000 });
console.log('sent');

let state = 'timeout';
for (let i = 0; i < 60; i++) {
  await p.waitForTimeout(5000);
  if (await p.locator('text=/quota di utilizzo|non è sufficiente|usage limit/i').count()) { state = 'quota'; break; }
  const n = await p.locator('img[src*="oaiusercontent"], img[alt*="generat" i], [data-message-author-role="assistant"] img').count();
  if (n) { state = 'image'; break; }
}
console.log('state:', state);
await p.screenshot({ path: `/tmp/cgpt-${variantId}.png` });
if (state !== 'image') { process.exit(3); }

const dataUrl = await p.evaluate(async () => {
  const imgs = [...document.querySelectorAll('img')].filter(im =>
    (im.src.includes('oaiusercontent') || (im.alt || '').toLowerCase().includes('generat')) && im.naturalWidth > 256);
  if (!imgs.length) return null;
  const im = imgs[imgs.length - 1];
  const r = await fetch(im.src, { credentials: 'include' });
  const blob = await r.blob();
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 8192) bin += String.fromCharCode(...buf.subarray(i, i + 8192));
  return btoa(bin);
});
if (!dataUrl) { console.log('EXTRACT-FAIL'); process.exit(4); }
writeFileSync(OUT, Buffer.from(dataUrl, 'base64'));
console.log('saved:', OUT);
process.exit(0);

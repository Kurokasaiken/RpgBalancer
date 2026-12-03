/**
 * R-417 nav roster fork — ChatGPT web transport generation.
 * One candidate per invocation: node _tmp-r417-chatgpt-gen.mjs <variant-id> <prompt-file>
 * Reuses the existing background chatgpt tab; never raises windows.
 */
import { chromium } from 'playwright';
import { readFileSync } from 'fs';

const [variantId, promptFile] = process.argv.slice(2);
const REF = '/tmp/stash-emblem-crop.png';
const OUT = `/Users/faustoboni/progetti_personali/RPG/.mw/runs/r417-nav-roster-fork/${variantId}.png`;
const promptText = readFileSync(promptFile, 'utf8');

const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'));
if (!pages.length) { console.error('no chatgpt tab'); process.exit(1); }
const p = pages[0];

// fresh chat in same tab
await p.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);

// 1. attach reference via the + button
const plus = p.locator('button[data-testid="composer-plus-button"], button[aria-label*="Aggiungi" i], button:has-text("+")').first();
let attached = false;
try {
  const chooserP = p.waitForEvent('filechooser', { timeout: 6000 });
  await plus.click({ timeout: 4000 });
  await p.waitForTimeout(700);
  // menu item "Aggiungi foto e file" / "Carica dal computer"
  const menuItem = p.locator('[role="menuitem"]:has-text("foto"), [role="menuitem"]:has-text("file"), div[role="menuitem"]:has-text("foto"), div[role="menuitem"]:has-text("file")').first();
  await menuItem.click({ timeout: 3000 }).catch(() => {});
  const chooser = await chooserP;
  await chooser.setFiles(REF);
  attached = true;
  console.log('attached via plus menu');
} catch (e) {
  console.log('plus-menu attach failed:', String(e).slice(0, 120));
}
if (!attached) {
  const inputs = await p.locator('input[type="file"]').all();
  console.log('file inputs:', inputs.length);
  for (const inp of inputs) {
    try { await inp.setInputFiles(REF); attached = true; console.log('attached via input'); break; } catch (e) {}
  }
}
await p.waitForTimeout(3500);

// 2. type prompt
const composer = p.locator('#prompt-textarea, div[contenteditable="true"]').first();
await composer.click();
await p.keyboard.insertText(promptText);
await p.waitForTimeout(600);
await p.screenshot({ path: `/tmp/chatgpt-${variantId}-composed.png` });

// 3. send
const sendBtn = p.locator('button[data-testid="send-button"], button[aria-label*="Invia" i]').first();
await sendBtn.click({ timeout: 4000 });
console.log('sent, waiting for generation...');

// 4. wait for image or quota message — poll up to 4 minutes
let state = 'timeout';
for (let i = 0; i < 48; i++) {
  await p.waitForTimeout(5000);
  const quota = await p.locator('text=/quota di utilizzo|non è sufficiente|limite/i').count();
  if (quota) { state = 'quota'; break; }
  const gen = await p.locator('img[alt*="generata" i], img[src*="oaiusercontent"], img[src*="files.oaiusercontent"]').count();
  if (gen) { state = 'image'; break; }
  const still = await p.locator('button[aria-label*="Interrompi" i], button[data-testid="stop-button"]').count();
  if (!still && i > 4) {
    // generation may have finished as text — check for any large image
    const anyImg = await p.locator('article img, [data-message-author-role="assistant"] img').count();
    if (anyImg) { state = 'image'; break; }
  }
}
console.log('state:', state);
await p.screenshot({ path: `/tmp/chatgpt-${variantId}-result.png` });
if (state !== 'image') { console.log('NOIMAGE'); process.exit(2); }

// 5. extract the generated image bytes through the page (keeps cookies/session)
const dataUrl = await p.evaluate(async () => {
  const imgs = [...document.querySelectorAll('img')].filter(im =>
    (im.src.includes('oaiusercontent') || im.src.includes('files.') || im.alt?.toLowerCase().includes('generat')) && im.naturalWidth > 256);
  if (!imgs.length) return null;
  const im = imgs[imgs.length - 1];
  try {
    const r = await fetch(im.src, { credentials: 'include' });
    const blob = await r.blob();
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return 'data:' + blob.type + ';base64,' + btoa(bin);
  } catch (e) { return 'fetchfail:' + im.src.slice(0, 100); }
});
if (!dataUrl) { console.log('NOIMG-EXTRACT'); process.exit(3); }
if (dataUrl.startsWith('fetchfail')) { console.log(dataUrl); process.exit(4); }
const b64 = dataUrl.split(',', 1)[1];
const { writeFileSync } = await import('fs');
writeFileSync(OUT, Buffer.from(b64, 'base64'));
console.log('saved:', OUT);
process.exit(0);

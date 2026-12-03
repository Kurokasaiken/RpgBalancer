/** R-417 — Gemini web transport: regenerate shield+party roster emblem in chest style. */
import { chromium } from 'playwright';
import fs from 'fs';

const REF = '/tmp/stash-emblem-crop.png';
const OUT = '/Users/faustoboni/progetti_personali/RPG/.mw/runs/r417-nav-roster-fork/C2-gemini-shield-party.png';
const PROMPT = `Use the attached image only as a STYLE reference: it is the painted treasure-chest emblem of a fantasy game UI panel — rich painterly AAA game-art, warm wood browns, aged gold metal trim, deep green enamel, soft volumetric lighting, hand-painted texture.

Now paint a NEW game UI emblem: a fantasy medieval heraldic heater shield with an ornate gold frame, and inside it three small overlapping armored adventurers painted as a compact group portrait — a steel-helmed knight, a hooded ranger, a white-bearded mage with a staff. Same painterly style, same lighting, same material rendering and color family as the reference: deep green-black background, gold and champagne metal accents, muted teal-green enamel. Single centered composition filling most of the square canvas, no text, no watermark, dark moody background, soft rim light. The emblem must read clearly at very small size.`;

const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
// use the fresh empty gemini tab if present, else the first
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
const p = pages.find(pg => pg.url().endsWith('/app') || pg.url().endsWith('gemini.google.com/app')) ?? pages[pages.length - 1];
if (!p) { console.error('no gemini tab'); process.exit(1); }

await p.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);

// attach reference: hidden file inputs are present in the composer — direct path
let attached = false;
for (const inp of await p.locator('input[type="file"]').all()) {
  try { await inp.setInputFiles(REF); attached = true; console.log('attached via input'); break; } catch {}
}
if (!attached) {
  try {
    const chooserP = p.waitForEvent('filechooser', { timeout: 9000 });
    await p.locator('button[aria-label="Caricamento e strumenti"]').first().click({ timeout: 5000, force: true });
    await p.waitForTimeout(1000);
    const mi = p.locator('button, [role="menuitem"]').filter({ hasText: /^Carica file/i }).first();
    await mi.click({ timeout: 3000 });
    const chooser = await chooserP;
    await chooser.setFiles(REF);
    attached = true;
    console.log('attached via menu');
  } catch (e) {
    console.log('menu failed:', String(e).slice(0, 90));
  }
}
if (!attached) { console.log('ATTACH-FAIL'); await p.screenshot({ path: '/tmp/gem-attach-fail.png' }); process.exit(2); }
await p.waitForTimeout(4500);

// type prompt into the composer
const composer = p.locator('div[contenteditable="true"], rich-textarea div[role="textbox"], .ql-editor').first();
await composer.click({ timeout: 8000 });
await p.keyboard.insertText(PROMPT);
await p.waitForTimeout(600);
await p.locator('button[aria-label="Invia messaggio"], button[aria-label*="nvia"], button.send-button').first().click({ timeout: 5000 }).catch(async () => {
  await p.keyboard.press('Enter');
});
console.log('sent');

// wait for a generated image (blob: or googleusercontent large)
let blobUrl = null;
for (let i = 0; i < 60; i++) {
  await p.waitForTimeout(5000);
  if (await p.locator('text=/limite raggiunto|limit reached|riprova più tardi/i').count()) { console.log('state: quota'); process.exit(3); }
  blobUrl = await p.evaluate(() => {
    const imgs = [...document.querySelectorAll('img')].filter(im =>
      im.naturalWidth > 500 && (im.src.startsWith('blob:') || im.src.includes('googleusercontent.com/gg')));
    if (!imgs.length) return null;
    return imgs[imgs.length - 1].src;
  });
  if (blobUrl) break;
}
console.log('state:', blobUrl ? 'image' : 'timeout');
await p.screenshot({ path: '/tmp/gem-c2-result.png' });
if (!blobUrl) process.exit(4);

const b64 = await p.evaluate(async (u) => {
  const r = await fetch(u, { credentials: 'include' });
  const buf = await r.arrayBuffer();
  let bin = ''; const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}, blobUrl);
fs.writeFileSync(OUT, Buffer.from(b64, 'base64'));
console.log('saved:', OUT, fs.statSync(OUT).size);
process.exit(0);

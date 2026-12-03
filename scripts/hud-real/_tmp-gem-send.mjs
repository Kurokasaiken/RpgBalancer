import { chromium } from 'playwright';
import fs from 'fs';

const OUT = '/Users/faustoboni/progetti_personali/RPG/.mw/runs/r417-nav-roster-fork/C2-gemini-shield-party.png';
const PROMPT = `Use the attached image only as a STYLE reference: it is the painted treasure-chest emblem of a fantasy game UI panel — rich painterly AAA game-art, warm wood browns, aged gold metal trim, deep green enamel, soft volumetric lighting, hand-painted texture.

Now paint a NEW game UI emblem: a fantasy medieval heraldic heater shield with an ornate gold frame, and inside it three small overlapping armored adventurers painted as a compact group portrait — a steel-helmed knight, a hooded ranger, a white-bearded mage with a staff. Same painterly style, same lighting, same material rendering and color family as the reference: deep green-black background, gold and champagne metal accents, muted teal-green enamel. Single centered composition filling most of the square canvas, no text, no watermark, dark moody background, soft rim light. The emblem must read clearly at very small size.`;

const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
const p = pages.find(pg => pg.url().endsWith('/app')) ?? pages[pages.length - 1];

const composer = p.locator('div[contenteditable="true"], .ql-editor, rich-textarea div[role="textbox"]').first();
await composer.click({ timeout: 8000 });
await p.keyboard.insertText(PROMPT);
await p.waitForTimeout(600);
const sent = await p.locator('button[aria-label="Invia messaggio"]').first().click({ timeout: 4000 }).then(() => true).catch(() => false);
if (!sent) await p.keyboard.press('Enter');
console.log('sent');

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

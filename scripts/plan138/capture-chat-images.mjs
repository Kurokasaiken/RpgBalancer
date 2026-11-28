// capture generated images from an existing Gemini chat (no new submission)
import { chromium } from 'playwright';
import fs from 'node:fs';

const CHAT = process.argv[2];
const OUT = process.argv[3]; // prefix
const GEN_IMG_SEL = 'GENERATED-IMAGE img, SINGLE-IMAGE img';
fs.mkdirSync(OUT.split('/').slice(0, -1).join('/'), { recursive: true });

const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 120000 });
const ctx = browser.contexts()[0];
const page = ctx.pages().find(p => p.url().includes(CHAT));
if (!page) { console.error('chat page not found'); process.exit(1); }

const genCount = await page.evaluate(s => document.querySelectorAll(s).length, GEN_IMG_SEL);
console.log('gen images in chat:', genCount);
let saved = 0;
for (let i = 0; i < genCount && saved < 4; i++) {
  const out = `${OUT}-${saved}.png`;
  try {
    const gen = page.locator(GEN_IMG_SEL).nth(i);
    const wrap = gen.locator('xpath=ancestor::GENERATED-IMAGE | ancestor::SINGLE-IMAGE').first();
    const dlBtn = wrap.locator('button[aria-label*="Scarica" i], button[aria-label*="Download" i], DOWNLOAD-GENERATED-IMAGE-BUTTON button').first();
    const [dl] = await Promise.all([
      page.waitForEvent('download', { timeout: 20000 }),
      dlBtn.click(),
    ]);
    await dl.saveAs(out);
    saved++;
    console.log('saved (download)', out);
    continue;
  } catch (e) {
    console.log('download path failed:', String(e).slice(0, 90));
  }
  try {
    const b64 = await page.evaluate(([sel, idx]) => {
      const el = document.querySelectorAll(sel)[idx];
      const c = document.createElement('canvas');
      c.width = el.naturalWidth; c.height = el.naturalHeight;
      c.getContext('2d').drawImage(el, 0, 0);
      return c.toDataURL('image/png').split(',')[1];
    }, [GEN_IMG_SEL, i]);
    fs.writeFileSync(out, Buffer.from(b64, 'base64'));
    saved++;
    console.log('saved (canvas)', out);
  } catch (e) {
    console.log('canvas capture failed:', String(e).slice(0, 90));
  }
}
await page.screenshot({ path: `${OUT}-page.png` });
console.log(saved > 0 ? 'DONE' : 'CAPTURE_EMPTY');
await browser.close();

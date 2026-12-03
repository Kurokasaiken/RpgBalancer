import { chromium } from 'playwright';
import fs from 'fs';

const OUT = '/Users/faustoboni/progetti_personali/RPG/.mw/runs/r417-nav-roster-fork/C2-gemini-shield-party.png';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];

// find the tab containing our prompt
for (const p of ctx.pages().filter(pg => pg.url().includes('gemini.google.com'))) {
  const has = await p.evaluate(() => document.body.innerText.includes('heater shield'));
  if (!has) continue;
  console.log('found tab:', p.url().slice(0, 70));
  const candidates = await p.evaluate(() => {
    return [...document.querySelectorAll('img')]
      .filter(im => im.naturalWidth > 400)
      .map(im => ({ src: im.src, w: im.naturalWidth, h: im.naturalHeight, blob: im.src.startsWith('blob:') }));
  });
  console.log('candidates:', JSON.stringify(candidates.map(c => ({ w: c.w, h: c.h, blob: c.blob, src: c.src.slice(0, 50) }))));
  // pick the largest non-upload (uploaded ref is 512-ish thumb); generated is usually biggest
  const gen = candidates.filter(c => c.w >= 1000).pop() ?? candidates.pop();
  if (!gen) { console.log('no image yet'); continue; }
  try {
    const b64raw = await p.evaluate(async (u) => {
      const im = [...document.querySelectorAll('img')].find(x => x.src === u);
      if (!im) return null;
      const cv = document.createElement('canvas');
      cv.width = im.naturalWidth; cv.height = im.naturalHeight;
      cv.getContext('2d').drawImage(im, 0, 0);
      return cv.toDataURL('image/png');
    }, gen.src);
    if (!b64raw) { console.log('canvas null'); continue; }
    const b64 = b64raw.split(',')[1];
    fs.writeFileSync(OUT, Buffer.from(b64, 'base64'));
    console.log('saved:', OUT, fs.statSync(OUT).size);
    process.exit(0);
  } catch (e) {
    console.log('fetch fail:', String(e).slice(0, 120));
  }
}
console.log('extraction incomplete');
process.exit(1);

import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
for (const p of ctx.pages()) {
  const u = p.url();
  if (u.includes('gemini') || u.includes('chatgpt')) console.log('TAB:', u.slice(0, 90));
}
const gem = ctx.pages().filter(pg => pg.url().includes('gemini'))[0];
if (gem) {
  const imgs = await gem.evaluate(() => {
    const out = [];
    for (const im of document.querySelectorAll('img')) {
      if (im.naturalWidth > 200 && im.src && !im.src.includes('profile') && !im.src.includes('data:image/svg')) {
        out.push({ src: im.src.slice(0, 110), w: im.naturalWidth, alt: (im.alt || '').slice(0, 40) });
      }
    }
    return out.slice(-8);
  });
  console.log('gemini images:', JSON.stringify(imgs, null, 1).slice(0, 1200));
  const text = await gem.evaluate(() => document.body.innerText.slice(-600));
  console.log('page tail text:', text.replace(/\n+/g, ' | ').slice(0, 500));
}
process.exit(0);

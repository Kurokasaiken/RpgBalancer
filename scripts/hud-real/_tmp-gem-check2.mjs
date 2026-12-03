import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
const p = pages.find(pg => !pg.url().endsWith('/app') && pg.url().includes('/app/')) ?? pages[0];
console.log('active conv url:', p.url().slice(0, 70));
await p.screenshot({ path: '/tmp/gem-now.png' });
const imgs = await p.evaluate(() => {
  return [...document.querySelectorAll('img')].filter(im => im.naturalWidth > 300).map(im => ({
    src: im.src.slice(0, 60), w: im.naturalWidth,
  })).slice(-5);
});
console.log('big imgs:', JSON.stringify(imgs));
process.exit(0);

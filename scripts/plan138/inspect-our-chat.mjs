import { chromium } from 'playwright';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 120000 });
const ctx = browser.contexts()[0];
const p = ctx.pages().find(pg => pg.url().includes('3452973c662d342c'));
if (!p) { console.log('chat page not found'); await browser.close(); process.exit(1); }
const r = await p.evaluate(() => {
  const gen = [...document.querySelectorAll('GENERATED-IMAGE img, SINGLE-IMAGE img')].filter(el => el.naturalWidth > 32);
  const t = (document.body?.innerText || '').replace(/\n+/g, ' ');
  return {
    genCount: gen.length,
    genSrcs: gen.map(el => el.src.slice(0, 80)),
    limited: /limite raggiunto|limit reached/i.test(t),
    tail: t.slice(-400),
  };
});
console.log('genCount:', r.genCount);
console.log('limited:', r.limited);
console.log('srcs:', JSON.stringify(r.genSrcs));
console.log('tail:', r.tail);
await browser.close();

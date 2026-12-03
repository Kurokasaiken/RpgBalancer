import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
const p = pages.find(pg => pg.url().endsWith('/app')) ?? pages[pages.length - 1];
console.log('url:', p.url().slice(0, 60));
const btns = await p.evaluate(() => {
  const out = [];
  for (const btn of document.querySelectorAll('button')) {
    const al = btn.getAttribute('aria-label');
    if (al && out.length < 30) out.push(al);
  }
  return out;
});
console.log('aria-labels:', JSON.stringify(btns));
const fileInputs = await p.locator('input[type="file"]').count();
console.log('file inputs:', fileInputs);
process.exit(0);

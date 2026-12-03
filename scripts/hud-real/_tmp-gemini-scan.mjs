import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const gems = ctx.pages().filter(pg => pg.url().includes('gemini'));
for (const g of gems) {
  const txt = await g.evaluate(() => document.body.innerText.slice(0, 700));
  const head = txt.replace(/\n+/g, ' | ').slice(0, 320);
  console.log('---', g.url().slice(0, 60));
  console.log(head);
}
process.exit(0);

import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'))[0];
// inspect the plus button area
const plusBtns = await p.locator('button').all();
for (const btn of plusBtns.slice(0, 40)) {
  const label = await btn.getAttribute('aria-label').catch(() => null);
  const testid = await btn.getAttribute('data-testid').catch(() => null);
  const txt = (await btn.innerText().catch(() => '')).slice(0, 30);
  if (label || testid) console.log('btn:', testid, '|', label, '|', txt);
}
process.exit(0);

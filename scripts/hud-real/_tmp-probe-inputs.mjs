import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'))[0];
const info = await p.evaluate(() => {
  const inputs = [...document.querySelectorAll('input[type="file"]')].map(i => ({
    accept: i.accept, id: i.id, cls: (i.className||'').slice(0, 40), multiple: i.multiple,
    parentCls: (i.parentElement?.className || '').slice(0, 60),
  }));
  const plusBtn = document.querySelector('button[aria-label="Aggiungi file e altro"], button[data-testid="composer-plus-button"]');
  const composerPresent = !!document.querySelector('#prompt-textarea');
  return { inputs, plusBtn: !!plusBtn, composerPresent, url: location.href };
});
console.log(JSON.stringify(info, null, 1));
process.exit(0);

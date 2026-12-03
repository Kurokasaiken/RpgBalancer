import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'))[0];
// inspect buttons INSIDE the composer form area
const info = await p.evaluate(() => {
  const composer = document.querySelector('#prompt-textarea') || document.querySelector('div[contenteditable="true"]');
  if (!composer) return 'no composer';
  const form = composer.closest('form') || composer.closest('div[class*="composer"]') || composer.parentElement?.parentElement?.parentElement;
  if (!form) return 'no form';
  const btns = [...form.querySelectorAll('button')].map(b => ({
    label: b.getAttribute('aria-label'),
    testid: b.dataset.testid,
    text: b.innerText.slice(0, 20),
  }));
  return btns;
});
console.log(JSON.stringify(info, null, 1).slice(0, 800));
process.exit(0);

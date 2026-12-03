import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
const p = pages.find(pg => pg.url().endsWith('/app')) ?? pages[pages.length - 1];
await p.screenshot({ path: '/tmp/gem-state.png' });
// why did inputs fail? inspect them
const info = await p.evaluate(() => {
  return [...document.querySelectorAll('input[type="file"]')].map(i => ({
    accept: i.accept, disabled: i.disabled, hidden: i.hidden,
    display: getComputedStyle(i).display, rect: i.getBoundingClientRect().width,
    outerHTML: i.outerHTML.slice(0, 140),
  }));
});
console.log(JSON.stringify(info, null, 1).slice(0, 900));
// try setting files on each with error capture
const REF = '/tmp/stash-emblem-crop.png';
for (const [idx, inp] of (await p.locator('input[type="file"]').all()).entries()) {
  try {
    await inp.setInputFiles(REF, { timeout: 4000 });
    console.log('input', idx, 'OK');
    break;
  } catch (e) {
    console.log('input', idx, 'fail:', String(e).split('\n')[0].slice(0, 90));
  }
}
await p.waitForTimeout(2500);
await p.screenshot({ path: '/tmp/gem-after-attach.png' });
process.exit(0);

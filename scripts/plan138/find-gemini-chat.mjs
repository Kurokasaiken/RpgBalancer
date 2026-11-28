import { chromium } from 'playwright';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 30000 });
const ctx = browser.contexts()[0];
const pages = ctx.pages().filter(p => p.url().startsWith('https://gemini.google.com/app'));
console.log('gemini pages:', pages.length);
for (const p of pages) {
  try {
    const info = await Promise.race([
      p.evaluate(() => {
        const t = (document.body?.innerText || '').slice(0, 20000);
        const imgs = document.querySelectorAll('img[src*="generated"], img[src^="blob:"], model-viewer').length;
        const genImgs = [...document.querySelectorAll('img')].filter(i => /generated|im4|fife/.test(i.src)).length;
        return { five: t.includes('five sixths'), village: t.includes('frontier village'), t: t.slice(0, 200), genImgs };
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 8000)),
    ]);
    console.log(p.url().slice(0, 60), '| five:', info.five, '| village:', info.village, '| genImgs:', info.genImgs, '| head:', info.t.slice(0, 80).replace(/\n/g, ' '));
  } catch (e) {
    console.log(p.url().slice(0, 60), '| eval fail:', e.message.slice(0, 60));
  }
}
await browser.close();

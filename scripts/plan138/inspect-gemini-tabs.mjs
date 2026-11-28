import { chromium } from 'playwright';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 120000 });
const ctx = browser.contexts()[0];
const pages = ctx.pages().filter(p => p.url().includes('gemini.google.com'));
console.log('gemini pages:', pages.length);
for (const p of pages) {
  try {
    const r = await Promise.race([p.evaluate(() => {
      const ed = document.querySelector('div[contenteditable="true"], .ql-editor, textarea');
      const t = (document.body?.innerText || '').replace(/\n+/g, ' ').slice(0, 220);
      return { ed: !!ed, t };
    }), new Promise((_, rej) => setTimeout(() => rej(new Error('to')), 8000))]);
    console.log(p.url().slice(0, 58), '| editor:', r.ed, '|', r.t.slice(0, 120));
  } catch (e) { console.log(p.url().slice(0, 58), '| eval fail:', e.message.slice(0, 50)); }
}
await browser.close();

import { chromium } from 'playwright';
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222', { timeout: 30000 });
const ctx = browser.contexts()[0];
// probe a fresh background tab on /app — never touches the Director's tabs
const session = await browser.newBrowserCDPSession();
const { targetId } = await session.send('Target.createTarget', { url: 'https://gemini.google.com/app', background: true });
await new Promise(r => setTimeout(r, 6000));
const page = ctx.pages().find(p => p.url().startsWith('https://gemini.google.com/app') && !p.url().includes('/app/'));
const target = page ?? ctx.pages()[ctx.pages().length - 1];
try {
  const t = await target.evaluate(() => (document.body?.innerText || '').slice(0, 3000));
  const limited = /limite raggiunto|limit reached/i.test(t);
  console.log('LIMIT:', limited ? 'ACTIVE' : 'clear');
  const m = t.match(/(limite raggiunto[^.\n]*|data reimpostazione[^.\n]*)/i);
  if (m) console.log('msg:', m[0]);
} catch (e) { console.log('eval fail:', e.message.slice(0, 80)); }
await browser.close();

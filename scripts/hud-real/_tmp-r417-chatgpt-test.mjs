import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'));
const p = pages[0];
// open a NEW chat in the same tab (no new window): navigate to root
await p.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);
await p.screenshot({ path: '/tmp/chatgpt-fresh.png' });
// composer
const composer = p.locator('#prompt-textarea, div[contenteditable="true"]').first();
console.log('composer:', await composer.count());
process.exit(0);

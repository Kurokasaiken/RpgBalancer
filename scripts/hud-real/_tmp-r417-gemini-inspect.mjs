import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const pages = ctx.pages().filter(pg => pg.url().includes('gemini.google.com'));
console.log('gemini tabs:', pages.length);
const p = pages[pages.length - 1];
console.log('using tab:', p.url().slice(0, 60));
// navigate within the SAME tab to a fresh chat — no new tab, no foreground
await p.goto('https://gemini.google.com/app', { waitUntil: 'domcontentloaded' });
await p.waitForTimeout(5000);
const composer = p.locator('div[contenteditable="true"]').first();
console.log('composer count:', await composer.count());
const plusButtons = await p.locator('button[aria-label*="Allega" i], button[aria-label*="upload" i], button[aria-label*="immagine" i], [data-test-id*="upload" i]').count();
console.log('upload-ish buttons:', plusButtons);
const fileInputs = await p.locator('input[type="file"]').count();
console.log('file inputs:', fileInputs);
await p.screenshot({ path: '/tmp/gemini-fresh-chat.png' });
console.log('screenshot saved');
process.exit(0);

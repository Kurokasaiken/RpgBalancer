import { chromium } from 'playwright';
const b = await chromium.connectOverCDP('http://localhost:9222');
const ctx = b.contexts()[0];
const p = ctx.pages().filter(pg => pg.url().includes('chatgpt.com'))[0];
// find the + button by position: it's inside the composer form, leftmost
const composer = p.locator('#prompt-textarea, div[contenteditable="true"]').first();
const box = await composer.boundingBox();
console.log('composer box:', JSON.stringify(box));
// the + is roughly 40px left of composer start, same vertical center — look for button near there
const clicked = await p.evaluate(({ cx, cy }) => {
  const el = document.elementFromPoint(cx, cy);
  if (!el) return 'no-el';
  const btn = el.closest('button');
  if (!btn) return 'no-btn:' + el.tagName;
  btn.click();
  return 'clicked:' + (btn.getAttribute('aria-label') || btn.dataset.testid || btn.innerText.slice(0, 20));
}, { cx: box.x - 25, cy: box.y + box.height / 2 });
console.log(clicked);
await p.waitForTimeout(1200);
await p.screenshot({ path: '/tmp/chatgpt-plus-open.png' });
// list menuitems now visible
const items = await p.locator('[role="menuitem"], [role="menu"] *').all();
console.log('menu nodes:', items.length);
for (const it of items.slice(0, 15)) {
  const t = (await it.innerText().catch(() => '')).slice(0, 50).replace(/\n/g, ' ');
  if (t.trim()) console.log(' -', t);
}
process.exit(0);

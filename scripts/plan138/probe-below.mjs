import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-hudslot="events"] img', { timeout: 60000 });
// wait for boot screen to clear (up to 30s)
try { await page.waitForSelector('#game-boot-screen', { state: 'detached', timeout: 30000 }); } catch {}
await page.waitForTimeout(1500);
const m = await page.evaluate(() => {
  const img = document.querySelector('[data-hudslot="events"] img');
  const ir = img.getBoundingClientRect();
  const cx = ir.left + ir.width / 2;
  const rows = [];
  for (let y = ir.bottom + 4; y < innerHeight; y += 40) {
    const el = document.elementFromPoint(cx, y);
    const tag = el ? `${el.tagName}${el.id ? '#' + el.id : ''}${el.dataset?.testid ? '#' + el.dataset.testid : ''}${el.dataset?.hudslot ? '@' + el.dataset.hudslot : ''}` : 'null';
    if (rows.length === 0 || rows[rows.length - 1].tag !== tag) rows.push({ y: Math.round(y), tag });
  }
  // also scan bottom area for HUD chrome
  const bottom = [];
  for (let x = 20; x < innerWidth; x += innerWidth / 8) {
    const el = document.elementFromPoint(x, innerHeight - 8);
    const tag = el ? `${el.tagName}${el.id ? '#' + el.id : ''}${el.dataset?.testid ? '#' + el.dataset.testid : ''}` : 'null';
    bottom.push(tag);
  }
  return { barBottom: ir.bottom, rows, bottom: [...new Set(bottom)], viewportH: innerHeight };
});
console.log(JSON.stringify(m, null, 1));
await browser.close();

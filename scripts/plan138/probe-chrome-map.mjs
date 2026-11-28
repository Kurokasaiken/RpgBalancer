import { chromium } from 'playwright';
const browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--use-angle=metal', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('[data-hudslot="events"] img', { timeout: 60000 });
await page.waitForTimeout(2500);
const m = await page.evaluate(() => {
  // Map all fixed/absolute positioned elements with bounding rects —
  // gives the chrome layout regardless of the boot overlay.
  const out = [];
  const walk = (el) => {
    const cs = getComputedStyle(el);
    if ((cs.position === 'absolute' || cs.position === 'fixed') && el.children.length + el.textContent.trim().length > 0) {
      const r = el.getBoundingClientRect();
      if (r.width > 40 && r.height > 8 && r.top >= 0) {
        const id = el.dataset?.hudslot ? '@' + el.dataset.hudslot
          : el.dataset?.testid ? '#' + el.dataset.testid
          : el.id ? '#' + el.id : el.getAttribute('data-hudreal-nav') !== null ? '@nav' : '';
        if (id || el.tagName === 'CANVAS') out.push({ id: id || el.tagName, y: +r.top.toFixed(1), h: +r.height.toFixed(1), x: +r.left.toFixed(1), w: +r.width.toFixed(1), z: cs.zIndex });
      }
    }
    for (const c of el.children) walk(c);
  };
  walk(document.body);
  out.sort((a, b) => a.y - b.y);
  return out.slice(0, 60);
});
console.log(JSON.stringify(m, null, 1));
await browser.close();

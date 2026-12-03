// PLAN-144 P0 kit audit: verify external overlay mount feasibility on real /game.
import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'PLAN-144 P0 kit audit', args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('http://localhost:5173/game', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(4000);
const info = await page.evaluate(() => {
  const host = document.querySelector('[data-testid="chrome-day-banner"]');
  const time = document.querySelector('[data-hudreal-time]');
  if (!host || !time) return { error: 'missing', host: !!host, time: !!time };
  const t = time.getBoundingClientRect();
  const h = host.getBoundingClientRect();
  // find the disc: the circular sky container inside the svg-adjacent divs — look for rounded divs with background image
  const divs = [...time.querySelectorAll('div')];
  const skyDiv = divs.find(d => (d.style.backgroundImage || '').includes('sky-wheel-base'));
  const skyHost = skyDiv ? skyDiv.parentElement.getBoundingClientRect() : null;
  // measure the barInner transform (scale) chain
  let el = time, transforms = [];
  while (el && el !== document.body) {
    const cs = getComputedStyle(el);
    if (cs.transform !== 'none') transforms.push({ tag: el.tagName + '.' + (el.dataset.hudslot || ''), transform: cs.transform });
    el = el.parentElement;
  }
  return {
    timeRect: { x: t.x, y: t.y, w: t.width, h: t.height },
    hostRect: { x: h.x, y: h.y, w: h.width, h: h.height },
    skyHostRect: skyHost ? { x: skyHost.x, y: skyHost.y, w: skyHost.width, h: skyHost.height } : null,
    skyHostBorderRadius: skyDiv ? getComputedStyle(skyDiv.parentElement).borderRadius : null,
    transforms,
    designBar: { w: 0 },
  };
});
console.log(JSON.stringify(info, null, 1));
await browser.close();

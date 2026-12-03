import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'PLAN-144 banner capture', args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto('http://localhost:5173/game', { waitUntil: 'networkidle', timeout: 60000 });
await page.waitForTimeout(4000);
const el = await page.$('[data-testid="chrome-day-banner"]');
await el.screenshot({ path: '.mw/runs/plan144-p0-fork/board/real-banner.png' });
// zoom into the disc area specifically
const time = await page.$('[data-hudreal-time]');
const box = await time.boundingBox();
await page.screenshot({ path: '.mw/runs/plan144-p0-fork/board/real-timebar.png', clip: { x: box.x, y: box.y, width: Math.min(box.width, 140), height: box.height } });
await browser.close();
console.log('saved');

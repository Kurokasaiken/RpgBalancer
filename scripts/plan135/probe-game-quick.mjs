import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'probe-game-quick',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors=[];
page.on('pageerror',(e)=>errors.push('pageerror: '+e.message));
page.on('console',(m)=>{ if(m.type()==='error') errors.push('console: '+m.text().slice(0,200)); });
await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded', timeout: 20000 });
await page.waitForTimeout(12000);
const state = await page.evaluate(() => ({
  cam: !!window.__worldCam,
  canvases: document.querySelectorAll('canvas').length,
  bodyChildren: document.body.children.length,
})).catch(e=>({err:String(e)}));
console.log('state', JSON.stringify(state));
console.log('errors', errors.slice(0,5).join(' | ') || 'none');
await page.screenshot({ path: 'test-results/plan135-ms3/probe-current-state.png' });
await browser.close();

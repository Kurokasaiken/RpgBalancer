import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import fs from 'node:fs';
const BASE='http://localhost:5173', OUT='test-results/plan137-danger-marks';
const { browser } = await launchProbeBrowser({ purpose: 'alcove-rect-probe',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1672, height: 941 }, deviceScaleFactor: 2 });
await page.goto(`${BASE}/game`, { waitUntil:'networkidle', timeout:60000 });
await page.waitForSelector('[data-hr-res="gold"]', { state:'attached', timeout:30000 });
await page.evaluate(async () => {
  const m = await import('/src/store/useMinimalGameplay.ts');
  m.useMinimalGameplayStore.setState((s)=>({state:{...s.state,food:0,maxFood:27,isPaused:true}}));
  const veil = document.querySelector('[data-testid="game-boot-screen"]');
  if (veil) veil.style.display='none';
});
await page.waitForTimeout(500);
const info = await page.evaluate(() => {
  const out={};
  for (const id of ['gold','food','wood']) {
    const c=document.querySelector(`[data-hr-res="${id}"]`);
    const sock=c?.querySelector('[aria-hidden="true"]');
    out[id]={chip:c?.getBoundingClientRect().toJSON(), sock:sock?.getBoundingClientRect().toJSON()};
  }
  const bar=document.querySelector('[data-hudslot="resources"], [data-testid="chrome-resources"]');
  out.bar=bar?.getBoundingClientRect().toJSON();
  return out;
});
fs.writeFileSync(`${OUT}/alcove-rects.json`, JSON.stringify(info,null,1));
const r=info.bar;
await page.screenshot({ path:`${OUT}/game-slim-rect-src.png`, clip:{x:Math.max(0,r.x-20),y:Math.max(0,r.y-14),width:r.width+40,height:r.height+28} });
await browser.close();
console.log(JSON.stringify(info));

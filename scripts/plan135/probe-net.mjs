import { launchProbeBrowser } from '../lib/probe-launch.mjs';
const { browser } = await launchProbeBrowser({ purpose: 'probe-net',  args: ['--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const failed=[]; let pending=0, done=0;
page.on('requestfailed',(r)=>failed.push(r.url().slice(0,110)+' :: '+r.failure()?.errorText));
page.on('response',(r)=>{ if(r.status()>=400) failed.push(r.status()+' '+r.url().slice(0,110)); });
await page.goto('http://localhost:5173/game', { waitUntil: 'domcontentloaded', timeout: 20000 });
for (let i=0;i<8;i++){
  await page.waitForTimeout(10000);
  const st = await page.evaluate(()=>({cam:!!window.__worldCam, prog: document.querySelector('[class*=progress]')?.textContent?.slice(0,40) ?? null, txt: document.body.innerText.slice(0,80)})).catch(()=>null);
  console.log(i, JSON.stringify(st));
  if (st?.cam) break;
}
console.log('failed requests:', failed.length ? failed.slice(0,8).join('\n') : 'none');
await browser.close();

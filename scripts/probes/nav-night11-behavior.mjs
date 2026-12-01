import { launchProbeBrowser } from '../lib/probe-launch.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
/* SP-6 behavioral witness: clicks every Night 11 nav seat and records aria-pressed
 * transitions for view destinations, panel toggles and the medallion recenter control. */
const outDir = process.argv[2] ?? 'test-results/plan137-nav-night11';
mkdirSync(outDir, { recursive: true });
const { browser } = await launchProbeBrowser({ purpose: 'nav-night11-behavior', headless:true,args:['--enable-unsafe-swiftshader','--use-angle=metal']});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[]; page.on('pageerror',e=>errors.push(String(e).slice(0,200)));
await page.goto('http://127.0.0.1:5173/game?tod=night',{waitUntil:'domcontentloaded',timeout:120000});
await page.waitForSelector('[data-hudreal-nav]',{timeout:120000});
await page.waitForSelector('[data-map-ready]',{state:'attached',timeout:180000}).catch(() => {});
await page.waitForSelector('[data-testid="game-boot-screen"]',{state:'detached',timeout:180000}).catch(() => {});
await page.waitForTimeout(1500);
async function state(){return await page.evaluate(()=>Object.fromEntries([...document.querySelectorAll('[data-nav-id]')].map(b=>[b.getAttribute('data-nav-id'),{pressed:b.getAttribute('aria-pressed'),disabled:b.disabled,label:b.getAttribute('aria-label')}])));}
async function click(id){await page.locator(`[data-nav-id="${id}"]`).click({timeout:10000,noWaitAfter:true}); await page.waitForTimeout(1000);}
const out={initial:await state(),steps:{},errors};
out.steps.afterMap=await click('map').then(state);
out.steps.afterRosterOpen=await click('roster').then(state);
out.steps.afterRosterClose=await click('roster').then(state);
out.steps.afterStashOpen=await click('villageStash').then(state);
out.steps.afterStashClose=await click('villageStash').then(state);
out.steps.afterVillage=await click('village').then(state);
out.steps.afterMapReturn=await click('map').then(state).catch((e)=>({error:String(e).slice(0,180)}));
await page.locator('[data-hr-nav="recenter"]').click({timeout:10000,noWaitAfter:true}); await page.waitForTimeout(350);
out.final=await state(); out.errors=errors;
writeFileSync(`${outDir}/nav-night11-behavior.json`,JSON.stringify(out,null,2));
console.log(JSON.stringify({initial:out.initial,finalPressed:Object.fromEntries(Object.entries(out.final).map(([k,v])=>[k,v.pressed])),errors},null,1));
await browser.close();

import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({purpose:'time-body-css witness',args:['--enable-unsafe-swiftshader']});
const p = await b.newPage({viewport:{width:1400,height:700}});
await p.goto('http://localhost:5173/tools/time-body-css/index.html?v='+Date.now(),{waitUntil:'networkidle0'});
await new Promise(r=>setTimeout(r,600));
await p.evaluate(()=>{
  document.querySelectorAll('.prod,.prod2').forEach(e=>e.style.display='none');
  const tb=document.querySelector('.tbar'); tb.style.width='971px'; tb.style.left='140px'; tb.style.top='0';
});
const stage = await p.locator('.stage').boundingBox();
await p.screenshot({path:'.mw/specs/hud-real/witness/tool-now-1024.png',clip:{x:stage.x,y:stage.y,width:1200,height:190}});
await p.evaluate(()=>{document.getElementById('addons').click();});
await new Promise(r=>setTimeout(r,300));
await p.screenshot({path:'.mw/specs/hud-real/witness/tool-now-addons.png',clip:{x:stage.x,y:stage.y,width:1200,height:190}});
await p.evaluate(()=>{document.querySelector('.tbar').style.width='1100px';});
await p.screenshot({path:'.mw/specs/hud-real/witness/tool-stretched.png',clip:{x:stage.x,y:stage.y,width:1300,height:190}});
await b.close();

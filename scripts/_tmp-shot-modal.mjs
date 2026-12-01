import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-shot-modal', args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1300, height: 800 } });
await p.goto('http://localhost:5173/tools/time-body-css/index.html?v=' + Date.now(), { waitUntil: 'networkidle' });
await new Promise(r => setTimeout(r, 500));
await p.click('#showref');
await new Promise(r => setTimeout(r, 400));
await p.screenshot({ path: '.mw/specs/hud-real/witness/tool-modal.png' });
await b.close();

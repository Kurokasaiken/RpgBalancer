import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-shot-toolcss',  args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1500, height: 1100 } });
await p.goto('http://localhost:5173/tools/time-body-css/index.html', { waitUntil: 'networkidle' });
await p.waitForTimeout(600);
await p.screenshot({ path: '.mw/specs/hud-real/witness/tool-css-bar.png', fullPage: true });
await b.close();
console.log('done');

import { launchProbeBrowser } from './lib/probe-launch.mjs';
const { browser: b } = await launchProbeBrowser({ purpose: '_tmp-lab-shot',  args: ['--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 920, height: 760 } });
await p.goto('http://localhost:5173/mockups/time-sockets-lab/index.html', { waitUntil: 'networkidle', timeout: 30000 });
await p.waitForTimeout(800);
await p.screenshot({ path: '/tmp/lab-check.png' });
await b.close();

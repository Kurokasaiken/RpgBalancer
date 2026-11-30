#!/usr/bin/env node
/* PLAN-140 F1 + §8 blocking test (radice unica): with `?rcRoot=staging` every
 * rc asset the map requests must come from the staging root. Escapes caught:
 *   - the served root `/assets/world/mappa2/rc/` (must not be hit at all),
 *   - `rc_*` painted layers from `base/layers/` (must come from `<root>/layers/`),
 *   - geography-bound plates from `base/fx/` (grade, night, sapphire, mountain),
 *   - any `manifest.json` under mappa2 outside the root.
 * Canonical art legitimately outside the root (canopy cut-outs, atmosphere
 * files, ui assets) does not match any of these patterns.
 * Exit 1 = at least one rc request escaped the root (red on today's scatter,
 * green once the single-root plumbing is complete). */
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const BASE = process.env.GAME_URL ?? 'http://localhost:5173';
const STAGING = '/rc-staging';
const ESCAPES = [
  { name: 'old rc root', re: /^\/assets\/world\/mappa2\/rc\// },
  { name: 'rc_* painting outside root', re: /^\/assets\/world\/mappa2\/base\/layers\/rc_/ },
  { name: 'geography-bound plate outside root', re: /^\/assets\/world\/mappa2\/base\/fx\/(game-grade|night\/|sea-sapphire|mountain-)/ },
  { name: 'mappa2 manifest outside root', re: /^\/assets\/world\/mappa2\/(base|rc)\/.*manifest.*\.json$/ },
];

const { browser } = await launchProbeBrowser({ purpose: 'plan140 rc-root containment', args: ['--use-angle=metal'] });
const page = await browser.newPage({ viewport: { width: 2048, height: 1024 } });
const urls = [];
page.on('request', (r) => urls.push(new URL(r.url()).pathname));
await page.goto(`${BASE}/game?rcRoot=staging`, { waitUntil: 'domcontentloaded', timeout: 20000 });
let ready = false;
for (let i = 0; i < 12 && !ready; i++) {
  await page.waitForTimeout(5000);
  ready = await page.evaluate(() => Boolean(window.__worldCam)).catch(() => false);
}
const escapes = urls.filter((u) => ESCAPES.some((e) => e.re.test(u)));
const staged = urls.filter((u) => u.startsWith(`${STAGING}/`));
console.log(`ready=${ready} requests=${urls.length} under ${STAGING}: ${staged.length}`);
console.log('escapes:', escapes.length ? escapes.join('\n  ') : 'none');
console.log(`manifest hit: ${staged.some((u) => u.endsWith('/manifest.json'))}`);
await browser.close();
if (!ready) { console.log('FAIL: map never became ready'); process.exit(1); }
if (!staged.some((u) => u.endsWith('/manifest.json'))) { console.log('FAIL: staging manifest never requested'); process.exit(1); }
if (escapes.length) { console.log('FAIL: rc requests escaped the root'); process.exit(1); }
console.log('PASS: every rc request stays under the root');

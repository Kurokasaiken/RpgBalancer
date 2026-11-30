#!/usr/bin/env node
/* PLAN-140 F1: A/B capture bench. Captures /game under a chosen look with a
 * FIXED seed, a virtual clock frozen after boot, and a deterministic camera
 * (`__worldCamCtl.set`) — the raw captures §6 detectors compare, under the
 * double contract (raw, never re-registered).
 *
 *   node scripts/plan140/ab-capture.mjs --out <dir> \
 *     [--looks canonical|rc|staging[,..]] [--windows WxH[,..] | all]
 *     [--tods day,night] [--frames 4] [--views rest,grid,max] [--layers a,b]
 *     [--url http://localhost:5173]
 *
 * Output: <out>/<look>/<WxH>/<view>-<tod>-f<N>.png + <out>/capture-manifest.json
 * (window, look, camera, tod, frame timing — everything a repeat run needs). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchProbeBrowser } from '../lib/probe-launch.mjs';

const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i++) {
  const m = argv[i].match(/^--([^=]+)(?:=(.*))?$/);
  if (!m) continue;
  args[m[1]] = m[2] ?? (argv[i + 1] && !argv[i + 1].startsWith('-') ? argv[++i] : true);
}
const D2 = ['2048x1024', '2000x1024', '1920x1080', '1920x1200', '2560x1440', '1440x900', '1536x864', '1366x768', '1280x720'];
const LOOKS_URL = {
  canonical: '/game?look=v1',
  rc: '/game',
  staging: '/game?rcRoot=staging',
};
const OUT = path.resolve(args.out ?? '.mw/runs/plan140/shots/run');
const LOOKS = String(args.looks ?? 'canonical,rc').split(',');
const WINDOWS = args.windows === 'all' || !args.windows ? D2 : String(args.windows).split(',');
const TODS = String(args.tods ?? 'day,night').split(',');
const FRAMES = Number(args.frames ?? 4);
const FRAME_MS = 1500;
const VIEWS = new Set(String(args.views ?? 'rest,grid,max').split(','));
const LAYERS = args.layers ? `&layers=${args.layers}` : '';
const BASE = args.url ?? 'http://localhost:5173';
const WORLD = { w: 2752, h: 1536 };
const GRID_ZOOM = 1.6;
const MAX_ZONES = {
  peaks: [1376, 310], waterfall: [1376, 440], coastW: [720, 880], coastE: [2030, 1020], freedN: [1376, 140],
};

const SEED_INIT = `(() => { // PLAN-140 fixed seed — Math.random is the only entropy in the map
  let s = 0x1407F1;
  Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();`;

const T0 = Date.UTC(2026, 10, 30, 12, 0, 0); // fixed virtual epoch for every capture

const run = async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const manifestPath = path.join(OUT, 'capture-manifest.json');
  const prev = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { captures: [] };
  const manifest = { created: new Date().toISOString(), out: OUT, looks: LOOKS, windows: WINDOWS, tods: TODS, frames: FRAMES, frameMs: FRAME_MS, layers: args.layers ?? null, captures: prev.captures ?? [] };
  const flush = () => fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 1));
  const seen = new Set();
  for (const c of manifest.captures) seen.add(`${c.look}|${c.window}|${c.tod}|${c.view}|${c.frame}`);
  const { browser } = await launchProbeBrowser({ purpose: 'plan140 ab-capture', args: ['--use-angle=metal'] });
  for (const look of LOOKS) {
    for (const win of WINDOWS) {
      const [w, h] = win.split('x').map(Number);
      for (const tod of TODS) {
        const page = await browser.newPage({ viewport: { width: w, height: h } });
        await page.addInitScript(SEED_INIT);
        const url = `${BASE}${LOOKS_URL[look]}${LOOKS_URL[look].includes('?') ? '&' : '?'}tod=${tod}${LAYERS}`;
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
        let ready = false;
        for (let i = 0; i < 24 && !ready; i++) {
          await page.waitForTimeout(5000);
          ready = await page.evaluate(() => Boolean(window.__worldCamCtl)).catch(() => false);
        }
        if (!ready) { console.log(`SKIP ${look}/${win}/${tod}: never ready`); await page.close(); continue; }
        await page.clock.install();
        await page.clock.setFixedTime(T0);
        const restCam = await page.evaluate(() => ({ ...window.__worldCam }));
        const slots = await page.evaluate(() => {
          const el = document.querySelector('[data-hudslot="resources"]');
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return { resources: { l: r.left, r: r.right, t: r.top, b: r.bottom } };
        });
        manifest.captures = manifest.captures.filter((c) => !(c.look === look && c.window === win && c.restCam));
        manifest.captures.push({ look, window: win, restCam, slots });
        flush();
        const dir = path.join(OUT, look, win);
        fs.mkdirSync(dir, { recursive: true });
        const shoot = async (view) => {
          for (let f = 0; f < FRAMES; f++) {
            const key = `${look}|${win}|${tod}|${view}|${f}`;
            const file = path.join(dir, `${view}-${tod}-f${f}.png`);
            if (args['skip-existing'] && fs.existsSync(file)) { if (!seen.has(key)) { manifest.captures.push({ look, window: win, tod, view, frame: f, file }); seen.add(key); } continue; }
            await page.clock.runFor(FRAME_MS);
            await page.screenshot({ path: file });
            if (!seen.has(key)) { manifest.captures.push({ look, window: win, tod, view, frame: f, file }); seen.add(key); }
            flush();
          }
        };
        const center = async (cx, cy, zoom) =>
          page.evaluate(([x, y, z, vw, vh]) => window.__worldCamCtl.set({ zoom: z, panX: x - vw / (2 * z), panY: y - vh / (2 * z) }), [cx, cy, zoom, w, h]);
        try {
          if (VIEWS.has('rest')) await shoot('rest');
          if (VIEWS.has('grid')) {
            const cells = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]];
            for (let c = 0; c < cells.length; c++) {
              await center((cells[c][0] * 2 + 1) * WORLD.w / 6, (cells[c][1] * 2 + 1) * WORLD.h / 4, GRID_ZOOM);
              await shoot(`grid${c}`);
            }
          }
          if (VIEWS.has('max')) {
            const maxZ = await page.evaluate(() => window.__worldCamBounds?.maxZoom ?? 3);
            for (const [zone, [x, y]] of Object.entries(MAX_ZONES)) {
              await center(x, y, Math.min(3, maxZ));
              await shoot(`max-${zone}`);
            }
          }
        } finally {
          await page.close();
        }
        console.log(`${look}/${win}/${tod} done`);
        flush();
      }
    }
  }
  flush();
  await browser.close();
  console.log(`ab-capture complete → ${OUT} (${manifest.captures.length} records)`);
};
run().catch((e) => { console.error(e); process.exit(1); });

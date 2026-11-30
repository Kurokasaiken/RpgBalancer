#!/usr/bin/env node
/* PLAN-140 F1: seed `.mw/runs/plan140/staging/` as a symlink mirror of the
 * frozen rc-attempt1 pack, so `?rcRoot=staging` boots the *current* state
 * before any layer is rebuilt. F4 builders replace links with real files
 * layer by layer (unlink first — the save_webp write-through trap).
 *
 * Layout: staging mirrors `public/assets/world/mappa2/rc/` plus a `layers/`
 * dir holding the `rc_*` painted layers (the single-root contract: every rc
 * asset resolves under the root). The manifest is a real file with
 * `pack.packRoot` rewritten to `/rc-staging` so packAssetUrl stays inside
 * the staging root. Everything else is a symlink into the live pack —
 * content-identical to rc-attempt1 (commit 429df35a1). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const RC = path.join(repo, 'public/assets/world/mappa2/rc');
const BASE_LAYERS = path.join(repo, 'public/assets/world/mappa2/base/layers');
const STAGING = path.join(repo, '.mw/runs/plan140/staging');
const RC_LAYERS = ['rc_base_flat.v2.webp', 'rc_base_flat.nocanopy.v2.webp', 'rc_Mare.v2.webp', 'rc_Foreground.webp'];

fs.rmSync(STAGING, { recursive: true, force: true });
fs.mkdirSync(STAGING, { recursive: true });

// Mirror the whole rc/ tree as symlinks EXCEPT manifest.json (rewritten
// below) and layers/ (rebuilt as real symlinks to base/layers/rc_*).
const link = (abs, rel) => {
  const dest = path.join(STAGING, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.symlinkSync(path.relative(path.dirname(dest), abs), dest);
};
const walk = (dir, rel = '') => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    const abs = path.join(dir, e.name);
    if (e.isDirectory()) { if (r !== 'layers') walk(abs, r); continue; }
    if (r === 'manifest.json') continue;
    link(abs, r);
  }
};
walk(RC);

// Painted layers under the single root.
fs.mkdirSync(path.join(STAGING, 'layers'), { recursive: true });
for (const f of RC_LAYERS) link(path.join(BASE_LAYERS, f), `layers/${f}`);

// Manifest with staging packRoot.
const manifest = JSON.parse(fs.readFileSync(path.join(RC, 'manifest.json'), 'utf8'));
manifest.pack.packRoot = '/rc-staging';
fs.writeFileSync(path.join(STAGING, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');

const count = (dir) => fs.readdirSync(dir, { withFileTypes: true, recursive: true }).filter((e) => !e.isDirectory()).length;
console.log(`seeded ${STAGING}: ${count(STAGING)} entries (symlinks + rewritten manifest)`);

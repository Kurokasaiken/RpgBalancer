#!/usr/bin/env node
/**
 * tmp-prune — _tmp-* / test-results TTL policy (PLAN-076 T-006).
 *
 *   scripts/_tmp-*.{mjs,cjs,js} older than 7d  → trash
 *   test-results/<dir>        older than 14d  → trash
 *
 * Trash-first, never delete: victims move to ~/.mw/trash/<YYYYMMDD>/RPG/<rel>
 * (recoverable); trash day-dirs older than 7d are purged. Git-tracked files
 * are never touched. Default is a dry-run report — pass --apply to move.
 *
 *   node scripts/tmp-prune.mjs           # report only
 *   node scripts/tmp-prune.mjs --apply   # move past-TTL files to trash
 */
import { execSync } from 'node:child_process';
import {
  existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync,
} from 'node:fs';
import { dirname, join } from 'node:path';

const ROOT = process.cwd();
const APPLY = process.argv.includes('--apply');
const DAY_MS = 86400e3;
const TMP_TTL = 7 * DAY_MS;
const RESULTS_TTL = 14 * DAY_MS;
const TRASH_TTL = 7 * DAY_MS;
const TRASH = join(process.env.HOME, '.mw', 'trash');
const DAY_STAMP = new Date().toISOString().slice(0, 10).replace(/-/g, '');

let tracked = new Set();
try {
  tracked = new Set(
    execSync('git ls-files', { cwd: ROOT, encoding: 'utf8' }).split('\n'),
  );
} catch {
  console.error('tmp-prune: git ls-files failed — refusing (tracked files must never be touched)');
  process.exit(2);
}

const now = Date.now();
const victims = [];

const sdir = join(ROOT, 'scripts');
for (const f of readdirSync(sdir).filter((f) => /^_tmp-.*\.(mjs|cjs|js)$/.test(f))) {
  const st = statSync(join(sdir, f));
  if (now - st.mtimeMs > TMP_TTL) victims.push(`scripts/${f}`);
}

const tdir = join(ROOT, 'test-results');
if (existsSync(tdir)) {
  for (const d of readdirSync(tdir)) {
    try {
      const st = statSync(join(tdir, d));
      if (st.isDirectory() && now - st.mtimeMs > RESULTS_TTL) {
        victims.push(`test-results/${d}`);
      }
    } catch { /* vanished mid-scan */ }
  }
}

const todo = victims.filter((v) => !tracked.has(v));
const skipped = victims.filter((v) => tracked.has(v));

console.log(`tmp-prune ${APPLY ? 'APPLY' : 'dry-run'}: ${todo.length} past-TTL, `
  + `${skipped.length} tracked-skipped`);
for (const v of todo) {
  const dst = join(TRASH, DAY_STAMP, 'RPG', v);
  const age = ((now - statSync(join(ROOT, v)).mtimeMs) / DAY_MS).toFixed(0);
  console.log(`  ${APPLY ? 'trash' : 'would-trash'} ${v} (~${age}d)`);
  if (APPLY) {
    mkdirSync(dirname(dst), { recursive: true });
    renameSync(join(ROOT, v), dst);
  }
}
for (const v of skipped) console.log(`  skip-tracked ${v}`);

let purged = 0;
if (existsSync(TRASH)) {
  for (const day of readdirSync(TRASH)) {
    if (!/^\d{8}$/.test(day)) continue;
    const ts = Date.parse(`${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}T00:00:00Z`);
    if (now - ts <= TRASH_TTL) continue;
    if (APPLY) {
      rmSync(join(TRASH, day), { recursive: true, force: true });
      purged += 1;
    } else {
      console.log(`  would-purge trash/${day}`);
    }
  }
}
if (APPLY && purged) console.log(`  purged ${purged} trash day-dir(s)`);

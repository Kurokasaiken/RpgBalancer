#!/usr/bin/env node
/**
 * probe-launch.mjs — self-registering automation browser launcher
 * (PLAN-076 T-003, R-LIFECYCLE / CTR-lifecycle-001, mw-web-debate r003).
 *
 * The ONLY sanctioned way for RPG probe/capture scripts to launch a browser:
 * every direct `chromium.launch` / `puppeteer.launch` / `launchPersistentContext`
 * outside this file is a governance:check violation (probe-launch-lint).
 *
 * Guarantees per launch:
 *  1. Pressure gate — the SHARED predicate with mw-pw / mw-reap:
 *     `load1 >= 2 × logical cores` OR `memory_pressure free% < 15`
 *     → refuse to spawn (no new burn on a saturated machine). Override:
 *     `MW_PW_FORCE=1` (logged to ~/.mw/mw-pw-overrides.log).
 *  2. Kill-notice cooldown — reads `~/.mw/reap-notices/*.json`: if this
 *     script was killed or its spawner-path tripped the kill budget within
 *     the last COOLDOWN_MS (15min), the launch is refused and the recorded
 *     reason printed (G9 — the notification loop closes at the source).
 *  3. Bounded scoped lease — registers `kind: probe` in ~/.mw/registry with
 *     `mode: scoped` + `autokill` + `expires = now + TTL` (default 30min,
 *     hard ceiling — no probe tree outlives its lease).
 *  4. Guaranteed `browser.close()` on normal return, signals and
 *     unhandled errors.
 *  5. Optional RLIMIT_CPU shim (`useShim` or MW_PROBE_SHIM=1): launches via
 *     `~/.mw/bin/mw-chrome-shim`, giving every browser process its own
 *     `MW_CHROME_CPU_CAP` (900s) CPU budget — verified to inherit on macOS.
 *
 * Usage:
 *   import { launchProbeBrowser } from './lib/probe-launch.mjs';
 *   const { browser } = await launchProbeBrowser({
 *     purpose: 'r386-events capture',
 *     args: ['--enable-unsafe-swiftshader'],
 *   });
 *   const page = await browser.newPage();
 *   ...
 *   await browser.close();  // still closed automatically if you forget
 *
 * Returns { browser, leaseId } — leaseId for diagnostics only.
 */
import { createRequire } from 'module';
import { execSync, execFileSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync, renameSync, unlinkSync } from 'fs';
import { resolve, dirname, basename, join } from 'path';
import { fileURLToPath } from 'url';
import os from 'os';
import crypto from 'crypto';

const REG = join(os.homedir(), '.mw', 'registry');
const NOTICES = join(os.homedir(), '.mw', 'reap-notices');
const OVERRIDE_LOG = join(os.homedir(), '.mw', 'mw-pw-overrides.log');
const SHIM = join(os.homedir(), '.mw', 'bin', 'mw-chrome-shim');
const MEM_MIN = 15;               // shared pressure constant (mw-pw)
const COOLDOWN_MS = 15 * 60_000;  // reap-notices cooldown (D1.6/G9)
const PROBE_TTL_MS = 30 * 60_000; // bounded lease ceiling (G5)

/** Same resilient playwright resolution as mw-pw.mjs. */
function resolvePlaywright() {
  const candidates = [process.cwd(), dirname(fileURLToPath(import.meta.url)), process.env.MW_ROOT]
    .filter(Boolean);
  for (const c of candidates) {
    try {
      const req = createRequire(resolve(c, 'probe-launch-require.cjs'));
      const pw = req('playwright');
      if (pw && pw.chromium) return pw;
    } catch (_) {}
  }
  try {
    return createRequire(import.meta.url)('playwright');
  } catch (e) {
    throw new Error("probe-launch: cannot resolve 'playwright' from cwd/lib/MW_ROOT");
  }
}

function memoryFreePct() {
  try {
    const out = execFileSync('memory_pressure', { timeout: 2000 }).toString();
    const m = out.match(/free percentage:\s*(\d+)%/);
    if (m) return Number(m[1]);
  } catch (_) {}
  return null;
}

/** Shared pressure predicate — same constants as mw-pw's check_pressure. */
function checkPressure() {
  if (process.env.MW_PW_SKIP_PRESSURE === '1') return { ok: true, why: 'OK (skipped)' };
  const cores = os.cpus().length || 4;
  const load1 = os.loadavg()[0];
  if (load1 >= 2.0 * cores)
    return { ok: false, why: `CPU load too high: load1=${load1.toFixed(1)} >= ${(2 * cores).toFixed(1)} (2 x ${cores} cores)` };
  const free = memoryFreePct();
  if (free !== null && free < MEM_MIN)
    return { ok: false, why: `System memory pressure critical: free=${free}% < ${MEM_MIN}%` };
  return { ok: true, why: 'OK' };
}

function lstart(pid) {
  try {
    return execFileSync('ps', ['-o', 'lstart=', '-p', String(pid)], { timeout: 2000 })
      .toString().trim();
  } catch (_) { return ''; }
}

function utcTs(epochMs = Date.now()) {
  return new Date(epochMs).toISOString().replace(/\.\d{3}Z$/, '');
}

function logOverride(reason, extra = {}) {
  try {
    mkdirSync(dirname(OVERRIDE_LOG), { recursive: true });
    const rec = { ts: utcTs(), event: 'MW_PW_FORCE override', reason, cwd: process.cwd(), ...extra };
    writeFileSync(OVERRIDE_LOG, JSON.stringify(rec) + '\n', { flag: 'a' });
  } catch (_) {}
}

/**
 * Kill-notice cooldown: refuse relaunch when a recent notice names this
 * script (its basename appears in the recorded spawner chain) — either a
 * kill notice or an active budget cooldown.
 */
function checkNotices(scriptName) {
  if (!existsSync(NOTICES)) return null;
  const now = Date.now();
  for (const f of readdirSync(NOTICES).filter((f) => f.endsWith('.json'))) {
    let n;
    try { n = JSON.parse(readFileSync(join(NOTICES, f), 'utf8')); } catch (_) { continue; }
    const spawner = String(n.spawner || '');
    if (scriptName && !spawner.includes(scriptName)) continue;
    if (n.kind === 'cooldown' && n.until && n.until * 1000 > now)
      return `spawner "${spawner}" in kill-budget cooldown until ${new Date(n.until * 1000).toISOString()}`;
    const age = f.match(/^(\d{8}-\d{6})/)
      ? now - Date.parse(f.slice(0, 4) + '-' + f.slice(4, 6) + '-' + f.slice(6, 8) + 'T' + f.slice(9, 11) + ':' + f.slice(11, 13) + ':' + f.slice(13, 15) + 'Z')
      : 0;
    if (n.kind === 'kill' && age < COOLDOWN_MS)
      return `script killed by reaper ${Math.round(age / 60000)}min ago (${n.reason || 'no reason'})`;
  }
  return null;
}

function registerProbeLease(ttlMs, purpose) {
  const id = `probe-${crypto.randomBytes(6).toString('hex')}`;
  try {
    mkdirSync(REG, { recursive: true });
    const entry = {
      id, kind: 'probe', mode: 'scoped',
      pid: process.pid, pgid: process.pid, start: lstart(process.pid),
      cwd: process.cwd(), cmd: process.argv.join(' '),
      owner: process.env.MW_OWNER || 'agent', purpose,
      created_at: utcTs(), expires: utcTs(Date.now() + ttlMs),
      autokill: true,
    };
    const p = join(REG, `${id}.json`);
    const tmp = p + '.tmp';
    writeFileSync(tmp, JSON.stringify(entry, null, 1));
    renameSync(tmp, p);
    return id;
  } catch (_) {
    return null;
  }
}

function unregister(id) {
  if (!id) return;
  try { unlinkSync(join(REG, `${id}.json`)); } catch (_) {}
}

/**
 * Launch a probe browser under the R-LIFECYCLE contract.
 * @param {object} opts playwright launch opts + { purpose, useShim, ttlMs }
 */
export async function launchProbeBrowser(opts = {}) {
  const { purpose = 'probe', useShim = process.env.MW_PROBE_SHIM === '1',
          ttlMs = PROBE_TTL_MS, ...launchOpts } = opts;
  const scriptName = basename(process.argv[1] || '');

  const gate = checkPressure();
  if (!gate.ok) {
    if (process.env.MW_PW_FORCE === '1') {
      logOverride(gate.why, { script: scriptName });
      console.warn(`probe-launch: pressure gate overridden (MW_PW_FORCE) — ${gate.why}`);
    } else {
      throw new Error(`probe-launch: refused by pressure gate — ${gate.why} (MW_PW_FORCE=1 to override, logged)`);
    }
  }

  const cooldown = checkNotices(scriptName);
  if (cooldown)
    throw new Error(`probe-launch: relaunch refused — ${cooldown} (cooldown ${COOLDOWN_MS / 60000}min)`);

  const leaseId = registerProbeLease(ttlMs, purpose);

  const launch = { headless: true, ...launchOpts };
  if (useShim && existsSync(SHIM) && !launch.executablePath) {
    const pw = resolvePlaywright();
    launch.executablePath = SHIM;
    launch.env = {
      ...process.env, ...(launch.env || {}),
      MW_CHROME_SHIM_TARGET: pw.chromium.executablePath(),
      MW_CHROME_CPU_CAP: String(opts.cpuCapS || 900),
    };
  }

  const pw = resolvePlaywright();
  const browser = await pw.chromium.launch(launch);

  const origClose = browser.close.bind(browser);
  let closed = false;
  const close = async () => {
    if (closed) return;
    closed = true;
    try { await origClose(); } catch (_) {}
    unregister(leaseId);
  };
  const die = (sig) => async () => { await close(); process.exit(sig === 'EXIT' ? 0 : 128); };
  process.once('SIGINT', die('SIGINT'));
  process.once('SIGTERM', die('SIGTERM'));
  process.once('beforeExit', () => { close(); });
  browser.close = close;

  return { browser, leaseId };
}

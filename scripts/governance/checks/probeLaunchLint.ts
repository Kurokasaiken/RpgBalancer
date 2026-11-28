/**
 * probe-launch-lint — enforcement for the browser-launch invariant
 * (PLAN-076 T-003, R-LIFECYCLE / CTR-lifecycle-001).
 *
 * The invariant: `scripts/**` MUST NOT launch browsers directly
 * (`chromium.launch`, `puppeteer.launch`, `launchPersistentContext`,
 * `spawn('chrome…')`, bracket-access `["launch"]`) — only through
 * `scripts/lib/probe-launch.mjs` (self-registering: scoped probe lease,
 * shared pressure gate, guaranteed close, kill-notice cooldown) or `mw-pw`.
 * Raw launches bypass the flock/pressure gate and produced the 2026-11-28
 * incident (probe-events.mjs ~209% CPU × ~10min under load1 100-440).
 *
 * Mechanism (baseline, blocks NEW violations only — migration on-touch):
 * tracked files matching a launch pattern must appear in
 * `scripts/governance/registries/probeLaunchAllowlist.json`, seeded with the
 * ~100 pre-existing launch scripts. A NEW matching file FAILS; removing a
 * raw launch lets a file drop out of the list naturally (allowed entries for
 * files that no longer match are reported as stale hints, not failures).
 *
 * Scope: tracked `scripts/**` (`git ls-files`) in full mode, or the paths
 * passed via `--files` in staged/selftest mode.
 * Exempt: `scripts/lib/probe-launch.mjs`, `scripts/governance/**`,
 * `tests/fixtures/governance/**`.
 *
 * CLI:
 *   tsx scripts/governance/checks/probeLaunchLint.ts            # full scan
 *   tsx scripts/governance/checks/probeLaunchLint.ts --files a.mjs b.mjs
 *   tsx scripts/governance/checks/probeLaunchLint.ts --root DIR
 *
 * Exit 1 on any unlisted match; 0 otherwise.
 */
import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { join, isAbsolute, relative } from 'node:path';

const ROOT = (() => {
  const i = process.argv.indexOf('--root');
  return i >= 0 ? process.argv[i + 1] : process.cwd();
})();

const ALLOWLIST_PATH = join(ROOT, 'scripts/governance/registries/probeLaunchAllowlist.json');

const EXEMPT = [
  'scripts/lib/probe-launch.mjs',
  'scripts/governance/',
];

const LAUNCH_PATTERNS: Array<[RegExp, string]> = [
  [/\.launch\s*\(/, 'browser .launch('],
  [/\.launchPersistentContext\s*\(/, '.launchPersistentContext('],
  [/\[\s*['"]launch(?:PersistentContext)?['"]\s*\]\s*\(/, 'bracket-access launch('],
  [/\bspawn(?:Sync)?\s*\(\s*['"`][^'"`]*chrome/i, "spawn('chrome…')"],
  [/\bexec(?:File|FileSync)?\s*\(\s*['"`][^'"`]*chrome/i, "exec('chrome…')"],
];

interface Allowlist { allowed: string[]; }

function loadAllowlist(): string[] {
  if (!existsSync(ALLOWLIST_PATH)) {
    console.error(`probe-launch-lint — allowlist not found at ${ALLOWLIST_PATH}`);
    process.exit(2);
  }
  return (JSON.parse(readFileSync(ALLOWLIST_PATH, 'utf8')) as Partial<Allowlist>).allowed ?? [];
}

function filesToScan(): string[] {
  const i = process.argv.indexOf('--files');
  if (i >= 0) return process.argv.slice(i + 1);
  const out = execSync('git ls-files "scripts/**"', { cwd: ROOT }).toString();
  return out.split('\n').filter(Boolean);
}

function isExempt(p: string): boolean {
  return EXEMPT.some((e) => (e.endsWith('/') ? p.startsWith(e) : p === e));
}

function matches(content: string): string[] {
  const hits: string[] = [];
  for (const [re, label] of LAUNCH_PATTERNS) if (re.test(content)) hits.push(label);
  return hits;
}

const allowlist = new Set(loadAllowlist());
// --files paths may arrive absolute (selftest fixture collection) or
// relative (git diff) — normalize to repo-relative before matching.
const files = filesToScan()
  .map((f) => (isAbsolute(f) ? relative(ROOT, f) : f))
  .filter((f) => !isExempt(f));
const violations: string[] = [];
const matched: string[] = [];

for (const f of files) {
  const abs = join(ROOT, f);
  if (!existsSync(abs)) continue;
  const hits = matches(readFileSync(abs, 'utf8'));
  if (!hits.length) continue;
  matched.push(f);
  if (!allowlist.has(f)) violations.push(`${f} — ${hits.join(', ')}`);
}

const stale = [...allowlist].filter((a) => !matched.includes(a) && files.includes(a));

if (violations.length) {
  console.error('probe-launch-lint FAIL — raw browser launches outside scripts/lib/probe-launch.mjs:');
  for (const v of violations) console.error(`  ${v}`);
  console.error('Use launchProbeBrowser() (scripts/lib/probe-launch.mjs) or mw-pw.');
  process.exit(1);
}

if (stale.length)
  console.warn(`probe-launch-lint: ${stale.length} allowlisted file(s) no longer match — safe to drop from allowlist`);
console.log(`probe-launch-lint OK — ${matched.length} allowlisted launch file(s), no new violations`);

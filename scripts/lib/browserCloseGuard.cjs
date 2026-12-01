'use strict';
/**
 * browserCloseGuard.cjs — guaranteed teardown for raw puppeteer-browser
 * probes (R-LIFECYCLE hygiene, 2026-11-30).
 *
 * New probes should use `launchProbeBrowser()` (scripts/lib/probe-launch.mjs),
 * which also registers a scoped lease + pressure gate. Existing allowlisted
 * puppeteer scripts get the minimum guarantee instead: the browser tree dies
 * with the script — normal return, throw, signal or crash — so a dead probe
 * never leaves an orphan Chrome for Testing burning a core until mw-reap L7
 * finds it (~15 min of free burn).
 *
 * Usage:
 *   const { installBrowserCloseGuard } = require('../lib/browserCloseGuard.cjs');
 *   // or, from .mjs/.ts:  import { installBrowserCloseGuard } from '../lib/browserCloseGuard.cjs';
 *   const browser = await <your allowlisted puppeteer launch call>;
 *   installBrowserCloseGuard(browser);
 */
function installBrowserCloseGuard(browser) {
  let fired = false;
  const kill = () => {
    if (fired) return;
    fired = true;
    try {
      browser.process()?.kill('SIGKILL');
    } catch {
      /* browser already gone or externally connected */
    }
  };
  process.on('exit', kill);
  const sigExit = { SIGINT: 130, SIGTERM: 143, SIGHUP: 129 };
  for (const [sig, code] of Object.entries(sigExit)) {
    process.on(sig, () => {
      kill();
      process.exit(code);
    });
  }
  const bail = (err) => {
    console.error(err);
    kill();
    process.exit(1);
  };
  process.on('uncaughtException', bail);
  process.on('unhandledRejection', bail);
  return kill;
}

module.exports = { installBrowserCloseGuard };

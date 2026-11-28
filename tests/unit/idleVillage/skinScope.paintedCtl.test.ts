/**
 * skinScope.paintedCtl.test.ts — painted `data-ctl` controls must never fall
 * under the generic "button material" state rules.
 *
 * Regression guard for the roster-ring hover bug (Director report 2026-11-21):
 * the generic hover/active/pressed rules set the `background` SHORTHAND, which
 * resets `background-size`/`background-repeat`. On painted `data-ctl` buttons
 * that made the 168px art paint at native size inside the 30px box — the ring
 * vanished and a flat colored square showed instead ("l'anello diventa un
 * quadrato e scompare"). Painted pieces carry their own art-driven states, so
 * every generic state rule must exclude `[data-ctl]`.
 */
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const css = readFileSync(
  resolve(process.cwd(), 'src/ui/idleVillage/skins/skinScope.css'),
  'utf8',
);

describe('skinScope painted data-ctl controls (roster ring hover bug)', () => {
  it('excludes painted controls from the generic button hover rule', () => {
    expect(css).toMatch(
      /\[data-skin="close"\]\):not\(\[data-ctl\]\):hover:not\(:disabled\)\s*\{/,
    );
  });

  it('excludes painted controls from the generic button active rule', () => {
    expect(css).toMatch(
      /\[data-skin="close"\]\):not\(\[data-ctl\]\):active:not\(:disabled\)\s*\{/,
    );
  });

  it('excludes painted controls from the hud-controls hover and pressed rules', () => {
    expect(css).toMatch(
      /\[data-hud-controls\] button:not\(\[data-skin="cta"\]\):not\(\[data-ctl\]\):hover:not\(:disabled\),\s*\n\.skin-scope \[data-hud-controls\] label:not\(\[data-ctl\]\):hover/,
    );
    expect(css).toMatch(
      /\[data-hud-controls\] button:not\(\[data-ctl\]\)\[aria-pressed="true"\],\s*\n\.skin-scope \[data-hud-controls\] button:not\(\[data-ctl\]\)\[aria-checked="true"\]/,
    );
  });

  it('keeps the painted round geometry contract (art at display size, no repeat)', () => {
    expect(css).toMatch(
      /\[data-ctl="round"\][^}]*background-size:\s*(?:var\(--round-size, 30px\) var\(--round-size, 30px\)|30px 30px)/s,
    );
    expect(css).toMatch(
      /\[data-ctl="round"\][^}]*background-repeat:\s*no-repeat/s,
    );
    expect(css).toMatch(
      /\[data-ctl="round"\][^}]*background-color:\s*transparent/s,
    );
  });

  it('keeps the painted hover/pressed/selected art swap intact', () => {
    expect(css).toMatch(/round-hover\.webp/);
    expect(css).toMatch(/round-pressed\.webp/);
    expect(css).toMatch(/round-selected\.webp/);
  });

  it('adds a non-chromatic selected pennant distinct from hover and focus', () => {
    expect(css).toMatch(/button\[data-ctl="round"\]\[aria-pressed="true"\]::after/);
    expect(css).toMatch(/clip-path:\s*polygon\(50% 0, 100% 38%, 72% 100%, 28% 100%, 0 38%\)/);
    expect(css).toMatch(/button\[data-ctl="round"\]:focus-visible[^{]*\{[^}]*filter:\s*drop-shadow/s);
  });

  it('uses the shared warm ring and glyph glow for selected round controls', () => {
    expect(css).toMatch(/\[data-ctl="round"\]\[aria-checked="true"\][^{]*\{[^}]*round-selected\.webp/s);
    expect(css).toMatch(/drop-shadow\(0 0 2px rgba\(255, 232, 150, 0\.45\)\) drop-shadow\(0 0 8px rgba\(218, 156, 45, 0\.36\)\)/);
    expect(css).toMatch(/\[data-ctl="round"\]\[aria-checked="true"\] svg/);
    expect(css).toMatch(/color: #ffed9e/);
    expect(css).toMatch(/drop-shadow\(0 0 1\.6px rgba\(255, 238, 170, 0\.92\)\) drop-shadow\(0 0 4\.8px rgba\(224, 157, 45, 0\.62\)\)/);
    expect(css).not.toMatch(/round-selected-single-ring\.webp/);
  });

  it('keeps stash filters on the Gemini-generated Events-reference components in every state', () => {
    expect(css).toMatch(/data-stash-filter-shape="round"\]\[aria-pressed="true"\][^}]*\{[^}]*stash-filter-round-gemini\.webp/s);
    expect(css).toMatch(/data-stash-filter-shape="round"\]:hover:not\(:disabled\)[^}]*\{[^}]*stash-filter-round-gemini\.webp/s);
    expect(css).toMatch(/data-stash-filter-shape="pill"\]\[data-state="selected"\][^}]*\{[^}]*stash-filter-pill-empty-gemini\.webp/s);
    expect(css).toMatch(/button\[data-stash-filter-shape="pill"\][^}]*\{[^}]*width: 64px/s);
    expect(css).not.toMatch(/\[data-testid="stash-filters"\][^}]*round-selected\.webp/s);
    expect(css).toMatch(/\[data-testid="stash-filters"\] button\[data-ctl="round"\]\[data-state="selected"\][^}]*\{[^}]*drop-shadow\(0 0 3px rgba\(255, 210, 95, 0\.45\)\) drop-shadow\(0 0 6px rgba\(214, 146, 32, 0\.25\)\)/s);
  });

  it('puts the stash close button on the same Gemini round standard', () => {
    expect(css).toMatch(/data-stash-control-art="gemini-round"\]:disabled[^}]*\{[^}]*stash-filter-round-gemini\.webp/s);
    expect(css).toMatch(/data-stash-control-art="gemini-round"\] svg[^}]*\{[^}]*width: 16px[^}]*height: 16px[^}]*color: #ffed9e/s);
    expect(css).toMatch(/data-stash-control-art="gemini-round"\]:hover:not\(:disabled\)[^}]*\{[^}]*brightness\(1\.08\)[^}]*drop-shadow\(0 0 3px rgba\(255, 210, 95, 0\.45\)\)/s);
  });
});

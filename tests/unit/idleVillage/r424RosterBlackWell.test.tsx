/**
 * R-424 (Director 2026-12-03): «rimetti lo sfondo nero dietro le card, il pattern
 * d bg.png dentro le pg card (oil prev?), c'è un angolo sopra il frame, il frame va
 * sopra, c'è un frame verde dentro il frame, eliminalo».
 *  - the Roster well is black (the Cassetto's black), not the green marble;
 *  - the green 1px inset ring + green inner glow of the marble well are gone for it;
 *  - the well's corners are rounded enough not to cover the painted frame ornament tails;
 *  - the compact PG card body wears the baked oil pattern (panel-oil-emerald.webp).
 */
import React from 'react';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BASE_SKIN_CSS_VARS } from '@/ui/idleVillage/skins/skinCssVariables';
import { HudMarbleWell } from '@/ui/idleVillage/components/gameFrame/HudMarbleWell';
import { RosterStashPanel, ROSTER_STASH_CORNERS_SRC } from '@/ui/idleVillage/components/gameFrame/RosterStashPanel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const GREEN_RING = /46,\s*150,\s*108|34,\s*140,\s*96/;

describe('R-424 roster black well', () => {
  // INV:roster-stash-panel.R-424-black-well
  it('the roster shell mounts the black well variant right after the painted frame', () => {
    const { container } = render(<RosterStashPanel title="Roster"><div /></RosterStashPanel>);
    const well = container.querySelector('[data-hud-marble-well]') as HTMLElement;
    expect(well).not.toBeNull();
    expect(well.previousElementSibling?.tagName).toBe('IMG');
    expect(well.getAttribute('data-well-variant')).toBe('black');
    expect(well.style.background).toBe('var(--skin-roster-well-bg)');
    expect(well.style.borderRadius).toBe('var(--skin-roster-well-radius)');
    expect(well.style.boxShadow).toBe('var(--skin-roster-well-shadow)');
    // No marble stone or green light layers inside the black well.
    expect(well.querySelector('[data-hud-marble-stone]')).toBeNull();
    expect(well.querySelector('[data-hud-marble-light]')).toBeNull();
  });

  // INV:roster-stash-panel.R-424-black-well
  it('black well tokens: Cassetto-black fill, no green frame/glow, corners follow the painted basin rounded corners', () => {
    const bg = BASE_SKIN_CSS_VARS['--skin-roster-well-bg'];
    expect(bg).toMatch(/#030806|#020605/i);
    expect(BASE_SKIN_CSS_VARS['--skin-roster-well-shadow']).toBeTruthy();
    expect(BASE_SKIN_CSS_VARS['--skin-roster-well-shadow']).not.toMatch(GREEN_RING);
    expect(parseFloat(BASE_SKIN_CSS_VARS['--skin-roster-well-radius'])).toBeGreaterThanOrEqual(10);
  });

  // INV:roster-stash-panel.R-424-black-well — the Stash keeps its marble well (not asked to change).
  it('the marble variant is still the default and still carries its own light/stone layers', () => {
    const { container } = render(<HudMarbleWell zone={{ left: 0, top: 0, right: 100, bottom: 100 }} assetW={100} assetH={100} />);
    const well = container.querySelector('[data-hud-marble-well]') as HTMLElement;
    expect(well.getAttribute('data-well-variant')).toBe('marble');
    expect(well.querySelector('[data-hud-marble-stone]')).not.toBeNull();
    expect(well.querySelector('[data-hud-marble-light]')).not.toBeNull();
  });
});

describe('R-424 frame stays on top at the bottom corners', () => {
  // INV:roster-stash-panel.R-424-corner-ornament
  it('mounts the corner-ornament overlay right after the well and ABOVE the rows zone, so the frame is on top of a card corner', () => {
    const { container } = render(<RosterStashPanel title="Roster"><div /></RosterStashPanel>);
    const well = container.querySelector('[data-hud-marble-well]') as HTMLElement;
    const over = well.nextElementSibling as HTMLElement;
    expect(over.tagName).toBe('IMG');
    expect(over.getAttribute('data-roster-frame-corners')).toBe('');
    expect(over.getAttribute('src')).toBe(ROSTER_STASH_CORNERS_SRC);
    expect(over.getAttribute('aria-hidden')).toBe('true');
    expect(over.style.pointerEvents).toBe('none');
    const rows = container.querySelector('[data-testid="roster-stash-rows"]') as HTMLElement;
    expect(Number(over.style.zIndex)).toBeGreaterThan(Number(rows.style.zIndex));
    // Same box as the painted frame, so the ornament lands on the pixels it was cut from.
    expect(['0', '0px']).toContain(over.style.inset);
    expect(ROSTER_STASH_CORNERS_SRC).toBe('/assets/ui/hud-real/stash-frame-roster-emblem-corners.webp');
    expect(existsSync(resolve(process.cwd(), 'public' + ROSTER_STASH_CORNERS_SRC))).toBe(true);
  });

  // INV:roster-stash-panel.R-424-corner-ornament — the painted shell itself no longer has a square
  // dark basin corner on the brass curve: the build script restores the source ornament there.
  it('the build script restores the bottom-corner brass over the re-seated basin rim', () => {
    const script = readFileSync(resolve(process.cwd(), 'scripts/hud-real/build-roster-frame-emblem.py'), 'utf8');
    expect(script).toContain('restore_bottom_corner_ornament');
    expect(script).toContain('CORNER_PATCHES');
  });
});

describe('R-424 PG card oil pattern', () => {
  // INV:wanderlust-roster-card-v2.R-424-oil-body
  it('the compact row body tokens carry the baked oil webp over a dark veil, and the asset ships', () => {
    for (const key of ['--skin-roster-compact-row-bg', '--skin-roster-compact-row-bg-hover']) {
      const v = BASE_SKIN_CSS_VARS[key];
      expect(v).toContain('/assets/ui/hud-real/panel-oil-emerald.webp');
      expect(v).toMatch(/rgba\([^)]*,\s*\.\d+\)/);
      // No runtime filter/blend tricks: the pattern is pre-baked.
      expect(v).not.toMatch(/blend|filter/);
    }
    expect(existsSync(resolve(process.cwd(), 'public/assets/ui/hud-real/panel-oil-emerald.webp'))).toBe(true);
  });
});

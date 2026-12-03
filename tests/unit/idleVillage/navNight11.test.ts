import { existsSync, readFileSync } from 'node:fs';
import { createElement } from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { describe, expect, it, vi } from 'vitest';
import sharp from 'sharp';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import { HudRealNav } from '@/ui/idleVillage/hudReal/HudRealNav';
import { NAV_BAR } from '@/ui/idleVillage/hudReal/navBarGeometry';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

/* The file keeps its historical Night-11 name, but R-404 (Director 2026-12-01)
 * supersedes only the pictogram layer: the generated dock geometry, sockets and
 * medallion bar stay frozen, while the four nav voices are again the older
 * engraved glyphs instead of the painted Night 11 cut-outs. */
describe('Navbar engraved-icon contract (R-404, supersedes Night 11 pictograms)', () => {
  it('keeps the production destinations and locked flags unchanged', () => {
    expect(DEFAULT_GAME_FRAME_CONFIG.navItems.map((i) => [i.id, i.locked])).toEqual([
      ['village', false],
      ['map', false],
      ['roster', false],
      ['villageStash', false],
      ['workshop', true],
      ['tavern', true],
    ]);
  });

  it('keeps the pre-SP-6 generated dock geometry frozen', () => {
    expect(NAV_BAR.w).toBeCloseTo(513.4, 2);
    expect(NAV_BAR.h).toBeCloseTo(131.43, 2);
    expect(NAV_BAR.asset2x).toEqual([1027, 263]);
    expect(NAV_BAR.slots).toHaveLength(4);
    expect(NAV_BAR.slots.map((s) => [s.x, s.y, s.w, s.h])).toEqual([
      [45.66, 37.72, 54.4, 54],
      [129.84, 37.72, 54.4, 54],
      [328.76, 37.72, 54.4, 54],
      [412.94, 37.72, 54.4, 54],
    ]);
  });

  it('uses the versioned medallion replacement bar at the same 2x dimensions', async () => {
    const file = 'public/assets/ui/hud-real/nav/bar-dark-medallion-v2.webp';
    expect(existsSync(file)).toBe(true);
    const meta = await sharp(file).metadata();
    expect([meta.width, meta.height]).toEqual(NAV_BAR.asset2x);
  });

  it('keeps /game destination wiring: views for village/map, panel toggles for roster/stash, recenter on the medallion', () => {
    const page = readFileSync('src/pages/game-mappa2.tsx', 'utf8');
    expect(page).toContain("if (id === 'roster' || id === 'villageStash')");
    expect(page).toContain('panels.toggle(id)');
    expect(page).toContain("setView(id === 'village' ? 'village' : 'map')");
    expect(page).toContain('onRecenter={onRecenter}');
    expect(page).toContain('alsoActiveNavIds={[');
  });

  it('mounts engraved pictograms except the painted stash chest and the R-417 solid-group roster', () => {
    render(createElement(HudRealNav, {
      navItems: DEFAULT_GAME_FRAME_CONFIG.navItems,
      activeNavId: 'map',
      onRecenter: () => undefined,
    }));

    const expected: Array<[string, string]> = [
      ['village', 'nav-village'],
      ['map', 'nav-map'],
    ];
    for (const [navId, glyphId] of expected) {
      const button = document.querySelector(`[data-nav-id="${navId}"]`);
      expect(button?.querySelector(`[data-engraved="${glyphId}"]`)).toBeInTheDocument();
      expect(button?.querySelector('img')).not.toBeInTheDocument();
    }

    const rosterButton = document.querySelector('[data-nav-id="roster"]');
    const rosterImage = rosterButton?.querySelector('img');
    expect(rosterImage).toBeInTheDocument();
    expect(rosterImage).toHaveAttribute('src', '/assets/ui/nav/nav-roster-painted-128.webp');
    expect(rosterButton?.querySelector('[data-engraved="nav-company"]')).not.toBeInTheDocument();

    const stashButton = document.querySelector('[data-nav-id="villageStash"]');
    const stashImage = stashButton?.querySelector('img');
    expect(stashImage).toBeInTheDocument();
    expect(stashImage).toHaveAttribute('src', '/assets/ui/nav/nav-stash-ground-128.webp');
    expect(stashButton?.querySelector('[data-engraved="nav-stash"]')).not.toBeInTheDocument();
  });

  it('keeps the Night 11 pictogram assets out of the runtime path', () => {
    const source = readFileSync('src/ui/idleVillage/hudReal/HudRealNav.tsx', 'utf8');
    expect(source).toContain('bar-dark-medallion-v2.webp');
    expect(source).toContain("village: 'nav-village'");
    expect(source).toContain("map: 'nav-map'");
    expect(source).not.toContain("roster: 'nav-company'");
    expect(source).not.toContain("villageStash: 'nav-stash'");
    expect(source).not.toContain('icons-night11');
    expect(source).not.toContain('bar-night11-v2.webp');
    expect(source).not.toContain('navNight11Geometry');
    expect(source).not.toContain('data-ctl={night11');
  });
});

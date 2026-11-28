import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import { NAV_BAR } from '@/ui/idleVillage/hudReal/navBarGeometry';

/* SP-6 final direction (Director 2026-11-27): keep the pre-existing generated dock
   geometry/art exactly as the navbar base; swap only the four pictograms and replace
   the baked central medallion with the Gemini-regenerated version. The rejected
   Night-11 v2 silhouette must not come back into the runtime path. */
describe('Night 11 icon/medallion navbar contract', () => {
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

  it('mounts only the Night 11 pictograms in the existing sockets, without the rejected v2 dock machinery', () => {
    const source = readFileSync('src/ui/idleVillage/hudReal/HudRealNav.tsx', 'utf8');
    expect(source).toContain('bar-dark-medallion-v2.webp');
    expect(source).toContain('icons-night11-v3/village.webp');
    expect(source).toContain('icons-night11-v3/map.webp');
    expect(source).toContain('icons-night11-v3/roster.webp');
    expect(source).toContain('icons-night11-v3/stash.webp');
    expect(source).toContain("width: '100%'");
    expect(source).toContain('left: cx - medal / 2');
    expect(source).not.toContain('bar-night11-v2.webp');
    expect(source).not.toContain('navNight11Geometry');
    expect(source).not.toContain("data-ctl={night11");
    for (const icon of ['village', 'map', 'roster', 'stash']) {
      expect(existsSync(`public/assets/ui/hud-real/nav/icons-night11-v3/${icon}.webp`)).toBe(true);
    }
  });

  it('keeps the roster central head in the extracted pictogram (v2 headless regression)', async () => {
    const file = 'public/assets/ui/hud-real/nav/icons-night11-v3/roster.webp';
    const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let opaqueCentralHeadPixels = 0;
    for (let y = 15; y < 38; y++) {
      for (let x = 40; x < 57; x++) {
        if (data[(y * info.width + x) * info.channels + 3] > 20) opaqueCentralHeadPixels++;
      }
    }
    expect(opaqueCentralHeadPixels).toBeGreaterThan(250);
  });
});

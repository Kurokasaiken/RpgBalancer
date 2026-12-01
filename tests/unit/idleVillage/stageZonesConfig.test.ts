/**
 * R-413 — free-windows docking contract.
 *
 * The zone-budget arithmetic invariant (BV-09) died with the zone system
 * (Director ruling 2026-12-01): zones no longer allocate anything, so their
 * widths fund nothing. What deserves a permanent guard now is the DOCKING
 * contract — the Director's «punto specifico di default» per panel:
 *
 *   roster → top-left, villageStash → bottom-left, quest/questDetail → center
 *
 * plus the shape rules every dock entry must satisfy. Provisional docks
 * (events top-right, merchant bottom-right) are pinned as committed TODAY —
 * when the Director picks them case-by-case this test is the diff surface.
 */
import { describe, it, expect } from 'vitest';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';

const { stageZones } = DEFAULT_GAME_FRAME_CONFIG;

describe('stageZones config — free-windows docking (R-413)', () => {
  // INV:CTR-game-006.INV-1
  it('Director-assigned docks: roster top-left, stash bottom-left, quest/questDetail center', () => {
    expect(stageZones.panels.roster.dock?.anchor).toBe('top-left');
    expect(stageZones.panels.villageStash.dock?.anchor).toBe('bottom-left');
    expect(stageZones.panels.questDetail.dock?.anchor).toBe('center');
    expect(stageZones.panels.quest.dock?.anchor).toBe('center');
  });

  it('every zone-managed panel declares a valid dock anchor (overlay exempt)', () => {
    const legal = ['top-left', 'bottom-left', 'center', 'top-right', 'bottom-right'];
    for (const [id, panel] of Object.entries(stageZones.panels)) {
      if (panel.overlay) continue;
      expect(panel.dock, `${id} missing dock`).toBeDefined();
      expect(legal, `${id} anchor`).toContain(panel.dock!.anchor);
    }
  });

  it('provisional case-by-case docks: events top-right, merchant bottom-right (TBD Director)', () => {
    expect(stageZones.panels.events.dock?.anchor).toBe('top-right');
    expect(stageZones.panels.merchant.dock?.anchor).toBe('bottom-right');
  });

  it('chrome bands stay declared — the envelope clamp reads them', () => {
    expect(stageZones.chrome.topPx).toBeGreaterThan(0);
    expect(stageZones.chrome.bottomPx).toBeGreaterThan(0);
    expect(stageZones.outer.edgePx).toBeGreaterThan(0);
  });
});

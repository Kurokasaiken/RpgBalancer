/**
 * PLAN-137 SP-5 — the bottom-right controls are the Night 11 horizontal capsule:
 * an extracted three-seat shell plus the increment-1 round socket matrix. The old
 * bronze/lacquer prescription is amended by R-392; behaviour (menu, conditional
 * Director, hide HUD) is invariant.
 */
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';

const page = fs.readFileSync(path.resolve(__dirname, '../../../src/pages/game-mappa2.tsx'), 'utf8');
const recipe = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../.mw/specs/hud-real/trio-night11/extraction-recipe-v1.json'), 'utf8'));
const socketRecipe = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../.mw/specs/hud-real/trio-night11/socket-emerald-recipe-v1.json'), 'utf8'));

/** sha256 hex digest of a file, matching the recipe hash convention. */
function sha256File(filePath: string): string {
  return createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

describe('hud corner — Night 11 trio capsule (PLAN-137 SP-5)', () => {
  // INV:hud-night-trio.INV-1 — /game mounts the extracted Night 11 capsule and preserves the three stable command hooks
  it('mounts the Night 11 capsule with menu, conditional Director and hide-HUD hooks intact', () => {
    expect(page).toContain('HudNightTrioCapsule');
    expect(page).toContain('HudTrioSocketButton');
    expect(page).toContain("'data-testid': 'hud-menu-trigger'");
    expect(page).toContain("'data-testid': 'hud-director-trigger'");
    expect(page).toContain("'data-testid': 'hud-hide-toggle'");
    expect(page).toContain('shortcut="Esc"');
    expect(page).toContain('shortcut="D"');
    expect(page).toContain('shortcut={hideKey}');
    expect(page).toContain('director={directorEnabled ?');
  });

  // INV:hud-night-trio.INV-2 — the shell and hit rhythm are source-derived, not hand-invented
  it('keeps the capsule layout proportional to the versioned extraction recipe', () => {
    const corner = DEFAULT_GAME_FRAME_CONFIG.gamePage.corner;
    expect(recipe.hashes.runtime).toBe('33d2fda38baaeba5237bc5e65084a0e51df4e597e5748a21f19f8504872488f1');
    // Director ruling 2026-11-27: the shell is retired — V0 floating discs with emerald-enamel interiors,
    // deterministic derivatives of the increment-1 matrix, hash-locked per variant.
    for (const name of ['round-socket-normal', 'round-hover', 'round-pressed', 'round-selected']) {
      const entry = socketRecipe.variants[name];
      expect(sha256File(path.resolve(__dirname, '../../../', entry.output))).toBe(entry.outputSha256);
    }
    expect(recipe.diskCleaning.disks.map((d: { x: number }) => d.x)).toEqual([41, 112, 183]);
    expect(recipe.diskCleaning.disks[0].y).toBe(40);
    const sourceSpacing = recipe.diskCleaning.disks[1].x - recipe.diskCleaning.disks[0].x;
    const liveSpacing = corner.capsule.seatCenterXPx[1] - corner.capsule.seatCenterXPx[0];
    expect(liveSpacing).toBeCloseTo((corner.buttonPx + corner.gapPx), 5);
    expect(liveSpacing / sourceSpacing).toBeCloseTo(52 / 71, 3);
    expect(corner.capsule.seatCenterXPx).toEqual([30, 82, 134]);
    expect(corner.capsule.widthPx).toBe(163);
    expect(corner.capsule.heightPx).toBe(59);
  });
});

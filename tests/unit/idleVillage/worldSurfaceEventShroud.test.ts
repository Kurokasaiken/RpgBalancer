import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const css = readFileSync('src/ui/idleVillage/trailer/trailer.css', 'utf8');
const block = (selector: string): string => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = css.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  return match?.[1] ?? '';
};

describe('WorldSurfaceEventShroud — full-bleed closure (R-418)', () => {
  // INV:world-surface-event-shroud.INV-1
  it('overscans the painted images from their inner edge so exterior alpha fringes cannot expose the map', () => {
    const image = block('.ws-event-shroud__image');
    const left = block('.ws-event-shroud__half--left .ws-event-shroud__image');
    const right = block('.ws-event-shroud__half--right .ws-event-shroud__image');

    const scale = image.match(/transform:\s*scale\((\d+(?:\.\d+)?)\)/);
    expect(scale, 'shroud image must carry an explicit overscan scale').not.toBeNull();
    expect(Number(scale![1])).toBeGreaterThanOrEqual(1.03);
    expect(left).toMatch(/transform-origin:\s*100%\s+50%/);
    expect(right).toMatch(/transform-origin:\s*0%\s+50%/);
  });
});

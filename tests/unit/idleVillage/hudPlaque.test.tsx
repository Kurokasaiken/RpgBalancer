import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { HudPlaque } from '@/ui/idleVillage/skins/primitives/HudPlaque';

// INV:hud-plaque.INV-2 — R-406 (Director 2026-12-01: «togliere i punti ai 4
// angoli»): the brass corner pins + incised hairline are the `recess`
// contro-cornice treatment only. A merge regression (00cd031d2) dropped the
// guard and every plaque shape painted them.
describe('HudPlaque — recess pins gating', () => {
  it('paints the 4 brass pins only on the recess shape', () => {
    const recess = render(<HudPlaque shape="recess">x</HudPlaque>);
    expect(recess.container.querySelectorAll('circle')).toHaveLength(4);
    recess.unmount();

    for (const shape of ['field', 'panel', 'hang', 'plinth'] as const) {
      const { container, unmount } = render(<HudPlaque shape={shape}>x</HudPlaque>);
      expect(container.querySelectorAll('circle'), `shape ${shape} must not paint recess pins`).toHaveLength(0);
      unmount();
    }
  });
});

/**
 * R-392 / PLAN-137 passo 3 — Night 11 pictorial replacement of the narrator bust.
 * Behaviour is owned by r338VoceOnGame.test.tsx; this file pins only the signed visual wiring:
 * the extracted bust asset, its transparent silhouette geometry, and the bottom-anchored layout height.
 */
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HudRealVoce } from '@/ui/idleVillage/hudReal/HudRealVoce';
import { placeHudBlueprint } from '@/ui/idleVillage/hudReal/layout/gameHudPlacement';

const LABELS = { expand: 'Leggi tutto', collapse: 'Riduci', dismiss: 'Chiudi', bust: 'La voce' };

describe('R-392 — Night 11 narrator bust visual wiring', () => {
  it('uses the versioned extracted Night 11 bust at its signed design geometry', () => {
    render(<HudRealVoce labels={LABELS}>{null}</HudRealVoce>);
    const root = document.querySelector<HTMLElement>('[data-hudreal-voce]')!;
    const bust = document.querySelector<HTMLElement>('[data-hr-voce-bust]')!;
    const img = bust.querySelector('img')!;
    expect(img).toHaveAttribute('src', '/assets/ui/hud-real/voce-night11/bust-night11-v4.webp');
    expect(bust.style.width).toBe('201px');
    expect(bust.style.height).toBe('230.5px');
    expect(img.style.width).toBe('201px');
    expect(img.style.height).toBe('230.5px');
    expect(root.style.width).toBe('440px');
    expect(root.style.height).toBe('230.5px');
  });

  it('bottom-anchors the taller transparent silhouette without widening the signed 440px slot', () => {
    const p = placeHudBlueprint(1440, 900, 1);
    expect(p.voce).toBeDefined();
    expect(p.voce!.scale).toBeCloseTo(360 / 440, 3);
    expect(p.voce!.top + 230.5 * p.voce!.scale).toBeCloseTo(900 - 6, 3);
    expect(p.voce!.left + 440 * p.voce!.scale).toBeLessThanOrEqual(p.nav.left);
  });
});

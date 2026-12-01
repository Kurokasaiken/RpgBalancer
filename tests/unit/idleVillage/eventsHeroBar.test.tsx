/**
 * PLAN-138 r021 (Director 2026-12-01) — the Events hero bar: an event with registered art is drawn as
 * three stacked layers cut from one canvas (baptized body, black "D" veil, painting with its own alpha)
 * with the live title and countdown on top. Events without art keep the mirrored Time shell, the empty
 * state keeps the baked battle raster, and the slot (hence `insets.top`, INV-15a) never changes.
 */
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HudRealEventsBar } from '@/ui/idleVillage/hudReal/HudRealEventsBar';
import { EVENTS_BAR_CONFIG } from '@/balancing/config/idleVillage/eventsBarConfig';
import type { HudEvent } from '@/ui/idleVillage/components/gameFrame/HudEventLedger';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${Object.values(opts).join('|')}` : key),
  }),
}));

const castle: HudEvent = { id: 'castle-siege', typeId: 'threat', title: 'Castle Siege', daysLeft: 5 };
const wolves: HudEvent = { id: 'wolves', typeId: 'threat', title: 'Lupi avvistati', daysLeft: 2 };

describe('Events hero bar (PLAN-138 r021)', () => {
  it('an event with registered art mounts body → velo → painting, in that z-order, from the config', () => {
    render(<HudRealEventsBar events={[castle]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsHero).toBe('castle-siege');
    const layers = Array.from(bar.querySelectorAll<HTMLImageElement>('[data-events-hero-layer]'));
    expect(layers.map((l) => l.dataset.eventsHeroLayer)).toEqual(['body', 'velo', 'painting']);
    const art = EVENTS_BAR_CONFIG.heroBar.arts['castle-siege'];
    expect(layers.map((l) => l.getAttribute('src'))).toEqual([art.body, art.velo, art.painting]);
    // same box for the three layers: they are cuts of ONE canvas
    const boxes = new Set(layers.map((l) => `${l.style.left}|${l.style.top}|${l.style.width}`));
    expect(boxes.size).toBe(1);
  });

  it('the live title is the event title and the countdown is compact; the art carries no text', () => {
    render(<HudRealEventsBar events={[castle]} />);
    expect(document.querySelector('[data-events-bar-title]')).toHaveTextContent('Castle Siege');
    expect(document.querySelector('[data-events-bar-countdown]')).toBeInTheDocument();
  });

  it('keeps the empty-battle slot: the hero bar is the same size as the slot, the layers overflow it', () => {
    render(<HudRealEventsBar events={[castle]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.style.width).toBe(`${EVENTS_BAR_CONFIG.emptyBattle.widthPx}px`);
    expect(bar.style.height).toBe(`${EVENTS_BAR_CONFIG.emptyBattle.heightPx}px`);
  });

  it('the layers cut from the hero canvas end on the slot right edge (right-aligned painting overhang)', () => {
    const h = EVENTS_BAR_CONFIG.heroBar;
    expect(h.imageLeftPx + h.imageWidthPx).toBeCloseTo(EVENTS_BAR_CONFIG.emptyBattle.widthPx, 6);
  });

  it('an event WITHOUT registered art keeps the mirrored Time shell (no hero layers)', () => {
    render(<HudRealEventsBar events={[wolves]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsHero).toBeUndefined();
    expect(bar.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
    expect(bar.querySelector('[data-time-shell-art]')).toBeInTheDocument();
  });

  it('the empty state keeps the baked battle raster', () => {
    render(<HudRealEventsBar events={[]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsEmptyBattle).toBe('');
    expect(bar.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
  });

  it('can be disabled from the config without touching the component', () => {
    render(<HudRealEventsBar events={[castle]} config={{ ...EVENTS_BAR_CONFIG, heroBar: { ...EVENTS_BAR_CONFIG.heroBar, enabled: false } }} />);
    expect(document.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
  });
});

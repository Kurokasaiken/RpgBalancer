/**
 * PLAN-138 r021 (Director 2026-12-01) — the Events hero bar: an event with registered art is drawn as
 * three stacked layers cut from one canvas (baptized body, black "D" veil, painting with its own alpha)
 * with the live title and countdown on top. Events without art keep the mirrored Time shell, the empty
 * state uses quiet hero art when registered (otherwise the baked battle raster), and the slot (hence `insets.top`, INV-15a) never changes.
 */
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HudRealEventsBar } from '@/ui/idleVillage/hudReal/HudRealEventsBar';
import { EVENTS_BAR_CONFIG, type EventsBarConfig } from '@/balancing/config/idleVillage/eventsBarConfig';
import { HERO_EVENT_MOCKS_CONFIG } from '@/balancing/config/idleVillage/heroEventMocksConfig';
import type { HudEvent } from '@/ui/idleVillage/components/gameFrame/HudEventLedger';
import { heroEventShowcaseEnabled, heroEventShowcaseEvent } from '@/ui/idleVillage/components/gameFrame/nextEvent';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${Object.values(opts).join('|')}` : key),
  }),
}));

const castle: HudEvent = { id: 'castle-siege', typeId: 'threat', title: 'Castle Siege', daysLeft: 5 };
const wolves: HudEvent = { id: 'wolves', typeId: 'threat', title: 'Lupi avvistati', daysLeft: 2 };

function configWithHeroArt(artId: string, basePath: string): EventsBarConfig {
  return {
    ...EVENTS_BAR_CONFIG,
    heroBar: {
      ...EVENTS_BAR_CONFIG.heroBar,
      arts: {
        ...EVENTS_BAR_CONFIG.heroBar.arts,
        [artId]: { body: `${basePath}-body.webp`, velo: `${basePath}-velo.webp`, painting: `${basePath}-painting.webp` },
      },
    },
  };
}

describe('Events hero bar (PLAN-138 r021)', () => {
  it('an event with registered art mounts body → velo → painting, in that z-order, from the config', () => {
    render(<HudRealEventsBar events={[castle]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsHero).toBe('castle-siege');
    const layers = Array.from(bar.querySelectorAll<HTMLImageElement>('[data-events-hero-layer]'));
    expect(layers.map((l) => l.dataset.eventsHeroLayer)).toEqual(['body', 'velo', 'painting']);
    const art = EVENTS_BAR_CONFIG.heroBar.arts['castle-siege'];
    expect(layers.map((l) => l.getAttribute('src'))).toEqual([art.body, art.velo, art.painting]);
    // same registered box for the three layers: they are cuts of ONE canvas; only the
    // painting receives the configured rightward readability shift.
    const boxes = new Set(layers.map((l) => `${l.style.left}|${l.style.top}|${l.style.width}`));
    expect(boxes.size).toBe(1);
    expect(layers[0].style.transform).toBe('');
    expect(layers[1].style.transform).toBe('');
    expect(layers[2].style.transform).toBe(`translateX(${EVENTS_BAR_CONFIG.heroBar.paintingShiftXPx}px)`);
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

  it('keeps the body/veil registration right-aligned while shifting only the painting for countdown legibility', () => {
    const h = EVENTS_BAR_CONFIG.heroBar;
    expect(h.imageLeftPx + h.imageWidthPx).toBeCloseTo(EVENTS_BAR_CONFIG.emptyBattle.widthPx, 6);
    expect(h.paintingShiftXPx).toBe(60);
  });

  it('an event WITHOUT registered art keeps the mirrored Time shell (no hero layers)', () => {
    render(<HudRealEventsBar events={[wolves]} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsHero).toBeUndefined();
    expect(bar.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
    expect(bar.querySelector('[data-time-shell-art]')).toBeInTheDocument();
  });

  it('uses artId for the hero-art lookup when the runtime row id differs', () => {
    const mockInvasion: HudEvent = { id: 'mock-invasion', artId: 'invasion', typeId: 'threat', title: 'Goblin Invasion', daysLeft: 5 };
    const config = configWithHeroArt('invasion', '/test/invasion');
    render(<HudRealEventsBar events={[mockInvasion]} config={config} />);
    const layers = Array.from(document.querySelectorAll<HTMLImageElement>('[data-events-hero-layer]'));
    expect(layers.map((l) => l.getAttribute('src'))).toEqual([
      '/test/invasion-body.webp',
      '/test/invasion-velo.webp',
      '/test/invasion-painting.webp',
    ]);
  });

  it('renders the quiet empty state through the three hero layers when quiet art is registered', () => {
    const quietArtId = HERO_EVENT_MOCKS_CONFIG.quiet.artId;
    const config = configWithHeroArt(quietArtId, '/test/nice-day');
    render(<HudRealEventsBar events={[]} config={config} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsEmptyHero).toBe(quietArtId);
    expect(bar.dataset.eventsEmptyBattle).toBeUndefined();
    const layers = Array.from(bar.querySelectorAll<HTMLImageElement>('[data-events-hero-layer]'));
    expect(layers.map((l) => l.dataset.eventsHeroLayer)).toEqual(['body', 'velo', 'painting']);
    expect(layers.map((l) => l.getAttribute('src'))).toEqual([
      '/test/nice-day-body.webp',
      '/test/nice-day-velo.webp',
      '/test/nice-day-painting.webp',
    ]);
    expect(layers[2].style.transform).toBe(`translateX(${EVENTS_BAR_CONFIG.heroBar.paintingShiftXPx}px)`);
    const title = bar.querySelector('[data-events-bar-title]') as HTMLElement;
    expect(title).toHaveTextContent('gameFrame.events.empty');
    expect(title.style.fontSize).toBe('calc(14px * var(--hud-text-k, 1))');
    expect(title.style.color).toBe(EVENTS_BAR_CONFIG.colors.gold);
    const textBox = title.parentElement as HTMLElement;
    expect(textBox.style.left).toBe(`${EVENTS_BAR_CONFIG.heroBar.quietText.xPx}px`);
    expect(textBox.style.width).toBe(`${EVENTS_BAR_CONFIG.heroBar.quietText.wPx}px`);
  });

  it('the empty state keeps the baked battle raster when no quiet hero art is registered', () => {
    const arts = { ...EVENTS_BAR_CONFIG.heroBar.arts };
    delete arts[HERO_EVENT_MOCKS_CONFIG.quiet.artId];
    const config = { ...EVENTS_BAR_CONFIG, heroBar: { ...EVENTS_BAR_CONFIG.heroBar, arts } };
    render(<HudRealEventsBar events={[]} config={config} />);
    const bar = document.querySelector('[data-hudreal-events-bar]') as HTMLElement;
    expect(bar.dataset.eventsEmptyBattle).toBe('');
    expect(bar.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
  });

  it('can be disabled from the config without touching the component', () => {
    render(<HudRealEventsBar events={[castle]} config={{ ...EVENTS_BAR_CONFIG, heroBar: { ...EVENTS_BAR_CONFIG.heroBar, enabled: false } }} />);
    expect(document.querySelector('[data-events-hero-layer]')).not.toBeInTheDocument();
  });

  // INV:game-top-chrome.INV-15
  it('keeps Castle Siege out of `/game` by default and mounts it only through the explicit preview seam', () => {
    const showcase = EVENTS_BAR_CONFIG.heroBar.showcase;
    expect(showcase).toMatchObject({ enabled: true, eventId: 'castle-siege', typeId: 'threat', daysLeft: 5 });
    expect(EVENTS_BAR_CONFIG.heroBar.arts[showcase.eventId]).toBeDefined();
    expect(heroEventShowcaseEnabled(null)).toBe(false);
    expect(heroEventShowcaseEnabled('castle-siege')).toBe(true);
    expect(heroEventShowcaseEnabled('castle-siege,knights-tournament')).toBe(true);
    expect(heroEventShowcaseEnabled('knights-tournament')).toBe(false);
    expect(heroEventShowcaseEnabled('0')).toBe(false);
  });

  // INV:game-top-chrome.INV-15
  it('builds the showcase ledger row from config and live i18n title', () => {
    const showcase = EVENTS_BAR_CONFIG.heroBar.showcase;
    expect(heroEventShowcaseEvent('Castle Siege')).toEqual({
      id: showcase.eventId,
      typeId: showcase.typeId,
      title: 'Castle Siege',
      daysLeft: showcase.daysLeft,
      at: showcase.at,
    });
    expect(heroEventShowcaseEvent('Castle Siege', { ...showcase, enabled: false })).toBeNull();
  });
});

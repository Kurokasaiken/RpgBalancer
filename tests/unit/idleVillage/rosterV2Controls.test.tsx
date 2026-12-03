/**
 * Roster V2 header controls — unit tests.
 *
 * Covers the restored V1 filtering/sorting surface on DragTestContainerV2:
 * - status select filters the rendered list (all / heroes / per-status)
 * - the sort select is no longer an inert mockup: rosterSortConfig modes and
 *   dynamic statSnapshot stats reorder the rendered cards after filtering,
 *   inside the hero / active / blocked groups.
 * - the direction toggle applies to stat sorts only.
 *
 * Framework: Vitest + React Testing Library
 */

import { describe, it, expect, vi } from 'vitest';
import '@testing-library/jest-dom';
import { fireEvent, render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DndContext } from '@dnd-kit/core';
import { DragProvider } from '@/ui/idleVillage/components/DragContext';
import DragTestContainerV2 from '@/ui/idleVillage/rosterV2/DragTestContainerV2';
import type { ResidentState } from '@/engine/game/idleVillage/TimeEngine';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, defaultValue?: string) => defaultValue || key,
  }),
}));

const makeResident = (overrides: Partial<ResidentState>): ResidentState => ({
  id: 'res-x',
  displayName: 'X',
  status: 'available',
  fatigue: 0,
  currentHp: 100,
  maxHp: 100,
  isHero: false,
  isInjured: false,
  survivalCount: 0,
  survivalScore: 0,
  ...overrides,
});

const RESIDENTS: ResidentState[] = [
  makeResident({
    id: 'res-alpha',
    displayName: 'Alpha',
    currentHp: 100,
    fatigue: 10,
    statSnapshot: { damage: 5 },
  }),
  makeResident({
    id: 'res-beta',
    displayName: 'Beta',
    currentHp: 80,
    fatigue: 20,
    statSnapshot: { damage: 15 },
  }),
  makeResident({
    id: 'res-gamma',
    displayName: 'Gamma',
    status: 'injured',
    isInjured: true,
    currentHp: 30,
    fatigue: 80,
    statSnapshot: { damage: 30 },
  }),
  makeResident({
    id: 'res-zeta',
    displayName: 'Zeta',
    isHero: true,
    currentHp: 90,
    fatigue: 5,
    statSnapshot: { damage: 1 },
  }),
];

const WRAPPER = ({ children }: { children: React.ReactNode }) => (
  <DndContext>
    <DragProvider>{children}</DragProvider>
  </DndContext>
);

/**
 * Reads the rendered card order from the roster list.
 * Card wrappers carry data-resident-id as direct children of the list container.
 */
function renderedOrder(container: HTMLElement): string[] {
  const list = container.querySelector('[data-resident-count]');
  if (!list) return [];
  return Array.from(list.children)
    .map((el) => el.getAttribute('data-resident-id'))
    .filter((id): id is string => Boolean(id));
}

describe('DragTestContainerV2 header controls', () => {
  it('status filter narrows the list and updates the counter', async () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });

    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-alpha',
      'res-beta',
      'res-gamma',
    ]);
    expect(container.querySelector('[data-testid="resident-count"]')?.textContent).toBe('4/4');

    const select = container.querySelector('[data-testid="roster-filter-select"]') as HTMLSelectElement;
    await userEvent.selectOptions(select, 'injured');
    expect(renderedOrder(container)).toEqual(['res-gamma']);

    await userEvent.selectOptions(select, 'heroes');
    expect(renderedOrder(container)).toEqual(['res-zeta']);

    await userEvent.selectOptions(select, 'all');
    expect(renderedOrder(container)).toHaveLength(4);
  });

  it('sort select reorders cards with the V1 modes (name-desc, hp-desc, fatigue-asc)', async () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });
    const sort = container.querySelector('[data-testid="roster-stat-sort-select"]') as HTMLSelectElement;

    // name Z→A inside the groups: hero group stays first, blocked stays last
    await userEvent.selectOptions(sort, 'name-desc');
    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-beta',
      'res-alpha',
      'res-gamma',
    ]);

    // HP highest first inside groups
    await userEvent.selectOptions(sort, 'hp-desc');
    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-alpha',
      'res-beta',
      'res-gamma',
    ]);

    // Fatigue lowest first inside groups
    await userEvent.selectOptions(sort, 'fatigue-asc');
    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-alpha',
      'res-beta',
      'res-gamma',
    ]);
  });

  it('dynamic stat sort orders by statSnapshot and respects the direction toggle', async () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });
    const sort = container.querySelector('[data-testid="roster-stat-sort-select"]') as HTMLSelectElement;
    const direction = container.querySelector('[data-testid="roster-stat-sort-direction"]') as HTMLButtonElement;

    // Direction toggle is meaningful only for stat sorts
    expect(direction).toBeDisabled();

    await userEvent.selectOptions(sort, 'stat:damage');
    expect(direction).toBeEnabled();

    // Default direction desc: damage 30 is in the blocked group (Gamma stays last),
    // so within the active group Beta(15) precedes Alpha(5)
    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-beta',
      'res-alpha',
      'res-gamma',
    ]);

    await userEvent.click(direction); // asc
    expect(renderedOrder(container)).toEqual([
      'res-zeta',
      'res-alpha',
      'res-beta',
      'res-gamma',
    ]);
  });

  it('status filter and stat sort compose: sort applies to the filtered subset', async () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });
    const status = container.querySelector('[data-testid="roster-filter-select"]') as HTMLSelectElement;
    const sort = container.querySelector('[data-testid="roster-stat-sort-select"]') as HTMLSelectElement;

    await userEvent.selectOptions(status, 'available');
    await userEvent.selectOptions(sort, 'stat:damage');

    expect(renderedOrder(container)).toEqual(['res-zeta', 'res-beta', 'res-alpha']);
  });

  it('empty filter result shows the empty state', async () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });
    const status = container.querySelector('[data-testid="roster-filter-select"]') as HTMLSelectElement;
    await userEvent.selectOptions(status, 'dead');

    expect(renderedOrder(container)).toEqual([]);
    expect(container.querySelector('[data-resident-count]')?.getAttribute('data-resident-count')).toBe('0');
  });

  // INV:drag-test-container-v2.INV-2 — R-257: filtering re-sizes the filtered
  // set on every assign/remove —
  // under classic (non-overlay) scrollbars the vertical bar steals inner
  // width, pushing rows into an h-overflow band, and its appear/disappear
  // reflows the whole list = the «resize con le bande» the Director saw.
  // The list must pin its geometry: no horizontal overflow ever, and a
  // reserved scrollbar gutter so inner width never toggles.
  it('the card list pins its scroll geometry: x-overflow hidden + reserved scrollbar gutter', () => {
    const { container } = render(<DragTestContainerV2 residents={RESIDENTS} />, {
      wrapper: WRAPPER,
    });
    const list = container.querySelector('[data-resident-count]') as HTMLElement;
    expect(list.style.overflowX).toBe('hidden');
    expect(list.className).toContain('scrollbar-gutter');
  });

  // INV:drag-test-container-v2.INV-3 — compact header controls consume the
  // shared round-socket vocabulary instead of owning divergent ring/pill chrome.
  it('compact header controls use the shared round socket vocabulary', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );

    expect(container.querySelectorAll('[data-ctl="round"]').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('[data-testid="roster-filter-select"]')?.closest('[data-ctl="round"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="roster-stat-sort-select"]')?.closest('[data-ctl="round"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="roster-stat-sort-direction"]')?.getAttribute('data-ctl')).toBe('round');
  });

  // INV:drag-test-container-v2.INV-9 — filter/sort explain themselves via HudTooltip, never native title.
  it('header filter/sort controls use HUD tooltip grammar instead of native title hints (R-417)', async () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );
    const filterSelect = container.querySelector('[data-testid="roster-filter-select"]') as HTMLSelectElement;
    const sortSelect = container.querySelector('[data-testid="roster-stat-sort-select"]') as HTMLSelectElement;
    const filterPill = filterSelect.closest('label');
    const sortPill = sortSelect.closest('label');
    expect(filterPill).not.toHaveAttribute('title');
    expect(sortPill).not.toHaveAttribute('title');
    fireEvent.focus(filterSelect);
    await waitFor(() => expect(filterPill).toHaveAttribute('aria-describedby'));
    fireEvent.focus(sortSelect);
    await waitFor(() => expect(sortPill).toHaveAttribute('aria-describedby'));
  });

  // INV:drag-test-container-v2.INV-4 — R-412 replaces the slice-kit plaque with
  // the actual painted Stash-frame construction. The painting is the shell; the
  // roster content lives in asset-measured DOM zones over it.
  it('compact HUD roster mounts the painted Stash shell with measured content zones', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" onClose={() => undefined} />,
      { wrapper: WRAPPER },
    );

    const shell = container.querySelector('[data-testid="roster-stash-panel"]') as HTMLElement;
    expect(shell).not.toBeNull();
    expect(shell.style.aspectRatio).toBe('1146 / 831');
    expect(shell.querySelector('img[src*="stash-frame-roster-emblem.webp"]')).not.toBeNull();
    expect(container.querySelector('[data-frame-manifest="stash-painted-frame"]')).toBeNull();
    const close = shell.querySelector('[data-panel-close]') as HTMLElement;
    expect(close).not.toBeNull();
    expect(close.style.getPropertyValue('--round-size')).toBe('30px');

    const title = container.querySelector('[data-testid="roster-drag-handle"]') as HTMLElement;
    expect(title.style.left).toBe('20.5%');
    expect(title.style.top).toBe('3.6%');
    expect(title.style.width).toBe('40%');
    expect(title.style.height).toBe('10.5%');

    const rows = container.querySelector('[data-testid="roster-stash-rows"]') as HTMLElement;
    // R-416: rows sit inside the re-seated painted basin (asset x 58..1090, y 130..784).
    expect(Number.parseFloat(rows.style.left)).toBeCloseTo((58 / 1146) * 100, 3);
    expect(Number.parseFloat(rows.style.top)).toBeCloseTo((130 / 831) * 100, 3);
    expect(Number.parseFloat(rows.style.width)).toBeCloseTo((1032 / 1146) * 100, 3);
    expect(Number.parseFloat(rows.style.height)).toBeCloseTo((654 / 831) * 100, 3);
  });

  // INV:drag-test-container-v2.INV-5 — the painted rows zone owns the vertical
  // extent (asset y 130..790); the list fills it instead of using the legacy
  // 178px slice-kit window. At the stage width 320px the zone is ≈184px tall,
  // which still keeps five compact rows visible (5×34 + 4 gaps×2 = 178px).
  it('compact density makes the list fill the painted rows zone', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );

    const list = container.querySelector('[data-resident-count]') as HTMLElement;
    expect(list.style.position).toBe('absolute');
    expect(list.style.inset).toBe('0');
    expect(list.style.maxHeight).toBe('none');
  });

  // INV:drag-test-container-v2.INV-8 — compact utility controls use the 18px
  // roster-scoped token; the painted shell close is the explicit Stash-seat
  // exception and stays 30px.
  it('compact shell controls use the roster token while close keeps the Stash seat size', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" onClose={() => undefined} />,
      { wrapper: WRAPPER },
    );
    const controls = container.querySelector('[data-testid="roster-stash-controls"]') as HTMLElement;
    expect(controls.style.getPropertyValue('--round-size')).toBe('var(--skin-roster-compact-control-size)');
    const close = container.querySelector('[data-panel-close]') as HTMLElement;
    expect(close.style.getPropertyValue('--round-size')).toBe('30px');
  });

  // INV:drag-test-container-v2.INV-7 — R-412 supersedes the roster plaque:
  // no compact plaque clearance class is applied inside the painted shell.
  it('painted shell does not apply the legacy compact plaque clearance', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );
    expect(container.querySelector('[data-testid="roster-stash-panel"]')).not.toBeNull();
    expect(Array.from(container.querySelectorAll('[class]')).some((el) => el.getAttribute('class')?.includes('p-(--skin-roster-compact-plaque-clearance)'))).toBe(false);
  });

  // INV:drag-test-container-v2.INV-6 — R-412 retires every slice-kit frame
  // from the default roster path; slices remain comparison-only overrides.
  it('painted shell does not mount legacy slice-kit frame manifests by default', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );
    expect(container.querySelector('[data-testid="roster-stash-panel"]')).not.toBeNull();
    expect(container.querySelector('[data-frame-manifest]')).toBeNull();
  });

  // INV:roster-stash-panel.INV-1 — the shell is the painted Stash asset,
  // width-driven at the source aspect ratio, not a reconstructed slice kit.
  it('RosterStashPanel paints the Stash asset as a width-driven shell', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );
    const shell = container.querySelector('[data-testid="roster-stash-panel"]') as HTMLElement;
    expect(shell.style.aspectRatio).toBe('1146 / 831');
    expect(shell.querySelector('img[src*="stash-frame-roster-emblem.webp"]')).not.toBeNull();
  });

  // INV:roster-stash-panel.INV-2 — title, controls, rows and close are live
  // DOM seated in the asset-measured zones.
  it('RosterStashPanel seats live roster DOM in the measured painted zones', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" onClose={() => undefined} />,
      { wrapper: WRAPPER },
    );
    expect((container.querySelector('[data-testid="roster-drag-handle"]') as HTMLElement).style.left).toBe('20.5%');
    expect(container.querySelector('[data-testid="roster-stash-controls"]')).not.toBeNull();
    expect(container.querySelector('[data-testid="roster-stash-rows"]')).not.toBeNull();
    expect((container.querySelector('[data-panel-close]') as HTMLElement).style.getPropertyValue('--round-size')).toBe('30px');
  });

});

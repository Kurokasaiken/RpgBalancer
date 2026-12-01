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
import { render } from '@testing-library/react';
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

  // INV:drag-test-container-v2.INV-4 — the compact HUD plaque owns the
  // reusable Stash slice-kit frame (`stash-frame`), with the PLAN-127 emerald
  // frames available only through the explicit `?frame=` comparison override.
  // R-406: the four corner pieces are dropped on the roster — edges and
  // midpoint gems stay, zero corner art renders.
  it('compact HUD roster mounts the reusable Stash slice-kit frame', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );

    const frame = container.querySelector('[data-frame-manifest="stash-painted-frame"]');
    expect(frame).not.toBeNull();
    expect(container.querySelector('[data-frame-manifest="panel-frame7"]')).toBeNull();
    expect(frame?.querySelectorAll('img[src*="stash-painted-frame/corner-"]')).toHaveLength(4);
    expect(frame?.querySelectorAll('img[src*="stash-painted-frame/gem-"]')).toHaveLength(2);
  });


  // INV:drag-test-container-v2.INV-5 — R-405 asked ≥3-4 visible residents;
  // R-407 (Director 2026-12-01 «meno spazio vuoto, denso») packed the chrome
  // and grew the default scroll window to exactly five compact rows
  // (5·34 + 4·2 = 178px): dense like the stash, never a peephole.
  it('compact density sizes the default list at exactly five visible residents', () => {
    const { container } = render(
      <DragTestContainerV2 residents={RESIDENTS} useWanderlustSkin density="compact" />,
      { wrapper: WRAPPER },
    );

    const list = container.querySelector('[data-resident-count]') as HTMLElement;
    expect(list.style.maxHeight).toBe('178px');
  });
});

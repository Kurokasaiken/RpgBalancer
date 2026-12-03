/**
 * R-416 (Director 2026-12-02): medallion bezel for everyone, LV shield under
 * the medallion, state pip beside it, 6px bars with a fixed value column.
 *
 * R-353 mockup roster row (mockup-stash-grid.jpg, ruling: pannelli flottanti +
 * restyle estetico): the compact strip mounts the signed C1 medallion (ring +
 * real portrait), the parchment small-caps name and the HP/stamina bars on
 * engraved hairlines — and the level badge lives in a dedicated column right
 * of the medallion (LV chip over an emblem shield), not the portrait's
 * top-right. jsdom has no layout: rects are stubbed like
 * heroLevelDecor.nameClear.test.tsx.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { HERO_LEVEL_CONFIG } from '@/balancing/config/idleVillage/heroLevelConfig';
import type { ResidentState } from '@/engine/game/idleVillage/TimeEngine';
import { HeroLevelDecor } from '@/ui/idleVillage/rosterV2/HeroLevelDecor';
import WanderlustRosterCardV2 from '@/ui/idleVillage/rosterV2/WanderlustRosterCardV2';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: Record<string, unknown>) => `${key}:${opts?.n ?? ''}` }),
}));

const RECTS: Record<string, { left: number; top: number; width: number; height: number }> = {
  wrapper: { left: 100, top: 50, width: 300, height: 56 },
  portrait: { left: 110, top: 58, width: 40, height: 40 },
  name: { left: 160, top: 60, width: 110, height: 16 },
};
const rectOf = (el: Element) => {
  const key = el.hasAttribute('data-wanderlust-portrait')
    ? 'portrait'
    : el.hasAttribute('data-roster-name')
      ? 'name'
      : el.hasAttribute('data-test-wrapper')
        ? 'wrapper'
        : null;
  const r = key ? RECTS[key] : { left: 0, top: 0, width: 0, height: 0 };
  return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
};

afterEach(() => vi.restoreAllMocks());

describe('WanderlustRosterCardV2 — compact mockup row', () => {
  // INV:wanderlust-roster-card-v2.INV-1 — the compact strip carries the signed C1 medallion
  // (data-wanderlust-portrait wraps the ring+portrait imgs), the gold display name and the
  // two value bars, marked data-density="compact" for the decor's badge anchor.
  it('mounts the signed C1 medallion, gold name and dual bars on a compact strip', () => {
    const { container } = render(
      <DndContext>
        <WanderlustRosterCardV2
          workerId="w1"
          label="Giggiolillo"
          hp={195}
          fatigue={0}
          maxHp={195}
          compact
          portraitUrl="/portraits/giggiolillo.png"
        />
      </DndContext>,
    );
    const row = container.querySelector('[data-density="compact"]') as HTMLElement;
    expect(row).toBeTruthy();
    const portrait = row.querySelector('[data-wanderlust-portrait]') as HTMLElement;
    expect(portrait).toBeTruthy();
    // The signed medallion: ring image + resident portrait image.
    expect(portrait.querySelectorAll('img').length).toBeGreaterThanOrEqual(1);
    const name = row.querySelector('[data-roster-name]') as HTMLElement;
    expect(name).toBeTruthy();
    expect(name.style.color).toContain('var(--skin-text-primary');
    // R-416: every medallion wears the gold bezel, level or not.
    expect(portrait.hasAttribute('data-roster-medallion')).toBe(true);
    expect(portrait.style.background).toBe('var(--skin-roster-medallion-ring)');
    // R-416: bars are the 6px `sm` track with a fixed value column, so stacked
    // tracks keep the same length whatever the digits.
    const values = Array.from(row.querySelectorAll('span')).filter((el) => el.children.length === 0 && /^\d+\/\d+$/.test(el.textContent ?? ''));
    expect(values).toHaveLength(2);
    // R-419: the value column widened 46→52px for the 12px game-serif numbers.
    values.forEach((v) => expect(v.style.width).toBe('52px'));
 
    // INV:wanderlust-roster-card-v2.INV-3 — R-417/PLAN-142 T-004: the second
    // stat is semantically decodable at a glance — an engraved bolt, not the
    // ambiguous plain dot.
    expect(row.querySelector('[data-stat-icon="stamina"][data-engraved="ico-bolt"]')).toBeTruthy();
  });

  // INV:wanderlust-roster-card-v2.INV-2 — R-416, amended by R-423 (Director
  // 2026-12-03): a non-active state is an engraved icon (aria-labelled), never a
  // caps word; it now lives in the meta line under the name, not on the medallion;
  // `active` paints nothing.
  // INV:wanderlust-roster-card-v2.INV-4 — the state icon is explained by HudTooltip on focus/hover.
  it('shows the state as an engraved icon in the meta line', async () => {
    const renderRow = (statusKind: 'active' | 'injured' | 'assigned') =>
      render(
        <DndContext>
          <WanderlustRosterCardV2 workerId={`w-${statusKind}`} label="Lisetta" hp={50} fatigue={0} maxHp={50} compact statusKind={statusKind} portraitUrl="/p.png" />
        </DndContext>,
      ).container;
    const injured = renderRow('injured');
    const pip = injured.querySelector('[data-roster-meta] [data-roster-status-icon="injured"]') as HTMLElement;
    expect(pip).toBeTruthy();
    expect(pip.getAttribute('aria-label')).toBe('roster.status.injured:');
    expect(injured.textContent).not.toContain('roster.status.injured');
    expect(renderRow('assigned').querySelector('[data-roster-status-icon="assigned"]')).toBeTruthy();
    expect(renderRow('active').querySelector('[data-roster-status-icon]')).toBeNull();
    fireEvent.focus(pip);
    await waitFor(() => expect(pip).toHaveAttribute('aria-describedby'));
  });
});

describe('HeroLevelDecor — compact badge column', () => {
  // INV:R-353-compact-badge-corner — R-416 (Director 2026-12-02): in compact
  // density the LV shield hangs from the medallion — centred under the portrait
  // and climbing 10px over its lower rim, so it stays inside the row.
  it('hangs the level shield centred under the medallion in compact density', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rectOf(this);
    });
    const heroId = Object.keys(HERO_LEVEL_CONFIG!.levels)[0];
    const hero = { id: heroId, displayName: heroId, isHero: true, status: 'available', fatigue: 0, currentHp: 50, maxHp: 50 } as ResidentState;
    render(
      <div data-test-wrapper style={{ position: 'relative' }}>
        <div data-density="compact">
          <span data-wanderlust-portrait />
          <span data-roster-name>Giggiolillo</span>
        </div>
        <HeroLevelDecor resident={hero} />
      </div>,
    );
    const badge = document.querySelector<HTMLElement>(`[data-hero-level="${heroId}"]`)!;
    expect(badge).toBeTruthy();
    expect(parseFloat(badge.style.left)).toBeCloseTo(RECTS.portrait.left - RECTS.wrapper.left + RECTS.portrait.width / 2, 5);
    expect(badge.style.transform).toBe('translateX(-50%)');
    expect(parseFloat(badge.style.top)).toBeCloseTo(RECTS.portrait.top - RECTS.wrapper.top + RECTS.portrait.height - 10, 5);
    expect(badge.querySelector('[data-hero-level-shield]')).toBeTruthy();
  });

  it('keeps the top-right contract outside compact density', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return rectOf(this);
    });
    const heroId = Object.keys(HERO_LEVEL_CONFIG!.levels)[0];
    const hero = { id: heroId, displayName: heroId, isHero: true, status: 'available', fatigue: 0, currentHp: 50, maxHp: 50 } as ResidentState;
    render(
      <div data-test-wrapper style={{ position: 'relative' }}>
        <span data-wanderlust-portrait />
        <span data-roster-name>Giggiolillo</span>
        <HeroLevelDecor resident={hero} />
      </div>,
    );
    const badge = document.querySelector<HTMLElement>(`[data-hero-level="${heroId}"]`)!;
    expect(badge.style.clipPath ?? '').not.toContain('polygon');
    expect(parseFloat(badge.style.top)).toBeCloseTo(RECTS.portrait.top - RECTS.wrapper.top - 7, 5);
  });
});

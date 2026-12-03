/**
 * R-423 (Director 2026-12-03): «sistema stamina, badge livello e stato … mettere
 * il nome + in alto e sotto il livello e le icone x lo stato ed eventuali altri
 * status». Amends R-416: the compact row stacks the name on top of a meta line
 * (level shield + state icons); the state leaves the medallion shoulder and is a
 * bare engraved icon (rule 6b: no glyph in a circle); stamina stops sharing the
 * frame brass and reads its own roster tokens.
 */
import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, waitFor } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { HERO_LEVEL_CONFIG } from '@/balancing/config/idleVillage/heroLevelConfig';
import type { ResidentState } from '@/engine/game/idleVillage/TimeEngine';
import { HeroLevelDecor } from '@/ui/idleVillage/rosterV2/HeroLevelDecor';
import WanderlustRosterCardV2 from '@/ui/idleVillage/rosterV2/WanderlustRosterCardV2';
import { BASE_SKIN_CSS_VARS } from '@/ui/idleVillage/skins/skinCssVariables';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string, opts?: Record<string, unknown>) => `${key}:${opts?.n ?? ''}` }),
}));

afterEach(() => vi.restoreAllMocks());

const row = (statusKind?: 'active' | 'injured' | 'assigned') =>
  render(
    <DndContext>
      <WanderlustRosterCardV2 workerId={`w-${statusKind ?? 'none'}`} label="Lisetta" hp={50} fatigue={20} maxHp={50} compact statusKind={statusKind} portraitUrl="/p.png" />
    </DndContext>,
  ).container;

describe('R-423 — compact roster row: name on top, level + state underneath', () => {
  // INV:wanderlust-roster-card-v2.R-423-meta-line
  it('stacks the name above a meta line that reserves the level seat', () => {
    const c = row('injured');
    const name = c.querySelector('[data-roster-name]') as HTMLElement;
    const meta = c.querySelector('[data-roster-meta]') as HTMLElement;
    expect(name).toBeTruthy();
    expect(meta).toBeTruthy();
    // Same identity column, name first.
    expect(meta.parentElement).toBe(name.parentElement);
    expect(name.compareDocumentPosition(meta) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(meta.firstElementChild?.hasAttribute('data-roster-level-seat')).toBe(true);
  });

  // INV:wanderlust-roster-card-v2.R-423-meta-line
  it('drops the level seat for a resident without a level, so the state icon leads the line', () => {
    const c = render(
      <DndContext>
        <WanderlustRosterCardV2 workerId="w-nolv" label="Lisetta" hp={50} fatigue={0} maxHp={50} compact statusKind="assigned" hasLevel={false} portraitUrl="/p.png" />
      </DndContext>,
    ).container;
    const meta = c.querySelector('[data-roster-meta]') as HTMLElement;
    expect(meta.querySelector('[data-roster-level-seat]')).toBeNull();
    expect(meta.querySelector('[data-roster-status-icon="assigned"]')).toBeTruthy();
  });

  // INV:wanderlust-roster-card-v2.R-423-meta-line
  it('shows the state as a bare engraved icon in the meta line, not on the medallion', async () => {
    const c = row('injured');
    expect(c.querySelector('[data-wanderlust-portrait] [data-roster-status-icon]')).toBeNull();
    const icon = c.querySelector('[data-roster-meta] [data-roster-status-icon="injured"]') as HTMLElement;
    expect(icon).toBeTruthy();
    expect(icon.getAttribute('aria-label')).toBe('roster.status.injured:');
    // Rule 6b: no enamel disc behind the glyph.
    expect(icon.style.borderRadius).toBe('');
    expect(icon.style.border).toBe('');
    expect(icon.style.background).toBe('');
    expect(c.textContent).not.toContain('roster.status.injured');
    expect(row('assigned').querySelector('[data-roster-meta] [data-roster-status-icon="assigned"]')).toBeTruthy();
    expect(row('active').querySelector('[data-roster-status-icon]')).toBeNull();
    fireEvent.focus(icon);
    await waitFor(() => expect(icon).toHaveAttribute('aria-describedby'));
  });

  // INV:wanderlust-roster-card-v2.R-423-stamina-tone
  it('paints stamina with roster tokens distinct from the frame brass', () => {
    const c = row();
    const bolt = c.querySelector('[data-stat-icon="stamina"]') as HTMLElement;
    expect(bolt.style.color).toBe('var(--skin-roster-stamina-icon)');
    const bar = c.querySelector('[data-roster-stamina-bar]') as HTMLElement;
    expect(bar.style.getPropertyValue('--skin-statbar-stamina-start')).toBe('var(--skin-roster-stamina-start)');
    expect(bar.style.getPropertyValue('--skin-statbar-stamina-end')).toBe('var(--skin-roster-stamina-end)');
    // /game mounts the materic stat bar: its stamina recipe hook is re-pointed too.
    expect(bar.style.getPropertyValue('--mat-stamina-fill')).toBe('var(--skin-roster-stamina-fill)');
    expect(BASE_SKIN_CSS_VARS['--skin-roster-stamina-fill']).not.toMatch(/#d4af37|#f0cf6a|#7a5c00/i);
    const brass = [BASE_SKIN_CSS_VARS['--skin-icon-color'], BASE_SKIN_CSS_VARS['--skin-statbar-stamina-start'], BASE_SKIN_CSS_VARS['--skin-statbar-stamina-end']];
    for (const k of ['--skin-roster-stamina-start', '--skin-roster-stamina-end', '--skin-roster-stamina-icon']) {
      expect(BASE_SKIN_CSS_VARS[k]).toBeTruthy();
      expect(brass).not.toContain(BASE_SKIN_CSS_VARS[k]);
    }
  });
});

describe('R-423 — HeroLevelDecor seats the shield in the meta line', () => {
  // INV:R-423-compact-level-seat
  it('aligns the shield to the level seat when the row reserves one', () => {
    const RECTS: Record<string, { left: number; top: number; width: number; height: number }> = {
      wrapper: { left: 100, top: 50, width: 300, height: 44 },
      portrait: { left: 110, top: 53, width: 38, height: 38 },
      seat: { left: 160, top: 74, width: 22, height: 14 },
    };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      const key = this.hasAttribute('data-wanderlust-portrait') ? 'portrait' : this.hasAttribute('data-roster-level-seat') ? 'seat' : this.hasAttribute('data-test-wrapper') ? 'wrapper' : null;
      const r = key ? RECTS[key] : { left: 0, top: 0, width: 0, height: 0 };
      return { ...r, x: r.left, y: r.top, right: r.left + r.width, bottom: r.top + r.height, toJSON: () => r } as DOMRect;
    });
    const heroId = Object.keys(HERO_LEVEL_CONFIG!.levels)[0];
    const hero = { id: heroId, displayName: heroId, isHero: true, status: 'available', fatigue: 0, currentHp: 50, maxHp: 50 } as ResidentState;
    render(
      <div data-test-wrapper style={{ position: 'relative' }}>
        <div data-density="compact">
          <span data-wanderlust-portrait />
          <span data-roster-name>Giggiolillo</span>
          <div data-roster-meta>
            <span data-roster-level-seat />
          </div>
        </div>
        <HeroLevelDecor resident={hero} />
      </div>,
    );
    const badge = document.querySelector<HTMLElement>(`[data-hero-level="${heroId}"]`)!;
    expect(badge).toBeTruthy();
    expect(parseFloat(badge.style.left)).toBeCloseTo(RECTS.seat.left - RECTS.wrapper.left, 5);
    expect(parseFloat(badge.style.top)).toBeCloseTo(RECTS.seat.top - RECTS.wrapper.top, 5);
    expect(badge.style.transform).toBe('');
    expect(badge.querySelector('[data-hero-level-shield]')).toBeTruthy();
  });
});

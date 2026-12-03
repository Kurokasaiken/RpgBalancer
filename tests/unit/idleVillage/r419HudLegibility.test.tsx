/**
 * R-419 (Director 2026-12-02 «1 — dentro i pannelli»): HUD /game legibility
 * inside the SAME panel boxes. Measured at 1440×900 before the change
 * (.mw/runs/r419-scale/census.json): roster HP/MP numbers 9px system-ui,
 * LV digit 9px, resource glyphs ≈15px, shelf icons 25px under a ×1 badge that
 * covered them, rich card text 11–12px. These invariants pin the floors so a
 * later restyle cannot silently drop back under them.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { DndContext } from '@dnd-kit/core';
import { BASE_SKIN_CSS_VARS } from '@/ui/idleVillage/skins/skinCssVariables';
import WanderlustRosterCardV2 from '@/ui/idleVillage/rosterV2/WanderlustRosterCardV2';
import { HudRealResources } from '@/ui/idleVillage/hudReal/HudRealResources';
import { StashQtyBadge, StashItemTooltipBody } from '@/ui/idleVillage/components/gameFrame/stashItemFace';
import { STASH_CELL_ICON_K } from '@/ui/idleVillage/components/gameFrame/VillageStashPanel';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const px = (v: string | undefined) => Number.parseFloat(String(v ?? ''));

describe('R-419 roster row legibility', () => {
  // INV:wanderlust-roster-card-v2.R-419-legibility — roster-only tokens carry the floors:
  // names ≥15px, HP/MP numbers ≥12px in the game serif, LV digit ≥11px; the shared
  // --skin-hud-name-size stays 13px (events, hero sheet, registry consume it).
  it('roster tokens hold the R-419 floors without touching the shared HUD name size', () => {
    expect(px(BASE_SKIN_CSS_VARS['--skin-roster-compact-name-size'])).toBeGreaterThanOrEqual(15);
    expect(px(BASE_SKIN_CSS_VARS['--skin-roster-compact-stat-value-size'])).toBeGreaterThanOrEqual(12);
    expect(px(BASE_SKIN_CSS_VARS['--skin-roster-compact-level-size'])).toBeGreaterThanOrEqual(11);
    expect(BASE_SKIN_CSS_VARS['--skin-roster-compact-stat-value-font']).toBe('var(--skin-font-serif)');
    expect(BASE_SKIN_CSS_VARS['--skin-hud-name-size']).toBe('13px');
  });

  it('compact HP/stamina numbers read the roster tokens, not the 9px system-ui preset', () => {
    const { getByText, container } = render(
      <DndContext>
        <WanderlustRosterCardV2 workerId="w1" label="Giggiolillo" hp={195} fatigue={0} maxHp={195} compact portraitUrl="/p.png" />
      </DndContext>,
    );
    for (const text of ['195/195', '100/100']) {
      const el = getByText(text) as HTMLElement;
      expect(el.style.fontSize).toBe('var(--skin-roster-compact-stat-value-size)');
      expect(el.style.fontFamily).toBe('var(--skin-roster-compact-stat-value-font)');
      expect(px(el.style.width)).toBeGreaterThanOrEqual(52);
    }
    const name = container.querySelector('[data-roster-name]') as HTMLElement;
    expect(name.style.fontSize).toContain('--skin-roster-compact-name-size');
  });
});

describe('R-419 resource glyphs', () => {
  const socketOf = (container: HTMLElement) => {
    const socket = container.querySelector('[data-hr-res] [aria-hidden="true"]') as HTMLElement;
    expect(socket).not.toBeNull();
    return { s: px(socket.style.width), g: px((socket.firstElementChild as HTMLElement).style.width) };
  };
  const items = [{ id: 'gold', icon: <img alt="" src="/g.webp" />, label: 'Gold', value: 15 }];

  // INV:game-top-chrome.R-419-resource-glyph — the resource glyph fills ≥80% of its painted
  // socket (was 17/26 on the slim chip /game mounts, 22/36 on the full bar), and the socket
  // stays inside the slot height (slim 41, full 46 design px).
  it('slim chip (/game top chrome): glyph ≥80% of a socket that fits the 41-unit slot', () => {
    const { container } = render(<HudRealResources items={items} compact centerContent />);
    const { s, g } = socketOf(container);
    expect(g / s).toBeGreaterThanOrEqual(0.8);
    expect(g).toBeGreaterThanOrEqual(26);
    expect(s).toBeLessThanOrEqual(36);
  });

  it('full bar: glyph ≥80% of a socket that fits the 46-unit slot', () => {
    const { container } = render(<HudRealResources items={items} />);
    const { s, g } = socketOf(container);
    expect(g / s).toBeGreaterThanOrEqual(0.8);
    expect(s).toBeLessThanOrEqual(44);
  });
});

describe('R-419 stash shelf + rich card', () => {
  // INV:village-stash-panel.R-419-icon-fill — the painted icon is ≥34px on the 320px shelf
  // and the ×N badge is the compact corner chip (12px floor), never the 14px chip over the icon.
  it('shelf icon fills the well and the compact badge sits on the corner rim', () => {
    expect(Math.round(320 * STASH_CELL_ICON_K)).toBeGreaterThanOrEqual(34);
    const { getByTestId } = render(
      <span style={{ position: 'relative' }}>
        <StashQtyBadge qty={1} compact />
      </span>,
    );
    const badge = getByTestId('stash-qty-badge');
    expect(badge).toHaveAttribute('data-qty-compact', '');
    expect(px(badge.style.fontSize)).toBe(12);
    expect(px(badge.style.right)).toBeLessThan(0);
    expect(px(badge.style.bottom)).toBeLessThan(0);
  });

  it('the default badge (planner tray) keeps its 14px chip', () => {
    const { getByTestId } = render(<StashQtyBadge qty={3} />);
    expect(px(getByTestId('stash-qty-badge').style.fontSize)).toBe(14);
  });

  // INV:stash-item-face.R-419-rich-step — the rich anchored card reads two steps above the
  // compact tooltip: body ≥14px, covers ≥13px; the compact tooltip stays at 12px.
  it('rich card body text is two steps above the compact tooltip', () => {
    const rich = render(
      <StashItemTooltipBody labelKey="n" descKey="d" covers={['STR']} stockQty={1} rich kind="consumable" icon="potion" />,
    );
    const desc = rich.getByText('d') as HTMLElement;
    expect(px(desc.style.fontSize)).toBeGreaterThanOrEqual(14);
    const covers = rich.getByText(/questExpedition\.bag\.covers/) as HTMLElement;
    expect(px(covers.style.fontSize)).toBeGreaterThanOrEqual(13);
    rich.unmount();
    const plain = render(<StashItemTooltipBody labelKey="n" descKey="d" stockQty={1} />);
    expect(px((plain.getByText('d') as HTMLElement).style.fontSize)).toBe(12);
  });
});

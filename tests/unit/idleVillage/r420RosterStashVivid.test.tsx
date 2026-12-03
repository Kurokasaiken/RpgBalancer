/**
 * R-420 (Director 2026-12-02 «2 — Con colore»): Roster and Stash stop reading
 * flat. Fork board `.mw/runs/r420-vivid/board-vivid.png`, option 2:
 *  - both basins wear the quest wells' marble (R-353 rev7 `ground.webp`) on its
 *    own stone layer under an emerald top light;
 *  - roster faces 32→38px, rows are semi-transparent raised plaques;
 *  - the HP bar reads how full it is (amber < 60%, red < 40%, number too);
 *  - empty stash alcoves sink (no gold), every painted item tints its cell rim.
 */
import React from 'react';
import { readdirSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { DndContext } from '@dnd-kit/core';
import { BASE_SKIN_CSS_VARS } from '@/ui/idleVillage/skins/skinCssVariables';
import { HudMarbleWell } from '@/ui/idleVillage/components/gameFrame/HudMarbleWell';
import { RosterStashPanel, ROSTER_STASH_MARBLE_WELL } from '@/ui/idleVillage/components/gameFrame/RosterStashPanel';
import { VillageStashPanel, STASH_MARBLE_WELL } from '@/ui/idleVillage/components/gameFrame/VillageStashPanel';
import { stashItemTint } from '@/ui/idleVillage/components/gameFrame/villageStashItemIcons';
import { STASH_ICON_TINTS } from '@/ui/idleVillage/components/gameFrame/stashIconTints';
import { WanderlustStatBar, statBarFillTone } from '@/ui/wanderlust-surface/layout/WanderlustStatBar';
import WanderlustRosterCardV2 from '@/ui/idleVillage/rosterV2/WanderlustRosterCardV2';
import { VILLAGE_STASH_CONFIG } from '@/balancing/config/idleVillage/villageStashConfig';
import { useVillageStashStore } from '@/ui/idleVillage/store/useVillageStashStore';

vi.mock('@/shared/persistence/PersistenceService', () => ({
  loadData: vi.fn(async (_key: string, fallback: unknown) => fallback),
  saveData: vi.fn(async () => undefined),
  clearData: vi.fn(async () => undefined),
}));
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

beforeEach(() =>
  useVillageStashStore.setState({ hydration: 'ready', bags: {}, committed: {}, activeStashOwner: null, lastEvent: null }),
);

describe('R-420 marble wells', () => {
  // INV:roster-stash-panel.R-420-marble-well — both basins mount the marble well: stone layer
  // (ground.webp, own filter) + light layer, positioned in asset-measured percentages.
  it('tokens point the stone at the quest wells marble and lift it', () => {
    expect(BASE_SKIN_CSS_VARS['--skin-hud-marble-stone']).toContain('/slicekit/cassetto/ground.webp');
    expect(BASE_SKIN_CSS_VARS['--skin-hud-marble-stone-filter']).toMatch(/brightness\(1\.[1-9]/);
    expect(BASE_SKIN_CSS_VARS['--skin-hud-marble-light']).toContain('radial-gradient');
  });

  it('HudMarbleWell stacks a filtered stone layer under a light layer', () => {
    const { container } = render(<HudMarbleWell zone={{ left: 0, top: 0, right: 573, bottom: 831 }} assetW={1146} assetH={831} />);
    const well = container.querySelector('[data-hud-marble-well]') as HTMLElement;
    expect(well.style.width).toBe('50%');
    expect(well.style.height).toBe('100%');
    const stone = well.querySelector('[data-hud-marble-stone]') as HTMLElement;
    expect(stone.style.background).toBe('var(--skin-hud-marble-stone)');
    expect(stone.style.filter).toBe('var(--skin-hud-marble-stone-filter)');
    expect(well.querySelector('[data-hud-marble-light]')).not.toBeNull();
  });

  it('roster and stash shells both mount the well right after the painted frame', () => {
    const roster = render(<RosterStashPanel title="Roster"><div /></RosterStashPanel>);
    const rWell = roster.container.querySelector('[data-hud-marble-well]') as HTMLElement;
    expect(rWell).not.toBeNull();
    expect(rWell.previousElementSibling?.tagName).toBe('IMG');
    expect(ROSTER_STASH_MARBLE_WELL.bottom - ROSTER_STASH_MARBLE_WELL.top).toBeGreaterThan(600);
    roster.unmount();
    const stash = render(<VillageStashPanel config={VILLAGE_STASH_CONFIG} left={0} top={0} widthPx={320} zIndex={12} onClose={() => {}} />);
    const sWell = stash.container.querySelector('[data-hud-marble-well]') as HTMLElement;
    expect(sWell).not.toBeNull();
    expect(sWell.previousElementSibling?.tagName).toBe('IMG');
    // the well also covers the band under the grid (was dead space)
    expect(STASH_MARBLE_WELL.bottom).toBeGreaterThanOrEqual(770);
  });
});

describe('R-420 roster colour', () => {
  // INV:wanderlust-roster-card-v2.R-420-fill-tone — faces are 38px; the HP bar warms to amber
  // under 60% and turns red under 40% (fill + number); stamina keeps its own colour.
  it('faces grow to 38px and rows become semi-transparent raised plaques', () => {
    expect(BASE_SKIN_CSS_VARS['--skin-roster-compact-row-portrait-size']).toBe('38px');
    expect(BASE_SKIN_CSS_VARS['--skin-roster-compact-row-bg']).toMatch(/rgba\([^)]*,\s*\.\d+\)/);
    expect(BASE_SKIN_CSS_VARS['--skin-roster-compact-row-shadow']).toContain('0 3px 6px');
  });

  it('fill tone thresholds: full → none, < 60% → warn, < 40% → danger', () => {
    expect(statBarFillTone(100)).toBeNull();
    expect(statBarFillTone(60)).toBeNull();
    expect(statBarFillTone(59)).toBe('warn');
    expect(statBarFillTone(40)).toBe('warn');
    expect(statBarFillTone(39)).toBe('danger');
  });

  it('a bar without toneByFill never changes colour', () => {
    const { container } = render(<WanderlustStatBar label="HP" value={10} maxValue={100} />);
    expect(container.querySelector('[data-fill-tone]')).toBeNull();
  });

  it('compact roster HP turns red at 74/210, stamina stays untoned', () => {
    const { container, getByText } = render(
      <DndContext>
        <WanderlustRosterCardV2 workerId="w1" label="Salvatrice" hp={74} fatigue={42} maxHp={210} compact portraitUrl="/p.png" />
      </DndContext>,
    );
    const toned = container.querySelectorAll('[data-fill-tone]');
    expect(toned).toHaveLength(1);
    expect(toned[0]).toHaveAttribute('data-fill-tone', 'danger');
    expect((getByText('74/210') as HTMLElement).style.color).toContain('--skin-statbar-danger-text');
    expect((getByText('58/100') as HTMLElement).style.color).not.toContain('danger');
  });
});

describe('R-420 stash colour', () => {
  // INV:village-stash-panel.R-420-tint-and-silence — every painted stash icon has a generated
  // tint; filled cells wear it as an inner rim glow; empty alcoves sink (filter token, no gold).
  it('every painted stash icon has a generated tint', () => {
    const files = readdirSync('public/assets/ui/hud-real/stash-icons').filter((f) => f.endsWith('.webp'));
    for (const f of files) expect(STASH_ICON_TINTS[f], f).toMatch(/^#[0-9a-f]{6}$/);
    expect(stashItemTint('🗡️')).toBe(STASH_ICON_TINTS['item-dirk-128.webp']);
    expect(stashItemTint('not-an-icon')).toBeNull();
  });

  it('filled cells glow in their item colour, empty alcoves are silenced', () => {
    const { container } = render(<VillageStashPanel config={VILLAGE_STASH_CONFIG} left={0} top={0} widthPx={320} zIndex={12} onClose={() => {}} />);
    const tints = [...container.querySelectorAll('[data-stash-item-tint]')] as HTMLElement[];
    expect(tints.length).toBeGreaterThan(0);
    for (const el of tints) {
      expect(el.style.getPropertyValue('--stash-item-tint')).toMatch(/^#[0-9a-f]{6}$/);
      expect(el.style.boxShadow).toContain('var(--stash-item-tint)');
    }
    const empties = [...container.querySelectorAll('[data-testid="stash-empty-alcove"]')] as HTMLElement[];
    expect(empties.length).toBeGreaterThan(0);
    for (const el of empties) expect(el.style.filter).toBe('var(--skin-stash-empty-filter)');
  });
});

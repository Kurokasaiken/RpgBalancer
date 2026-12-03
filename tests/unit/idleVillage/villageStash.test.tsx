import { beforeEach, describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { VILLAGE_STASH_CONFIG, villageStashSchema } from '@/balancing/config/idleVillage/villageStashConfig';
import { defaultQuestItems } from '@/balancing/config/idleVillage/quests/questItems';
import { HUD_PANELS } from '@/ui/idleVillage/components/gameFrame/hudPanelRegistry';
import { resolveStashItemDescKey, villageStashViewModel } from '@/ui/idleVillage/components/gameFrame/villageStashViewModel';
import { VillageStashPanel } from '@/ui/idleVillage/components/gameFrame/VillageStashPanel';
import { MapBuildingPoi } from '@/ui/idleVillage/components/gameFrame/MapBuildingPoi';
import { useVillageStashStore, type VillageStashState } from '@/ui/idleVillage/store/useVillageStashStore';
import { QUEST_STASH } from '@/balancing/config/idleVillage/quests/questStash';

vi.mock('@/shared/persistence/PersistenceService', () => ({
  loadData: vi.fn(async (_key: string, fallback: unknown) => fallback),
  saveData: vi.fn(async () => undefined),
  clearData: vi.fn(async () => undefined),
}));

/* The panel is ledger-driven (PLAN-073): tests set the store directly —
 *  `hydration: 'ready'` is the only state that enables interactions. */
const setLedger = (patch: Partial<VillageStashState>) =>
  useVillageStashStore.setState({
    hydration: 'ready',
    bags: {},
    committed: {},
    activeStashOwner: null,
    lastEvent: null,
    ...patch,
  });
beforeEach(() => setLedger({ hydration: 'pending' }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => {
      if (key === 'gameFrame.stash.capacity') return `${opts?.count} of ${opts?.max}`;
      if (key === 'gameFrame.stash.qty') return `${opts?.qty} in store`;
      return key;
    },
  }),
}));

const CFG = VILLAGE_STASH_CONFIG;

describe('villageStashConfig', () => {
  it('has unique itemIds, all offerable quest consumables', () => {
    const ids = CFG.items.map((i) => i.itemId);
    expect(new Set(ids).size).toBe(ids.length);
    // The picker's offerable set is exactly the consumable kind of questItems:
    // the mock stash can never contradict the loadout surface.
    for (const id of ids) {
      expect(defaultQuestItems[id]?.kind, `${id} must be an offerable consumable`).toBe('consumable');
    }
  });

  it('stocks only bag-legal consumables — the shelf IS the planner picker (PLAN-036)', async () => {
    const { isExpeditionItem } = await import('@/ui/idleVillage/quests/questExpedition');
    for (const { itemId } of CFG.items) {
      const item = defaultQuestItems[itemId];
      expect(item.engineFlag, `${itemId} needs an engineFlag channel to be packable`).toBeTruthy();
      expect(isExpeditionItem(item), `${itemId} must pass the expedition legality bar`).toBe(true);
    }
  });

  it('keeps sum(qty) within capacityMax', () => {
    const total = CFG.items.reduce((sum, i) => sum + i.qty, 0);
    expect(total).toBeLessThanOrEqual(CFG.capacityMax);
  });

  it('rejects invalid configs at parse time', () => {
    const base = structuredClone(CFG);
    expect(() =>
      villageStashSchema.parse({ ...base, items: [...base.items.slice(0, 5), { itemId: 'quest_weapon_iron_blade', qty: 1 }] }),
    ).toThrow();
    expect(() =>
      villageStashSchema.parse({ ...base, items: [...base.items.slice(0, 5), { itemId: base.items[0].itemId, qty: 1 }], capacityMax: 99 }),
    ).toThrow();
    expect(() =>
      villageStashSchema.parse({ ...base, capacityMax: 1 }),
    ).toThrow();
  });

  /* PLAN-035: no continent-map marker — the warehouse tooltip inside the
   * Village view opens the panel; menu/`v` paths stay registered. */
  it('registers panelId villageStash in the HUD panels registry', () => {
    expect(HUD_PANELS.some((p) => p.id === 'villageStash')).toBe(true);
  });
});

describe('villageStashViewModel', () => {
  // INV:village-stash-view-model.INV-1 — the displayed count is derived from sum(qty) and every row resolves its descKey from config.
  it('derives the displayed count from sum(qty) and resolves a descKey per row', () => {
    const vm = villageStashViewModel(CFG);
    expect(vm.storedCount).toBe(CFG.items.reduce((s, i) => s + i.qty, 0));
    expect(vm.capacityMax).toBe(CFG.capacityMax);
    expect(vm.rows).toHaveLength(CFG.items.length);
    for (const row of vm.rows) {
      expect(resolveStashItemDescKey(row.itemId)).toBe(row.descKey);
      expect(row.descKey.length).toBeGreaterThan(0);
      expect(row.nameKey).toBe(defaultQuestItems[row.itemId].labelKey);
    }
  });
});

describe('VillageStashPanel', () => {
  const renderPanel = () =>
    render(<VillageStashPanel config={CFG} left={0} top={0} widthPx={320} zIndex={12} onClose={() => {}} />);

  it('renders every config row with name, wrapped description and inline ×qty', () => {
    renderPanel();
    const list = screen.getByRole('list');
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(CFG.items.length);
    CFG.items.forEach(({ itemId, qty }, i) => {
      const item = defaultQuestItems[itemId];
      expect(within(rows[i]).getByText(new RegExp(item.labelKey.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))).toBeInTheDocument();
      expect(rows[i]).toHaveTextContent(resolveStashItemDescKey(itemId));
      expect(rows[i]).toHaveTextContent(`×${qty}`);
    });
  });

  it('uses painted stash-icon art on every shelf row, never the emoji/glyph fallback (R-417 audit)', () => {
    renderPanel();
    const rows = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(rows).toHaveLength(CFG.items.length);
    rows.forEach((row) => {
      expect(row.querySelector('img[src*="/assets/ui/hud-real/stash-icons/"]'), 'painted item art').not.toBeNull();
    });
  });

  // INV:village-stash-panel.INV-8 — quantity stays a dedicated high-contrast ×N badge.
  it('keeps every quantity on a dedicated high-contrast badge (R-417)', () => {
    renderPanel();
    const first = CFG.items[0];
    const badge = screen.getByTestId(`stash-qty-${first.itemId}`);
    expect(badge).toHaveAttribute('data-qty-badge');
    expect(badge).toHaveTextContent(`×${first.qty}`);
    // R-419 (Director 2026-12-02 «1 — dentro i pannelli»): on the shelf the badge is the
    // compact corner chip on the 12px floor, clear of the painted icon (was 14px over it).
    const chip = within(badge).getByTestId('stash-qty-badge');
    expect(chip).toHaveAttribute('data-qty-compact', '');
    expect(chip).toHaveStyle({ fontSize: '12px' });
  });

  // INV:village-stash-panel.INV-8 — icon-only filters explain themselves through HudTooltip.
  it('explains the icon-only kind filters through the HUD tooltip grammar (R-417)', async () => {
    renderPanel();
    const filter = screen.getByTestId('stash-filter-consumable');
    expect(filter).not.toHaveAttribute('title');
    fireEvent.focus(filter);
    await waitFor(() => expect(filter).toHaveAttribute('aria-describedby'));
  });

  it('shows no counter and no interactive controls in rows', () => {
    renderPanel();
    // Director 2026-11-20: no «N / max» counter anywhere in the panel.
    expect(screen.queryByTestId('stash-count')).toBeNull();
    const list = screen.getByRole('list');
    expect(within(list).queryAllByRole('button')).toHaveLength(0);
    expect(within(list).queryAllByRole('checkbox')).toHaveLength(0);
    expect(within(list).queryAllByRole('textbox')).toHaveLength(0);
    // The only buttons in the panel are the close and the kind filters (round controls, the
    // filter group) — never rows; no minimise, no view toggle (Director 2026-11-20).
    expect(screen.queryByTestId('stash-minimise')).toBeNull();
    expect(screen.queryByTestId('stash-view-toggle')).toBeNull();
    expect(screen.getAllByRole('button').filter((b) => !b.getAttribute('data-testid')?.startsWith('stash-filter-'))).toHaveLength(1);
  });

  it('titles the panel via aria-labelledby', () => {
    renderPanel();
    const panel = screen.getByRole('region', { name: 'gameFrame.stash.title' });
    expect(panel).toBeInTheDocument();
  });
});

/* PLAN-073 dual-mode: bound planner ⇒ interactive shelf; anything else ⇒
 * the read-only surface the contract used to promise unconditionally. */
// INV:PLAN-073-stash-dual-mode
describe('VillageStashPanel — PLAN-073 dual mode', () => {
  const POI = 'poi-goblin';
  const renderPanel = () =>
    render(<VillageStashPanel config={CFG} left={0} top={0} widthPx={320} zIndex={12} onClose={() => {}} />);

  it('read-only when the ledger is still pending — hint shown, no affordances', () => {
    renderPanel(); // beforeEach left hydration 'pending'
    const shelf = screen.getByTestId('stash-shelf');
    expect(shelf).toHaveAttribute('data-stash-mode', 'readonly');
    expect(within(shelf).queryAllByRole('button')).toHaveLength(0);
  });

  it('read-only without a bound planner even when ready — openHint shown', () => {
    setLedger({ hydration: 'ready' });
    renderPanel();
    const shelf = screen.getByTestId('stash-shelf');
    expect(shelf).toHaveAttribute('data-stash-mode', 'readonly');
  });

  it('bound to a planner: rows are buttons and a click assigns to the first free slot', () => {
    setLedger({ hydration: 'ready', activeStashOwner: POI });
    renderPanel();
    const shelf = screen.getByTestId('stash-shelf');
    expect(shelf).toHaveAttribute('data-stash-mode', 'interactive');
    const first = CFG.items[0].itemId;
    fireEvent.click(screen.getByTestId(`stash-item-${first}`));
    /* One copy configured — the assignment consumes the row entirely. */
    expect(useVillageStashStore.getState().bags[POI]?.[0]).toBe(first);
    expect(screen.queryByTestId(`stash-item-${first}`)).toBeNull();
    /* And the ledger event was emitted for the live regions. */
    expect(useVillageStashStore.getState().lastEvent).toMatchObject({ kind: 'assign', poiId: POI, itemId: first });
  });


  // INV:village-stash-panel.INV-7 — Use is the same first-free-slot authority as the cell click.
  it('the anchored card Use control invokes the same first-free-slot authority as the cell click', async () => {
    setLedger({ hydration: 'ready', activeStashOwner: POI });
    renderPanel();
    const first = CFG.items[0].itemId;
    fireEvent.mouseEnter(screen.getByTestId(`stash-item-${first}`));
    const card = await screen.findByTestId('stash-item-card');
    /* R-417 visual correction (Director 2026-12-03): the mockup card has no
     *  caption line — the hint appears only when the action is blocked. */
    expect(card).not.toHaveTextContent('gameFrame.stash.useHint');
    fireEvent.click(within(card).getByRole('button', { name: 'gameFrame.stash.use' }));
    expect(useVillageStashStore.getState().bags[POI]?.[0]).toBe(first);
    expect(useVillageStashStore.getState().lastEvent).toMatchObject({ kind: 'assign', poiId: POI, itemId: first });
  });

  // INV:village-stash-panel.INV-7 — read-only keeps the rich anchored vocabulary without Use.
  it('read-only shelves open the same rich anchored vocabulary without a mutation affordance', async () => {
    setLedger({ hydration: 'ready' });
    renderPanel();
    const first = CFG.items[0].itemId;
    // Read-only rows are listitems rather than buttons, so the hover target is the listitem itself.
    const row = within(screen.getByTestId('stash-shelf')).getAllByRole('listitem')[0];
    fireEvent.mouseEnter(row);
    const card = await screen.findByTestId('stash-item-card');
    expect(card).toHaveTextContent('gameFrame.stash.openHint');
    expect(within(card).queryByRole('button', { name: 'gameFrame.stash.use' })).toBeNull();
  });

  // INV:village-stash-panel.INV-7 — pinning survives the hover crossing until explicit close.
  it('pinning the anchored card survives the hover crossing until explicitly closed', async () => {
    setLedger({ hydration: 'ready', activeStashOwner: POI });
    renderPanel();
    const first = CFG.items[0].itemId;
    const cell = screen.getByTestId(`stash-item-${first}`);
    fireEvent.mouseEnter(cell);
    const card = await screen.findByTestId('stash-item-card');
    fireEvent.click(within(card).getByRole('button', { name: 'floatingPanel.pin' }));
    fireEvent.mouseLeave(cell);
    await new Promise((resolve) => setTimeout(resolve, 180));
    expect(screen.getByTestId('stash-item-card')).toBeInTheDocument();
    fireEvent.click(within(screen.getByTestId('stash-item-card')).getByRole('button', { name: 'floatingPanel.close' }));
    expect(screen.queryByTestId('stash-item-card')).toBeNull();
  });

  // INV:village-stash-panel.INV-7 — bag-full disables Use with the ledger-derived reason.
  it('the anchored card disables Use with the ledger-derived reason when the bag is full', async () => {
    const first = CFG.items[0].itemId;
    const fillers = CFG.items.map((i) => i.itemId).filter((id) => id !== first).slice(0, QUEST_STASH.bagSlots);
    setLedger({ hydration: 'ready', activeStashOwner: POI, bags: { [POI]: fillers } });
    renderPanel();
    fireEvent.mouseEnter(screen.getByTestId(`stash-item-${first}`));
    const card = await screen.findByTestId('stash-item-card');
    const use = within(card).getByRole('button', { name: 'gameFrame.stash.use' });
    expect(use).toBeDisabled();
    expect(card).toHaveTextContent('gameFrame.stash.bagFullHint');
    expect(useVillageStashStore.getState().bags[POI]).toEqual(fillers);
  });

  it('a second planner\'s reservation shows the elsewhere counter, never the row affordance', () => {
    const reserved = CFG.items[1].itemId;
    setLedger({ hydration: 'ready', activeStashOwner: POI, bags: { 'poi-rovine': [reserved, ...Array(QUEST_STASH.bagSlots - 1).fill(null)] } });
    renderPanel();
    expect(screen.getByTestId('stash-elsewhere')).toHaveTextContent('gameFrame.stash.elsewhere');
    /* The reserved row vanished from the shelf (qty 1 − 1 elsewhere = 0). */
    expect(screen.queryByTestId(`stash-item-${reserved}`)).toBeNull();
  });

  it('cannot be folded to a strip: no minimise control, only close', () => {
    setLedger({ hydration: 'ready' });
    renderPanel();
    expect(screen.queryByTestId('stash-minimise')).toBeNull();
    expect(screen.queryByTestId('stash-minimised')).toBeNull();
    expect(screen.getByRole('button', { name: 'gameFrame.panels.close' })).toBeInTheDocument();
  });

  it('empty shelf shows the empty-state line', () => {
    setLedger({
      hydration: 'ready',
      activeStashOwner: POI,
      bags: { [POI]: CFG.items.map((i) => i.itemId).slice(0, QUEST_STASH.bagSlots).concat(Array(Math.max(0, QUEST_STASH.bagSlots - CFG.items.length)).fill(null)) },
      committed: { 'run-x': { poiId: 'poi-rovine', slots: CFG.items.map((i) => i.itemId).slice(QUEST_STASH.bagSlots) } },
    });
    renderPanel();
    expect(screen.getByText('gameFrame.stash.empty')).toBeInTheDocument();
  });
});

describe('MapBuildingPoi', () => {
  const renderPoi = (onActivate = vi.fn()) => {
    const utils = render(<MapBuildingPoi buildingId="stash" name="Magazzino" sizePx={55} onActivate={onActivate} />);
    return { onActivate, marker: screen.getByRole('button', { name: 'Magazzino' }), ...utils };
  };

  /* jsdom has no PointerEvent constructor: React delegates `onPointerDown` by
   *  event name, so a bubbling MouseEvent typed `pointerdown` reaches it. */
  const pointerDown = (marker: HTMLElement, x: number, y: number) =>
    fireEvent(marker, new MouseEvent('pointerdown', { bubbles: true, clientX: x, clientY: y }));

  it('activates on Enter, Space and a click with under-5px pointer travel', () => {
    const { onActivate, marker } = renderPoi();
    fireEvent.keyDown(marker, { key: 'Enter' });
    fireEvent.keyDown(marker, { key: ' ' });
    pointerDown(marker, 100, 100);
    fireEvent.click(marker, { clientX: 102, clientY: 101 });
    expect(onActivate).toHaveBeenCalledTimes(3);
    expect(onActivate).toHaveBeenCalledWith(marker);
  });

  it('suppresses activation after a map pan (pointer travel ≥ 5px)', () => {
    const { onActivate, marker } = renderPoi();
    pointerDown(marker, 100, 100);
    fireEvent.click(marker, { clientX: 108, clientY: 100 });
    expect(onActivate).not.toHaveBeenCalled();
  });

  it('stops taking pointer input while exiting (anchor ghost)', () => {
    const { container } = render(<MapBuildingPoi buildingId="stash" name="Magazzino" sizePx={55} onActivate={() => {}} exiting />);
    /* The ghost leaves the a11y tree (aria-hidden + tabIndex -1), so it is
     * queried by data attribute, not by role. */
    const marker = container.querySelector<HTMLElement>('[data-building-poi="stash"]');
    expect(marker).toHaveStyle({ pointerEvents: 'none', opacity: '0' });
    expect(marker).toHaveAttribute('data-exiting');
    expect(marker).toHaveAttribute('aria-hidden', 'true');
    expect(marker).toHaveAttribute('tabindex', '-1');
  });
});

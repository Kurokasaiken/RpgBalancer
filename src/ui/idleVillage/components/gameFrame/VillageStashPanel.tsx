import React, { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { SkinScope } from '@/ui/idleVillage/skins/primitives/SkinScope';
import { HudTooltip } from './HudTooltip';
import { EngravedIcon } from './engravedIcons';
import { useHudPanelDrag } from './useHudPanelDrag';
import { villageStashViewModel, type VillageStashRowView } from './villageStashViewModel';
import { stashItemCovers, StashQtyBadge, StashItemTooltipBody, STASH_TOOLTIP_STYLE } from './stashItemFace';
import { VillageStashItemIcon, stashItemTint } from './villageStashItemIcons';
import {
  countReservations,
  reservedElsewhereCount,
  useVillageStashStore,
} from '@/ui/idleVillage/store/useVillageStashStore';
import { defaultQuestItems } from '@/balancing/config/idleVillage/quests/questItems';
import { QUEST_STASH } from '@/balancing/config/idleVillage/quests/questStash';
import { questPoiById } from '@/balancing/config/idleVillage/quests/questPois';
import { bagAssignEligibility, type BagAssignEligibility } from './expeditionBagAssign';
import type { VillageStashConfig } from '@/balancing/config/idleVillage/villageStashConfig';
import { HudMarbleWell } from './HudMarbleWell';

/**
 * VillageStashPanel — the village warehouse shelf (PLAN-032 SP-2, PLAN-073).
 *
 * Dual-mode by contract (Director ruling, artifact-r003; R-246 click-only):
 * - **Planner-bound** (`activeStashOwner` set): rows are real buttons —
 *   a click assigns the item to that planner's first free bag slot.
 *   Rows whose stock is fully reserved leave the shelf and return when
 *   released.
 * - **Read-only** (no bound planner): a plain `role="list"` — no buttons,
 *   no mutation affordances. The shelf still shows real
 *   derived availability, and a «N elsewhere» counter explains the global
 *   pool. `hydration !== 'ready'` degrades to the same read-only surface.
 *
 * The ledger (`useVillageStashStore`) is the single source of truth — this
 * panel never owns item state. The panel coexists with the quest detail and
 * drags by its title row via `useHudPanelDrag`.
 */
export interface VillageStashPanelProps {
  config: VillageStashConfig;
  /** Anchored position in the free corridor (page-level geometry). */
  left: number;
  top: number;
  widthPx: number;
  /** Height of the zone the stage solver gives the panel: it never grows past it — the list
   *  scrolls inside, title and capacity footer stay on screen (R-234: 17 px off-screen at 1280×800). */
  maxHeightPx?: number;
  zIndex: number;
  onClose: () => void;
}

interface StashPreviewState {
  row: VillageStashRowView;
  rect: DOMRect;
  assignState?: BagAssignEligibility;
  interactive: boolean;
}

const titleId = 'village-stash-panel-title';

/* R-367/PLAN-125 1:1 mockup rebuild — 2026-11-25 clean-frame regeneration
 *  (Director: «devi farti rigenerare le cose in modo pulito da gemini»):
 *  the backing is NOT the erase-patched mockup extraction anymore — it is a
 *  clean Gemini regeneration of the signed frame with ALL live content
 *  removed (no painted text, no painted items, empty medallion seat, empty
 *  lacquer button), flood-fill alpha-cut from navy #0a1622 per
 *  MOCKUP-TO-ASSET-GATE 3 («se l'inpaint lascia giunte/ghost, rigenerare il
 *  frame vuoto invece di accumulare toppe»). Zone geometry measured on the
 *  asset with grid overlay (scripts/hud-real/build-stash-frame-clean.py). */
const STASH_BACKDROP_SRC = '/assets/ui/hud-real/stash-frame-no-grid.webp';
/** R-420: marble well over the painted shelf basin and the band under it (asset px),
 *  so the band below the grid reads as part of one stone well, not dead space. */
export const STASH_MARBLE_WELL = { left: 54, top: 186, right: 1096, bottom: 780 } as const;
/* Static emerald pennant extracted from the Night 11 reference: a centred header ornament,
 *  not a filter-selection follower (Director ruling 2026-11-27). */
const STASH_CENTER_RIBBON_SRC = '/assets/ui/hud-real/stash-center-ribbon.webp';
/* Backing-image pixel size; the panel keeps its aspect (1147/833 ≈ 1.377). */
const STASH_BACKDROP_W: number = 1146.0;
const STASH_BACKDROP_H: number = 831.0;

/* Painted wells (asset px, measured): interior centres x 144, 349, 550, 752,
 *  954 (pitch ≈ 202.5), rows y centres 280 & 428 (pitch 148); interior
 *  ≈ 102×93, rim outer ≈ 120×112. The DOM grid cells are sized to the rim
 *  outer box so overlays ride the painted rims exactly; the wells are fully
 *  painted in the asset — no CSS rim, no enamel cover (Director 2026-11-25:
 *  «c'è qualcosa che copre i componenti» — the CSS rim WAS the cover). */
const GRID_LEFT: number = 74.0 / STASH_BACKDROP_W;
const GRID_TOP: number = 209.0 / STASH_BACKDROP_H;
const GRID_WIDTH: number = 949.0 / STASH_BACKDROP_W;
const GRID_HEIGHT: number = 427.0 / STASH_BACKDROP_H;
/* cell 130px wide / pitch 202.5 → gap 72.5; rows: cell 120 / pitch 148 → 28.
 *  (container math: 5 cells of 130 + 4 gaps of 72.5 = 940; 2×120 + 28 = 268) */
const GRID_COLGAP_CQW: number = (63.5 / STASH_BACKDROP_W) * 100;
const GRID_ROWGAP_CQH: number = (17.5 / STASH_BACKDROP_H) * 100;
/* Row height is explicit (asset px 122 of 831), not 1fr: the wells are CSS now, so the alcove can sit
 *  lower in the frame, clear of the filters (Director 2026-11-26). */
const SQUARE_SOCKET_SRC = '/assets/ui/hud-real/controls/square-socket-ornate.webp';

/* Three rows of five, as the frame shows at rest. */
const ALCOVE_MIN_SLOTS = 15;
/* Scrollbar track in the right gutter (asset px). The backing is clean; when
 *  overflow needs a scrollbar, the DOM mounts the regenerated painted track and
 *  emerald thumb as real transparent components (R-395). The container is wider
 *  than the visible rail so the small target stays pointer-usable. */
const STASH_SCROLL_TRACK_SRC = '/assets/ui/hud-real/controls/stash-scroll-track.webp';
const STASH_SCROLL_THUMB_SRC = '/assets/ui/hud-real/controls/stash-scroll-thumb.webp';
const SCROLL_TRACK_X: number = 1038.0;
const SCROLL_TRACK_Y: number = 190.0;
const SCROLL_TRACK_W: number = 49.0;
const SCROLL_TRACK_H: number = 535.0;
const GRID_ROW_CQH: number = (130.5 / STASH_BACKDROP_H) * 100;

/* Kind filters (Director 2026-11-27): Gemini-generated Events-reference
 *  components seated on the recessed enamel strip. State is behaviour only —
 *  never a socket/asset swap. */
/* Filter pictograms — Gemini-generated layers keyed from the Director-approved
 *  Events filter reference. They are visual vocabulary only, not gameplay data. */
const STASH_FILTER_ICON_SRC: Record<string, string> = {
  all: '/assets/ui/hud-real/controls/stash-filter-icon-all-gemini.webp',
  equipment: '/assets/ui/hud-real/controls/stash-filter-icon-equipment-gemini.webp',
  consumable: '/assets/ui/hud-real/controls/stash-filter-icon-consumable-gemini.webp',
};



/** Visually-hidden text kept inside every shelf cell so the grid carries the
 *  same name/description vocabulary the list rows did (screen readers and the
 *  component contract both read it — village-stash-panel.INV-1). */
const srOnlyText: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  whiteSpace: 'nowrap',
};

/**
 * Shared cell face — the painted icon + corner ×N badge pinned inside the
 * well (the well IS the cell's frame; no second tile box inside — Director
 * 2026-11-20: «due quadrati uno dentro l'altro, nn c devono essere»), name +
 * description as sr-only text — used by both modes so the two surfaces never
 * diverge (R-270, R-353 grid restyle).
 */
const StashCellFace: React.FC<{ row: VillageStashRowView; iconPx: number }> = ({ row, iconPx }) => {
  const { t } = useTranslation('idleVillage');
  const tint = stashItemTint(row.icon);
  return (
    <>
      {tint && (
        /* R-420 (Director «2 — Con colore»): inner rim glow in the item's own colour. */
        <span
          aria-hidden
          data-stash-item-tint={tint}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: 6,
            pointerEvents: 'none',
            ['--stash-item-tint' as string]: tint,
            boxShadow: 'inset 0 0 14px 3px color-mix(in srgb, var(--stash-item-tint) var(--skin-stash-item-tint-mix), transparent)',
          }}
        />
      )}
      {/* 1:1 mockup: the painted item icon fills most of the well, sitting
       *  directly on the dark lacquer; the ×N badge pins bottom-right. */}
      <span
        aria-hidden
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          width: iconPx,
          height: iconPx,
          color: 'var(--skin-title-color)',
        }}
      >
        <VillageStashItemIcon icon={row.icon} size={iconPx} />
      </span>
      {row.qty != null && (
        /* cell box = painted rim outer; the badge pins inside the stone
         *  interior (≈ 9% inset), not on the brass rim (clean-frame port) */
        /* R-419: small corner badge on the rim, clear of the painted icon. */
        <span aria-hidden data-testid={`stash-qty-${row.itemId}`} data-qty-badge="" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          <StashQtyBadge qty={row.qty} compact />
        </span>
      )}
      <span style={srOnlyText}>
        {t(row.nameKey)} — {t(row.descKey)}
      </span>
    </>
  );
};


/** Single assign authority shared by the grid cell and the detail card's
 *  Pack control: a click assigns to the bound planner's first free bag slot,
 *  and on success the focus lands on the filled bag slot — deterministic,
 *  never to body. Rejects announce through the store's lastEvent live region. */
const useStashPack = () => {
  const owner = useVillageStashStore((s) => s.activeStashOwner);
  const assign = useVillageStashStore((s) => s.assign);
  return (itemId: string) => {
    if (!owner) return;
    if (assign(owner, itemId) === 'ok') {
      window.requestAnimationFrame(() =>
        document.querySelector<HTMLElement>(`[data-testid="loadout-item-${itemId}"]`)?.focus(),
      );
    }
  };
};


/** R-419: shelf icon edge as a fraction of the panel width. */
export const STASH_CELL_ICON_K = 0.106;

const ACTION_BUTTON_STYLE: CSSProperties = {
  width: '100%',
  padding: '8px 18px',
  borderRadius: 8,
  border: '1px solid color-mix(in srgb, var(--skin-title-color) 65%, transparent)',
  background: 'linear-gradient(180deg, color-mix(in srgb, var(--skin-status-met, #7bc96f) 30%, var(--skin-hud-enamel-deep, #0e2b1f)) 0%, color-mix(in srgb, var(--skin-hud-enamel-deep, #0e2b1f) 82%, black) 100%)',
  boxShadow: 'inset 0 1px 0 color-mix(in srgb, var(--skin-title-color) 30%, transparent), inset 0 -2px 4px rgba(0,0,0,0.5), 0 2px 6px rgba(0,0,0,0.55)',
  color: 'var(--skin-title-color)',
  fontFamily: 'var(--skin-font-display)',
  fontSize: 14,
  letterSpacing: '0.14em',
  textTransform: 'uppercase',
  textShadow: '0 1px 2px rgba(0,0,0,0.8)',
  cursor: 'pointer',
};

const CARD_CONTROL_STYLE: CSSProperties = {
  width: 20,
  height: 20,
  display: 'inline-grid',
  placeItems: 'center',
  padding: 0,
  border: 0,
  background: 'transparent',
  color: 'var(--skin-label-primary)',
  cursor: 'pointer',
};

/**
 * R-417 rich anchored item card. It is not a fixed inspector: the panel is
 * portaled next to the cell that opened it, follows the hover-pinnable HUD
 * contract (140ms crossing grace, pin + close controls), and its Use button
 * calls the exact same first-free-slot assign authority as the cell click.
 */
const StashAnchoredCard: React.FC<{
  preview: StashPreviewState;
  panelRect: { left: number; top: number; width: number; height: number };
  pinned: boolean;
  onTogglePin: () => void;
  onClose: () => void;
  onHoverStart: () => void;
  onHoverEnd: () => void;
  onUse: (itemId: string) => void;
}> = ({ preview, panelRect, pinned, onTogglePin, onClose, onHoverStart, onHoverEnd, onUse }) => {
  const { t } = useTranslation('idleVillage');
  const { row, interactive, assignState } = preview;
  const item = defaultQuestItems[row.itemId];
  const kind = item?.kind;
  const eligible = interactive && assignState === 'eligible';
  const reasonKey = !interactive
    ? 'gameFrame.stash.openHint'
    : assignState === 'bagFull'
      ? 'gameFrame.stash.bagFullHint'
      : assignState === 'packed'
        ? 'gameFrame.stash.alreadyInBag'
        : assignState === 'eligible'
          ? 'gameFrame.stash.useHint'
          : 'gameFrame.stash.unavailable';
  /* R-417 correction (Director 2026-12-03): the card opens LATERALLY to the
   *  whole stash panel — never over the grid it describes. Anchoring is to the
   *  panel box (right side preferred, left fallback), vertically centred on
   *  the panel and clamped to the viewport. */
  const cardWidth = 300;
  const estimatedHeight = 236;
  const gap = 12;
  const viewportW = window.innerWidth || 1024;
  const viewportH = window.innerHeight || 768;
  const panelRight = panelRect.left + panelRect.width;
  const fitsRight = panelRight + gap + cardWidth <= viewportW - 8;
  const fitsLeft = panelRect.left - gap - cardWidth >= 8;
  const x = fitsRight
    ? panelRight + gap
    : fitsLeft
      ? panelRect.left - gap - cardWidth
      : Math.max(8, Math.min(panelRight + gap, viewportW - cardWidth - 8));
  const desiredY = panelRect.top + panelRect.height / 2 - estimatedHeight / 2;
  const y = Math.max(8, Math.min(desiredY, Math.max(8, viewportH - estimatedHeight - 8)));
  const action = interactive ? (
    <button
      type="button"
      data-testid="stash-item-use"
      disabled={!eligible}
      aria-label={t('gameFrame.stash.use')}
      onClick={(event) => {
        event.stopPropagation();
        if (eligible) onUse(row.itemId);
      }}
      style={{
        ...ACTION_BUTTON_STYLE,
        opacity: eligible ? 1 : 0.48,
        cursor: eligible ? 'pointer' : 'not-allowed',
      }}
    >
      {t('gameFrame.stash.use')}
    </button>
  ) : undefined;
  return (
    <div
      data-testid="stash-item-card"
      data-hud-controls=""
      className="skin-scope"
      role="dialog"
      aria-label={t('gameFrame.stash.detailLabel')}
      onMouseEnter={onHoverStart}
      onMouseLeave={onHoverEnd}
      style={{
        ...STASH_TOOLTIP_STYLE,
        position: 'fixed',
        left: x,
        top: y,
        width: cardWidth,
        maxWidth: 'calc(100vw - 16px)',
        maxHeight: 'calc(100vh - 16px)',
        overflowY: 'auto',
        padding: '12px 13px',
        pointerEvents: 'auto',
        borderRadius: 10,
        border: '1px solid color-mix(in srgb, var(--skin-title-color) 55%, transparent)',
        background: 'linear-gradient(165deg, color-mix(in srgb, var(--skin-hud-enamel-deep, #123527) 88%, rgba(240,207,106,0.10)) 0%, var(--skin-hud-enamel-deep, #0e2b1f) 45%, color-mix(in srgb, var(--skin-hud-enamel-deep, #0e2b1f) 78%, black) 100%)',
        boxShadow: 'inset 0 1px 0 color-mix(in srgb, var(--skin-title-color) 22%, transparent), inset 0 0 0 1px rgba(0,0,0,0.55), inset 0 -2px 8px rgba(0,0,0,0.45), 0 14px 34px rgba(0,0,0,0.65)',
      }}
    >
      <div style={{ position: 'absolute', top: 5, right: 5, display: 'flex', gap: 2 }} data-hud-controls="">
        <button
          type="button"
          aria-pressed={pinned}
          aria-label={pinned ? t('floatingPanel.unpin') : t('floatingPanel.pin')}
          title={pinned ? t('floatingPanel.unpin') : t('floatingPanel.pin')}
          onClick={onTogglePin}
          style={CARD_CONTROL_STYLE}
        >
          <EngravedIcon id="cmd-pin" size={12} aria-hidden />
        </button>
        <button
          type="button"
          aria-label={t('floatingPanel.close')}
          title={t('floatingPanel.close')}
          onClick={onClose}
          style={CARD_CONTROL_STYLE}
        >
          <EngravedIcon id="cmd-close" size={12} aria-hidden />
        </button>
      </div>
      <StashItemTooltipBody
        rich
        icon={row.icon}
        kind={kind}
        labelKey={row.nameKey}
        descKey={row.descKey}
        covers={stashItemCovers(row.itemId)}
        stockQty={row.qty}
        action={action}
        actionHint={eligible ? undefined : t(reasonKey)}
      />
    </div>
  );
};

/* R-339/PLAN-119 T3-S2 (artifact-r004 D7): the bound shelf marks each row's
 * assign eligibility BEFORE the click — `data-assign-state` mirrors the
 * ledger's own reject reasons (`eligible` | `packed` | `bagFull`). */
const faceChrome = (interactive: boolean, assignState?: BagAssignEligibility): CSSProperties => ({
  ...alcoveSocketStyle,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  position: 'relative',
  minWidth: 0,
  /* Both modes fill the whole well — the read-only face used to size to the
   *  icon alone, leaving cells off-centre inside the painted rims. */
  width: '100%',
  height: '100%',
  ...(interactive
    ? {
        padding: 0,
        border: 0,
        color: 'inherit',
        cursor: 'pointer',
        ...(assignState === 'eligible'
          ? { background: 'color-mix(in srgb, var(--skin-icon-accent) 10%, transparent)' }
          : {}),
        ...(assignState === 'packed' || assignState === 'bagFull' ? { opacity: 0.55 } : {}),
      }
    : {}),
});

/**
 * A planner-bound shelf cell: a click assigns to the first free bag slot;
 * hover/focus previews the item in the detail card (R-353).
 */
const InteractiveStashCell: React.FC<{
  row: VillageStashRowView;
  assignState: BagAssignEligibility;
  iconPx: number;
  onPreviewOpen: (row: VillageStashRowView, rect: DOMRect, assignState: BagAssignEligibility, interactive: boolean) => void;
  onPreviewClose: () => void;
}> = ({ row, assignState, iconPx, onPreviewOpen, onPreviewClose }) => {
  const { t } = useTranslation('idleVillage');
  const pack = useStashPack();
  return (
    <div role="listitem" style={{ position: 'relative', width: '100%', height: '100%' }}>
      <button
        type="button"
        data-testid={`stash-item-${row.itemId}`}
        data-assign-state={assignState}
        data-alcove="square"
        className="stash-alcove-face"
        aria-label={t('gameFrame.stash.addToBag', { item: t(row.nameKey) })}
        onClick={() => pack(row.itemId)}
        onMouseEnter={(event) => onPreviewOpen(row, event.currentTarget.getBoundingClientRect(), assignState, true)}
        onFocus={(event) => onPreviewOpen(row, event.currentTarget.getBoundingClientRect(), assignState, true)}
        onMouseLeave={onPreviewClose}
        onBlur={onPreviewClose}
        style={faceChrome(true, assignState)}
      >
        <StashCellFace row={row} iconPx={iconPx} />
      </button>
    </div>
  );
};

/**
 * The localized line announced for a ledger event — shared by the shelf and the
 * planner's own live region so a mutation reads the same everywhere. Rejects
 * map their `reason` to the matching feedback key.
 */
export function stashAnnouncement(
  t: (key: string, opts?: Record<string, unknown>) => string,
  lastEvent: ReturnType<typeof useVillageStashStore.getState>['lastEvent'],
): string | null {
  if (!lastEvent) return null;
  const itemLabel = lastEvent.itemId ? t(defaultQuestItems[lastEvent.itemId]?.labelKey ?? lastEvent.itemId) : undefined;
  const opts = itemLabel ? { item: itemLabel } : undefined;
  switch (lastEvent.kind) {
    case 'assign':
      return t('gameFrame.stash.announce.assigned', opts);
    case 'release':
      return t('gameFrame.stash.announce.released', opts);
    case 'swap':
      return t('gameFrame.stash.announce.swapped', opts);
    case 'releaseAll':
      return t('gameFrame.stash.announce.releasedAll');
    case 'reject':
      return lastEvent.reason ? t(`gameFrame.stash.${lastEvent.reason}`) : null;
    default:
      return null;
  }
}

/* Percentage-position helper — every DOM overlay hangs off the painted
 *  backdrop's own pixel grid so the render stays 1:1 with the mockup. */
const P = (x: number, y: number, w: number, h: number): CSSProperties => ({
  position: 'absolute',
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
  height: `${h}%`,
});

const alcoveSocketStyle: CSSProperties = {
  backgroundImage: `url(${SQUARE_SOCKET_SRC})`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  backgroundSize: '100% 100%',
};

export const VillageStashPanel: React.FC<VillageStashPanelProps> = ({ config, left, top, widthPx, maxHeightPx, zIndex, onClose }) => {
  const { t } = useTranslation('idleVillage');
  const { panelStyle, handleProps } = useHudPanelDrag();
  const hydration = useVillageStashStore((s) => s.hydration);
  const bags = useVillageStashStore((s) => s.bags);
  const committed = useVillageStashStore((s) => s.committed);
  const elsewhere = useVillageStashStore((s) => reservedElsewhereCount(s, s.activeStashOwner));
  const activeStashOwner = useVillageStashStore((s) => s.activeStashOwner);
  const lastEvent = useVillageStashStore((s) => s.lastEvent);

  const reserved = useMemo(() => countReservations(bags, committed), [bags, committed]);
  const vm = useMemo(() => villageStashViewModel(config, reserved), [config, reserved]);
  const interactive = hydration === 'ready' && activeStashOwner !== null;
  /* Kind tabs (config-first): pill strip over the painted tab row — only the
   *  kinds the shelf can actually stock. */
  const kinds = useMemo(() => {
    const seen = new Set<string>();
    for (const it of config.items) {
      const k = defaultQuestItems[it.itemId]?.kind;
      if (k) seen.add(k);
    }
    return [...seen];
  }, [config.items]);
  const [tab, setTab] = useState<string>('all');
  /* Scroll thumb state: the shelf scrolls inside; the DOM bar shows only when the rows overflow. */
  const [scrollTop, setScrollTop] = useState(0);
  const [shelfEl, setShelfEl] = useState<HTMLDivElement | null>(null);
  const [trackEl, setTrackEl] = useState<HTMLDivElement | null>(null);
  const [scrollMetrics, setScrollMetrics] = useState({ scrollHeight: 0, clientHeight: 0 });
  const packFromCard = useStashPack();
  const [preview, setPreview] = useState<StashPreviewState | null>(null);
  const [previewPinned, setPreviewPinnedState] = useState(false);
  const previewPinnedRef = useRef(false);
  const previewCloseTimer = useRef<number | null>(null);
  const setPreviewPinned = useCallback((value: boolean) => {
    previewPinnedRef.current = value;
    setPreviewPinnedState(value);
  }, []);
  const cancelPreviewClose = useCallback(() => {
    if (previewCloseTimer.current != null) {
      window.clearTimeout(previewCloseTimer.current);
      previewCloseTimer.current = null;
    }
  }, []);
  const closePreview = useCallback(() => {
    cancelPreviewClose();
    setPreviewPinned(false);
    setPreview(null);
  }, [cancelPreviewClose, setPreviewPinned]);
  const schedulePreviewClose = useCallback(() => {
    if (previewPinnedRef.current) return;
    cancelPreviewClose();
    previewCloseTimer.current = window.setTimeout(() => {
      if (!previewPinnedRef.current) setPreview(null);
    }, 140);
  }, [cancelPreviewClose]);
  const openPreview = useCallback((row: VillageStashRowView, rect: DOMRect, assignState: BagAssignEligibility | undefined, interactiveMode: boolean) => {
    cancelPreviewClose();
    if (previewPinnedRef.current) return;
    setPreview({ row, rect, assignState, interactive: interactiveMode });
  }, [cancelPreviewClose]);
  useEffect(() => () => {
    if (previewCloseTimer.current != null) window.clearTimeout(previewCloseTimer.current);
  }, []);
  const visibleRows = useMemo(
    () => (tab === 'all' ? vm.rows : vm.rows.filter((r) => defaultQuestItems[r.itemId]?.kind === tab)),
    [tab, vm.rows],
  );
  const visibleCapacity = ALCOVE_MIN_SLOTS;
  const needsScroll = visibleRows.length > visibleCapacity;
  useEffect(() => {
    if (!shelfEl) return;
    const measure = () => setScrollMetrics({ scrollHeight: shelfEl.scrollHeight, clientHeight: shelfEl.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(shelfEl);
    return () => observer.disconnect();
  }, [shelfEl, visibleRows.length, tab]);
  const boundBag = activeStashOwner ? bags[activeStashOwner] : undefined;
  const assignStates = useMemo(() => {
    if (!interactive) return {};
    const states: Record<string, BagAssignEligibility> = {};
    const capacity = activeStashOwner ? (questPoiById(activeStashOwner)?.bagSlots ?? QUEST_STASH.bagSlots) : QUEST_STASH.bagSlots;
    for (const row of vm.rows) states[row.itemId] = bagAssignEligibility(boundBag, row.itemId, capacity);
    return states;
  }, [interactive, boundBag, vm.rows]);
  const bagFullHint = interactive && Object.values(assignStates).some((state) => state === 'bagFull');
  const announcement = lastEvent && lastEvent.poiId === undefined ? stashAnnouncement(t, lastEvent) : null;

  /* 1:1 geometry: the panel is the backing image itself — width sets the
   *  scale, height follows the 752:702 aspect; a shorter zone shrinks width
   *  to keep the proportions rather than clipping the painted frame. */
  let w = widthPx;
  let h = (w * STASH_BACKDROP_H) / STASH_BACKDROP_W;
  if (maxHeightPx && h > maxHeightPx) {
    h = maxHeightPx;
    w = (h * STASH_BACKDROP_W) / STASH_BACKDROP_H;
  }
  const tabs: string[] = ['all', ...kinds];
  /* R-419 (Director 2026-12-02 «1 — dentro i pannelli»): the painted icon
   *  fills the well (≈ 0.106·w → 34px at w=320, was 0.078·w = 25px and read
   *  as an empty slot under the ×N badge). */
  const cellIconPx = Math.max(8, Math.round(w * STASH_CELL_ICON_K));
  const fillerCount = visibleRows.length === 0
    ? visibleCapacity
    : visibleRows.length < visibleCapacity
      ? visibleCapacity - visibleRows.length
      : (5 - (visibleRows.length % 5)) % 5;
  const scrollOverflow = needsScroll && scrollMetrics.scrollHeight > scrollMetrics.clientHeight + 1;
  const thumbHeightPct = scrollOverflow ? Math.max(18, Math.min(100, (scrollMetrics.clientHeight / scrollMetrics.scrollHeight) * 100)) : 100;
  const scrollRange = Math.max(1, scrollMetrics.scrollHeight - scrollMetrics.clientHeight);
  const thumbTopPct = scrollOverflow ? (scrollTop / scrollRange) * (100 - thumbHeightPct) : 0;
  const scrollTrackTo = (clientY: number) => {
    if (!shelfEl || !trackEl || !scrollOverflow) return;
    const rect = trackEl.getBoundingClientRect();
    const thumbPx = (thumbHeightPct / 100) * rect.height;
    const ratio = (clientY - rect.top - thumbPx / 2) / Math.max(1, rect.height - thumbPx);
    shelfEl.scrollTop = Math.max(0, Math.min(1, ratio)) * scrollRange;
  };

  return (
    <div
      data-hud-panel="villageStash"
      tabIndex={-1}
      style={{
        position: 'fixed',
        left,
        top,
        width: w,
        height: h,
        zIndex: panelStyle.zIndex ?? zIndex,
        pointerEvents: 'auto',
        outline: 'none',
        ...panelStyle,
      }}
    >
      <SkinScope data-hud-controls="" style={{ position: 'relative', width: '100%', height: '100%' }}>
        <section data-hud-controls="" aria-labelledby={titleId}
          style={{ position: 'relative', width: '100%', height: '100%', containerType: 'size', overflow: 'hidden' }}
        >
          <img src={STASH_BACKDROP_SRC} alt="" aria-hidden draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
          <HudMarbleWell zone={STASH_MARBLE_WELL} assetW={STASH_BACKDROP_W} assetH={STASH_BACKDROP_H} />
          <style>{`[data-hud-panel="villageStash"] .skin-scope [data-testid="stash-filters"] button[data-ctl="round"]::after { display: none; }`}</style>
          <img
            src={STASH_CENTER_RIBBON_SRC}
            alt=""
            aria-hidden
            draggable={false}
            data-testid="stash-center-ribbon"
            style={{
              position: 'absolute',
              left: '50%',
              top: '15.2%',
              width: '11.4%',
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              zIndex: 1,
            }}
          />

          {/* Title — the erased «VILLAGE STASH» band, Cinzel like the mockup */}
          <div
            {...handleProps}
            style={{
              ...P(20.5, 3.6, 40.0, 10.5),
              display: 'flex',
              alignItems: 'center',
              ...handleProps.style,
            }}
          >
            <span
              id={titleId}
              style={{
                font: `700 4.1cqw var(--skin-font-display)`,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--skin-title-color)',
                textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                whiteSpace: 'nowrap',
              }}
            >
              {t('gameFrame.stash.title')}
            </span>
          </div>
          {/* Close — same Gemini Events-reference round standard as the kind filters; only the glyph differs. */}
          <button
            type="button"
            data-ctl="round"
            data-panel-close=""
            data-stash-control-art="gemini-round"
            aria-label={t('gameFrame.panels.close')}
            title={t('gameFrame.panels.close')}
            onClick={onClose}
            style={{
              position: 'absolute',
              left: `calc(${(1054 / STASH_BACKDROP_W) * 100}% - 15px)`,
              top: `calc(${(74 / STASH_BACKDROP_H) * 100}% - 15px)`,
              ['--round-size' as string]: '30px',
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style={{ width: 16, height: 16 }}>
              <path d="M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" fill="none" />
            </svg>
          </button>

          {/* Kind filters — Gemini-generated Events-reference family, seated in the title row
           *  immediately left of the close control. */}
          <div
            role="group"
            aria-label={t('gameFrame.stash.filterLabel')}
            data-testid="stash-filters"
            style={{
              position: 'absolute',
              right: `calc(${100 - (1054 / STASH_BACKDROP_W) * 100}% + 32px)`,
              top: `calc(${(74 / STASH_BACKDROP_H) * 100}% - 15px)`,
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 8,
            }}
          >
            {tabs.map((id) => {
              const active = tab === id;
              const label = id === 'all' ? t('gameFrame.stash.tabs.all') : t(`gameFrame.stash.tabs.${id}`);
              return (
                <HudTooltip key={id} label={label} hint={t('gameFrame.stash.filterHint')} side="bottom">
                  <button
                    type="button"
                    data-ctl="round"
                    data-stash-filter-shape={id === 'all' ? 'pill' : 'round'}
                    data-testid={`stash-filter-${id}`}
                    aria-pressed={active}
                    data-state={active ? 'selected' : undefined}
                    aria-label={label}
                    onClick={() => setTab(id)}
                  >
                    <img
                      src={STASH_FILTER_ICON_SRC[id] ?? STASH_FILTER_ICON_SRC.all}
                      alt=""
                      aria-hidden
                      draggable={false}
                      data-stash-filter-icon={id}
                    />
                    {id === 'all' && <span aria-hidden="true">{label}</span>}
                  </button>
                </HudTooltip>
              );
            })}
          </div>

          {/* Shelf — the painted 5×2 cell block; cells scroll when more than
           *  ten wells of stock exist (painted scrollbar is decorative). */}
          <div
            ref={setShelfEl}
            onScroll={(e) => {
              setScrollTop(e.currentTarget.scrollTop);
              if (!previewPinnedRef.current) closePreview();
            }}
            role="list"
            data-testid="stash-shelf"
            data-stash-mode={interactive ? 'interactive' : 'readonly'}
            data-stash-view="grid"
            style={{
              ...P(GRID_LEFT * 100, GRID_TOP * 100, GRID_WIDTH * 100, GRID_HEIGHT * 100),
              display: 'grid',
              gridTemplateColumns: 'repeat(5, 1fr)',
              gridAutoRows: `${GRID_ROW_CQH}cqh`,
              columnGap: `${GRID_COLGAP_CQW}cqw`,
              rowGap: `${GRID_ROWGAP_CQH}cqh`,
              overflowY: 'auto',
              overflowX: 'hidden',
              scrollbarWidth: 'none',
            }}
          >
            {vm.rows.length === 0 && (
              <span style={{ gridColumn: '1 / -1', font: '2cqw var(--skin-font-serif)', color: 'var(--skin-text-secondary)' }}>
                {t('gameFrame.stash.empty')}
              </span>
            )}
            {vm.rows.length > 0 && visibleRows.length === 0 && (
              <span style={{ gridColumn: '1 / -1', font: '2cqw var(--skin-font-serif)', color: 'var(--skin-text-secondary)' }}>
                {t('gameFrame.stash.filterEmpty')}
              </span>
            )}
            {visibleRows.map((row) =>
              interactive ? (
                <InteractiveStashCell
                  key={row.itemId}
                  row={row}
                  assignState={assignStates[row.itemId] ?? 'eligible'}
                  iconPx={cellIconPx}
                  onPreviewOpen={openPreview}
                  onPreviewClose={schedulePreviewClose}
                />
              ) : (
                <div
                  key={row.itemId}
                  role="listitem"
                  onMouseEnter={(event) => openPreview(row, event.currentTarget.getBoundingClientRect(), undefined, false)}
                  onFocus={(event) => openPreview(row, event.currentTarget.getBoundingClientRect(), undefined, false)}
                  onMouseLeave={schedulePreviewClose}
                  onBlur={schedulePreviewClose}
                  style={{ position: 'relative', width: '100%', height: '100%' }}
                >
                  <div data-alcove="square" className="stash-alcove-face" style={faceChrome(false)}>
                    <StashCellFace row={row} iconPx={cellIconPx} />
                  </div>
                </div>
              ),
            )}
            {Array.from({ length: fillerCount }, (_, i) => (
              <div
                key={`empty-alcove-${i}`}
                aria-hidden="true"
                data-testid="stash-empty-alcove"
                data-alcove="square"
                className="stash-alcove-face"
                /* R-420: empty alcoves sink — no gold — so the eye lands on what you own. */
                style={{ ...alcoveSocketStyle, width: '100%', height: '100%', filter: 'var(--skin-stash-empty-filter)', opacity: 'var(--skin-stash-empty-opacity)' }}
              />
            ))}
          </div>

          {scrollOverflow && (
            <div
              ref={setTrackEl}
              data-testid="stash-scroll-track"
              aria-hidden="true"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                scrollTrackTo(e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) scrollTrackTo(e.clientY);
              }}
              style={{
                ...P((SCROLL_TRACK_X / STASH_BACKDROP_W) * 100, (SCROLL_TRACK_Y / STASH_BACKDROP_H) * 100, (SCROLL_TRACK_W / STASH_BACKDROP_W) * 100, (SCROLL_TRACK_H / STASH_BACKDROP_H) * 100),
                cursor: 'pointer',
              }}
            >
              <img
                src={STASH_SCROLL_TRACK_SRC}
                alt=""
                aria-hidden
                draggable={false}
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
              />
              <div
                data-testid="stash-scroll-thumb"
                style={{
                  position: 'absolute',
                  left: '50%',
                  width: '38%',
                  transform: 'translateX(-50%)',
                  top: `${thumbTopPct}%`,
                  height: `${thumbHeightPct}%`,
                }}
              >
                <img
                  src={STASH_SCROLL_THUMB_SRC}
                  alt=""
                  aria-hidden
                  draggable={false}
                  data-stash-scroll-thumb-art=""
                  style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
                />
              </div>
            </div>
          )}



          {bagFullHint && (
            <span data-testid="stash-bag-full-hint" style={srOnlyText}>
              {t('gameFrame.stash.bagFullHint')}
            </span>
          )}
          {elsewhere > 0 && (
            <span data-testid="stash-elsewhere" style={srOnlyText}>
              {t('gameFrame.stash.elsewhere', { count: elsewhere })}
            </span>
          )}
          <span aria-live="polite" style={srOnlyText}>
            {announcement}
          </span>
        </section>
        {preview && createPortal(
          <StashAnchoredCard
            preview={preview}
            panelRect={{ left, top, width: w, height: h }}
            pinned={previewPinned}
            onTogglePin={() => setPreviewPinned(!previewPinnedRef.current)}
            onClose={closePreview}
            onHoverStart={cancelPreviewClose}
            onHoverEnd={schedulePreviewClose}
            onUse={(itemId) => {
              packFromCard(itemId);
              closePreview();
            }}
          />,
          document.body,
        )}
      </SkinScope>
    </div>
  );
};

export default VillageStashPanel;

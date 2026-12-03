/**
 * Shared stash-item vocabulary (R-270, Director ruling): the village shelf
 * (`VillageStashPanel`) and the quest planner bag/tray
 * (`QuestExpeditionDetail`) are different containers of the same stock —
 * they render the SAME item-face (lacquer tile + corner ×N badge), the
 * SAME tooltip vocabulary (name · description · covers · stock) and the
 * SAME skin tokens. Containers stay different; the grammar is one.
 */
import React, { type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { defaultQuestItems } from '@/balancing/config/idleVillage/quests/questItems';
import { QUEST_STASH } from '@/balancing/config/idleVillage/quests/questStash';
import { STAT_SHORT } from '@/ui/idleVillage/questS1Lab/hud/atoms';
import { VillageStashItemIcon } from './villageStashItemIcons';

/**
 * Key-stat coverage of a stash item, for the shared tooltip's `covers`
 * line: catalog `engineFlag` → `QUEST_STASH` entry → short stat labels.
 * One join for both surfaces (planner tray and village shelf).
 */
export const stashItemCovers = (itemId: string): string[] => {
  const flag = defaultQuestItems[itemId]?.engineFlag;
  const stash = flag ? QUEST_STASH.items.find((i) => i.flag === flag) : undefined;
  return stash?.stats?.map((s) => STAT_SHORT[s] ?? s) ?? [];
};

/**
 * Stat-bonus payload of a stash item, for the detail card's stat line
 * (R-363 golden grammar «+15 Strength»): catalog `engineFlag` → `QUEST_STASH`
 * entry → check-bonus magnitude + covered stat codes. Same join as
 * {@link stashItemCovers}; `null` when the item grants no check bonus.
 */
export const stashItemBonus = (itemId: string): { bonus: number; stats: string[] } | null => {
  const flag = defaultQuestItems[itemId]?.engineFlag;
  const stash = flag ? QUEST_STASH.items.find((i) => i.flag === flag) : undefined;
  return stash?.bonus != null ? { bonus: stash.bonus, stats: stash.stats ?? [] } : null;
};

/** Item-name type for the stash DETAIL card — same engraved display treatment
 *  the tooltip body uses for names, one step up so the card reads as the
 *  inspector the mockup draws (R-363). */
export const STASH_PANEL_NAME_STYLE: CSSProperties = {
  fontFamily: 'var(--skin-font-display)',
  fontSize: 14,
  letterSpacing: '0.1em',
  textTransform: 'uppercase',
  color: 'var(--skin-title-color)',
};
/** Corner quantity badge — `×N` pinned bottom-right of the tile.
 *  `compact` (R-419, Director «1 — dentro i pannelli»): small chip seated on
 *  the cell's bottom-right rim so it never covers the painted icon. */
export const StashQtyBadge: React.FC<{ qty: number; compact?: boolean }> = ({ qty, compact = false }) => (
  <span
    aria-hidden
    data-testid="stash-qty-badge"
    data-qty-compact={compact ? '' : undefined}
    style={{
      position: 'absolute',
      right: compact ? -3 : 1,
      bottom: compact ? -3 : 0,
      fontFamily: 'var(--skin-font-display)',
      /* compact stays on the 12px HUD text floor (hudGuards). */
      fontSize: compact ? 12 : 14,
      lineHeight: 1,
      padding: compact ? '1px 3px' : '2px 5px 3px',
      borderRadius: 4,
      border: '1px solid color-mix(in srgb, var(--skin-title-color) 42%, transparent)',
      background: 'color-mix(in srgb, var(--skin-hud-lacquer-deep) 90%, black)',
      boxShadow: '0 1px 2px rgba(0,0,0,0.65)',
      fontVariantNumeric: 'tabular-nums',
      color: 'var(--skin-title-color)',
      textShadow: '0 1px 1px rgba(0,0,0,0.85)',
    }}
  >
    ×{qty}
  </span>
);

export interface StashItemTileProps {
  /** `questItems` icon field — resolved by `VillageStashItemIcon`. */
  icon?: string;
  /** Remaining stock copies; the badge mounts only when defined. */
  qty?: number;
  /** Tile edge in px (planner tray/bag 44, village shelf 32). */
  size?: number;
  /** Glyph size in px (default ≈ half the tile). */
  iconSize?: number;
  /** Selected (packed) look — brass border + tinted lacquer. */
  selected?: boolean;
}

/**
 * The lacquer item tile: rounded surface-bordered frame on lacquer-deep,
 * engraved glyph centred, optional corner stock badge. Purely decorative —
 * the surrounding control (row button / picker button) carries semantics.
 */
export const StashItemTile: React.FC<StashItemTileProps> = ({ icon, qty, size = 44, iconSize, selected }) => (
  <span
    aria-hidden
    data-testid="stash-item-tile"
    style={{
      position: 'relative',
      width: size,
      height: size,
      borderRadius: 8,
      flexShrink: 0,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      border: `1px solid color-mix(in srgb, ${selected ? 'var(--skin-title-color)' : 'var(--skin-surface-border)'} ${selected ? 85 : 60}%, transparent)`,
      background: selected ? 'color-mix(in srgb, var(--skin-title-color) 22%, transparent)' : 'color-mix(in srgb, var(--skin-hud-lacquer-deep) 55%, transparent)',
      color: 'var(--skin-title-color)',
    }}
  >
    <VillageStashItemIcon icon={icon} size={iconSize ?? Math.round(size / 2)} />
    {qty != null && <StashQtyBadge qty={qty} />}
  </span>
);

/** Tooltip surface — the lacquer idiom both surfaces already shared. */
export const STASH_TOOLTIP_STYLE: CSSProperties = {
  zIndex: 2000,
  maxWidth: 280,
  padding: '9px 11px',
  borderRadius: 8,
  border: '1px solid color-mix(in srgb, var(--skin-surface-border) 70%, transparent)',
  background: 'var(--skin-hud-lacquer-deep)',
  boxShadow: '0 10px 24px color-mix(in srgb, var(--skin-hud-lacquer-deep) 80%, transparent)',
};

export interface StashItemTooltipData {
  /** i18n key for the item name (already `idleVillage.`-stripped). */
  labelKey: string;
  /** Resolved description key (catalog `descKey` or stash effect text). */
  descKey?: string;
  /** Covered stat short-labels — mounted only when the item covers stats. */
  covers?: string[];
  /** Stock copies available to the viewer (village remaining / bag stock). */
  stockQty: number;
  /** R-417 rich anchored card layout: large painted icon + kind + action area. */
  rich?: boolean;
  /** `questItems` icon field — resolved by the shared painted/engraved icon component. */
  icon?: string;
  /** Real catalog kind (`equipment`, `consumable`, …), translated through the existing stash tab labels. */
  kind?: string;
  /** Optional action area. The shelf passes the Use control here; planner surfaces can omit it. */
  action?: React.ReactNode;
  /** Optional accessibility/hint line explaining the action availability. */
  actionHint?: string;
}

const line: CSSProperties = {
  fontFamily: 'var(--skin-font-serif)',
  fontSize: 12,
  lineHeight: 1.35,
  color: 'var(--skin-text-primary)',
};
/** R-419 (Director «1 — dentro i pannelli»): the rich anchored card reads two
 *  steps up from the compact tooltip (12→14 body, 11→13 covers, 10→12 hint,
 *  15→17 name) — which also lifts the last two lines onto the 12px floor. */
const richLine: CSSProperties = { ...line, fontSize: 14 };

/**
 * The shared tooltip vocabulary — name (uppercase display), effect
 * description, key-stat coverage (when present), stock count. Both stash
 * surfaces mount this body inside the same lacquer surface.
 */
export const StashItemTooltipBody: React.FC<StashItemTooltipData> = ({ labelKey, descKey, covers, stockQty, rich = false, icon, kind, action, actionHint }) => {
  const { t } = useTranslation('idleVillage');
  const name = rich ? (
    /* R-417 mockup grammar: the card title is bright parchment title-case
     *  serif — not the caps-gold panel headline. */
    <div style={{ fontFamily: 'var(--skin-font-display)', fontSize: 17, letterSpacing: '0.02em', color: 'var(--skin-text-primary, #F5F2E8)', textShadow: '0 1px 2px rgba(0,0,0,0.7)', marginBottom: 2 }}>
      {t(labelKey)}
    </div>
  ) : (
    <div style={{ fontFamily: 'var(--skin-font-display)', fontSize: 13, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--skin-title-color)', marginBottom: 4 }}>
      {t(labelKey)}
    </div>
  );
  const details = (
    <>
      {descKey && <div style={line}>{t(descKey)}</div>}
      {covers && covers.length > 0 && (
        <div style={{ ...line, color: 'var(--skin-text-secondary)' }}>
          {t('questExpedition.bag.covers')} {covers.join(' · ')}
        </div>
      )}
      <div style={{ ...line, color: 'var(--skin-text-secondary)' }}>{t('questExpedition.bag.stock', { qty: stockQty })}</div>
    </>
  );
  if (!rich) {
    return (
      <>
        {name}
        {details}
      </>
    );
  }
  return (
    <div data-testid="stash-item-rich-card" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '64px minmax(0, 1fr)', gap: 12, alignItems: 'center' }}>
        <span
          aria-hidden
          data-stash-card-icon-frame=""
          style={{
            position: 'relative',
            width: 64,
            height: 64,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundImage: 'url(/assets/ui/hud-real/controls/square-socket-ornate.webp)',
            backgroundRepeat: 'no-repeat',
            backgroundPosition: 'center',
            backgroundSize: '100% 100%',
            color: 'var(--skin-title-color)',
          }}
        >
          <VillageStashItemIcon icon={icon} size={44} />
          <StashQtyBadge qty={stockQty} compact />
        </span>
        <div style={{ minWidth: 0 }}>
          {name}
          {kind && (
            <div style={{ fontFamily: 'var(--skin-font-serif)', fontSize: 14, color: 'var(--skin-text-secondary)', marginBottom: 3 }}>
              {t(`gameFrame.stash.tabs.${kind}`)}
            </div>
          )}
        </div>
      </div>
      {descKey && <div style={{ ...richLine, fontStyle: 'italic', color: 'var(--skin-body-color, var(--skin-text-primary))' }}>{t(descKey)}</div>}
      {covers && covers.length > 0 && (
        <div style={{ ...richLine, fontSize: 13, color: 'var(--skin-text-secondary)' }}>
          {t('questExpedition.bag.covers')} {covers.join(' · ')}
        </div>
      )}
      <div aria-hidden style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, color-mix(in srgb, var(--skin-title-color) 50%, transparent))' }} />
        <span style={{ width: 5, height: 5, transform: 'rotate(45deg)', background: 'color-mix(in srgb, var(--skin-title-color) 70%, transparent)', boxShadow: '0 0 4px color-mix(in srgb, var(--skin-title-color) 50%, transparent)' }} />
        <span style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, color-mix(in srgb, var(--skin-title-color) 50%, transparent), transparent)' }} />
      </div>
      {(action || actionHint) && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, paddingTop: 4 }}>
          {action}
          {actionHint && <div style={{ ...richLine, fontSize: 12, textAlign: 'center', color: 'var(--skin-text-secondary)' }}>{actionHint}</div>}
        </div>
      )}
    </div>
  );
};

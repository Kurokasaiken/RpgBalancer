import type { HTMLAttributes, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SkinScope } from '@/ui/idleVillage/skins/primitives/SkinScope';
import { HudMarbleWell } from './HudMarbleWell';

/**
 * RosterStashPanel — painted shell for the compact roster (R-412).
 *
 * The panel reuses the exact construction of the Village Stash frame: the
 * Stash painting (roster emblem variant, R-416) is the panel, while live DOM
 * content is seated above it at percentages measured on the source asset.
 * This component is deliberately a shell only: filtering, sorting, dragging,
 * roster state and row rendering stay in DragTestContainerV2.
 */
export interface RosterStashPanelProps {
  /** Translated roster title. */
  title: ReactNode;
  /** Compact round controls seated on the painted title band. */
  controls?: ReactNode;
  /** Rows/scroll surface seated inside the painted interior. */
  children: ReactNode;
  /** Host close action; omitted means no close control. */
  onClose?: () => void;
  /** Drag-handle props owned by the roster container (positional drag/reset). */
  dragHandleProps?: HTMLAttributes<HTMLDivElement>;
  /** Optional id for the accessible title element. */
  titleId?: string;
}

/* R-416 (Director 2026-12-02, «va bene cm stash»): the shell is the Stash
 *  painting itself — same rim, corners and gems — built by
 *  `scripts/hud-real/build-roster-frame-emblem.py`: the chest becomes the party
 *  emblem and the painted basin is re-seated to hold the rows (y 122..790). */
export const ROSTER_STASH_BACKDROP_SRC = '/assets/ui/hud-real/stash-frame-roster-emblem.webp';
/** R-424: the bottom-corner brass/gem ornament alone (same box), mounted above the well so the frame stays on top. */
export const ROSTER_STASH_CORNERS_SRC = '/assets/ui/hud-real/stash-frame-roster-emblem-corners.webp';

/* Source-image pixel size; the shell keeps the painting's aspect ratio. */
export const ROSTER_STASH_BACKDROP_W = 1146;
export const ROSTER_STASH_BACKDROP_H = 831;

/** Rows zone = inside of the re-seated painted basin (asset px). */
export const ROSTER_STASH_ROWS_ZONE = { left: 58, top: 130, right: 1090, bottom: 784 } as const;
/** R-420: marble well under the rows — the painted basin's inner edge (asset px). */
export const ROSTER_STASH_MARBLE_WELL = { left: 46, top: 122, right: 1099, bottom: 788 } as const;
/** Painted scrollbar seat in the basin's right gutter (asset px) — Stash track art and width. */
export const ROSTER_STASH_SCROLL_SEAT = { left: 1040, top: 140, width: 49, height: 636 } as const;

/** Percent-position helper measured on the 1146×831 painted asset. */
const P = (x: number, y: number, w: number, h: number) => ({
  position: 'absolute' as const,
  left: `${x}%`,
  top: `${y}%`,
  width: `${w}%`,
  height: `${h}%`,
});

const defaultTitleId = 'roster-stash-panel-title';

/**
 * Painted roster shell. Rows are intentionally mounted over the empty lower
 * interior; the painted horizontal shelf lines remain part of the artwork and
 * are evaluated visually rather than masked or repainted.
 */
export function RosterStashPanel({
  title,
  controls,
  children,
  onClose,
  dragHandleProps,
  titleId = defaultTitleId,
}: RosterStashPanelProps) {
  const { t } = useTranslation('idleVillage');
  const { style: dragStyle, ...dragRest } = dragHandleProps ?? {};

  return (
    <SkinScope
      data-hud-controls=""
      data-testid="roster-stash-panel"
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: `${ROSTER_STASH_BACKDROP_W} / ${ROSTER_STASH_BACKDROP_H}`,
        containerType: 'size',
        overflow: 'hidden',
      }}
    >
      <section
        aria-labelledby={titleId}
        style={{ position: 'relative', width: '100%', height: '100%', containerType: 'size', overflow: 'hidden' }}
      >
        <img
          src={ROSTER_STASH_BACKDROP_SRC}
          alt=""
          aria-hidden
          draggable={false}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
        />
        <HudMarbleWell zone={ROSTER_STASH_MARBLE_WELL} assetW={ROSTER_STASH_BACKDROP_W} assetH={ROSTER_STASH_BACKDROP_H} variant="black" />
        <img
          src={ROSTER_STASH_CORNERS_SRC}
          alt=""
          aria-hidden
          draggable={false}
          data-roster-frame-corners=""
          /* z 2 = above the rows zone (z 1): the brass curve and gems paint OVER a card's corner (R-424: «il frame sopra, non sotto»). */
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 2 }}
        />

        {/* Title — same measured band and type scale as VillageStashPanel. */}
        <div
          {...dragRest}
          style={{
            ...P(20.5, 3.6, 40.0, 10.5),
            display: 'flex',
            alignItems: 'center',
            zIndex: 2,
            ...dragStyle,
          }}
        >
          <span
            id={titleId}
            style={{
              font: '700 4.1cqw var(--skin-font-display)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--skin-title-color)',
              textShadow: '0 1px 2px rgba(0,0,0,0.8)',
              whiteSpace: 'nowrap',
            }}
          >
            {title}
          </span>
        </div>

        {/* Close — same standard Gemini round control and asset-measured seat
         *  as the Stash. Unlike the 18px row of roster utility controls this
         *  is the panel-level close, so it keeps the painted 30px socket. */}
        {onClose && (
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
              left: `calc(${(1054 / ROSTER_STASH_BACKDROP_W) * 100}% - 15px)`,
              top: `calc(${(74 / ROSTER_STASH_BACKDROP_H) * 100}% - 15px)`,
              zIndex: 3,
              ['--round-size' as string]: '30px',
            }}
          >
            <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style={{ width: 16, height: 16 }}>
              <path d="M5.5 5.5 L18.5 18.5 M18.5 5.5 L5.5 18.5" stroke="currentColor" strokeWidth="3.1" strokeLinecap="round" fill="none" />
            </svg>
          </button>
        )}

        {/* Roster utility controls — icon-only compact round sockets seated
         *  on the painted title band immediately left of close. */}
        {controls && (
          <div
            data-testid="roster-stash-controls"
            style={{
              position: 'absolute',
              top: '3.6%',
              right: `calc(${100 - (1054 / ROSTER_STASH_BACKDROP_W) * 100}% + 19px)`,
              height: '10.5%',
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--skin-hud-control-gap, 4px)',
              zIndex: 2,
              ['--round-size' as string]: 'var(--skin-roster-compact-control-size)',
            }}
          >
            {controls}
          </div>
        )}

        {/* Rows zone = the inside of the re-seated painted basin, so no painted
         *  rim line crosses a row. The roster list owns its vertical scroll. */}
        <div
          data-testid="roster-stash-rows"
          style={{
            position: 'absolute',
            left: `${(ROSTER_STASH_ROWS_ZONE.left / ROSTER_STASH_BACKDROP_W) * 100}%`,
            top: `${(ROSTER_STASH_ROWS_ZONE.top / ROSTER_STASH_BACKDROP_H) * 100}%`,
            width: `${((ROSTER_STASH_ROWS_ZONE.right - ROSTER_STASH_ROWS_ZONE.left) / ROSTER_STASH_BACKDROP_W) * 100}%`,
            height: `${((ROSTER_STASH_ROWS_ZONE.bottom - ROSTER_STASH_ROWS_ZONE.top) / ROSTER_STASH_BACKDROP_H) * 100}%`,
            zIndex: 1,
          }}
        >
          {children}
        </div>
      </section>
    </SkinScope>
  );
}

export default RosterStashPanel;

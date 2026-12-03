import { memo, useCallback, useState, type CSSProperties } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { useTranslation } from 'react-i18next';
import { WanderlustStatBar } from '@/ui/wanderlust-surface/layout/WanderlustStatBar';
import { WanderlustPortrait } from '@/ui/wanderlust-surface/layout/WanderlustPortrait';
import { C1Medallion } from '@/ui/idleVillage/components/C1Medallion';
import { EngravedIcon, type EngravedIconId } from '@/ui/idleVillage/components/gameFrame/engravedIcons';
import { HudTooltip } from '@/ui/idleVillage/components/gameFrame/HudTooltip';
import type { ResidentCompatibilityState } from '../components/ResidentRosterTypes';

/* ════════════════════════════════════════════════════════════════════════
 *  WANDERLUST ROSTER CARD
 *
 *  Wanderlust-styled resident card matching roster_wanderlust_reskin.html.
 *  - Grid layout: identity (left), bars (center), portrait (right)
 *  - Gradient background with inset shadows
 *  - Gold rail on left side on hover
 *  - Marcellus typography for name, sans for role/labels
 *  - Circular portrait with gold border
 *  - HP/Stamina bars with gold styling and specular highlight
 * ════════════════════════════════════════════════════════════════════════ */

export interface WanderlustRosterCardV2Props {
  workerId: string;
  label: string;
  subtitle?: string;
  hp: number;
  fatigue: number;
  maxHp?: number;
  isDragging?: boolean;
  disabled?: boolean;
  className?: string;
  statusLabel?: string;
  isInteractive?: boolean;
  onDragStateChange?: (workerId: string, isDragging: boolean) => void;
  onSelect?: (workerId: string) => void;
  portraitUrl?: string;
  compatibilityState?: ResidentCompatibilityState;
  compatibilityLabel?: string;
  isHero?: boolean;
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void;
  /**
   * Dense one-line strip (~30px): portrait, name + status tag, two thin bars with
   * values. Same drag behaviour; no decorative glow or breathing animations.
   */
  compact?: boolean;
  /** Compact strips only: the resident's state, shown as a short translated tag. */
  statusKind?: RosterStatusKind;
  /** R-183: quest XP accumulated by the resident — surfaced in the name tooltip. */
  xp?: number;
  /** R-423: compact meta line reserves the level seat (HeroLevelDecor draws on it). Default true. */
  hasLevel?: boolean;
}

export type RosterStatusKind = 'active' | 'injured' | 'dead' | 'exhausted' | 'away' | 'assigned';

const STATUS_TONE: Record<RosterStatusKind, string> = {
  active: 'var(--skin-status-met, #7bc96f)',
  injured: 'var(--skin-event-danger, #e07a5f)',
  dead: 'var(--skin-event-danger, #e07a5f)',
  exhausted: 'var(--skin-event-warning, #e3b04b)',
  away: 'var(--skin-event-warning, #e3b04b)',
  assigned: 'var(--skin-event-warning, #e3b04b)',
};

/* R-416 (Director 2026-12-02): on compact rows the state is an engraved icon
 *  beside the medallion, not a caps word. `active` says nothing. */
const STATUS_ICON: Record<Exclude<RosterStatusKind, 'active'>, EngravedIconId> = {
  injured: 'status-wound',
  dead: 'status-fallen',
  exhausted: 'ico-cycle',
  away: 'ico-compass',
  assigned: 'cmd-lock',
};

// V9 skin-aware color tokens (base layout primitives)
/** R-419: value column wide enough for «280/280» in the 12px game serif, so the
 *  two stacked tracks keep identical lengths whatever the digits. */
const ROSTER_STAT_VALUE_W = 52;

const COLOR = {
  gold: 'var(--skin-icon-color, #d8b13e)',
  goldBright: 'var(--skin-title-color, #f0cf6a)',
  label: 'var(--skin-label-primary, #c9a84e)',
  labelDim: 'var(--skin-label-tertiary, #9a8246)',
  parchment: 'var(--skin-text-primary, #F5F2E8)',
  parchmentSoft: 'var(--skin-body-color, rgba(237,224,196,0.92))',
  hp: 'var(--skin-status-met, #7bc96f)',
  hpDim: 'rgba(123,201,111,0.85)',
  stamina: 'var(--skin-icon-color, #e0b23e)',
} as const;

const FONT = {
  display: 'var(--wl-font-display, "Marcellus", "Trajan Pro", serif)',
  serif: 'var(--wl-font-serif, "Cardo", Georgia, serif)',
  sans: 'var(--wl-font-sans, system-ui, sans-serif)',
} as const;

const ENGRAVE = {
  thin: '0 1px 2px rgba(0,0,0,0.7)',
} as const;

const WanderlustRosterCardV2 = memo<WanderlustRosterCardV2Props>(({
  workerId,
  label,
  subtitle,
  hp,
  fatigue,
  maxHp = 100,
  isDragging: propIsDragging = false,
  disabled = false,
  className,
  statusLabel,
  isInteractive = true,
  onDragStateChange,
  onSelect,
  portraitUrl,
  compatibilityState,
  compatibilityLabel,
  isHero = false,
  onPointerDown,
  compact = false,
  statusKind,
  xp,
  hasLevel = true,
}) => {
  const { t } = useTranslation('idleVillage');
  const [isHovered, setIsHovered] = useState(false);
  const nameTitle = xp ? t('roster.stats.xpTitle', { name: label, xp }) : label;
  const { attributes, listeners, setNodeRef, isDragging: dndIsDragging } = useDraggable({
    id: workerId,
    disabled: disabled || !isInteractive,
    data: {
      workerId,
      label,
      portraitUrl,
      type: 'resident',
      // Stats payload consumed by drop targets (e.g. JobPOI) for requirement checks
      resident: { stats: { hp }, fatigue }
    }
  });

  // Capture drag start via pointer down and set cursor offset for correct drag positioning
  const handlePointerDown = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const offsetX = event.clientX - rect.left;
    const offsetY = event.clientY - rect.top;

    // Store cursor offset globally for CustomDragOverlay modifier
    if (typeof window !== 'undefined') {
      (window as any).__dragCursorOffset = {
        x: offsetX,
        y: offsetY,
        width: rect.width,
        height: rect.height,
      };

      // Calculate and store the REAL portrait center for spring-back animation
      const portraitImg = event.currentTarget.querySelector('img');
      if (portraitImg) {
        const portraitRect = portraitImg.getBoundingClientRect();
        (window as any).__dragHomeCenter = {
          x: portraitRect.left + portraitRect.width / 2,
          y: portraitRect.top + portraitRect.height / 2,
        };
      } else {
        // Fallback: use card center if no portrait image found
        (window as any).__dragHomeCenter = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
    }

    onPointerDown?.(event);
  }, [onPointerDown]);

  const isDragging = dndIsDragging || propIsDragging;
  const isUnavailable = disabled || !isInteractive;
  const computedStatusLabel = statusLabel ?? (isUnavailable ? 'Unavailable' : 'Available');

  const handleClick = useCallback(() => {
    if (!isUnavailable && onSelect) {
      onSelect(workerId);
    }
  }, [workerId, isUnavailable, onSelect]);

  // Card container style (matching roster_wanderlust_reskin.html)
  const cardStyle: CSSProperties = {
    position: 'relative',
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    gap: '20px',
    padding: '18px 22px',
    borderRadius: '14px',
    cursor: isUnavailable ? 'not-allowed' : isInteractive ? 'grab' : 'default',
    background: 'var(--skin-surface-bg, linear-gradient(160deg, rgba(216,177,62,0.05) 0%, rgba(20,12,7,0.2) 45%, rgba(6,4,3,0.3) 100%))',
    // Alpha states: 0.5 while dragged, 0.35 when unavailable (away/injured/locked)
    opacity: isDragging ? 0.5 : isUnavailable ? 0.35 : 1,
    filter: isUnavailable && !isDragging ? 'grayscale(0.9)' : undefined,
    // While in alpha the card is read-only: no interactions
    pointerEvents: isDragging || isUnavailable ? 'none' : undefined,
  };

  // Hover / active hero glow tokens (no transform, so first-card border is not clipped)
  const baseInsetShadow = `
    inset 0 2px 10px rgba(0,0,0,0.35),
    inset 0 -1px 0 rgba(0,0,0,0.30)
  `;
  const hoverInsetShadow = `
    inset 0 1px 0 rgba(240,207,106,0.18),
    inset 0 2px 10px rgba(0,0,0,0.35),
    inset 0 -1px 0 rgba(0,0,0,0.30)
  `;
  // Inset-only glow ring: avoids the overflow:auto clipping that was hiding the
  // top border of the first card in the roster list.
  //
  // token-driven (lab migration): `--mat-card-shadow` overrides the WHOLE
  // shadow (elevation + gold filet) when the Material Language flag is active;
  // fallback = the current inset-only recipe, so pages without the token layer
  // (e.g. /minimal-roster today) render UNCHANGED. AAA critique corrected:
  // this card is DRAGGABLE, so materic = RAISED (drop-shadow), never carved —
  // a recess would signal "fixed in place", the opposite affordance.
  const cardBoxShadow = `var(--mat-card-shadow, ${isHovered ? hoverInsetShadow : baseInsetShadow})`;

  const cardGlowStyle: CSSProperties = {
    boxShadow: cardBoxShadow,
    transition: 'box-shadow 300ms ease, opacity 300ms ease',
  };

  // Hero border style
  const heroBorderStyle: CSSProperties = isHero
    ? {
        position: 'absolute',
        inset: 0,
        borderRadius: '10px',
        pointerEvents: 'none',
        boxShadow: 'inset 0 0 0 1px rgba(223,184,87,0.25)',
      }
    : {};

  // Gold rail style (appears on hover) - DISABLED
  const railStyle: CSSProperties = {
    position: 'absolute',
    left: '-2px',
    top: '20%',
    height: '60%',
    width: '0px',
    borderRadius: '2px',
    background: 'linear-gradient(180deg, transparent, var(--skin-title-color, #f0cf6a), transparent)',
    boxShadow: 'none',
    transition: 'none',
    zIndex: 2,
  };

  // Nebula/glow background
  const nebulaStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    background: 'radial-gradient(ellipse 180px 120px at 78% 30%, rgba(223,184,87,0.08), transparent 70%)',
    mixBlendMode: 'screen',
    opacity: isHero ? (isHovered ? 0.9 : 0.8) : (isHovered ? 0.7 : 0.5),
    transition: 'opacity 300ms ease',
    borderRadius: '14px',
  };

  const identityStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    minWidth: '160px',
  };

  const nameStyle: CSSProperties = {
    fontFamily: FONT.display,
    fontSize: '20px',
    fontWeight: 700,
    letterSpacing: '0.03em',
    color: COLOR.parchment,
    textShadow: `0 1px 0 rgba(0,0,0,0.6), 0 0 14px rgba(240,207,106,0.06)`,
  };

  const roleStyle: CSSProperties = {
    fontFamily: FONT.sans,
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.24em',
    textTransform: 'uppercase',
    color: COLOR.labelDim,
    textShadow: ENGRAVE.thin,
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
  };

  // token-driven (lab migration): the plain accent dot is ALWAYS color-only
  // (AAA critique point #3 — "reads as an online-chat LED, not a fantasy
  // status"). `--mat-status-dot-display` / `--mat-status-seal-display` swap
  // it for a small bronze/gold seal ONLY inside `.materic-skin`; fallback =
  // dot shown, seal hidden, so pages without the flag (e.g. today's
  // /minimal-roster columns without the class) render UNCHANGED.
  const dotStyle: CSSProperties = {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: COLOR.hp,
    boxShadow: isHero
      ? '0 0 7px rgba(123,201,111,0.7)'
      : '0 0 7px rgba(123,201,111,0.7)',
    display: 'var(--mat-status-dot-display, inline-block)',
    animation: isHero ? 'glow-breath 3s ease-in-out infinite' : 'none',
  };

  // The seal's SECOND accessibility signal is SHAPE, not just hue: filled +
  // glow = active, filled + static = injured, hollow ring = neutral/other —
  // readable even if HP-emerald and injured-rust are indistinguishable to a
  // color-blind player. Injured reuses the EXISTING shipped rust tone
  // (matericSkinConfig's fatigueFill + the original roster mockup's injured
  // dot color, #d98a4a) — no new hue invented.
  type SealVariant = 'active' | 'injured' | 'neutral';
  const sealVariant: SealVariant | null = !subtitle
    ? null
    : isHero
    ? 'active'
    : subtitle === 'Ferito'
    ? 'injured'
    : 'neutral';
  const SEAL_PALETTE: Record<SealVariant, { fill: string; ring: string; glow?: string; innerShine: string }> = {
    active: {
      fill: 'radial-gradient(circle at 35% 30%, #f0d99a 0%, #d8bd78 45%, #a0762f 80%, #71501f 100%)',
      ring: 'rgba(0,0,0,0.55)',
      glow: 'rgba(240,207,106,0.75)',
      innerShine: 'inset 0 1px 0 rgba(255,246,220,0.4)',
    },
    injured: {
      fill: 'radial-gradient(circle at 35% 30%, #d98a4a 0%, #9e5a4a 70%, #6b3a2a 100%)',
      ring: 'rgba(0,0,0,0.55)',
      innerShine: 'inset 0 1px 0 rgba(255,214,180,0.25)',
    },
    neutral: {
      fill: 'transparent',
      ring: 'rgba(150,130,95,0.55)',
      innerShine: 'inset 0 1px 1px rgba(0,0,0,0.4)',
    },
  };
  const sealStyle: CSSProperties | null = sealVariant
    ? (() => {
        const p = SEAL_PALETTE[sealVariant];
        return {
          width: '10px',
          height: '10px',
          borderRadius: '50%',
          background: p.fill,
          boxShadow: [
            `inset 0 0 0 1px ${p.ring}`,
            p.innerShine,
            p.glow ? `0 0 6px ${p.glow}` : '',
          ].filter(Boolean).join(', '),
          display: 'var(--mat-status-seal-display, none)',
          animation: sealVariant === 'active' ? 'seal-glow-breath 3s ease-in-out infinite' : 'none',
        };
      })()
    : null;

  const barsStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
  };

  const barBlockStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
  };

  if (compact) {
    // The normal state says nothing: a status only shows when it is an exception.
    const statusText = statusKind === 'active' ? '' : statusKind ? t(`roster.status.${statusKind}`) : subtitle;
    const statusTone = statusKind
      ? STATUS_TONE[statusKind]
      : subtitle === 'Ferito'
      ? 'var(--skin-event-danger, #e07a5f)'
      : isUnavailable
      ? 'var(--skin-event-warning, #e3b04b)'
      : COLOR.hp;
    return (
      <div
        ref={setNodeRef}
        {...attributes}
        {...listeners}
        className={className}
        style={{
          ...cardStyle,
          /* R-353 mockup row: signed C1 medallion, dedicated LV-badge column
           *  (spacer sized by the overlay decor), parchment name, value bars
           *  right — engraved hairline under each row, no boxed filet. The
           *  medallion carries `data-wanderlust-portrait` so HeroLevelDecor
           *  and the drag home-center measure the same bounds they always did. */
          gridTemplateColumns: 'var(--skin-roster-compact-row-portrait-size) minmax(0, 1fr)',
          gridTemplateRows: 'auto auto',
          columnGap: 'var(--skin-hud-row-column-gap)',
          rowGap: 'var(--skin-roster-compact-bar-gap)',
          alignItems: 'center',
          minHeight: 'var(--skin-roster-compact-row-min-height)',
          boxSizing: 'border-box',
          padding: 'var(--skin-roster-compact-row-padding)',
          borderRadius: 'var(--skin-hud-row-radius)',
          border: isHovered
            ? '1px solid color-mix(in srgb, var(--skin-title-color) 58%, transparent)'
            : '1px solid color-mix(in srgb, var(--skin-title-color) 24%, transparent)',
          /* R-416 plate: a top-lit lacquer sheen over the enamel bed gives the
           *  row volume instead of a flat box. */
          background: isHovered
            ? 'var(--skin-roster-compact-row-sheen), var(--skin-roster-compact-row-bg-hover, color-mix(in srgb, var(--skin-hud-enamel-deep) 82%, transparent))'
            : 'var(--skin-roster-compact-row-sheen), var(--skin-roster-compact-row-bg, color-mix(in srgb, var(--skin-hud-enamel-deep) 78%, transparent))',
          /* Alcova (Director 2026-12-02): each row sits in a shallow carved socket —
           *  dark inner cut on top, faint champagne counter-light below. Hover is an
           *  ENGRAVED frame, not a lifted card: the gold hairline brightens, a thin
           *  champagne inner line lights up and a whisper of outer glow — all inside
           *  the same 1px footprint, zero layout shift. */
          boxShadow: isHovered
            ? 'var(--skin-roster-compact-row-shadow-hover)'
            : 'var(--skin-roster-compact-row-shadow)',
          transition: 'background-color 200ms ease, border-color 200ms ease, box-shadow 200ms ease, opacity 200ms ease',
        }}
        onClick={handleClick}
        onPointerDown={(e) => {
          handlePointerDown(e);
          listeners?.onPointerDown?.(e);
        }}
        onMouseEnter={() => {
          if (isInteractive && !isUnavailable) setIsHovered(true);
        }}
        onMouseLeave={() => {
          if (isInteractive && !isUnavailable) setIsHovered(false);
        }}
        data-worker-id={workerId}
        data-compatibility={compatibilityState}
        data-density="compact"
      >
        {/* R-416 medallion: every hero gets the gold bezel (a carved ring with
         *  an inner shadow), with or without a level — the level shield and the
         *  lit ring are drawn on top by HeroLevelDecor. */}
        <span
          data-wanderlust-portrait
          data-roster-medallion=""
          style={{
            gridRow: '1 / span 2',
            position: 'relative',
            display: 'inline-block',
            width: 'var(--skin-roster-compact-row-portrait-size)',
            height: 'var(--skin-roster-compact-row-portrait-size)',
            flexShrink: 0,
            borderRadius: '50%',
            padding: 'var(--skin-roster-medallion-bezel)',
            boxSizing: 'border-box',
            background: 'var(--skin-roster-medallion-ring)',
            boxShadow: 'var(--skin-roster-medallion-shadow)',
          }}
        >
          {portraitUrl ? (
            <img src={portraitUrl} alt="" draggable={false} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover', display: 'block', pointerEvents: 'none', boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.6)' }} />
          ) : (
            <C1Medallion portraitUrl={portraitUrl} sizePx={28} isDragging={isDragging} />
          )}
        </span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--skin-hud-inline-gap)', minWidth: 0, gridRow: '1 / span 2' }}>
          {/* R-423 (Director 2026-12-03, amends R-416): identity column — the name
           *  on top, a meta line underneath with the level seat (HeroLevelDecor
           *  draws the shield over it) and the state icons. */}
          <div data-roster-identity="" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 'var(--skin-roster-compact-meta-row-gap)', flex: '1 1 auto', minWidth: 0 }}>
          <span
            data-roster-name
            title={nameTitle}
            style={{
              fontFamily: FONT.display,
              fontSize: 'var(--skin-roster-compact-name-size, var(--skin-hud-name-size))',
              fontWeight: 'var(--skin-hud-name-weight)',
              letterSpacing: 'var(--skin-hud-name-tracking)',
              color: COLOR.parchment,
              textShadow: 'var(--skin-hud-engrave)',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              lineHeight: 'var(--skin-roster-compact-row-name-line-height)',
              flex: '1 1 auto',
              minWidth: '6ch',
            }}
          >
            {label}
          </span>
          <div data-roster-meta="" style={{ display: 'flex', alignItems: 'center', gap: 'var(--skin-roster-compact-meta-icon-gap)', minHeight: 'var(--skin-roster-compact-meta-height)', minWidth: 0 }}>
          {hasLevel && <span data-roster-level-seat="" aria-hidden style={{ width: 'var(--skin-roster-compact-level-seat)', height: 'var(--skin-roster-compact-meta-height)', flexShrink: 0 }} />}
          {([statusKind].filter((k): k is Exclude<RosterStatusKind, 'active'> => !!k && k !== 'active')).map((kind) => (
            /* Bare engraved state icon, tinted by its tone — no enamel disc
             *  behind the glyph (HUD rule 6b); HudTooltip explains it. */
            <HudTooltip key={kind} label={t(`roster.status.${kind}`)} side="right">
              <span
                data-roster-status-icon={kind}
                role="img"
                aria-label={t(`roster.status.${kind}`)}
                tabIndex={0}
                style={{ display: 'inline-flex', lineHeight: 0, color: STATUS_TONE[kind], filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.85))' }}
              >
                <EngravedIcon id={STATUS_ICON[kind]} size={12} aria-hidden />
              </span>
            </HudTooltip>
          ))}
          {!statusKind && statusText && (
            /* Legacy subtitle path (no statusKind): keep the caps word. */
            <span
              style={{
                fontFamily: FONT.display,
                fontSize: 'var(--skin-hud-caps-size)',
                fontWeight: 'var(--skin-hud-caps-weight)',
                letterSpacing: 'var(--skin-hud-caps-tracking)',
                textTransform: 'uppercase',
                color: statusTone,
                whiteSpace: 'nowrap',
                flex: '0 100 auto',
                minWidth: 0,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {statusText}
            </span>
          )}
          </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 'var(--skin-roster-compact-bar-stack-gap)', flex: '0 0 52%', minWidth: 0, lineHeight: 'var(--skin-roster-compact-row-stat-line-height)' }}>
            <div title={`${t('roster.stats.hp')} ${hp}/${maxHp}`} style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
              {/* Reference grammar: engraved heart for HP, dot for stamina —
               *  icon tinted by the bar's own token, never a label. */}
              <EngravedIcon id="ico-salve" size={9} aria-hidden style={{ color: COLOR.hp, flexShrink: 0 }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <WanderlustStatBar label="HP" value={hp} maxValue={maxHp} variant="hp" size="sm" hideLabel toneByFill valueMinWidth={ROSTER_STAT_VALUE_W} valueTone="muted" valueFontSize="var(--skin-roster-compact-stat-value-size)" valueFontFamily="var(--skin-roster-compact-stat-value-font)" />
              </span>
            </div>
            <div title={`${t('roster.stats.stamina')} ${100 - fatigue}/100`} style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
              {/* R-423: stamina no longer wears the frame brass — roster tokens
               *  re-point the stat bar's stamina variables for this row only. */}
              <EngravedIcon id="ico-bolt" size={9} aria-hidden data-stat-icon="stamina" style={{ color: 'var(--skin-roster-stamina-icon)', flexShrink: 0 }} />
              <span
                data-roster-stamina-bar=""
                style={{
                  flex: 1,
                  minWidth: 0,
                  ['--skin-statbar-stamina-start' as string]: 'var(--skin-roster-stamina-start)',
                  ['--skin-statbar-stamina-end' as string]: 'var(--skin-roster-stamina-end)',
                  ['--skin-statbar-stamina-glow' as string]: 'var(--skin-roster-stamina-glow)',
                  /* /game renders the materic bar: its stamina recipe reads --mat-stamina-fill. */
                  ['--mat-stamina-fill' as string]: 'var(--skin-roster-stamina-fill)',
                } as CSSProperties}
              >
                <WanderlustStatBar label="Stamina" value={100 - fatigue} maxValue={100} variant="stamina" size="sm" hideLabel valueMinWidth={ROSTER_STAT_VALUE_W} valueTone="muted" valueFontSize="var(--skin-roster-compact-stat-value-size)" valueFontFamily="var(--skin-roster-compact-stat-value-font)" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={className}
      style={{
        ...cardStyle,
        ...cardGlowStyle,
      }}
      onClick={handleClick}
      onPointerDown={(e) => {
        handlePointerDown(e);
        listeners?.onPointerDown?.(e);
      }}
      onMouseEnter={() => {
        if (isInteractive && !isUnavailable) {
          setIsHovered(true);
        }
      }}
      onMouseLeave={() => {
        if (isInteractive && !isUnavailable) {
          setIsHovered(false);
        }
      }}
      data-worker-id={workerId}
      data-compatibility={compatibilityState}
    >
      {/* Nebula/glow background */}
      <div style={nebulaStyle} />

      {/* Gold rail (appears on hover) */}
      <div data-rail style={railStyle} />

      {/* Hero border */}
      {isHero && <div style={heroBorderStyle} />}

      {/* Identity section */}
      <div style={identityStyle}>
        <div style={nameStyle} title={nameTitle} data-roster-name>{label}</div>
        {subtitle && (
          <div style={roleStyle}>
            <span style={dotStyle} />
            {sealStyle && <span aria-hidden style={sealStyle} />}
            {subtitle}
          </div>
        )}
      </div>

      {/* Stat bars */}
      <div style={barsStyle}>
        <div style={barBlockStyle}>
          <WanderlustStatBar
            label="HP"
            value={hp}
            maxValue={maxHp}
            variant="hp"
            size="md"
          />
        </div>
        <div style={barBlockStyle}>
          <WanderlustStatBar
            label="Stamina"
            value={100 - fatigue}
            maxValue={100}
            variant="stamina"
            size="md"
          />
        </div>
      </div>

      {/* Portrait */}
      <WanderlustPortrait
        portraitUrl={portraitUrl}
        initials={label.charAt(0).toUpperCase()}
        size={56}
        isHero={isHero}
      />
    </div>
  );
});

WanderlustRosterCardV2.displayName = 'WanderlustRosterCardV2';

// Global styles for animations
if (typeof document !== 'undefined') {
  const styleId = 'wanderlust-roster-card-animations';
  if (!document.getElementById(styleId)) {
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @keyframes glow-breath {
        0%, 100% {
          box-shadow: 0 0 7px rgba(123,201,111,0.7);
        }
        50% {
          box-shadow: 0 0 14px rgba(123,201,111,0.9), 0 0 20px rgba(123,201,111,0.4);
        }
      }
      /* Gold breathing glow for the materic status seal's 'active' variant —
         additive, does not touch the plain dot's green keyframes above. */
      @keyframes seal-glow-breath {
        0%, 100% {
          box-shadow: inset 0 0 0 1px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,246,220,0.4), 0 0 6px rgba(240,207,106,0.75);
        }
        50% {
          box-shadow: inset 0 0 0 1px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,246,220,0.4), 0 0 12px rgba(240,207,106,0.9), 0 0 18px rgba(240,207,106,0.4);
        }
      }
    `;
    document.head.appendChild(style);
  }
}

export default WanderlustRosterCardV2;

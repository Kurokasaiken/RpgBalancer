/**
 * Events collapsed-bar content contract.
 *
 * Director ruling 2026-11-26: the shell is NOT Events-owned art. It is the
 * same reusable Time shell (`HudRealTimeShellLayers` + `TIME_SLIM_BAR`),
 * consumed mirrored. This config therefore carries only the Events-specific
 * live content: typography, colours, spacing inside the shared content well,
 * and the semantic gem treatment. Shell dimensions/geometry are deliberately
 * absent so they cannot fork from Time.
 */
import { z } from 'zod';

const eventsBarConfigSchema = z
  .object({
    assets: z.object({ neutralGem: z.string().min(1), medallionFrame: z.string().min(1), emptyBattleBar: z.string().min(1) }).strict(),
    /** Director-registered empty-state battle banner (2026-11-27). The raster
     *  is only the painted frame/scene; the readable empty copy stays live i18n. */
    emptyBattle: z
      .object({
        enabled: z.boolean(),
        widthPx: z.number().positive(),
        heightPx: z.number().positive(),
        panelDockTopPx: z.number().positive(),
        imageTopPx: z.number(),
        text: z
          .object({
            xPx: z.number().nonnegative(),
            yPx: z.number().nonnegative(),
            wPx: z.number().positive(),
            hPx: z.number().positive(),
          })
          .strict(),
      })
      .strict(),
    /** PLAN-138 r021 hero bars (Director 2026-12-01): an event with registered art is drawn as three
     *  stacked layers cut from the 1584x672 hero canvas — the baptized body (true emerald lacquer, no
     *  veil), a black veil with alpha shaped as a dark "D", and the painting with its own alpha — plus
     *  live title/countdown on top. Events without art keep the mirrored Time shell. The slot
     *  (`emptyBattle` widthPx/heightPx) is unchanged: the art overflows it (INV-15a). */
    heroBar: z
      .object({
        enabled: z.boolean(),
        /** px of one hero-canvas pixel in css px (419.5 px slot / 1584 canvas px). */
        cssPerCanvasPx: z.number().positive(),
        /** left/top of the layers (css px, relative to the slot) and their drawn size. */
        imageLeftPx: z.number(),
        imageTopPx: z.number(),
        imageWidthPx: z.number().positive(),
        /** Global rightward shift applied only to the painting layer, quiet states included,
         *  so every scene keeps the Castle Siege canonical placement (Director 2026-12-03).
         *  Never compensate a bad mount with per-art shifts: fix scale/dx/dy or alpha in the asset. */
        paintingShiftXPx: z.number().nonnegative(),
        /** live text box (css px, relative to the slot). */
        text: z
          .object({
            xPx: z.number().nonnegative(),
            yPx: z.number().nonnegative(),
            wPx: z.number().positive(),
            hPx: z.number().positive(),
          })
          .strict(),
        /** quiet-state live text box. Same x/y anchor as the hero text, slightly wider only
         *  because there is no compact countdown; the copy stays caption/gold/centred. */
        quietText: z
          .object({
            xPx: z.number().nonnegative(),
            yPx: z.number().nonnegative(),
            wPx: z.number().positive(),
            hPx: z.number().positive(),
          })
          .strict(),
        /** event id -> layers. */
        arts: z.record(
          z.string(),
          z.object({ body: z.string().min(1), velo: z.string().min(1), painting: z.string().min(1) }).strict(),
        ),
        /** Visual showcase available through the explicit `/game?eventsPreview=` seam while
         *  the real event emitter is pending (PLAN-143/R-415). This is feed configuration,
         *  not gameplay state; `/game` without the query stays quiet. */
        showcase: z
          .object({
            enabled: z.boolean(),
            eventId: z.string().min(1),
            typeId: z.string().min(1),
            titleKey: z.string().min(1),
            daysLeft: z.number().nonnegative(),
            at: z.object({ x: z.number().min(0).max(1), y: z.number().min(0).max(1) }).strict(),
          })
          .strict(),
      })
      .strict(),
    /** Live-reading spacing inside the shared Time-shell content well. */
    content: z
      .object({
        horizontalGapPx: z.number().positive(),
        countdownGapPx: z.number().positive(),
        wellPaddingXPx: z.number().positive(),
        wellPaddingYPx: z.number().positive(),
        medallionClearancePx: z.number().positive(),
        medallionIconSizePx: z.number().positive(),
        titleWeight: z.number().int().positive(),
        titleTrackingPx: z.number().positive(),
        countdownMinWidthPx: z.number().positive(),
        countdownWeight: z.number().int().positive(),
      })
      .strict(),
    fonts: z
      .object({
        title: z.string().min(1),
        body: z.string().min(1),
      })
      .strict(),
    colors: z
      .object({
        text: z.string().min(1),
        dim: z.string().min(1),
        gold: z.string().min(1),
        shadow: z.string().min(1),
        focus: z.string().min(1),
        glow: z.string().min(1),
      })
      .strict(),
    /** Filters applied to the neutral green Time-gem content, clipped inside
     *  the medallion seat. Neutral/good stay in the green family; warning and
     *  danger move the same content toward amber/red without forking the shell. */
    gemFilters: z
      .object({
        danger: z.string(),
        warning: z.string(),
        neutral: z.string(),
        good: z.string(),
      })
      .strict(),
  })
  .strict();

export type EventsBarConfig = z.infer<typeof eventsBarConfigSchema>;

const RAW_EVENTS_BAR_CONFIG: EventsBarConfig = {
  assets: {
    neutralGem: '/assets/ui/hud-real/events/gem-neutral.webp',
    medallionFrame: '/assets/ui/hud-real/events/dial-frame.webp',
    emptyBattleBar: '/assets/ui/hud-real/events/bar-battle-empty.webp',
  },
  emptyBattle: {
    enabled: true,
    widthPx: 419.5,
    heightPx: 68.35,
    panelDockTopPx: 62,
    imageTopPx: -9,
    text: { xPx: 75, yPx: 24, wPx: 178, hPx: 24 },
  },
  heroBar: {
    enabled: true,
    cssPerCanvasPx: 419.5 / 1584,
    imageLeftPx: 419.5 - ((1584 - 300) * 419.5) / 1584,
    imageTopPx: 12.2 - ((246 - 100) * 419.5) / 1584,
    imageWidthPx: ((1584 - 300) * 419.5) / 1584,
    paintingShiftXPx: 60,
    text: { xPx: 125, yPx: 24, wPx: 138, hPx: 24 },
    quietText: { xPx: 125, yPx: 24, wPx: 180, hPx: 24 },
    arts: {
      'castle-siege': {
        body: '/assets/ui/hud-real/events/hero/castle-siege-body.webp',
        velo: '/assets/ui/hud-real/events/hero/castle-siege-velo.webp',
        painting: '/assets/ui/hud-real/events/hero/castle-siege-painting.webp',
      },
      'nice-day': {
        body: '/assets/ui/hud-real/events/hero/nice-day-body.webp',
        velo: '/assets/ui/hud-real/events/hero/nice-day-velo.webp',
        painting: '/assets/ui/hud-real/events/hero/nice-day-painting.webp',
      },
    },
    showcase: {
      enabled: true,
      eventId: 'castle-siege',
      typeId: 'threat',
      titleKey: 'gameFrame.events.fixtures.castleSiege',
      daysLeft: 5,
      at: { x: 0.5, y: 0.5 },
    },
  },
  content: {
    horizontalGapPx: 7,
    countdownGapPx: 10,
    wellPaddingXPx: 13,
    wellPaddingYPx: 3,
    medallionClearancePx: 8,
    medallionIconSizePx: 20,
    titleWeight: 700,
    titleTrackingPx: 0.4,
    countdownMinWidthPx: 34,
    countdownWeight: 700,
  },
  fonts: {
    title: 'Marcellus, "Cardo", serif',
    body: '"Cardo", serif',
  },
  colors: {
    text: 'var(--skin-text-strong, #f3ead0)',
    dim: 'var(--skin-body-color, #cdbf8e)',
    gold: 'var(--skin-icon-color, #f1d88a)',
    shadow: '0 1px 2px rgba(3, 26, 30, 0.9)',
    focus: 'var(--skin-focus-ring, #e8c766)',
    glow: 'rgba(240, 201, 135, 0.55)',
  },
  gemFilters: {
    danger: 'hue-rotate(220deg) saturate(1.6) brightness(0.88)',
    warning: 'hue-rotate(250deg) saturate(1.28) brightness(1.03)',
    neutral: '',
    good: 'saturate(1.12) brightness(1.04)',
  },
};

export const EVENTS_BAR_CONFIG: EventsBarConfig = eventsBarConfigSchema.parse(RAW_EVENTS_BAR_CONFIG);

/**
 * ═══════════════════════════════════════════════════════════════════════════
 *  SKIN CSS VARIABLES — canonical sub-element token layer
 *
 *  One skin = one complete map of CSS custom properties covering EVERY
 *  sub-element: surface, title, subtitle, body, section labels, dividers,
 *  fields, requirements (met/unmet), inset panels, footer, buttons,
 *  icons, close button, badges.
 *
 *  The `base` set (Layout Primitives · V9 Obsidian) is the single source of
 *  truth: obsidian base #060f16 · azure light leak · gold/bronze borders.
 *  It is exactly what /v9-skin-sandbox shows in the "Layout Primitives" tab.
 *
 *  Inheritance rules:
 *  1. Every skin inherits from BASE_SKIN_CSS_VARS and overrides selectively.
 *  2. The map also feeds the legacy `--wl-*` variables consumed by the
 *     WanderlustLayout primitives, so those follow the active skin too.
 *  3. Components must style sub-elements with `var(--skin-…)` only —
 *     no hardcoded colors — to be skin-aware.
 *
 *  Apply globally with `applySkinCssVariables(presetId)` (done in App.tsx).
 * ═══════════════════════════════════════════════════════════════════════════
 */

import { DEFAULT_SKIN_PRESET_ID, type SkinPresetId } from './skinConfigRegistry';

export type SkinCssVarMap = Record<`--${string}`, string>;

/* ── BASE · Layout Primitives (V9 Obsidian Aesthetic) ──────────────────── */

export const BASE_SKIN_CSS_VARS: SkinCssVarMap = {
  /* Surface */
  '--skin-surface-base': '#060f16',
  '--skin-surface-bg':
    'radial-gradient(circle at 0% 0%, rgba(0,229,255,0.15) 0%, transparent 50%), #060f16',
  '--skin-surface-border': 'rgba(223,184,87,0.50)',
  '--skin-surface-radius': '14px',
  '--skin-glow-accent': 'rgba(0,229,255,0.25)',
  '--skin-glow-primary': 'rgba(223,184,87,0.20)',

  /* Typography families — PLAN-125 D-4 «A inciso» (Director ruling 2026-11-21):
     Marcellus display + Cardo serif, previous faces kept as fallbacks. */
  '--skin-font-display': '"Marcellus", "Cinzel", "Trajan Pro", serif',
  '--skin-font-serif': '"Cardo", "EB Garamond", Georgia, serif',
  '--skin-font-sans': 'system-ui, sans-serif',

  /* Title (h1/h2 — gold engraved gradient) */
  '--skin-title-size': '30px',
  '--skin-title-color': '#f0cf6a',
  '--skin-title-gradient':
    'linear-gradient(180deg, #fff4d6 0%, #f0cf6a 38%, #d8b13e 70%, #a87f24 100%)',
  '--skin-title-shadow':
    'drop-shadow(0 2px 4px rgba(0,0,0,0.7)) drop-shadow(0 0 16px rgba(240,207,106,0.3))',

  /* Subtitle (tracked-out display caption under the title) */
  '--skin-subtitle-size': '12px',
  '--skin-subtitle-color': '#f0cf6a',
  '--skin-subtitle-tracking': '0.4em',

  /* Body / description */
  '--skin-body-size': '15.5px',
  '--skin-body-color': 'rgba(237,224,196,0.92)',
  '--skin-text-primary': '#F5F2E8',
  '--skin-text-secondary': 'rgba(245,242,232,0.70)',
  '--skin-text-muted': 'rgba(245,242,232,0.50)',

  /* Section labels (primary/tertiary tiers) */
  '--skin-label-primary': '#c9a84e',
  '--skin-label-tertiary': '#9a8246',
  '--skin-label-tracking': '0.22em',

  /* Dividers / separators */
  '--skin-separator': 'rgba(216,177,62,0.2)',

  /* Status */
  '--skin-status-met': '#7bc96f',
  '--skin-status-unmet': '#d98a4a',
  /* Canali semantici esclusivi del rischio (Destiny Astrolabe V3 §4):
     cremisi = carne (solo corona ferita) · viola = morte (solo voragini) */
  '--skin-status-wound': '#a11d33',
  '--skin-status-death': '#93a4ad',
  /* Destiny Astrolabe V4 — superficie nemico (distinta dallo sfondo),
     nucleo successo critico, strisce rischio (ferita/morte, α30% nel canvas) */
  '--skin-astro-enemy': '#26314a',
  '--skin-astro-nucleus': '#ffe9b0',
  '--skin-astro-stripe-wound': '#c22a3d',
  '--skin-astro-stripe-death': '#05060a',
  /* Destiny Astrolabe V5 — basalto (cornice del reliquiario e corpo dei
     monoliti, distinti per FINITURA non per tinta) e teal profondo delle
     ombre. Il teal esiste perché su questo board le ombre non sono mai nere:
     una proiezione nera è la firma dell'oggetto incollato. */
  '--skin-astro-basalt': '#141a1f',
  '--skin-astro-shadow-teal': '#0a282c',

  /* Inset panels */
  '--skin-inset-bg': '#060f16',
  '--skin-inset-border': 'rgba(223,184,87,0.50)',
  '--skin-inset-radius': '10px',

  /* Footer */
  '--skin-footer-bg': 'rgba(0,0,0,0.25)',
  '--skin-footer-border': '1px solid rgba(216,177,62,0.2)',
  '--skin-footer-padding': '14px 18px',

  /* Buttons — primary CTA (struck-bronze plate, not flat glass) */
  '--skin-btn-bg':
    'linear-gradient(135deg, #f7dd80 0%, #dfb857 40%, #c9a040 70%, #8b6f47 100%)',
  '--skin-btn-border': '1px solid rgba(247,221,128,0.85)',
  '--skin-btn-color': '#1a1208',
  '--skin-btn-font': '"Marcellus", "Trajan Pro", serif',
  '--skin-btn-size': '12px',
  '--skin-btn-tracking': '0.14em',
  '--skin-btn-radius': '7px',
  '--skin-btn-padding': '11px 22px',
  /* multi-stop shadow = bevel (inset light/dark) + cast depth + gold bloom */
  '--skin-btn-shadow':
    'inset 0 1px 0 rgba(255,255,255,0.45), inset 0 -1px 2px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.4), 0 0 18px rgba(223,184,87,0.18)',
  '--skin-btn-text-shadow': '0 1px 0 rgba(255,255,255,0.35)',
  '--skin-btn-hover-bg':
    'linear-gradient(135deg, #fff0b8 0%, #f0cf6a 40%, #d8b13e 70%, #a07f4a 100%)',
  '--skin-btn-hover-shadow':
    'inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -1px 2px rgba(0,0,0,0.35), 0 8px 22px rgba(0,0,0,0.5), 0 0 30px rgba(223,184,87,0.4)',
  '--skin-btn-hover-lift': 'translateY(-2px)',
  '--skin-btn-active-shadow':
    'inset 0 2px 5px rgba(0,0,0,0.45), inset 0 -1px 0 rgba(255,255,255,0.2), 0 2px 6px rgba(0,0,0,0.3)',
  '--skin-btn-active-filter': 'brightness(1.15) saturate(1.2)',
  '--skin-btn-disabled-opacity': '0.4',

  /* Buttons — secondary / ghost (engraved slate) */
  '--skin-btn2-bg':
    'linear-gradient(180deg, rgba(30,45,58,0.6) 0%, rgba(10,18,26,0.7) 100%)',
  '--skin-btn2-border': '1px solid rgba(223,184,87,0.35)',
  '--skin-btn2-color': '#dfb857',
  '--skin-btn2-shadow':
    'inset 0 1px 0 rgba(223,184,87,0.15), inset 0 -1px 3px rgba(0,0,0,0.6)',

  /* Icons */
  '--skin-icon-size': '18px',
  '--skin-icon-color': '#dfb857',
  '--skin-icon-accent': '#00e5ff',
  /* Fallen (Director COL-D = B, 2026-10-22): cold iron, never violet. */
  '--skin-state-fallen': '#93a4ad',
  '--skin-icon-opacity': '0.9',

  /* Close button — gold radial coin, sits in the top-right corner */
  '--skin-close-size': '34px',
  '--skin-close-bg':
    'radial-gradient(circle at 42% 38%, rgba(201,162,39,0.28) 0%, rgba(12,18,40,0.92) 65%)',
  '--skin-close-border': '1.5px solid rgba(201,162,39,0.80)',
  '--skin-close-color': '#f7dd80',
  '--skin-close-hover-color': '#fff4d6',
  '--skin-close-radius': '50%',
  '--skin-close-shadow':
    '0 3px 10px rgba(0,0,0,0.70), 0 1px 3px rgba(0,0,0,0.90), inset 0 1px 0 rgba(201,162,39,0.35), inset 0 -1px 0 rgba(0,0,0,0.50)',
  '--skin-close-offset': '12px',

  /* Badges / pills (inline azure status) */
  '--skin-badge-bg': 'rgba(0,229,255,0.10)',
  '--skin-badge-border': '1px solid rgba(0,229,255,0.35)',
  '--skin-badge-color': '#00e5ff',

  /* Title plaque — the gold "QUEST" label that sits left of a heading;
     also the natural home for an icon or short tag */
  '--skin-plaque-bg': 'rgba(6,29,37,0.5)',
  '--skin-plaque-border': '1.5px solid rgba(223,184,87,0.7)',
  '--skin-plaque-radius': '4px',
  '--skin-plaque-padding': '4px 13px 5px',
  '--skin-plaque-color': '#f7dd80',
  '--skin-plaque-tracking': '0.28em',
  '--skin-plaque-shadow':
    '0 1px 4px rgba(0,0,0,0.50), 0 0 6px rgba(223,184,87,0.10), inset 0 1px 0 rgba(223,184,87,0.15), inset 0 -1px 0 rgba(0,0,0,0.35)',

  /* Decorative divider under a title (line · ✦ · line) */
  '--skin-titlesep-line': 'linear-gradient(90deg, transparent, rgba(223,184,87,0.45), transparent)',
  '--skin-titlesep-diamond-color': 'rgba(223,184,87,0.85)',
  '--skin-titlesep-diamond-glow': '0 0 8px rgba(223,184,87,0.5)',

  /* Primary CTA plaque — teal enamel in a brass frame (the HUD's own materials: no violet, no flanking
     ornaments), beveled + juice. Used by [data-skin="cta"] / SkinButton variant "cta". */
  '--skin-cta-bg':
    'radial-gradient(circle at 50% 0%, rgba(255,240,200,0.18) 0%, transparent 52%) padding-box, linear-gradient(180deg, #2c7683 0%, #1b5360 52%, #113743 100%) padding-box, linear-gradient(180deg, #d8bd78 0%, #c2a355 40%, #a0762f 100%) border-box',
  '--skin-cta-border': '3px solid transparent',
  '--skin-cta-clip':
    'polygon(8px 0, calc(100% - 8px) 0, 100% 8px, 100% calc(100% - 8px), calc(100% - 8px) 100%, 8px 100%, 0 calc(100% - 8px), 0 8px)',
  '--skin-cta-shadow':
    '0 4px 14px rgba(0,0,0,0.6), 0 0 18px rgba(60,170,170,0.28), inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -2px 4px rgba(0,0,0,0.45)',
  '--skin-cta-color': '#f4ead0',
  '--skin-cta-text-shadow': '0 2px 3px rgba(0,0,0,0.9), 0 -1px 0 rgba(255,255,255,0.18)',
  '--skin-cta-hover-filter': 'brightness(1.12) saturate(1.08)',
  '--skin-cta-hover-glow':
    '0 6px 24px rgba(0,0,0,0.5), 0 0 30px rgba(240,207,106,0.4), inset 0 1px 0 rgba(255,255,255,0.2), inset 0 -2px 4px rgba(0,0,0,0.4)',
  '--skin-cta-ornament-color': 'rgba(240,207,106,0.85)',

  /* Text incision (Champlevé): dark cut on top, bright bevel below */
  '--skin-incision-label': '0 1px 0 rgba(0,0,0,0.85), 0 -1px 0 rgba(212,175,119,0.35)',
  '--skin-incision-title':
    '0 2px 1px rgba(0,0,0,0.7), 0 1px 0 rgba(0,0,0,0.9), 0 -1px 0 rgba(224,194,132,0.45)',
  '--skin-incision-value':
    '0 1px 0 rgba(0,0,0,0.9), 0 -1px 0 rgba(212,175,119,0.4), 0 0 8px rgba(212,175,119,0.25)',

  /* Irregular clip-path geometry (hand-beaten plates / cut slate) */
  '--skin-clip-card':
    'polygon(2% 3.5%, 8% 2%, 24% 1.8%, 42% 2.2%, 62% 1.5%, 78% 2.3%, 95% 3%, 97.5% 4.5%, 99% 12%, 99.2% 28%, 98.8% 44%, 99.1% 60%, 98.9% 76%, 99% 88%, 97.2% 95.5%, 90% 98%, 72% 98.2%, 54% 98.5%, 36% 97.8%, 18% 98.1%, 5% 97.5%, 2.5% 96.2%, 1% 84%, 0.8% 68%, 1.2% 52%, 0.9% 36%, 1.1% 20%, 1% 8%)',
  '--skin-clip-panel':
    'polygon(3% 4%, 12% 1.2%, 35% 2.5%, 58% 1%, 82% 2.2%, 96% 3.5%, 98% 5%, 99.5% 15%, 99% 35%, 99.8% 55%, 98.5% 75%, 99.2% 90%, 96.5% 96%, 88% 98.8%, 65% 98%, 42% 98.7%, 20% 97.5%, 4% 98.2%, 1.5% 94.5%, 0.5% 80%, 1.5% 60%, 0.2% 40%, 1.8% 20%, 0.5% 5%)',

  /* Parallax sheen (mouse-tracked; falls back to a static hotspot) */
  '--skin-parallax-sheen':
    'radial-gradient(ellipse 60% 50% at var(--skin-mouse-x, 30%) var(--skin-mouse-y, 20%), rgba(255,255,255,0.10) 0%, transparent 55%)',

  /* Stat bars — HP, Stamina, Fatigue */
  '--skin-statbar-hp-start': '#0a8a4a',
  '--skin-statbar-hp-end': '#6ee7b7',
  '--skin-statbar-hp-glow': 'rgba(110,231,183,0.45)',
  '--skin-statbar-stamina-start': '#d4af37',
  '--skin-statbar-stamina-end': '#f59e0b',
  '--skin-statbar-stamina-glow': 'rgba(245,158,11,0.45)',
  '--skin-statbar-fatigue-start': '#9e5a4a',
  '--skin-statbar-fatigue-end': '#d98a4a',
  '--skin-statbar-fatigue-glow': 'rgba(217,138,74,0.6)',
  '--skin-statbar-track': 'linear-gradient(180deg, #0c0b0a, #050505)',
  '--skin-statbar-track-border': 'rgba(216,177,62,0.08)',
  /* engraved graduation overlaid on the fill — reads as a bronze ruler */
  '--skin-statbar-engrave':
    'repeating-linear-gradient(115deg, transparent 0, transparent 5px, rgba(0,0,0,0.16) 5px, rgba(0,0,0,0.16) 7px)',
  '--skin-statbar-bevel':
    'inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -1px 2px rgba(0,0,0,0.45)',
  '--skin-statbar-sheen':
    'linear-gradient(180deg, rgba(255,255,255,0.28), transparent 50%)',

  /* ── Expedition drawer CONFIRM plaque (R-339/PLAN-119 T1: CTA enabled/muted)
   *  The emerald plaque itself is baked into the cassetto column art — these
   *  tokens own everything the live layer paints on top: enabled text tone +
   *  its shadow, the hover sheen/ring and press face, the focus ring, and the
   *  muted-state opacity. The names are declared in
   *  `cassettoLayoutConfig.cta.vars` (traceable config → token link); a skin
   *  may retune the values via preset overrides without touching the
   *  component. */
  '--skin-cassetto-cta-text': '#f6e9b0', /* gold-cream like the mockup's «LAUNCH EXPEDITION» (243,229,170); was cool mint #eafff5 (Director 2026-11-21: button looked dull) */
  '--skin-cassetto-cta-text-shadow': '0 1px 4px rgba(0,0,0,.9)',
  '--skin-cassetto-cta-muted-opacity': '0.82', /* R-357: the muted label stayed unreadable at 0.55 */
  '--skin-cassetto-cta-sheen':
    'radial-gradient(ellipse at 50% 40%, rgba(170,255,214,0.55), rgba(90,225,150,0.22) 55%, transparent 78%)',
  '--skin-cassetto-cta-sheen-ring':
    'inset 0 0 0 1.5px rgba(214,255,234,0.6), inset 0 -8px 18px rgba(0,42,20,0.4), 0 0 30px rgba(96,232,164,0.45)',
  '--skin-cassetto-cta-press-sheen':
    'radial-gradient(ellipse at 50% 58%, rgba(0,34,17,0.5), rgba(0,22,10,0.2) 60%, transparent 80%)',
  '--skin-cassetto-cta-press-ring':
    'inset 0 0 0 1.5px rgba(126,222,172,0.4), inset 0 9px 20px rgba(0,26,13,0.7)',
  '--skin-cassetto-cta-press-transform': 'translateY(1px) scale(0.965)',
  '--skin-cassetto-cta-hover-text-glow':
    '0 0 12px rgba(152,255,202,0.6), 0 1px 4px rgba(0,0,0,0.9)',
  '--skin-cassetto-cta-focus-ring': 'rgba(196,255,224,0.75)',
  /* R-357: the CTA is the painted plaque (cassetto3/cta-plaque); hover/press/disabled are filters on it. */
  '--skin-cassetto-cta-enamel-hover-filter': 'brightness(1.16) saturate(1.12) drop-shadow(0 0 10px rgba(60,230,160,.55))',
  '--skin-cassetto-cta-enamel-press-filter': 'brightness(.88) saturate(1.05)',
  '--skin-cassetto-cta-enamel-disabled': 'saturate(.43) brightness(.80)', /* OB-7 iss-c/α (Director 2026-11-21 «troppo vivo → prova −40% sat»): .72×.6≈.43, hues kept (grayscale turned the gold brown-grey, R-357 «colori strani») */

  /* Drag handle & draggable states */
  '--skin-drag-handle-color': 'rgba(223,184,87,0.50)',
  '--skin-drag-handle-hover': '#dfb857',
  '--skin-drag-active-opacity': '0.7',
  '--skin-drag-valid-glow': 'rgba(0,229,255,0.4)',
  '--skin-drag-invalid-glow': 'rgba(217,138,74,0.5)',
  '--skin-drag-lift-scale': '1.1',
  '--skin-drag-lift-shadow': '0 12px 28px rgba(0,0,0,0.55)',
  /* snap: hard metallic overshoot, short rigid settle (juice) */
  '--skin-snap-ease': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  '--skin-snap-duration': '0.42s',
  '--skin-snap-flash': 'brightness(1.28) saturate(1.12)',
  '--skin-snap-flash-duration': '70ms',

  /* Medallion (worker portrait token slotted into the rack) */
  '--skin-medallion-size': '80px',
  '--skin-medallion-ring':
    'radial-gradient(circle at 35% 30%, rgba(255,255,255,0.45) 0%, rgba(223,184,87,0.25) 30%, rgba(139,111,71,0.85) 100%)',
  '--skin-medallion-ring-border': 'rgba(212,175,119,0.9)',
  '--skin-medallion-ring-shadow':
    'inset 0 2px 4px rgba(255,255,255,0.3), inset 0 -2px 4px rgba(0,0,0,0.6), 0 0 12px rgba(223,184,87,0.3)',
  '--skin-medallion-inner-inset': '4px',
  '--skin-medallion-highlight':
    'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.22) 0%, transparent 48%)',

  /* Modal overlay & container */
  '--skin-modal-overlay-bg': 'rgba(6,15,22,0.85)',
  '--skin-modal-container-bg': '#060f16',
  '--skin-modal-container-border': 'rgba(223,184,87,0.35)',
  '--skin-modal-z-index': '1000',

  /* Window / artifact glass encasing */
  '--skin-window-size': '320px',
  '--skin-window-frame-width': '10px',
  '--skin-window-frame-base': 'var(--skin-surface-base)',
  '--skin-window-frame-highlight': 'var(--skin-surface-border)',
  '--skin-window-frame-shine': 'var(--skin-title-color)',
  '--skin-window-shadow': 'rgba(0,0,0,0.65)',
  '--skin-window-drop-shadow': '0 18px 40px rgba(0,0,0,0.6)',
  '--skin-window-glass-shine': 'rgba(255,255,255,0.22)',
  '--skin-window-glass-faint': 'rgba(255,255,255,0.08)',
  '--skin-window-particle': 'var(--skin-title-color)',
  '--skin-window-particle-glow': 'var(--skin-glow-primary)',
  '--skin-window-ambient-glow': 'var(--skin-glow-primary)',
  '--skin-window-ambient-accent': 'var(--skin-glow-accent)',

  /* Tab window */
  '--skin-tab-active-bg': 'var(--skin-surface-bg)',
  '--skin-tab-inactive-bg': 'rgba(0,0,0,0.25)',
  '--skin-tab-active-color': 'var(--skin-title-color)',
  '--skin-tab-inactive-color': 'var(--skin-text-secondary)',
  '--skin-tab-border': 'var(--skin-surface-border)',
  '--skin-tab-active-border': 'var(--skin-title-color)',

  /* ── Bridge → legacy WanderlustLayout `--wl-*` variables ─────────────── */
  '--wl-font-display': '"Marcellus", "Cinzel", "Trajan Pro", serif',
  '--wl-font-serif': '"Cardo", "EB Garamond", Georgia, serif',
  '--wl-font-sans': 'system-ui, sans-serif',
  '--wl-title-size': '30px',
  '--wl-body-size': '15.5px',
  '--wl-text-title': '#e4d5b7',
  '--wl-text-body': 'rgba(237,224,196,0.92)',
  '--wl-label-primary': '#c9a84e',
  '--wl-label-tertiary': '#9a8246',
  '--wl-text-accent': '#f0cf6a',
  '--wl-separator': 'rgba(216,177,62,0.2)',
  '--wl-status-met': '#7bc96f',
  '--wl-status-unmet': '#d98a4a',

  /* ── HUD plaque material ("Lacquer Atlas") ─────────────────────────────
   * Sea-teal lacquer in shadow, edged by worn NMM bronze, with an opaque seat
   * line that draws the border wherever the bronze blends into the map. Read
   * only by `HudPlaque`; the construction lives there, the values live here. */
  '--skin-hud-lacquer-lift': '#0f2a35',
  '--skin-hud-lacquer-base': '#09202a',
  '--skin-hud-lacquer-deep': '#060f16',
  '--skin-hud-lacquer-alpha': '0.9',
  /* Emerald enamel — the canonical green interior of the painted panel frames (Roster/Stash, Director 2026-11-20). */
  '--skin-hud-enamel-lift': '#00462f',
  '--skin-hud-enamel-base': '#063427',
  '--skin-hud-enamel-deep': '#091d15',
  '--skin-hud-seat': '#0b0a08',
  /* ── POI "Sigillo" (map markers, PLAN-058 T4.1/T4.2) ───────────────────
   * Double border + halo tones + sizes. Read by `PoiMatericV3_5` (prop `sigillo`).
   * Vermilion is urgency only: the expiring deadline and the decision badge. */
  '--skin-poi-border-outer': '#0b0a08',
  '--skin-poi-border-outer-width': '2px',
  '--skin-poi-border-inner': '#d8bd78',
  '--skin-poi-border-inner-width': '1.5px',
  /* Field stone under the glyph (PLAN-043 WS-5): the seal's dark enamel —
   * a teal pair, one step off the HUD lacquer range. */
  '--skin-poi-stone-light': '#173436',
  '--skin-poi-stone-deep': '#0a1b1c',
  '--skin-poi-halo-deadline': '#ead9b0',
  '--skin-poi-halo-work': '#9fb3c4',
  /* Cream-white glint: the sparkle on the rim letters and the light running along the journey route. */
  '--skin-poi-glint': '#fff6dc',
  '--skin-poi-urgent': '#e8553a',
  '--skin-poi-veiled-opacity': '0.45',
  '--skin-poi-pulse-period': '2s',
  '--skin-poi-size-s': '44px',
  '--skin-poi-size-m': '55px',
  '--skin-poi-size-l': '69px',
  '--skin-hud-step': 'rgba(3,3,3,0.8)',
  '--skin-hud-highlight': '#fff0cd',
  '--skin-hud-highlight-alpha': '0.12',
  '--skin-hud-grain-alpha': '0.06',
  '--skin-hud-shadow-filter':
    'drop-shadow(0 3px 5px rgba(3,26,30,0.55)) drop-shadow(0 10px 24px rgba(3,26,30,0.30))',
  '--skin-hud-brass-crest': '#d8bd78',
  '--skin-hud-brass-hi': '#cfaf63',
  '--skin-hud-brass-mid': '#c2a355',
  '--skin-hud-brass-low': '#a0762f',
  '--skin-hud-brass-base': '#5f3f16',
  '--skin-hud-brass-foot': '#71501f',
  '--skin-hud-parchment': '#e8d6ae',
  '--skin-hud-parchment-ink': '#3a2a18',

  /* ── HUD layout and type, measured on the Roster V2 (PLAN-058 T0.1) ───────
   * The Roster is the reference every HUD plaque must look like: these are its
   * spacing, rows, controls and type scale, read by the Roster itself and by the
   * `data-hud-controls` role. Same values in every skin, so no preset overrides. */
  '--skin-hud-plaque-clearance': '12px',
  /* R-363 (Director: «meno spazio tra il testo e pulsanti e la frame su»):
   *  the header's clearance BELOW the painted frame band's inner rim — the
   *  rim itself comes from the active slice-kit manifest
   *  (`frameTopRimPx`), this token is the visual gap under it (~8px). */
  '--skin-hud-frame-top': '8px',
  '--skin-hud-panel-padding': '10px',
  '--skin-hud-stack-gap': '8px',
  '--skin-hud-control-gap': '4px',
  /* skin-css-variables.INV-2 (R-270): 32px = interactive minimum — 26px left
   * every data-hud-controls pill under the hit-area floor (Sentinel S0–S3). */
  '--skin-hud-control-height': '32px',
  '--skin-hud-control-icon-size': '14px',
  '--skin-hud-inline-gap': '6px',
  '--skin-hud-row-gap': '4px',
  '--skin-hud-row-padding': '4px 8px',
  '--skin-hud-row-column-gap': '8px',
  '--skin-hud-row-radius': '8px',
  '--skin-hud-row-filet': 'rgba(223,184,87,0.16)',
  '--skin-hud-row-filet-hover': 'rgba(223,184,87,0.42)',
  '--skin-hud-bar-gap': '3px',
  /* R-405: roster-only compact row scale — the generic HUD row tokens above
   * stay unchanged because events, hero sheet and resource readouts consume them. */
  '--skin-roster-compact-row-gap': '4px',
  '--skin-roster-compact-row-padding': '4px 10px 4px 8px',
  '--skin-roster-compact-bar-gap': '2px',
  '--skin-roster-compact-row-min-height': '40px',
  '--skin-roster-compact-row-portrait-size': '38px', /* R-420: 32→38, faces carry the colour */
  '--skin-roster-compact-row-name-line-height': '1.15',
  '--skin-roster-compact-row-stat-line-height': '1',
  /* R-419 (Director 2026-12-02 «1 — dentro i pannelli»): legibility inside the
   * same row box — HP/MP numbers leave the 9px system-ui fallback for the game
   * serif, names and the LV digit step up. Roster-only: the shared
   * `--skin-hud-name-size` stays 13px for events, hero sheet and registry. */
  '--skin-roster-compact-name-size': '15px',
  '--skin-roster-compact-stat-value-size': '12px',
  '--skin-roster-compact-stat-value-font': 'var(--skin-font-serif)',
  '--skin-roster-compact-level-size': '11px',
  /* R-423 (Director 2026-12-03): name on top, meta line underneath (level seat + state icons). */
  '--skin-roster-compact-meta-height': '14px',
  '--skin-roster-compact-meta-row-gap': '1px',
  '--skin-roster-compact-meta-icon-gap': '6px',
  '--skin-roster-compact-level-seat': '22px',
  /* R-423: stamina leaves the frame brass — pale silver, distinct from HP green and the gold frame. */
  '--skin-roster-stamina-start': '#7d8a86',
  '--skin-roster-stamina-end': '#e6e4d4',
  '--skin-roster-stamina-glow': 'rgba(230,228,212,0.30)',
  '--skin-roster-stamina-icon': '#dcdccc',
  /* Materic stat-bar recipe (same two layers as the shipped golden-sand fill) in the R-423 silver. */
  '--skin-roster-stamina-fill': 'radial-gradient(circle, rgba(255,255,255,0.18) 1px, transparent 1px), linear-gradient(90deg, #5f6b67, #a9b2aa, #ecebdd)',
  /* R-420 (Director 2026-12-02 «2 — Con colore»): Roster and Stash wells wear the
   * quest wells' marble (R-353 rev7 `ground.webp`), zoomed onto its veins and lifted
   * so they read at panel scale, under an emerald top light and a deep bottom
   * vignette. The stone sits on its own layer so the filter never touches content. */
  '--skin-hud-marble-base': '#04222b',
  '--skin-hud-marble-stone': 'url(/assets/ui/hud-real/slicekit/cassetto/ground.webp) 30% 12% / 230% auto no-repeat',
  '--skin-hud-marble-stone-filter': 'brightness(1.55) contrast(1.35) saturate(1.15)',
  '--skin-hud-marble-light': 'radial-gradient(ellipse 110% 70% at 50% -5%, rgba(120,230,170,.30) 0%, transparent 60%), radial-gradient(ellipse 150% 120% at 50% 120%, rgba(0,0,0,.62) 0%, transparent 60%)',
  '--skin-hud-marble-shadow': 'inset 0 1px 0 rgba(255,222,140,.30), inset 0 0 0 1px rgba(46,150,108,.5), inset 0 0 18px rgba(34,140,96,.42), inset 0 -12px 26px rgba(0,0,0,.58)',
  '--skin-hud-marble-radius': '9px',
  /* R-424 (Director 2026-12-03): the Roster basin is the Cassetto's black — near-black with a faint teal
   *  breath, a deep inner shadow and NO green ring/glow; wide corners keep the painted frame's ornament
   *  tails on top of the well. */
  '--skin-roster-well-bg': 'radial-gradient(ellipse 90% 80% at 50% 40%, #061310, #030806 70%, #020605)',
  '--skin-roster-well-shadow': 'inset 0 0 18px rgba(0,0,0,.65), inset 0 -10px 22px rgba(0,0,0,.5)',
  '--skin-roster-well-radius': '11px', /* = BASIN_CORNER_R 40 asset px of the painted basin (build-roster-frame-emblem.py) at the 320px shell */
  /* R-420: empty stash alcoves sink (no gold) so the eye lands on what you own. */
  '--skin-stash-empty-filter': 'brightness(.42) saturate(.35)',
  '--skin-stash-empty-opacity': '.8',
  /* R-420: inner rim glow strength of the item-tinted stash cell. */
  '--skin-stash-item-tint-mix': '65%',
  /* R-420: stat bars that read how full they are (WanderlustStatBar `toneByFill`). */
  '--skin-statbar-warn-start': '#8a5a10',
  '--skin-statbar-warn-end': '#ffc861',
  '--skin-statbar-warn-glow': 'rgba(240,170,60,0.5)',
  '--skin-statbar-warn-text': '#ffd38a',
  '--skin-statbar-danger-start': '#7c1a10',
  '--skin-statbar-danger-end': '#ff8a70',
  '--skin-statbar-danger-glow': 'rgba(220,60,40,0.6)',
  '--skin-statbar-danger-text': '#ff9a82',
  /* R-407 (Director 2026-12-01 «meno spazio vuoto, denso»): roster-only chrome
   * packing — tighter panel padding/frame clearance/stack rhythm than the
   * shared HUD tokens so the freed space goes to list rows. */
  '--skin-roster-compact-panel-padding': '4px 8px',
  '--skin-roster-compact-frame-top': '1px',
  '--skin-roster-compact-stack-gap': '5px',
  /* R-408 (Director 2026-12-01): test-hub spacing — rows nearly flush with the
   * painted frame, not a 12px clearance moat around the content. */
  '--skin-roster-compact-plaque-clearance': '4px',
  /* R-409 (Director 2026-12-01): header controls shrink toward the title's
   * own scale («grandi quanto la scritta roster») instead of the HUD-default
   * 30px socket — the header row collapses to text height. */
  '--skin-roster-compact-control-size': '18px',
  /* R-411 (Director 2026-12-01 «colori dentro roster piu' simili allo stash»):
   *  row surface sinks toward the Stash well tone — enamel-deep near-solid
   *  instead of the 55% wash that let the lighter plaque lift it to teal.
   *  Measured in /game: Stash wells (9,26,18), rows before (6,56,42). */
  /* R-417 (Director 2026-12-02 «le pgCard sono ancora piatte, stesso colore
   *  unico»): the row bed is no longer one flat enamel wash — it is a lit
   *  lacquer plaque with a full tonal range, lift-green under the top light
   *  sinking to enamel-deep at the bottom edge, in the mockup's painted-row
   *  family. Hover warms the whole range toward champagne instead of swapping
   *  to a different flat. */
  /* R-420: raised lacquer plaques, semi-transparent so the marble well reads through. */
  '--skin-roster-compact-row-bg': 'linear-gradient(180deg, rgba(8,40,31,.34) 0%, rgba(3,22,18,.50) 55%, rgba(2,12,10,.74) 100%), url(/assets/ui/hud-real/panel-oil-emerald.webp) 34% 42% / 640px auto no-repeat',
  '--skin-roster-compact-row-bg-hover': 'linear-gradient(180deg, rgba(14,58,45,.26) 0%, rgba(4,28,22,.44) 55%, rgba(2,14,12,.70) 100%), url(/assets/ui/hud-real/panel-oil-emerald.webp) 34% 42% / 640px auto no-repeat',
  /* R-416 (Director 2026-12-02 «le componenti interne di ogni pg danno un
   *  aspetto piatto»): rows become lacquer plates with volume — 40px pitch,
   *  4px gaps, top-lit sheen, carved bed shadow; every portrait sits in a gold
   *  bezel; state is an enamel pip beside the medallion; bars 6px. */
  '--skin-roster-compact-row-sheen': 'linear-gradient(180deg, rgba(255,236,190,0.07) 0%, rgba(255,236,190,0.015) 42%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.22) 100%)',
  '--skin-roster-compact-row-shadow': 'inset 0 1px 0 rgba(255,222,140,.30), inset 0 -2px 3px rgba(0,0,0,.55), 0 3px 6px rgba(0,0,0,.65)',
  '--skin-roster-compact-row-shadow-hover': 'inset 0 1px 0 rgba(255,222,140,.40), inset 0 -2px 3px rgba(0,0,0,.5), inset 0 0 0 1px rgba(240,207,106,.18), 0 3px 6px rgba(0,0,0,.65), 0 0 8px rgba(223,184,87,.18)',
  '--skin-roster-compact-bar-stack-gap': '5px',
  '--skin-roster-medallion-bezel': '2px',
  '--skin-roster-medallion-ring': 'linear-gradient(160deg, #f3d98a 0%, #b8892f 38%, #6e4f1a 62%, #d9b560 100%)',
  '--skin-roster-medallion-shadow': '0 1px 3px rgba(0,0,0,0.85), 0 0 0 1px rgba(0,0,0,0.55)',
  '--skin-roster-status-pip-size': '14px',
  '--skin-hud-title-size': '12px',
  '--skin-hud-title-weight': '600',
  '--skin-hud-title-tracking': '0.2em',
  '--skin-hud-name-size': '13px',
  '--skin-hud-name-weight': '700',
  '--skin-hud-name-tracking': '0.02em',
  '--skin-hud-caps-size': '12px',
  '--skin-hud-caps-weight': '600',
  '--skin-hud-caps-tracking': '0.06em',
  '--skin-hud-engrave': '0 1px 1px rgba(0,0,0,0.5)',
};

/* ── Per-preset overrides (inherit from base, override selectively) ────── */

const SKIN_CSS_VAR_OVERRIDES: Partial<Record<SkinPresetId, Partial<SkinCssVarMap>>> = {
  base: {},
  // Global default. Overrides only what differs from the obsidian base: teal lacquer surfaces,
  // opaque bronze edges (alpha gold over teal blends to khaki), parchment text, teal HudPlaque lacquer.
  lacquer_atlas: {
    '--skin-surface-base': '#0f2627',
    '--skin-surface-bg': 'radial-gradient(circle at 0% 0%, rgba(127,224,220,0.14) 0%, transparent 55%), #0f2627',
    '--skin-surface-border': 'rgba(194,163,85,0.70)',
    '--skin-glow-accent': 'rgba(127,224,220,0.25)',
    '--skin-glow-primary': 'rgba(216,189,120,0.20)',
    '--skin-title-color': '#e8cf8e',
    '--skin-subtitle-color': '#d8bd78',
    '--skin-body-color': 'rgba(239,228,200,0.92)',
    '--skin-text-primary': '#efe4c8',
    '--skin-text-secondary': 'rgba(239,228,200,0.72)',
    '--skin-text-muted': 'rgba(239,228,200,0.55)',
    '--skin-label-primary': '#d8bd78',
    '--skin-label-tertiary': '#a8c0ba',
    '--skin-separator': 'rgba(194,163,85,0.28)',
    '--skin-inset-bg': '#0b1f20',
    '--skin-inset-border': 'rgba(194,163,85,0.50)',
    '--skin-footer-bg': 'rgba(1,10,12,0.30)',
    '--skin-footer-border': '1px solid rgba(194,163,85,0.25)',
    '--skin-icon-color': '#d8bd78',
    '--skin-icon-accent': '#7fe0dc',
    '--skin-badge-bg': 'rgba(127,224,220,0.12)',
    '--skin-badge-border': '1px solid rgba(127,224,220,0.40)',
    '--skin-badge-color': '#7fe0dc',
    '--skin-plaque-bg': 'rgba(15,38,39,0.60)',
    '--skin-plaque-border': '1.5px solid rgba(194,163,85,0.80)',
    '--skin-plaque-color': '#e8cf8e',
    '--skin-titlesep-line': 'linear-gradient(90deg, transparent, rgba(194,163,85,0.55), transparent)',
    '--skin-titlesep-diamond-color': 'rgba(216,189,120,0.90)',
    '--skin-statbar-track': 'linear-gradient(180deg, #0a1a1b, #050f10)',
    '--skin-statbar-track-border': 'rgba(194,163,85,0.14)',
    '--wl-label-primary': '#d8bd78',
    '--wl-label-tertiary': '#a8c0ba',
    '--wl-text-title': '#efe4c8',
    '--wl-text-body': 'rgba(239,228,200,0.92)',
    '--wl-text-accent': '#e8cf8e',
    '--wl-separator': 'rgba(194,163,85,0.28)',
    // HudPlaque material: sea-teal lacquer in shadow, opaque seat line.
    '--skin-hud-lacquer-lift': '#24484b',
    '--skin-hud-lacquer-base': '#173436',
    '--skin-hud-lacquer-deep': '#0f2627',
    '--skin-hud-lacquer-alpha': '0.94',
    '--skin-hud-seat': '#0b0a08',
    // Legacy HUD silhouettes (HudPanel/HudRibbon) read this tint for their lacquer.
    '--hud-lacquer-tint': '#1d4a4d',
  },
  // Example of inheritance: another preset only overrides what differs.
  wanderlust: {
    '--skin-surface-base': '#0a0402',
    '--skin-surface-bg':
      'radial-gradient(circle at 0% 0%, rgba(216,144,64,0.18) 0%, transparent 50%), #0a0402',
    '--skin-icon-accent': '#3ad750',
    '--skin-status-wound': '#b03422',
    '--skin-status-death': '#93a4ad',
    '--skin-badge-bg': 'rgba(58,215,80,0.10)',
    '--skin-badge-border': '1px solid rgba(58,215,80,0.35)',
    '--skin-badge-color': '#3ad750',
    '--skin-glow-accent': 'rgba(216,144,64,0.35)',
  },
  minimal_frontier: {
    '--skin-surface-base': '#101418',
    '--skin-surface-bg': '#101418',
    '--skin-surface-border': 'rgba(198,193,183,0.35)',
    '--skin-title-gradient': 'linear-gradient(180deg, #ffffff 0%, #f7f2e9 60%, #c6c1b7 100%)',
    '--skin-subtitle-color': '#4a6d82',
    '--skin-icon-accent': '#4a6d82',
    '--skin-status-wound': '#8f2f3c',
    '--skin-status-death': '#93a4ad',
    '--skin-badge-bg': 'rgba(74,109,130,0.12)',
    '--skin-badge-border': '1px solid rgba(74,109,130,0.40)',
    '--skin-badge-color': '#8fb4c9',
  },
};

export function getSkinCssVariables(presetId: SkinPresetId = DEFAULT_SKIN_PRESET_ID): SkinCssVarMap {
  return { ...BASE_SKIN_CSS_VARS, ...(SKIN_CSS_VAR_OVERRIDES[presetId] ?? {}) };
}

/**
 * Writes the skin's CSS variables onto an element (default: <html>), making
 * every `var(--skin-*)` and `var(--wl-*)` consumer follow the active skin.
 * Can also be scoped to a subtree by passing that subtree's root element.
 */
export function applySkinCssVariables(
  presetId: SkinPresetId = DEFAULT_SKIN_PRESET_ID,
  target: HTMLElement = document.documentElement,
): void {
  const vars = getSkinCssVariables(presetId);
  for (const [name, value] of Object.entries(vars)) {
    target.style.setProperty(name, value);
  }
}

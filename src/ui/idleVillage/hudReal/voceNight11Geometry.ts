/**
 * Night 11 narrator bust geometry (R-392 / PLAN-137 passo 3).
 * Values come from `.mw/specs/hud-real/voce-night11/extraction-recipe-v1.json`:
 * transparent 704×806 runtime asset, represented here in design px (2x asset).
 * Scaled to the pre-Night-11 bust footprint (Director 2026-11-28: "e enorme, usa le
 * proporzioni della versione precedente") — height-matched to the old 230.5 design px.
 */
export const VOCE_NIGHT11_BUST = {
  asset: '/assets/ui/hud-real/voce-night11/bust-night11-v4.webp',
  w: 201,
  h: 230.5,
  asset2x: [704, 806],
} as const;

/**
 * R-420 (Director 2026-12-02 «2 — Con colore»): the marble well under the
 * Roster and Stash basins — the same stone the quest wells wear (R-353 rev7
 * `ground.webp`), zoomed onto its veins and lifted so they read at panel
 * scale, with an emerald top light and a deep bottom vignette.
 *
 * Mount it as the first sibling after the painted frame `<img>`: later
 * positioned siblings (title, rows, shelf) paint above it in tree order.
 * The stone lives on its own layer so its filter never touches content.
 */
import React from 'react';

/** A well rectangle in the painted asset's own pixels. */
export interface HudMarbleWellZone {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface HudMarbleWellProps {
  zone: HudMarbleWellZone;
  /** Painted asset size the zone is measured on. */
  assetW: number;
  assetH: number;
  /** R-424: `black` = the Cassetto's near-black well (Roster) — no stone, no green ring/glow. Default `marble`. */
  variant?: 'marble' | 'black';
}

export const HudMarbleWell: React.FC<HudMarbleWellProps> = ({ zone, assetW, assetH, variant = 'marble' }) => {
  if (variant === 'black') {
    /* R-424 (Director 2026-12-03): the Roster basin is the Cassetto's black. The corner
     *  radius is wide so the well never paints over the painted frame's ornament tails
     *  that curl into the basin corners — the frame stays on top. */
    return (
      <div
        aria-hidden
        data-hud-marble-well=""
        data-well-variant="black"
        style={{
          position: 'absolute',
          left: `${(zone.left / assetW) * 100}%`,
          top: `${(zone.top / assetH) * 100}%`,
          width: `${((zone.right - zone.left) / assetW) * 100}%`,
          height: `${((zone.bottom - zone.top) / assetH) * 100}%`,
          borderRadius: 'var(--skin-roster-well-radius)',
          overflow: 'hidden',
          pointerEvents: 'none',
          background: 'var(--skin-roster-well-bg)',
          boxShadow: 'var(--skin-roster-well-shadow)',
        }}
      />
    );
  }
  return (
  <div
    aria-hidden
    data-hud-marble-well=""
    data-well-variant="marble"
    style={{
      position: 'absolute',
      left: `${(zone.left / assetW) * 100}%`,
      top: `${(zone.top / assetH) * 100}%`,
      width: `${((zone.right - zone.left) / assetW) * 100}%`,
      height: `${((zone.bottom - zone.top) / assetH) * 100}%`,
      borderRadius: 'var(--skin-hud-marble-radius)',
      overflow: 'hidden',
      pointerEvents: 'none',
      background: 'var(--skin-hud-marble-base)',
    }}
  >
    <div
      data-hud-marble-stone=""
      style={{ position: 'absolute', inset: 0, background: 'var(--skin-hud-marble-stone)', filter: 'var(--skin-hud-marble-stone-filter)' }}
    />
    <div
      data-hud-marble-light=""
      style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: 'var(--skin-hud-marble-light)', boxShadow: 'var(--skin-hud-marble-shadow)' }}
    />
  </div>
  );
};

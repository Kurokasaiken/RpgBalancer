/**
 * HudRealResources — resource bar of PLAN-110 C2, built from the generated bar
 * (scripts/hud-real/build-fullbar-assets.py): one graded image with N empty dark-glass
 * slots; each slot hosts a live resource chip. Mockup structure: cap with gem and pendant,
 * three slots, closing filigree corner.
 *
 * Same data contract as the production `ResourceReadout`: `ResourceReadoutItem[]` built
 * by `buildResourceReadoutItems(selectResourceOutlook(...))`. A view only; mechanics untouched.
 * Item i goes in slot i (extra items are not drawn: the bar is generated for the real count).
 * Danger (PLAN-137, Night-11 mockup + Director 2026-11-28): quiet vermilion keyline on the
 * cell and a hairline vermilion underline running under most of the pill — socket
 * included; the value itself stays ivory like the mockup. No warning triangle (Director
 * 2026-11-28: «toglilo»). The incised hourglass survives only on the full chip's label
 * row. Trend/detail text goes to the tooltip, never crammed into the slot.
 */
import type { ReactNode } from 'react';
import type { ResourceReadoutItem } from '@/ui/idleVillage/components/gameFrame/ResourceReadout';
import { ZanaraTooltip } from '@/ui/idleVillage/zanara/ZanaraTooltip';
import { RESOURCES_BAR as BAR } from './resourcesBarGeometry';
import { hudPx } from './hudType';

const ASSET = '/assets/ui/hud-real/resources/bar.webp';

const C = {
  value: '#f7efd8',
  label: '#b9d2c4',
  shadow: '0 1px 2px rgba(3, 26, 30, 0.9)',
  emboss: '0 1px 0 rgba(255, 240, 200, 0.16), 0 1px 2px rgba(3, 26, 30, 0.9)',
  focus: '#e8c766',
  /* Decisive vermilion of the Night-11 mockup alarm marks (sampled ~rgb(184,40,26));
   *  the shared HUD tone is the quieter salmon #e07a5f — alarm marks want the harder red. */
  dangerMark: '#b8281a',
} as const;
/* R-419 (Director 2026-12-02 «1 — dentro i pannelli»): the glyph filled only
 *  61% of the socket (≈15px on screen at 1440). Socket grows into the 46-unit
 *  slot height and the glyph to 80% of it (≈23px on screen); the bar art and
 *  slot geometry are unchanged. */
const G = { pad: 5, socket: 40, glyph: 32, gap: 7, valueSize: 19, labelSize: 12 } as const;
/** R-339/T6: the slim bar's first slot is 65 design px — the compact chip keeps the
 *  same socket→value grammar at a size that seats inside every slim slot. The
 *  slim chip does not paint the label line (10 px was under the readable floor):
 *  the name stays in the tooltip and the chip's aria-label so the value can be
 *  bigger (HUD critique run 20261124-hud-critique-multi-ai, Director «procedi»). */
/* R-419: /game mounts THIS chip (GameTopChrome slim bar, slots 79×41 design px).
 *  Glyph 17/26 (≈15px on screen) → 26/32 (≈23px): socket inside the 41-unit slot
 *  height, 4+32+5+value ≤ 79 so «8/20» still fits the narrowest slot. */
const G_COMPACT = { pad: 4, socket: 32, glyph: 26, gap: 5, valueSize: 17, labelSize: 12 } as const;

const SCOPED_CSS = `
[data-hudreal-resources] [data-hr-res]:focus { outline: none; }
[data-hudreal-resources] [data-hr-res]:focus-visible { outline: 2px solid ${C.focus}; outline-offset: -3px; border-radius: 999px; }
`;

/** Incised hourglass: the "time is running out" emblem (rubric §1.6b) — rendered
 *  inline after the label (or after the value on the slim chip), never as value
 *  punctuation. `w`/`h` scale the drawn path. */
function Hourglass({ color, w = 9, h = 12 }: { color: string; w?: number; h?: number }) {
  return (
    <svg width={w} height={h} viewBox="0 0 9 12" aria-hidden="true" style={{ display: 'block', flex: 'none', alignSelf: 'center' }}>
      <path d="M1 0.75h7M1 11.25h7M1.6 0.75c0 3 2.9 3.6 2.9 5.25S1.6 8.25 1.6 11.25M7.4 0.75c0 3-2.9 3.6-2.9 5.25s2.9 2.25 2.9 5.25"
        fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

/** Painted round socket — the icon's seat. Director 2026-11-28: the resource
 *  alcoves are the old Events panel's filter slot itself (`events-filter-round`,
 *  the deterministic crop of a painted filter slot from `events/panel-bodytop.webp`,
 *  provenance in `.mw/specs/hud-real/refs/plan137-events-filter-round-provenance.json`)
 *  — full circle at natural size: the rim runs to 98% of the raster, no scaling
 *  crop (a >100% background zoom bites the ring and reads as a square). */
const SOCKET_ASSET = '/assets/ui/hud-real/controls/events-filter-round.webp';
function IconSocket({ children, socket = G.socket, glyph = G.glyph }: { children: ReactNode; socket?: number; glyph?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{
        width: socket,
        height: socket,
        flex: 'none',
        display: 'grid',
        placeItems: 'center',
        borderRadius: '50%',
        backgroundImage: `url(${SOCKET_ASSET})`,
        backgroundPosition: 'center',
        backgroundSize: '100% 100%',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div style={{ width: glyph, height: glyph, filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.8))' }}>{children}</div>
    </div>
  );
}

/** Compact display for very large integers (99999 stays, 123456 -> 123K) so a chip never overflows its slot. */
function compactValue(v: string | number): string {
  const n = typeof v === 'number' ? v : Number(String(v).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(n) || Math.abs(n) < 100000) return String(v);
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export interface HudRealResourcesProps {
  items: ResourceReadoutItem[];
  /** Bar geometry — full (`resourcesBarGeometry.RESOURCES_BAR`) or slim
   *  (`resourcesSlimGeometry.RESOURCES_SLIM_BAR`, R-339/T6); same generated shape. */
  bar?: typeof BAR;
  /** Bar art URL — `resources/bar.webp` or the generated `resources/bar-slim.webp`. */
  asset?: string;
  /** Compact chip sizes for the slim bar's narrower slots. */
  compact?: boolean;
  /** Centre icon+text inside each slot glass instead of left-aligned
   *  (R-352 top chrome: the specular bar reads centred end-to-end). */
  centerContent?: boolean;
}

/** Resource bar: one generated image, one chip per slot. */
export function HudRealResources({ items, bar: BAR_LOCAL = BAR, asset: ASSET_LOCAL = ASSET, compact = false, centerContent = false }: HudRealResourcesProps) {
  const S = compact ? G_COMPACT : G;
  return (
    <section data-hudreal-resources="" style={{ position: 'relative', userSelect: 'none', width: BAR_LOCAL.w, height: BAR_LOCAL.h }}>
      <style>{SCOPED_CSS}</style>
      <img src={ASSET_LOCAL} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />
      {BAR_LOCAL.slots.map((slot, i) => {
        const item = items[i];
        if (!item) return null;
        const danger = item.tone === 'danger';
        const description = item.description ?? `${item.label}: ${item.value}`;
        const hint = [description !== item.label ? description : null, item.detail ? `${item.detail}` : null].filter(Boolean).join(' — ');
        return (
          <ZanaraTooltip key={item.id} label={item.label} hint={hint || undefined}>
            <div role="group" aria-label={description} tabIndex={0} data-hr-res={item.id} data-tone={item.tone}
              style={{
                position: 'absolute', left: slot.x, top: slot.y, width: slot.w, height: slot.h, boxSizing: 'border-box',
                padding: `0 ${S.pad}px`, display: 'flex', alignItems: 'center', justifyContent: centerContent ? 'center' : undefined, gap: S.gap, cursor: 'default',
                /* R-376: the regenerated glass is a stadium — the chip (and the
                 *  danger enamel rim on it) is a pill, not a squarish rect. */
                borderRadius: slot.h / 2,
                /* PLAN-137: danger is a state signal, not a second gold frame.
                 *  The whole cell keeps only a quiet vermilion keyline; the readable
                 *  alarm is the underline below, limited to this cell. */
                ...(danger
                  ? { boxShadow: `inset 0 0 0 1px ${C.dangerMark}59` }
                  : {}),
              }}>
              <IconSocket socket={S.socket} glyph={S.glyph}>{item.icon}</IconSocket>
              <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
                <span data-hr-value="" style={{
                  fontFamily: '"Cardo", serif', fontSize: hudPx(S.valueSize), fontWeight: danger ? 700 : 600, lineHeight: hudPx(18),
                  fontVariantNumeric: 'tabular-nums', color: C.value, textShadow: C.emboss,
                  whiteSpace: 'nowrap', display: 'flex', alignItems: 'baseline', gap: 3,
                }}>
                  {compactValue(item.value)}
                  {item.max !== undefined && String(item.value).length <= 3 && (
                    <span style={{ fontSize: hudPx(S.labelSize), fontWeight: 500, color: C.value, opacity: 0.85 }}>/{item.max}</span>
                  )}
                </span>
                {!compact && (
                  <span style={{
                    fontFamily: '"Cardo", serif', fontStyle: 'italic', fontSize: hudPx(S.labelSize), lineHeight: hudPx(13), color: C.label, textShadow: C.shadow,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: 0.6,
                    display: 'flex', alignItems: 'center', gap: 5,
                  }}>
                    {item.label}
                    {danger && <Hourglass color={C.dangerMark} />}
                  </span>
                )}
              </div>
              {danger && (
                /* Director 2026-11-28: a vermilion hairline runs under most of the
                 *  pill, icon socket included, ends softly faded. */
                <span data-danger-underline="" aria-hidden="true" style={{
                  position: 'absolute', left: compact ? 10 : 14, right: compact ? 10 : 14, bottom: compact ? 4 : 5,
                  height: 1, borderRadius: 1,
                  background: `linear-gradient(90deg, transparent, ${C.dangerMark} 10%, ${C.dangerMark} 90%, transparent)`,
                  boxShadow: `0 0 2px ${C.dangerMark}59`,
                }} />
              )}
            </div>
          </ZanaraTooltip>
        );
      })}
    </section>
  );
}

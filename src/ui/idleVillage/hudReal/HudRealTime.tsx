/**
 * HudRealTime — time control of PLAN-110 C11, rewritten on the F2 `TimeContract` (PLAN-112 F4.1).
 * One generated bar (build-fullbar-assets.py --square --field) with an empty plaque and four round sockets; label and controls are
 * live content in code. Real data (via `HudRealTimeConnected`): `currentDay`, `isDayPhase`, `cycleProgress`, `isPaused`, `speedMultiplier`,
 * `availableSpeeds`, `timeInputLocked`. The component binds NO keys: the game page already owns Space (pause) and 1-9 (speed).
 * Only as many speed sockets as the bar has (3): the available speeds beyond that stay reachable from the keyboard.
 */
import type { TimeContract } from './contracts/hudContracts';
import { HudTooltip } from '@/ui/idleVillage/components/gameFrame/HudTooltip';
import { EngravedIcon } from '@/ui/idleVillage/components/gameFrame/engravedIcons';
import { HUD_TYPE, hudPx } from './hudType';
import { TIME_BAR as BAR } from './timeGeometry';
import { DEFAULT_GAME_FRAME_CONFIG, type GameFrameConfig } from '@/balancing/config/idleVillage/gameFrameConfig';
import { skyWheelScrollPx } from '@/ui/idleVillage/config/timeOfDay';
import { HudRealTimeShellLayers } from './HudRealTimeShell';

const ASSET = '/assets/ui/hud-real/time/bar-controlless.webp';
/* The socket is extracted verbatim from the painted mockup (extract-time-socket.py):
 *  thick bright rim + deep glass dome, identical to the pre-restyle art. */
const ROUND_SOCKET = '/assets/ui/hud-real/controls/round-time-socket.webp';
/** Painted state variants of the same socket — the state is painted on the
 *  socket itself, never simulated with CSS rings (Director ruling: one socket,
 *  no extra circles floating around it). */
const ROUND_SOCKET_HOVER = '/assets/ui/hud-real/controls/round-time-socket-hover.webp';
const ROUND_SOCKET_PRESSED = '/assets/ui/hud-real/controls/round-time-socket-pressed.webp';
/** Sun / moon dial — every value (geometry measured on bar.webp, ticks, colours, art) from `gameFrameConfig.timeOfDay.dial`. */
type DialConfig = GameFrameConfig['timeOfDay']['dial'];
const C = { text: '#f3ead0', gold: '#f1d88a', dim: '#cdbf8e', shadow: '0 1px 2px rgba(3, 26, 30, 0.9)', focus: '#e8c766', glow: 'rgba(240, 201, 135, 0.55)', dayTint: '#f1d88a', nightTint: '#b9d2f0',
  seatInk: '#f6e3a4' } as const;
const SCOPED_CSS = `
[data-hudreal-time] button { background: transparent; border: 0; padding: 0; cursor: pointer; border-radius: 50%; user-select: none; }
[data-hudreal-time] button:disabled { cursor: default; opacity: 0.5; }
[data-hudreal-time] button:focus { outline: none; }
[data-hudreal-time] button:focus-visible { outline: 2px solid ${C.focus}; outline-offset: 2px; }
[data-hudreal-time] button:not(:disabled):hover { background-image: url('${ROUND_SOCKET_HOVER}') !important; }
[data-hudreal-time] button:not(:disabled):active { background-image: url('${ROUND_SOCKET_PRESSED}') !important; }
`;

const socketStyle = (url: string) => ({
  backgroundImage: `url(${url})`,
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'center',
  backgroundSize: '100% 100%',
} as const);

export interface HudRealTimeLabels {
  pause: string; resume: string; speedGroup: string; speed: (s: number) => string; spaceKey: string; paused: string;
}
export interface HudRealTimeProps extends TimeContract {
  labels: HudRealTimeLabels;
  dial?: DialConfig;
  /** Bar geometry the live content maps onto — full (`timeGeometry.TIME_BAR`) or
   *  slim (`timeSlimGeometry.TIME_SLIM_BAR`, R-339/T6); same generated shape. */
  bar?: typeof BAR;
  /** Bar art URL — `time/bar.webp` or the generated `time/bar-slim.webp`. */
  asset?: string;
  /** PLAN-137: miniature of the same northern sky wheel, seated under the sun/moon symbol. */
  skyWheel?: {
    baseUrl: string;
    starsUrl: string;
    tileWidthPx: number;
    heightPx: number;
    scrollTilesPerCycle: number;
    cycleFraction: number;
    starOpacity: number;
  };
}

export function HudRealTime({ dayLabel, isDayPhase, cycleProgress, isPaused, locked, speed, labels, dial: DIAL = DEFAULT_GAME_FRAME_CONFIG.timeOfDay.dial, bar: BAR_LOCAL = BAR, asset: ASSET_LOCAL = ASSET, skyWheel }: HudRealTimeProps) {
  const DC = DIAL.colors;
  const f = BAR_LOCAL.field;
  /* The engaged speed reads through a soft gold halo hugging the socket —
   *  echoing the bar's brass trim (Director pick 2026-11-28: variant C outer
   *  gold, over emerald which sank into the green field; selected = soft glow,
   *  no second circle, supersedes the earlier brass-ring pick J). While the
   *  clock is paused the selected speed keeps the same armed halo — it will
   *  resume at that speed; inactive speeds stay dim. */
  const selectedGlow = (selected: boolean) =>
    selected
      ? {
          filter: 'brightness(1.12) drop-shadow(0 0 2.5px rgba(255, 230, 160, 0.9)) drop-shadow(0 0 7px rgba(226, 169, 62, 0.65))',
        }
      : undefined;
  const glyphGlow = '0 0 1.2px rgba(255, 238, 170, 0.82), 0 0 4px rgba(224, 157, 45, 0.5)';
  const glyphBloom = 'drop-shadow(0 0 1.25px rgba(255, 238, 170, 0.82)) drop-shadow(0 0 3.5px rgba(224, 157, 45, 0.48))';
  /* Socket size confirmed on the positioning lab (Director 2026-11-28): the
   *  painted gold rim is Ø35.5px design on both bars; the extracted socket's
   *  rim sits at 71/90 of the asset, so the box is exactly 45px — the asset
   *  is cut AT the rim (no ambient halo: the rim IS the socket's size).
   *  Square box — also fixes the slim's non-square slots making elliptical
   *  sockets. */
  const rowD = 35.5 / (71 / 90);
  /* x1 is the play/pause button itself (Director 2026-11-28): the remaining
   *  controls occupy the LAST slots of the painted row — play on the second
   *  seat, speeds after it — but their centres are spread outwards so the
   *  rim-to-rim gap is ~8px design (Director 2026-11-28: the painted pitch
   *  reads too tight once the halo is gone). */
  const shown = speed.available.filter((s) => s !== 1).slice(0, BAR_LOCAL.slots.length - 1);
  const slotOffset = BAR_LOCAL.slots.length - (shown.length + 1);
  const slotCx = (i: number) => BAR_LOCAL.slots[i].x + BAR_LOCAL.slots[i].w / 2;
  const lastSlot = BAR_LOCAL.slots.length - 1;
  const cxMid = (slotCx(slotOffset) + slotCx(lastSlot)) / 2;
  const pitch = (slotCx(lastSlot) - slotCx(slotOffset)) / (lastSlot - slotOffset);
  const spread = (i: number) => cxMid + (slotCx(i + slotOffset) - cxMid) * (35.5 + 8) / pitch;
  const pos = (i: number) => {
    const s = BAR_LOCAL.slots[i + slotOffset];
    return { position: 'absolute' as const, left: spread(i) - rowD / 2, top: s.y + s.h / 2 - rowD / 2, width: rowD, height: rowD, display: 'grid', placeItems: 'center' };
  };
  const progress = Math.max(0, Math.min(1, cycleProgress));
  const skyScale = skyWheel ? (DIAL.disc * 2) / skyWheel.heightPx : 1;
  const skyTileCssPx = skyWheel ? skyWheel.tileWidthPx * skyScale : 0;
  const skyOffset = skyWheel ? skyWheelScrollPx(skyWheel.cycleFraction, skyTileCssPx * skyWheel.scrollTilesPerCycle) : 0;
  return (
    <section data-hudreal-time="" data-paused={isPaused ? 'true' : 'false'} aria-label={dayLabel} style={{ position: 'relative', userSelect: 'none', width: BAR_LOCAL.w, height: BAR_LOCAL.h }}>
      <style>{SCOPED_CSS}</style>
      <HudRealTimeShellLayers bar={BAR_LOCAL} asset={ASSET_LOCAL} dial={DIAL} />
      {/* phase dial (Director 2026-11-11): sun or moon seated small in the emerald, framed by a crown of engraved ticks
       *  that light one by one as the phase runs — warm gold by day, silver-blue by night; unlit ticks stay dull bronze. */}
      <svg aria-hidden="true" width={DIAL.r * 2} height={DIAL.r * 2} viewBox={`${-DIAL.r} ${-DIAL.r} ${DIAL.r * 2} ${DIAL.r * 2}`}
        style={{ position: 'absolute', left: DIAL.cx - DIAL.r, top: DIAL.cy - DIAL.r, overflow: 'visible', pointerEvents: 'none' }}>
        <circle r={DIAL.wellR ?? DIAL.r - 0.5} fill={DC.well} />
        {DIAL.nightWash && (
          <circle r={DIAL.nightWash.r} fill={DIAL.nightWash.color}
            style={{ opacity: isDayPhase ? 0 : 1, transition: `opacity ${DIAL.fadeMs}ms ease` }} />
        )}
        {Array.from({ length: DIAL.ticks }, (_, i) => {
          const lit = i < Math.round(progress * DIAL.ticks);
          const major = i % DIAL.majorEvery === 0;
          const a = (i / DIAL.ticks) * Math.PI * 2 - Math.PI / 2;
          const r0 = DIAL.disc + DIAL.tick.gap, r1 = DIAL.r - (major ? DIAL.tick.insetMajor : DIAL.tick.insetMinor);
          const col = lit ? (isDayPhase ? DC.dayLit : DC.nightLit) : DC.unlit;
          return (
            <line key={i} x1={Math.cos(a) * r0} y1={Math.sin(a) * r0} x2={Math.cos(a) * r1} y2={Math.sin(a) * r1}
              stroke={col} strokeWidth={major ? DIAL.tick.widthMajor : DIAL.tick.widthMinor} strokeLinecap="round"
              style={lit ? { filter: `drop-shadow(0 0 ${DIAL.tick.glowPx}px ${isDayPhase ? DC.dayGlow : DC.nightGlow})` } : undefined} />
          );
        })}
      </svg>
      <div data-hr-time="phase" data-phase={isDayPhase ? 'day' : 'night'} aria-hidden="true"
        style={{ position: 'absolute', left: DIAL.cx - DIAL.disc, top: DIAL.cy - DIAL.disc, width: DIAL.disc * 2, height: DIAL.disc * 2, borderRadius: '50%', overflow: 'hidden', pointerEvents: 'none',
          boxShadow: DIAL.discFrame }}>
        {skyWheel && (
          <>
            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${skyWheel.baseUrl})`, backgroundRepeat: 'repeat-x', backgroundSize: `${skyTileCssPx}px ${DIAL.disc * 2}px`, backgroundPosition: `${-skyOffset}px 0` }} />
            <div aria-hidden="true" style={{ position: 'absolute', inset: 0, backgroundImage: `url(${skyWheel.starsUrl})`, backgroundRepeat: 'repeat-x', backgroundSize: `${skyTileCssPx}px ${DIAL.disc * 2}px`, backgroundPosition: `${-skyOffset}px 0`, opacity: skyWheel.starOpacity }} />
          </>
        )}
        {(['day', 'night'] as const).map((ph) => (
          <img key={ph} src={ph === 'day' ? DIAL.sunUrl : DIAL.moonUrl} alt="" draggable={false}
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: (ph === 'day') === isDayPhase ? 1 : 0, transition: `opacity ${DIAL.fadeMs}ms ease` }} />
        ))}
      </div>
      <div style={{
        position: 'absolute', left: f.x + 8, top: f.y, width: f.w - 24, height: f.h, display: 'flex', alignItems: 'center', gap: 8,
        fontFamily: 'Marcellus, "Cardo", serif', fontSize: hudPx(HUD_TYPE.value), letterSpacing: 1, color: C.text, textShadow: C.shadow, whiteSpace: 'nowrap', overflow: 'hidden',
      }}>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{dayLabel}</span>
      </div>
      <HudTooltip label={isPaused ? labels.resume : labels.pause} shortcut={labels.spaceKey} side="bottom" wrap>
        <button type="button" data-ctl="round" data-hr-time="pause" aria-pressed={isPaused} aria-label={isPaused ? labels.resume : labels.pause} disabled={locked} onClick={speed.onTogglePause}
          style={{ ...pos(0), ...socketStyle(ROUND_SOCKET), color: isPaused ? C.seatInk : C.dim, textShadow: isPaused ? glyphGlow : C.shadow, ...selectedGlow(isPaused) }}>
          <EngravedIcon id={isPaused ? 'cmd-play' : 'cmd-pause'} size={16} style={{ transform: 'translate(0.5px, 1px)', ...(isPaused ? { filter: glyphBloom } : {}) }} />
        </button>
      </HudTooltip>
      <div role="radiogroup" aria-label={labels.speedGroup}>
        {shown.map((s, i) => {
          const selected = speed.multiplier === s;
          const engaged = selected && !isPaused;
          return (
            <HudTooltip key={s} label={labels.speed(s)} shortcut={String(i + 1)} side="bottom" wrap>
              <button type="button" role="radio" data-ctl="round" data-hr-time={`x${s}`} aria-checked={selected} aria-label={labels.speed(s)} disabled={locked} onClick={() => speed.onChange(s)}
                style={{ ...pos(i + 1), ...socketStyle(ROUND_SOCKET), color: engaged ? C.seatInk : selected ? C.gold : C.dim, fontFamily: '"Cardo", serif', fontWeight: 700, fontSize: hudPx(HUD_TYPE.secondary), textShadow: selected ? glyphGlow : C.shadow, ...selectedGlow(selected) }}><span style={{ transform: 'translateY(1px)' }}>×{s}</span></button>
            </HudTooltip>
          );
        })}
      </div>
    </section>
  );
}

/**
 * PaintedScrollTrack — the Stash painted scrollbar as a shared primitive (R-414).
 *
 * Same art and math as the VillageStashPanel DOM scrollbar: regenerated
 * `stash-scroll-track.webp` rail + emerald `stash-scroll-thumb.webp`, thumb
 * height proportional to the visible fraction (min 18%), pointer drag on the
 * track scrolls the target. Self-measuring: listens to the scroll target and a
 * ResizeObserver, renders nothing when the content does not overflow.
 *
 * Seats are owned by the host panel (asset-measured percentages in the Stash,
 * right gutter in the roster shell) via `style`.
 */
import { useCallback, useEffect, useState, type CSSProperties, type RefObject } from 'react';

export const PAINTED_SCROLL_TRACK_SRC = '/assets/ui/hud-real/controls/stash-scroll-track.webp';
export const PAINTED_SCROLL_THUMB_SRC = '/assets/ui/hud-real/controls/stash-scroll-thumb.webp';

/** Thumb width as a fraction of the track width, centred — same as the Stash. */
const THUMB_WIDTH_PCT = 38;
/** Minimum thumb height fraction so short content keeps a grabbable thumb. */
const THUMB_MIN_HEIGHT_PCT = 18;

export interface PaintedScrollTrackProps {
  /** The scrollable element the track drives. */
  scrollRef: RefObject<HTMLElement | null>;
  /** Host-owned seat (position/size). */
  style?: CSSProperties;
  dataTestId?: string;
}

interface Metrics {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}

export const PaintedScrollTrack: React.FC<PaintedScrollTrackProps> = ({ scrollRef, style, dataTestId }) => {
  const [trackEl, setTrackEl] = useState<HTMLDivElement | null>(null);
  const [m, setM] = useState<Metrics>({ scrollTop: 0, scrollHeight: 0, clientHeight: 0 });

  const sync = useCallback(() => {
    const target = scrollRef.current;
    if (!target) return;
    setM({ scrollTop: target.scrollTop, scrollHeight: target.scrollHeight, clientHeight: target.clientHeight });
  }, [scrollRef]);

  useEffect(() => {
    const target = scrollRef.current;
    if (!target) return;
    sync();
    target.addEventListener('scroll', sync, { passive: true });
    const ro = new ResizeObserver(sync);
    ro.observe(target);
    return () => {
      target.removeEventListener('scroll', sync);
      ro.disconnect();
    };
  }, [scrollRef, sync]);

  const overflow = m.scrollHeight > m.clientHeight + 1;
  if (!overflow) return null;

  const thumbHeightPct = Math.max(THUMB_MIN_HEIGHT_PCT, Math.min(100, (m.clientHeight / m.scrollHeight) * 100));
  const scrollRange = Math.max(1, m.scrollHeight - m.clientHeight);
  const thumbTopPct = (m.scrollTop / scrollRange) * (100 - thumbHeightPct);

  const scrollTrackTo = (clientY: number) => {
    const target = scrollRef.current;
    if (!target || !trackEl) return;
    const rect = trackEl.getBoundingClientRect();
    const thumbPx = (thumbHeightPct / 100) * rect.height;
    const ratio = (clientY - rect.top - thumbPx / 2) / Math.max(1, rect.height - thumbPx);
    target.scrollTop = Math.max(0, Math.min(1, ratio)) * scrollRange;
  };

  return (
    <div
      ref={setTrackEl}
      data-testid={dataTestId ?? 'painted-scroll-track'}
      aria-hidden="true"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        scrollTrackTo(e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.buttons === 1) scrollTrackTo(e.clientY);
      }}
      style={{ ...style, cursor: 'pointer' }}
    >
      <img
        src={PAINTED_SCROLL_TRACK_SRC}
        alt=""
        aria-hidden
        draggable={false}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />
      <div
        data-testid="painted-scroll-thumb"
        style={{
          position: 'absolute',
          left: '50%',
          width: `${THUMB_WIDTH_PCT}%`,
          transform: 'translateX(-50%)',
          top: `${thumbTopPct}%`,
          height: `${thumbHeightPct}%`,
        }}
      >
        <img
          src={PAINTED_SCROLL_THUMB_SRC}
          alt=""
          aria-hidden
          draggable={false}
          style={{ width: '100%', height: '100%', display: 'block', pointerEvents: 'none' }}
        />
      </div>
    </div>
  );
};

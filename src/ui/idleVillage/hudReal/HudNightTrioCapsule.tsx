/**
 * HudNightTrioCapsule — fixed three-seat horizontal trio in the bottom-right corner.
 * Director ruling 2026-11-27: the Night 11 capsule shell is retired in favour of the
 * V0 floating-discs look (no painted support): the three commands float directly on
 * the map with emerald-enamel sockets. Live commands stay React buttons supplied by
 * the caller. When Director is absent no dead disc is painted: the centre seat is
 * simply empty space (no hit area), never masquerading as a command.
 */
import type { CSSProperties, ReactNode } from 'react';

export interface HudNightTrioCapsuleLayout {
  widthPx: number;
  heightPx: number;
  seatCenterXPx: readonly [number, number, number];
  seatCenterYPx: number;
  buttonPx: number;
}

export interface HudNightTrioCapsuleProps {
  menu: ReactNode;
  director?: ReactNode;
  hideHud: ReactNode;
  layout: HudNightTrioCapsuleLayout;
}


function seatStyle(layout: HudNightTrioCapsuleLayout, seatIndex: 0 | 1 | 2): CSSProperties {
  return {
    position: 'absolute',
    left: layout.seatCenterXPx[seatIndex] - layout.buttonPx / 2,
    top: layout.seatCenterYPx - layout.buttonPx / 2,
    width: layout.buttonPx,
    height: layout.buttonPx,
  };
}

export function HudNightTrioCapsule({ menu, director, hideHud, layout }: HudNightTrioCapsuleProps) {
  return (
    <div
      data-hud-trio-capsule=""
      data-live-count={director ? '3' : '2'}
      style={{
        position: 'relative',
        width: layout.widthPx,
        height: layout.heightPx,
        pointerEvents: 'none',
      }}
    >
      <div data-trio-seat="menu" style={{ ...seatStyle(layout, 0), pointerEvents: 'auto' }}>{menu}</div>
      <div data-trio-seat="director" style={{ ...seatStyle(layout, 1), pointerEvents: 'auto' }}>
        {director ?? <span data-trio-empty-seat="" aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%', pointerEvents: 'none' }} />}
      </div>
      <div data-trio-seat="hide" style={{ ...seatStyle(layout, 2), pointerEvents: 'auto' }}>{hideHud}</div>
    </div>
  );
}

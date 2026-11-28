/**
 * HudTrioSocketButton — round command socket for the Night 11 bottom-right trio.
 * Emerald-interior derivative of the PLAN-137 increment-1 round matrix (Director
 * ruling 2026-11-27: V0 floating discs, interiors green like the enamel). It exposes
 * the matrix outside `.skin-scope` (the HUD
 * corner is intentionally outside that scope for R-336) without touching the shared
 * skin rules: normal/hover/pressed/selected use the same approved raster sockets,
 * selection also gets the geometric pennant, and focus remains a distinct accent halo.
 * The view only paints the socket; callers own labels, commands and interaction state.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { HudTooltip } from '@/ui/idleVillage/components/gameFrame/HudTooltip';

const SOCKET_CSS = `
[data-hud-trio-socket] {
  appearance: none;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  background-color: transparent;
  background-image: url('/assets/ui/hud-real/controls/round-socket-normal-emerald.webp');
  background-repeat: no-repeat;
  background-position: center;
  background-size: 100% 100%;
  color: #f1d88a;
  cursor: pointer;
  user-select: none;
  overflow: visible;
}
[data-hud-trio-socket]::before { display: none; }
[data-hud-trio-socket]:hover:not(:disabled) {
  background-image: url('/assets/ui/hud-real/controls/round-hover-emerald.webp');
  filter: brightness(1.16) drop-shadow(0 0 2px rgba(218, 178, 92, 0.38));
}
[data-hud-trio-socket]:active:not(:disabled) {
  background-image: url('/assets/ui/hud-real/controls/round-pressed-emerald.webp');
}
[data-hud-trio-socket][aria-pressed='true'],
[data-hud-trio-socket][data-state='selected'] {
  background-image: url('/assets/ui/hud-real/controls/round-selected-emerald.webp');
  filter: brightness(1.12) drop-shadow(0 0 4px rgba(94, 213, 158, 0.58));
}
[data-hud-trio-socket]:focus { outline: none; }
[data-hud-trio-socket]:focus-visible {
  outline: none;
  filter: drop-shadow(0 0 3px var(--skin-icon-accent, #e8c766));
}
[data-hud-trio-socket]:disabled {
  background-image: url('/assets/ui/hud-real/controls/round-socket-normal-emerald.webp');
  cursor: default;
  opacity: .55;
}
[data-hud-trio-socket][aria-pressed='true'] [data-round-selected-pennant],
[data-hud-trio-socket][data-state='selected'] [data-round-selected-pennant] { display: block; }
@media (prefers-reduced-motion: reduce) { [data-hud-trio-socket] { transition: none; } }
`;

export interface HudTrioSocketButtonProps {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  shortcut?: string;
  /** Diameter in design px; the high-resolution socket raster scales down. */
  size?: number;
  /** Extra button attributes (menu aria state and stable test ids). */
  buttonProps?: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick' | 'disabled' | 'style'> & Record<`data-${string}`, string | undefined>;
}

export function HudTrioSocketButton({ label, children, onClick, active = false, disabled = false, shortcut, size = 44, buttonProps }: HudTrioSocketButtonProps) {
  return (
    <HudTooltip label={label} shortcut={shortcut} side="top" wrap>
      <button
        type="button"
        data-hud-trio-socket=""
        data-ctl="round"
        aria-label={label}
        aria-pressed={active}
        {...buttonProps}
        disabled={disabled}
        onClick={onClick}
        style={{ width: size, height: size, minWidth: size, flexShrink: 0 }}
      >
        <style>{SOCKET_CSS}</style>
        <span style={{ display: 'grid', placeItems: 'center', filter: 'drop-shadow(0 1px 2px rgba(3, 26, 30, 0.9))' }}>{children}</span>
        <span
          data-round-selected-pennant=""
          aria-hidden="true"
          style={{
            display: 'none', position: 'absolute', left: '50%', bottom: -7, width: 10, height: 8, transform: 'translateX(-50%)',
            background: 'linear-gradient(180deg, #6ee7b7, #1f8f68 72%, #b8933f 73%, #f1d88a)',
            clipPath: 'polygon(50% 0, 100% 38%, 72% 100%, 28% 100%, 0 38%)',
            filter: 'drop-shadow(0 1px 1px rgba(0,0,0,.75))', pointerEvents: 'none',
          }}
        />
      </button>
    </HudTooltip>
  );
}

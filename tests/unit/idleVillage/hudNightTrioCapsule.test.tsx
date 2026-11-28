import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { HudNightTrioCapsule, type HudNightTrioCapsuleLayout } from '@/ui/idleVillage/hudReal/HudNightTrioCapsule';
import { HudTrioSocketButton } from '@/ui/idleVillage/hudReal/HudTrioSocketButton';

const layout: HudNightTrioCapsuleLayout = {
  widthPx: 163,
  heightPx: 59,
  seatCenterXPx: [30, 82, 134],
  seatCenterYPx: 29.5,
  buttonPx: 44,
};

function socket(label: string, testId: string, onClick = vi.fn(), active = false) {
  return (
    <HudTrioSocketButton label={label} shortcut="X" active={active} onClick={onClick} size={44} buttonProps={{ 'data-testid': testId }}>
      <span>{label[0]}</span>
    </HudTrioSocketButton>
  );
}

describe('HudNightTrioCapsule', () => {
  // INV:hud-night-trio.INV-3 — three-command configuration: menu, Director and hide are live buttons in the three measured seats
  it('lays out three live commands in the measured seats and keeps their click behavior', () => {
    const onMenu = vi.fn();
    const onDirector = vi.fn();
    const onHide = vi.fn();
    const { container } = render(
      <HudNightTrioCapsule
        layout={layout}
        menu={socket('Menu', 'hud-menu-trigger', onMenu)}
        director={socket('Director', 'hud-director-trigger', onDirector)}
        hideHud={socket('Hide HUD', 'hud-hide-toggle', onHide)}
      />,
    );
    const capsule = container.querySelector('[data-hud-trio-capsule]');
    expect(capsule).toHaveAttribute('data-live-count', '3');
    expect(container.querySelector('[data-trio-empty-seat]')).not.toBeInTheDocument();
    expect(screen.getByTestId('hud-menu-trigger')).toHaveAttribute('aria-label', 'Menu');
    expect(screen.getByTestId('hud-director-trigger')).toHaveAttribute('aria-label', 'Director');
    expect(screen.getByTestId('hud-hide-toggle')).toHaveAttribute('aria-label', 'Hide HUD');
    fireEvent.click(screen.getByTestId('hud-menu-trigger'));
    fireEvent.click(screen.getByTestId('hud-director-trigger'));
    fireEvent.click(screen.getByTestId('hud-hide-toggle'));
    expect(onMenu).toHaveBeenCalledOnce();
    expect(onDirector).toHaveBeenCalledOnce();
    expect(onHide).toHaveBeenCalledOnce();
    expect(container.querySelector('[data-trio-seat="menu"]')).toHaveStyle({ left: '8px', top: '7.5px' });
    expect(container.querySelector('[data-trio-seat="director"]')).toHaveStyle({ left: '60px', top: '7.5px' });
    expect(container.querySelector('[data-trio-seat="hide"]')).toHaveStyle({ left: '112px', top: '7.5px' });
  });

  // INV:hud-night-trio.INV-4 — two-command configuration: the centre seat is inert and never masquerades as Director
  it('keeps only menu and hide as commands when Director is absent; the centre well has no hit area', () => {
    const { container } = render(
      <HudNightTrioCapsule
        layout={layout}
        menu={socket('Menu', 'hud-menu-trigger')}
        hideHud={socket('Hide HUD', 'hud-hide-toggle')}
      />,
    );
    expect(container.querySelector('[data-hud-trio-capsule]')).toHaveAttribute('data-live-count', '2');
    expect(screen.getByTestId('hud-menu-trigger')).toBeInTheDocument();
    expect(screen.getByTestId('hud-hide-toggle')).toBeInTheDocument();
    expect(screen.queryByTestId('hud-director-trigger')).not.toBeInTheDocument();
    const empty = container.querySelector('[data-trio-empty-seat]');
    expect(empty).toBeInTheDocument();
    expect(empty).toHaveAttribute('aria-hidden', 'true');
    expect(empty?.querySelector('button')).toBeNull();
    expect(container.querySelectorAll('button')).toHaveLength(2);
  });

  // INV:hud-night-trio.INV-5 — selection uses the emerald-derived round socket matrix plus the geometric pennant, never colour alone
  it('exposes pressed state, selected socket art and the geometric pennant on the shared round matrix', () => {
    const { container } = render(socket('Hide HUD', 'hud-hide-toggle', vi.fn(), true));
    const button = screen.getByTestId('hud-hide-toggle');
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('data-ctl', 'round');
    expect(button.querySelector('[data-round-selected-pennant]')).toBeInTheDocument();
    const css = container.querySelector('style')?.textContent ?? '';
    expect(css).toContain('round-socket-normal-emerald.webp');
    expect(css).toContain('round-hover-emerald.webp');
    expect(css).toContain('round-pressed-emerald.webp');
    expect(css).toContain('round-selected-emerald.webp');
    expect(css).toContain(':focus-visible');
  });
});

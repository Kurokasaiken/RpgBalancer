/**
 * PLAN-143 T-007 — the existing open Events panel keeps exactly one quiet row
 * when empty and carries config-catalog mock rows through its type filters.
 */
import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HudRealEventsPanel } from '@/ui/idleVillage/hudReal/HudRealEventsPanel';
import type { HudEvent } from '@/ui/idleVillage/components/gameFrame/HudEventLedger';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: Record<string, unknown>) => (opts ? `${key}:${Object.values(opts).join('|')}` : key),
  }),
}));

const mocks: HudEvent[] = [
  { id: 'castle-siege', typeId: 'threat', title: 'Castle Siege', daysLeft: 5, at: { x: 0.5, y: 0.5 } },
  { id: 'mage-request', typeId: 'quest', title: 'Mage Request', daysLeft: 2, at: { x: 0.62, y: 0.42 } },
  { id: 'knights-tournament', typeId: 'visit', title: 'Knights Tournament', daysLeft: 3, at: { x: 0.5, y: 0.5 } },
];

describe('HudRealEventsPanel — PLAN-143 mock rows and empty state', () => {
  it('shows exactly one quiet row when there are no events', () => {
    render(<HudRealEventsPanel events={[]} open />);
    expect(document.querySelectorAll('[data-events-panel-row]')).toHaveLength(0);
    expect(document.querySelectorAll('[data-events-panel-rows] > div')).toHaveLength(1);
    expect(document.querySelector('[data-events-panel-rows]')).toHaveTextContent('gameFrame.events.empty');
  });

  it('lists mock rows once and filters them through the existing type slots', () => {
    render(<HudRealEventsPanel events={mocks} open />);
    expect(document.querySelectorAll('[data-events-panel-row]')).toHaveLength(3);
    expect(document.querySelector('[data-events-panel-row="mage-request"]')).toBeInTheDocument();
    expect(document.querySelector('[data-events-panel-row="knights-tournament"]')).toBeInTheDocument();

    fireEvent.click(document.querySelector('[data-events-panel-slot="quest"]')!);
    expect(Array.from(document.querySelectorAll('[data-events-panel-row]')).map((row) => row.getAttribute('data-events-panel-row'))).toEqual(['mage-request']);

    fireEvent.click(document.querySelector('[data-events-panel-slot="all"]')!);
    expect(document.querySelectorAll('[data-events-panel-row]')).toHaveLength(3);
  });

  it('keeps an arriving row mounted and invisible so the event card can fold into it', () => {
    render(<HudRealEventsPanel events={[{ ...mocks[0], arriving: true }]} open />);
    const row = document.querySelector('[data-event-id="castle-siege"]') as HTMLElement;
    expect(row).toBeInTheDocument();
    expect(row.style.opacity).toBe('0');
    expect(row.style.pointerEvents).toBe('none');
    expect(row).toHaveAttribute('aria-hidden', 'true');
  });

});

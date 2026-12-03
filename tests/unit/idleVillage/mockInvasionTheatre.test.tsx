/**
 * PLAN-143 T-005 — the mock invasion theatre is ephemeral and namespaced.
 * The hook exercises the local state machine without touching the persistent
 * invasion record; the row builder keeps `artId` separate from the runtime id.
 */
import { describe, expect, it } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { mockInvasionHudEvent, useMockInvasionTheatre } from '@/ui/idleVillage/components/gameFrame/mockInvasionTheatre';
import { HERO_EVENT_MOCKS_CONFIG } from '@/balancing/config/idleVillage/heroEventMocksConfig';

describe('mock invasion theatre (PLAN-143 T-005)', () => {
  it('starts clean, confirms hidden, lands the namespaced marker, and resets ephemerally', () => {
    const { result } = renderHook(() => useMockInvasionTheatre());
    expect(result.current.eventId).toBe('mock-invasion');
    expect(result.current.confirmed).toBe(false);
    expect(result.current.goblinLanded).toBe(true);

    act(() => result.current.begin());
    expect(result.current.confirmed).toBe(false);

    act(() => result.current.confirm());
    expect(result.current.confirmed).toBe(true);
    expect(result.current.goblinLanded).toBe(false);

    act(() => result.current.land());
    expect(result.current.goblinLanded).toBe(true);

    act(() => result.current.reset());
    expect(result.current.confirmed).toBe(false);
    expect(result.current.goblinLanded).toBe(true);
  });

  it('builds the ledger row from config with runtime id and visual artId separated', () => {
    const eventId = HERO_EVENT_MOCKS_CONFIG.theatre.triggerEventId;
    const mock = HERO_EVENT_MOCKS_CONFIG.events[eventId];
    expect(mockInvasionHudEvent('Goblin Invasion')).toEqual({
      id: eventId,
      artId: mock.artId,
      typeId: mock.typeId,
      title: 'Goblin Invasion',
      daysLeft: mock.daysLeft,
      at: mock.at,
    });
    expect(eventId).not.toBe('invasion');
    expect(mock.artId).toBe('invasion');
  });
});

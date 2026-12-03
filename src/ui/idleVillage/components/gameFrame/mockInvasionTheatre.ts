/**
 * PLAN-143 T-005 — ephemeral Goblin Invasion trailer state.
 *
 * This hook owns only local React state for the Director-triggered mock. It
 * never writes the real invasion record, never touches the clock, and resets
 * cleanly on reload/reset; the persistent invasion path stays in the page.
 */
import { useCallback, useState } from 'react';
import {
  HERO_EVENT_MOCKS_CONFIG,
  type HeroEventMocksConfig,
} from '@/balancing/config/idleVillage/heroEventMocksConfig';
import type { HudEvent } from './HudEventLedger';

export interface MockInvasionTheatre {
  /** Runtime id namespaced away from the persistent `invasion` row. */
  eventId: string;
  /** Whether the mock row/marker have been confirmed into the world. */
  confirmed: boolean;
  /** Whether the detached sticker has landed and the map marker may appear. */
  goblinLanded: boolean;
  /** Resets any previous mock run when the Director starts the theatre again. */
  begin: () => void;
  /** Card confirmation hand-off: mount hidden row/marker, then let the card fold/fly. */
  confirm: () => void;
  /** Sticker landing hand-off: the namespaced marker takes over. */
  land: () => void;
  /** Director reset: remove every trace of the ephemeral mock. */
  reset: () => void;
}

/** Local state machine for the mock invasion theatre. */
export function useMockInvasionTheatre(): MockInvasionTheatre {
  const [confirmed, setConfirmed] = useState(false);
  const [goblinLanded, setGoblinLanded] = useState(true);
  const begin = useCallback(() => {
    setConfirmed(false);
    setGoblinLanded(true);
  }, []);
  const confirm = useCallback(() => {
    setConfirmed(true);
    setGoblinLanded(false);
  }, []);
  const land = useCallback(() => setGoblinLanded(true), []);
  const reset = useCallback(() => {
    setConfirmed(false);
    setGoblinLanded(true);
  }, []);
  return {
    eventId: HERO_EVENT_MOCKS_CONFIG.theatre.triggerEventId,
    confirmed,
    goblinLanded,
    begin,
    confirm,
    land,
    reset,
  };
}

/** Builds the transient ledger row for the mock from config and live i18n copy. */
export function mockInvasionHudEvent(
  title: string,
  config: HeroEventMocksConfig = HERO_EVENT_MOCKS_CONFIG,
): HudEvent {
  const eventId = config.theatre.triggerEventId;
  const mock = config.events[eventId];
  return {
    id: eventId,
    artId: mock.artId,
    typeId: mock.typeId,
    title,
    daysLeft: mock.daysLeft,
    at: { ...mock.at },
  };
}

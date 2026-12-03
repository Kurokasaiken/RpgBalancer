/**
 * nextEvent — what the centre tab of the top HUD says (PLAN-067 HUD-3 = P1, R-234).
 *
 * The event ledger already knows what is coming and when; the top HUD shows only the NEAREST one,
 * in one of three states. Nothing is invented: no event within the window means no tab at all —
 * never an empty frame.
 *
 *   alarm — a THREAT within 5 days (only danger lights the tab: a finished granary is news, not an alarm)
 *   quiet — the nearest other event within 10 days
 *   none  — nothing to say (the tab disappears)
 */
import type { HudEvent } from './HudEventLedger';
import { EVENTS_BAR_CONFIG, type EventsBarConfig } from '@/balancing/config/idleVillage/eventsBarConfig';

export type NextEventState = 'alarm' | 'quiet' | 'none';
export interface NextEventModel { state: NextEventState; event?: HudEvent }

export const NEXT_EVENT_THREAT_ALARM_DAYS = 5;
export const NEXT_EVENT_WINDOW_DAYS = 10;

export function nextEventModel(events: readonly HudEvent[]): NextEventModel {
  const near = events
    .filter((e) => !e.arriving && e.daysLeft <= NEXT_EVENT_WINDOW_DAYS)
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const event = near[0];
  if (!event) return { state: 'none' };
  const alarm = event.typeId === 'threat' && event.daysLeft <= NEXT_EVENT_THREAT_ALARM_DAYS;
  return { state: alarm ? 'alarm' : 'quiet', event };
}

type HeroShowcaseConfig = EventsBarConfig['heroBar']['showcase'];

/**
 * Explicit hero/mock preview ids requested through `?eventsPreview=`.
 * PLAN-143: `/game` is quiet by default; Castle Siege and the other mock rows
 * appear only when their ids are explicitly listed (comma-separated). `0` or
 * an empty/absent query means no showcase row.
 */
export function heroEventPreviewIds(eventsPreviewQuery: string | null): string[] {
  if (!eventsPreviewQuery || eventsPreviewQuery === '0') return [];
  return eventsPreviewQuery
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
}

/** Whether the configured Castle Siege showcase is explicitly part of the preview feed. */
export function heroEventShowcaseEnabled(
  eventsPreviewQuery: string | null,
  showcase: HeroShowcaseConfig = EVENTS_BAR_CONFIG.heroBar.showcase,
): boolean {
  return showcase.enabled && heroEventPreviewIds(eventsPreviewQuery).includes(showcase.eventId);
}

/**
 * Builds the configured hero showcase row for the HUD ledger. The title is
 * still live i18n text owned by the caller; the event identity, type,
 * countdown and map anchor stay config-first.
 */
export function heroEventShowcaseEvent(
  title: string,
  showcase: HeroShowcaseConfig = EVENTS_BAR_CONFIG.heroBar.showcase,
): HudEvent | null {
  if (!showcase.enabled) return null;
  return {
    id: showcase.eventId,
    typeId: showcase.typeId,
    title,
    daysLeft: showcase.daysLeft,
    at: { ...showcase.at },
  };
}

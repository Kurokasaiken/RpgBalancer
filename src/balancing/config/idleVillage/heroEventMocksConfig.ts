/**
 * PLAN-143 T-001 — config-first catalog for visual hero-event mocks.
 *
 * These rows are not gameplay events: they carry only presentation metadata
 * for the Events hero/panel and for the manual Goblin trailer theatre. The
 * real invasion path remains the owner of persistence and consequences.
 */
import { z } from 'zod';

const normalizedPointSchema = z
  .object({
    x: z.number().min(0).max(1),
    y: z.number().min(0).max(1),
  })
  .strict();

const heroEventMockSchema = z
  .object({
    typeId: z.string().min(1),
    titleKey: z.string().min(1),
    artId: z.string().min(1),
    daysLeft: z.number().int().nonnegative(),
    at: normalizedPointSchema,
    theatre: z.literal('goblin-invasion').optional(),
  })
  .strict();

export const heroEventMocksConfigSchema = z
  .object({
    quiet: z
      .object({
        artId: z.string().min(1),
        emptyCopyKey: z.string().min(1),
      })
      .strict(),
    theatre: z
      .object({
        triggerEventId: z.string().min(1),
        autoConfirmDelayMs: z.number().int().positive(),
        /** Small post-confirm hand-off delay: the peel/shroud commit lands first, then the hidden
         *  marker/row/panel mount lands in a separate frame before the 900ms measurement point. */
        handoffDelayMs: z.number().int().nonnegative(),
        audioEnabled: z.boolean(),
      })
      .strict(),
    events: z.record(z.string(), heroEventMockSchema),
  })
  .strict();

export type HeroEventMock = z.infer<typeof heroEventMockSchema>;
export type HeroEventMocksConfig = z.infer<typeof heroEventMocksConfigSchema>;

const RAW_HERO_EVENT_MOCKS_CONFIG: HeroEventMocksConfig = {
  quiet: {
    artId: 'nice-day',
    emptyCopyKey: 'gameFrame.events.empty',
  },
  theatre: {
    triggerEventId: 'mock-invasion',
    autoConfirmDelayMs: 1800,
    handoffDelayMs: 120,
    audioEnabled: false,
  },
  events: {
    'mock-invasion': {
      typeId: 'threat',
      titleKey: 'gameFrame.events.fixtures.invasion',
      artId: 'invasion',
      daysLeft: 5,
      at: { x: 0.551, y: 0.456 },
      theatre: 'goblin-invasion',
    },
    'castle-siege': {
      typeId: 'threat',
      titleKey: 'gameFrame.events.fixtures.castleSiege',
      artId: 'castle-siege',
      daysLeft: 5,
      at: { x: 0.5, y: 0.5 },
    },
    'knights-tournament': {
      typeId: 'visit',
      titleKey: 'gameFrame.events.fixtures.knightsTournament',
      artId: 'knights-tournament',
      daysLeft: 3,
      at: { x: 0.5, y: 0.5 },
    },
    'mage-request': {
      typeId: 'quest',
      titleKey: 'gameFrame.events.fixtures.mageRequest',
      artId: 'mage-request',
      daysLeft: 2,
      at: { x: 0.62, y: 0.42 },
    },
  },
};

export const HERO_EVENT_MOCKS_CONFIG: HeroEventMocksConfig = heroEventMocksConfigSchema.parse(RAW_HERO_EVENT_MOCKS_CONFIG);

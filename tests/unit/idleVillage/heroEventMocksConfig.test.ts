import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { HERO_EVENT_MOCKS_CONFIG, heroEventMocksConfigSchema } from '@/balancing/config/idleVillage/heroEventMocksConfig';
import type { HudEvent } from '@/ui/idleVillage/components/gameFrame/HudEventLedger';

describe('hero event mock catalog (PLAN-143 T-001)', () => {
  it('is schema-valid and carries the four mock events with separate runtime/art ids', () => {
    expect(heroEventMocksConfigSchema.parse(HERO_EVENT_MOCKS_CONFIG)).toEqual(HERO_EVENT_MOCKS_CONFIG);
    expect(Object.keys(HERO_EVENT_MOCKS_CONFIG.events)).toEqual([
      'mock-invasion',
      'castle-siege',
      'knights-tournament',
      'mage-request',
    ]);
    expect(HERO_EVENT_MOCKS_CONFIG.events['mock-invasion']).toMatchObject({
      typeId: 'threat',
      artId: 'invasion',
      theatre: 'goblin-invasion',
    });
    expect(HERO_EVENT_MOCKS_CONFIG.theatre).toMatchObject({
      triggerEventId: 'mock-invasion',
      autoConfirmDelayMs: 1800,
      handoffDelayMs: 120,
      audioEnabled: false,
    });
    expect(HERO_EVENT_MOCKS_CONFIG.events['knights-tournament'].typeId).toBe('visit');
    expect(HERO_EVENT_MOCKS_CONFIG.events['mage-request'].typeId).toBe('quest');
  });

  it('keeps quiet copy config-first and lets HudEvent carry an optional visual artId', () => {
    expect(HERO_EVENT_MOCKS_CONFIG.quiet).toEqual({
      artId: 'nice-day',
      emptyCopyKey: 'gameFrame.events.empty',
    });
    const row: HudEvent = { id: 'mock-invasion', typeId: 'threat', title: 'unused-in-test', daysLeft: 5, artId: 'invasion' };
    expect(row.artId).toBe('invasion');
  });

  it('has localized fixture copy for every mock title key in the authored locales', () => {
    for (const locale of ['en', 'it-IT']) {
      const json = JSON.parse(readFileSync(`public/locales/${locale}/idleVillage.json`, 'utf8'));
      const fixtures = json.gameFrame.events.fixtures;
      for (const event of Object.values(HERO_EVENT_MOCKS_CONFIG.events)) {
        const key = event.titleKey.split('.').at(-1)!;
        expect(fixtures[key], `${locale}:${event.titleKey}`).toBeTypeOf('string');
      }
    }
  });
});

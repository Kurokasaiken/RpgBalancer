/**
 * Time of day on /game is config-driven (Director 2026-11-11: «tutti quei valori devono essere governati da config, se c'è
 * scritto da 1 altra parte hardcoded è un errore»). The curve, max speed and speeds come from gameFrameConfig.
 */
import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import { ambientForPhase, continuousDayFraction, nightShownAt, offeredSpeeds, seaGlintOpacity, seaGlintX, skyWheelScrollPx, skyWheelStarsOpacity } from '@/ui/idleVillage/config/timeOfDay';

const TOD = DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map;

describe('time of day (config-driven)', () => {
  it('day starts in full light and ends at the configured night light', () => {
    expect(ambientForPhase(TOD, true, 0).light).toBe(1);
    expect(ambientForPhase(TOD, true, 1).light).toBeCloseTo(TOD.nightLight);
  });

  it('a different nightLight in the config changes the curve (no literal in the code)', () => {
    const darker = { ...TOD, nightLight: 0.2 };
    expect(ambientForPhase(darker, true, 1).light).toBeCloseTo(0.2);
    expect(ambientForPhase(darker, false, 0).light).toBeCloseTo(0.2);
  });

  it('dusk turns amber before nightfall and the amber fades at the end of the phase', () => {
    expect(ambientForPhase(TOD, true, TOD.curve.duskWarmPeak).warm).toBeCloseTo(1);
    expect(ambientForPhase(TOD, true, 1).warm).toBeCloseTo(0);
  });

  it('the night shows up to the configured speed only', () => {
    expect(nightShownAt(TOD, TOD.maxSpeed)).toBe(true);
    expect(nightShownAt(TOD, TOD.maxSpeed * 2)).toBe(false);
  });

  it('offered speeds are the configured list capped by the engine max', () => {
    expect(offeredSpeeds(DEFAULT_GAME_FRAME_CONFIG.gamePage.speeds, 5)).toEqual([1, 2, 4]);
  });

  it('/game opens paused and hides nav labels by config', () => {
    expect(DEFAULT_GAME_FRAME_CONFIG.gamePage.startPaused).toBe(true);
    expect(DEFAULT_GAME_FRAME_CONFIG.gamePage.navShowLabels).toBe(false);
  });
});


describe('sky wheel — one continuous clock', () => {
  it('maps day and night progress onto one continuous day fraction', () => {
    expect(continuousDayFraction(true, 0, 40, 20)).toBe(0);
    expect(continuousDayFraction(true, 1, 40, 20)).toBeCloseTo(40 / 60);
    expect(continuousDayFraction(false, 0, 40, 20)).toBeCloseTo(40 / 60);
    // The exact phase boundary is also 0 of the next cycle: the wrap is continuous, never a jump backwards mid-cycle.
    expect(continuousDayFraction(false, 1, 40, 20)).toBe(0);
  });

  it('wraps the same instant to the same scroll after reload', () => {
    const cycle = continuousDayFraction(false, 0.5, 40, 20);
    expect(skyWheelScrollPx(cycle, 1024)).toBeCloseTo(skyWheelScrollPx(cycle, 1024));
    expect(skyWheelScrollPx(1, 1024)).toBe(0);
  });

  it('stars fade in only as the world darkens', () => {
    const cfg = DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map.skyWheel;
    expect(skyWheelStarsOpacity(1, cfg.stars)).toBe(0);
    expect(skyWheelStarsOpacity(DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map.nightLight, cfg.stars)).toBeCloseTo(cfg.stars.maxOpacity);
  });
});

describe('sea glint — clock-driven return of the same clock', () => {
  it('moves monotonically across the world and wraps only while off-map', () => {
    expect(seaGlintX(0, 2752, 520, 620)).toBeLessThan(0);
    expect(seaGlintX(0.5, 2752, 520, 620)).toBeGreaterThan(seaGlintX(0.25, 2752, 520, 620));
    expect(seaGlintX(0.999, 2752, 520, 620)).toBeGreaterThan(2752);
    expect(seaGlintX(1, 2752, 520, 620)).toBe(seaGlintX(0, 2752, 520, 620));
  });

  it('is warm-led at dawn/dusk, silver-led at night and silent in full daylight', () => {
    const cfg = { warmPeakOpacity: 0.18, nightPeakOpacity: 0.24, fullNightAtLight: 0.55 };
    expect(seaGlintOpacity(0.7, 1, cfg)).toBeCloseTo(0.18);
    expect(seaGlintOpacity(0.35, 0, cfg)).toBeCloseTo(0.24 * (0.2 / 0.55));
    expect(seaGlintOpacity(1, 0, cfg)).toBe(0);
  });
});

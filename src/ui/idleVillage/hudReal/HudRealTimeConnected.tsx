/**
 * HudRealTimeConnected — binds HudRealTime to the real game state (PLAN-112 F4.1). Read-only on the store plus the SAME two actions the game
 * page uses (`setSpeedMultiplier`, `pauseGame`/`resumeGame` with source 'user'). Mechanics are not changed; no keys are bound here.
 * `locked` mirrors `timeInputLocked` of the game page (quest window and menus): the caller passes it, as the page does.
 */
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { useMinimalGameplayWithIdleVillageConfig } from '@/store/useMinimalGameplay';
import { HudRealTime } from './HudRealTime';
import { TIME_SLIM_BAR } from './timeSlimGeometry';
const TIME_SLIM_CONTROLLESS_ASSET = '/assets/ui/hud-real/time/bar-slim-controlless.webp';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import { continuousDayFraction, offeredSpeeds, skyWheelStarsOpacity } from '@/ui/idleVillage/config/timeOfDay';

export function HudRealTimeConnected({ locked = false, slim = false, skyWheel: skyWheelProp, phasePreview }: { locked?: boolean; /** R-339/T6: the slim day banner of the left-shifted top chrome. */ slim?: boolean; skyWheel?: ComponentProps<typeof HudRealTime>["skyWheel"]; /** Dev `?tod=` witness only: makes dial and world read the same preview instant. */ phasePreview?: { isDayPhase: boolean; cycleProgress: number } }) {
  const { t } = useTranslation('idleVillage');
  const gameplay = useMinimalGameplayWithIdleVillageConfig();
  const { state, config } = gameplay;
  const available = offeredSpeeds(DEFAULT_GAME_FRAME_CONFIG.gamePage.speeds, config.loop.maxSpeedMultiplier);
  const onChange = (s: number) => { if (locked) return; gameplay.setSpeedMultiplier(s); if (state.isPaused) gameplay.resumeGame('user'); };
  const onTogglePause = () => { if (locked) return; if (state.isPaused) gameplay.resumeGame('user'); else gameplay.pauseGame('user'); };
  const effectiveIsDayPhase = phasePreview?.isDayPhase ?? state.isDayPhase;
  const effectiveCycleProgress = phasePreview?.cycleProgress ?? state.cycleProgress;
  const dayNightCycle = config.globalRules.dayNightCycle;
  const skyCfg = DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map.skyWheel;
  const skyWheel = skyWheelProp ?? {
    ...skyCfg,
    cycleFraction: continuousDayFraction(effectiveIsDayPhase, effectiveCycleProgress, dayNightCycle.dayTimeUnits, dayNightCycle.nightTimeUnits),
    starOpacity: skyWheelStarsOpacity(
      effectiveIsDayPhase ? 1 - (1 - DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map.nightLight) * effectiveCycleProgress : DEFAULT_GAME_FRAME_CONFIG.timeOfDay.map.nightLight,
      skyCfg.stars,
    ),
  };
  return (
    <HudRealTime
      dayLabel={`${t(effectiveIsDayPhase ? 'gameFrame.status.dayLabel' : 'gameFrame.status.nightLabel')} ${state.currentDay + 1}`}
      isDayPhase={effectiveIsDayPhase}
      cycleProgress={effectiveCycleProgress}
      isPaused={state.isPaused}
      locked={locked}
      speed={{ multiplier: state.speedMultiplier, available, onChange, onTogglePause }}
      labels={{
        pause: t('gameFrame.speed.pause'), resume: t('gameFrame.speed.resume'), speedGroup: t('gameFrame.speed.ariaLabel'),
        speed: (s) => `${t('gameFrame.speed.ariaLabel')} ×${s}`, spaceKey: t('gameFrame.speed.spaceKey'), paused: t('gameFrame.speed.paused'),
      }}
      skyWheel={skyWheel}
      bar={slim ? TIME_SLIM_BAR : undefined}
      asset={slim ? TIME_SLIM_CONTROLLESS_ASSET : undefined}
      dial={slim ? DEFAULT_GAME_FRAME_CONFIG.timeOfDay.dialSlim : undefined}
    />
  );
}

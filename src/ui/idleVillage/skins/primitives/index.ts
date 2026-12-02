/**
 * Skin role primitives — declare a UI role, inherit the active skin.
 *
 * Wrap a subtree in <SkinScope> and use these instead of raw <button>/<h1>…
 * to guarantee V9 (or any active preset) styling without hardcoding colors.
 * The scope's CSS lives in `../skinScope.css` (imported globally in main.tsx).
 */
export { SkinScope, type SkinScopeProps } from './SkinScope';
export { HudPanel, type HudPanelProps } from './HudPanel';
export { HudPlaque, type HudPlaqueProps, type HudPlaqueShape } from './HudPlaque';
export { PanelFrameOrnaments, type PanelFrameOrnamentsProps } from './PanelFrameOrnaments';
export { HudScrollBand, type HudScrollBandProps } from './HudScrollBand';
export { HudScrollBandX, type HudScrollBandXProps } from './HudScrollBandX';
export { SkinTitle, type SkinTitleProps } from './SkinTitle';
export { SkinButton, type SkinButtonProps, type SkinButtonVariant } from './SkinButton';
export { SkinCloseButton, type SkinCloseButtonProps } from './SkinCloseButton';
export { SkinBadge, type SkinBadgeProps } from './SkinBadge';
export {
  WanderlustStatBar as MaterialStatBar,
  type WanderlustStatBarProps as MaterialStatBarProps,
  type StatBarVariant as MaterialStatBarVariant,
  type StatBarSize as MaterialStatBarSize,
} from '@/ui/wanderlust-surface/layout/WanderlustStatBar';
export { setHudBandPx, useHudBandPx, DEFAULT_HUD_BAND_PX } from './hudBand';
export {
  Letterbox,
  type LetterboxProps,
  EdgeFlash,
  type EdgeFlashProps,
  TypewriterText,
  type TypewriterTextProps,
  DamageFloater,
  type DamageFloaterProps,
  TextFloater,
  fxForBeat,
  useBeatFx,
  prefersReducedMotion,
  type BeatFx,
  CenterApertureReveal,
  type CenterApertureRevealProps,
  StageImpactShake,
  type StageImpactShakeProps,
  PreVerdictBreath,
  type PreVerdictBreathProps,
  KenBurnsDolly,
  type KenBurnsDollyProps,
  JCutStage,
  type JCutStageProps,
} from './cinemaFx';
export { PaintedScrollTrack } from './PaintedScrollTrack';

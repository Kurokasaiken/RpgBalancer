import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { traceBoundaryLoops, simplifyLoop } from './regionOutline';
import {
  Application,
  Assets,
  Container,
  Graphics,
  Mesh,
  MeshGeometry,
  MeshPlane,
  Rectangle,
  Shader,
  Sprite,
  Texture,
  TilingSprite,
  DisplacementFilter,
  AlphaFilter,
  extensions,
  MeshPipe,
} from 'pixi.js';
// Registers MeshPipe — without this subpath init every Mesh/MeshPlane is silently
// skipped by the render pipe lookup and crashes validateRenderables (renderPipes['mesh']).
import 'pixi.js/mesh';
import { KEEP_GLOBAL_RESOURCES } from './pixiDestroy';

extensions.add(MeshPipe);
import { createRefractionNoise, createSeabedArt } from './seabedTexture';
import { isMapFitTestRuntime, SEA_QUAD_PAD } from './mapFitRuntime';
import {
  getMobileFitConfig,
  isMobileFitViewport,
  resolveEffectiveZoomBounds,
} from '@/balancing/config/idleVillage/mobileFitConfig';
import { Mappa2SecondaryWaterSchema, type Mappa2SecondaryWater } from '../config/mappa2SecondaryWaterConfig';
import { parseMappa2AmbientDirector } from '../config/mappa2AmbientDirectorConfig';
import { seaGlintOpacity, seaGlintX, washGradeFor } from '../config/timeOfDay';
import { parseMappa2Fauna, type Mappa2StormoConfig } from '../config/mappa2FaunaConfig';
import { AmbientDirector, DEFAULT_AMBIENT_DIRECTOR_CONFIG, type AmbientDirectorConfig, type ShoalZone, type TakeoffZone } from './ambient/ambientDirector';
import { StormoAdapter } from './ambient/ambientStormo';
import { ShoalAdapter } from './ambient/ambientShoal';
import { Mappa2SeaLifeSchema } from '../config/mappa2SeaLifeConfig';
import { mountRegionalWeather } from './regionalWeatherOverlay';
import { mountVillageZone } from './villageZoneOverlay';
import { DEFAULT_TILE_BUDGET, mountBaseTiles, type TileBudget } from './baseTiles';

/** PLAN-094: deep-merge the lab ambient config over director defaults. */
const mergeAmbientDirectorConfig = (over?: Partial<AmbientDirectorConfig>): AmbientDirectorConfig => ({
  ...DEFAULT_AMBIENT_DIRECTOR_CONFIG,
  ...over,
  families: {
    shoal: { ...DEFAULT_AMBIENT_DIRECTOR_CONFIG.families.shoal, ...over?.families?.shoal },
    stormo: { ...DEFAULT_AMBIENT_DIRECTOR_CONFIG.families.stormo, ...over?.families?.stormo },
  },
  rare: { ...DEFAULT_AMBIENT_DIRECTOR_CONFIG.rare, ...over?.rare },
});
import { useWorldSurface } from '@/ui/idleVillage/hooks/useWorldSurface';
import { atmosphereAssets } from '@/ui/idleVillage/config/atmosphereAssets';
import { buildMarksFromPoints, defaultSeaMarksConfig, SEA_MARKS_SEED } from '@/ui/idleVillage/config/seaMarksConfig';
import { seaWonderCatalog, wonderSpawnDefaults } from '@/ui/idleVillage/config/seaWonders';
import { DEFAULT_SEA_PATTERN_CONFIG, type SeaPatternConfig } from '@/ui/idleVillage/components/WorldSurfaceSeaPatternOverlay';
import { DEFAULT_COAST_FOAM_CONFIG, type CoastFoamConfig } from '@/ui/idleVillage/components/WorldSurfaceCoastFoam';
import type { WorldSurfaceSafeFit as KitSafeFit } from '@/ui/idleVillage/frozen/kits/worldSurfaceKit';

/** The kit's safe-fit plus extra open sea above and below (the kit only extends it sideways). */
export type WorldSurfaceSafeFit = KitSafeFit & { seaMarginYPx?: number };

/**
 * SPIKE (2026-10-01) — the /game-frame world drawn in ONE WebGL canvas with PixiJS:
 * base layers, mirrored sea margins, the open-sea pattern and the coastal foam as
 * shaders, painted waves, sea marks, cloud shadows, birds and clouds as sprites. Pan/zoom move one
 * container; nothing is re-rasterised. Effects reuse the DOM renderer's configs and
 * shader math so the two can be compared like for like.
 *
 * Not wired yet: POIs/anchors, regions, event shrouds, debug panel, cloud parallax.
 */
export interface PixiWorldMapEffects {
  seaPattern: boolean;
  coastFoam: boolean;
  waves: boolean;
  seaMarks: boolean;
  cloudShadows: boolean;
  birds: boolean;
  clouds: boolean;
  seabed: boolean;
  wonders: boolean;
  landLife: boolean;
  /** Upscale-lab pilot: swap canopy textures for the LP+HP detailed variants where they exist (falls back per-canopy). */
  canopyDetail?: boolean;
  /** Upscale-lab: mount the 2x repainted base (`base_flat.hi.webp`) and hide the painted overlays that would cover it. */
  hiRes?: boolean;
}

/** A territory of the id map (`scripts/bake-region-ids.py`). `center` is a fraction of the world canvas. */
export interface PixiRegion {
  id: string;
  index: number;
  center: [number, number];
}

/** What the pointer is over: the region and where the pointer is, in px relative to the map. */
export interface PixiRegionHover {
  region: PixiRegion;
  x: number;
  y: number;
}

/** Look-and-feel numbers of the map the Tuning panel can change live. */
export interface PixiMapTune {
  /** Multiplier on how far each cloud layer slides against the ground when the camera pans (0 = glued). */
  cloudParallax: number;
  /** Multiplier on how much a cloud swells, narrows and tilts as it drifts (0 = rigid). */
  cloudMorph: number;
  /** Opacity multiplier of the village smoke (0 = off). */
  smokeAmount: number;
  /** Seconds between two sea wonders surfacing (kraken, whale, ship): the shortest wait; the longest is 1.9x. */
  wonderEveryS: number;
  /** How far (world px) the painted sea's edge colour holds before sinking into deep water. */
  deepSeaFadePx: number;
  /** Open-water colour the margin fades to (default {@link DEEP_SEA_COLOR}, tuned to the old map's navy). */
  deepSeaColor?: string;
  /** Far 'fog of the unexplored' colour (default {@link DEEP_SEA_FOG}). */
  deepSeaFog?: string;
  /** How far (world px) the forest canopies sway in the wind; 0 keeps them still. */
  forestSway: number;
  /** Speed multiplier of the wind over the forests (1 = a gust every ~8 s). */
  forestSwaySpeed: number;
  /** Thickness of a hovered territory's ink border, in world px. */
  regionLinePx: number;
  /** Seconds a territory must be hovered before it lights up and shows its name. */
  regionHoverDelayS: number;
  /** No two waves or sea marks play closer than this (world px). */
  markSpacingPx: number;
}

export const DEFAULT_MAP_TUNE: PixiMapTune = {
  cloudParallax: 1,
  cloudMorph: 1,
  smokeAmount: 1,
  wonderEveryS: 600,
  deepSeaFadePx: 650,
  forestSway: 4,
  forestSwaySpeed: 1,
  regionLinePx: 14,
  regionHoverDelayS: 1,
  markSpacingPx: 900,
};

/** Boot phases the map reports while building the world (PLAN-031 T-A2). */
export type PixiBootPhase = 'assets' | 'build' | 'warmup' | 'ready';
/** Progress emitted while the map preloads and builds the scene; `total` may grow as late asset lists resolve. */
export interface PixiBootProgress {
  phase: PixiBootPhase;
  loaded: number;
  total: number;
}

export interface PixiWorldMapProps {
  /** Bump this number to make a sea wonder surface now (Director button). */
  wonderRequest?: number;
  /**
   * Time of day as a grade over the whole map: `light` 1 = full day, 0 = deepest night; `warm` 0-1 = the amber of
   * dawn and dusk. The map eases toward it over a few seconds; omit for plain daylight.
   */
  ambient?: { light: number; warm: number };
  /** Live look-and-feel numbers (defaults in `DEFAULT_MAP_TUNE`). */
  tune?: Partial<PixiMapTune>;
  manifestPath: string;
  hiddenLayerIds?: string[];
  safeFit?: WorldSurfaceSafeFit;
  /**
   * Sea reach in world px for cover-fit pages that pass no `safeFit` (R-331): how far the camera may
   * travel past the painted canvas. It only widens the coverage floor and the sea the camera can
   * wander into — the resting fit stays the plain cover fit. An explicit margin wins over the
   * safe-fit margins when both are present.
   */
  seaMargin?: { xPx: number; yPx: number };
  recenterSignal?: number;
  /** Glide the camera to a point (fractions of the world canvas, 0-1); `n` makes a repeat request on the same point count. `zoom` overrides the glide's target zoom — without it the glide zooms in to `max(cam.zoom, floor*1.5)`. */
  focusRequest?: { x: number; y: number; n: number; zoom?: number } | null;
  /** Step zoom from page chrome (map +/− controls): `factor` multiplies the camera zoom about the viewport centre; `n` re-triggers repeats on the same factor. */
  zoomRequest?: { factor: number; n: number } | null;
  /** Emits `{ zoom }` on every camera apply where the zoom changed — lets HUD chrome render a live zoom readout without polling a test seam. */
  onCameraState?: (cam: { zoom: number }) => void;
  effects?: Partial<PixiWorldMapEffects>;
  /** Overrides every cloud band's shadow opacity (the generated bands ship at 2-4%, which is invisible). */
  cloudShadowOpacity?: number;
  /** Where a cloud's shadow falls relative to the cloud, in world px (light from the top-left: down and right). A zero offset hides the shadow under its own cloud. */
  cloudShadowOffset?: { x: number; y: number };
  /** Cloud drift speed multiplier (the generated bands cross the world in 12-35 minutes). */
  cloudSpeed?: number;
  /** Global visibility multiplier for the drifting cloud sprites, independent from their cast shadows. */
  cloudOpacityScale?: number;
  /** Tint applied to the drifting cloud sprites (`#ffffff` leaves the painted art untouched). */
  cloudTint?: string;
  /** Signed base-water tone: negative darkens the painted sea, positive lightens it. */
  seaTone?: number;
  /** Baked multiply sheet (white = untouched) that darkens the northern rock; `opacity` 0-1 blends it in. Omit to skip loading it. */
  mountainShade?: { url: string; opacity: number };
  /** Baked clarity (unsharp-on-L) plate of the northern massif, normal blend over the painting; `opacity` 0-1 blends it in. Director ruling 2026-11-02 fork C. */
  mountainClarity?: { url: string; opacity: number };
  /**
   * Baked sea grade as two sheets over the painting (multiply + additive, water only); `opacity` 0-1 blends it in.
   * `addScale` is how the additive sheet is stored: 2 (default) = x2, drawn at alpha 0.5; 1 = stored as is (the
   * combined /game grade, whose add reaches 0.92 and would clip at x2).
   */
  seaGrade?: { multUrl: string; addUrl: string; opacity: number; addScale?: number };
  /**
   * Night «luna e torce» (Director 2026-11-11): multiply + additive plates over the whole world, faded in by the time
   * of day (`ambient.light`: 1 = day, 0.35 = deepest night). When set, the old uniform night wash stays off.
   */
  nightLight?: {
    multUrl: string; addUrl: string; bioAUrl?: string; bioBUrl?: string;
    /** All tuning comes from `gameFrameConfig.timeOfDay.map.plates` (no literals here). */
    easePerFrame: number; fullNightAt: number;
    lightsBreath: { depth: number; freqA: number; freqB: number };
    bio: { startAt: number; floor: number; speed: number };
  };
  /** PLAN-137 northern sky wheel: painted sky inside the northern sea mask, driven by the same continuous game clock as the Time dial. */
  skyWheel?: {
    baseUrl: string;
    starsUrl: string;
    maskUrl: string;
    tileWidthPx: number;
    heightPx: number;
    scrollTilesPerCycle: number;
    /** Continuous 0..1 fraction of the full day+night cycle. */
    cycleFraction: number;
    /** Runtime star visibility, derived from ambient light. */
    starOpacity: number;
    /** Broken sun/moon glitter clipped to the same sea mask; driven by the identical cycle fraction. */
    seaGlint?: {
      url: string;
      widthWorldPx: number;
      heightWorldPx: number;
      topWorldPx: number;
      travelMarginWorldPx: number;
      warmPeakOpacity: number;
      nightPeakOpacity: number;
      fullNightAtLight: number;
    };
    /** False hides the wheel without rebuilding the world. */
    enabled?: boolean;
  };
  /**
   * GPU-budget options (2026-11-10, /game). Read once at boot. Each one trades a few levels of 8-bit precision in a
   * map effect for a full-world texture fewer or smaller; the lab omits them and stays on the full-size sources.
   * - `halfDistanceMasks`: coast/land distance fields at half resolution (`*.half.webp`, smooth fields) for the surf.
   * - `halfSeaTile`: the open-sea line tile at half resolution (`fx/sea_pattern_tile.half.png`); caustics keep their size.
   * - `foamBaseFromDisplayed`: the surf re-samples the painting the map actually shows (canopy-free base) instead of
   *   loading the full `base_flat.webp` a second time.
   * - `halfFoamMasks` / `halfSeaField` (PLAN-115 mobile profile): the surf plates (`foam_clean`, `foam_strokes`) and the
   *   packed sea field (`sea_zones`) at half resolution (`*.half.webp`, `scripts/build-mappa2-mobile-assets.py`).
   */
  gpuLight?: { halfDistanceMasks?: boolean; halfSeaTile?: boolean; foamBaseFromDisplayed?: boolean; halfFoamMasks?: boolean; halfSeaField?: boolean };
  /**
   * PLAN-115: hi-res LAND under the approved overlays (unlike `effects.hiRes`, which hides every other layer). Read once
   * at boot and only on the canopy path (canopy-free base + swaying cut-outs): `baseFile` replaces
   * `base_flat.nocanopy.webp` (any resolution — the sprite is sized to the 2752 world), each cut-out loads
   * `<stem>.canopy<canopySuffix>.webp` (falls back to the 2752 one). `revealSeaFile` (decision D2 b, the sea painted in
   * the hi-res base): the sea layer loads this file instead of `Mare.webp` and is drawn ONLY while the seabed reveal
   * is active, so the drag still thins a painted sea of the same colours over the bed. `fullBaseFile`: the base WITH
   * its trees used when the canopy path is off (reduced motion), so that look matches too.
   */
  hiLand?: { baseFile: string; canopySuffix: string; revealSeaFile?: string; fullBaseFile?: string };
  /**
   * PLAN-140 F1: base URL for `rc_*` painted layer files when the recomposed
   * pack is active (`<rcRoot>/layers/`). Files not prefixed `rc_` keep
   * resolving against `base/layers/` (canopy cut-outs, canonical names), so
   * canonical art is never repointed. Omit on the canonical look.
   */
  layersBase?: string;
  /**
   * PLAN-115 F3: hi-res cells streamed over the resident base where the camera magnifies it (`./baseTiles`). Read once
   * at boot; omitted = no tiles (the map stays on the resident base).
   */
  baseTiles?: { manifestUrl: string; budget?: Partial<TileBudget> };
  /**
   * Translucent sea: a seabed (ruins, chests) shows through the water and slides slower than the
   * camera, so panning reads as depth. `opacity` is how much of it shows; `parallax` < 1 is its
   * speed against the camera (1 = glued to the map). Omit to keep the sea opaque.
   */
  seabed?: { opacity: number; parallax: number };
  /** Clickable territories: hover lights one up and reports it; a click (not a drag) selects it. Off when omitted. */
  regions?: {
    assetBase: string;
    onHover?: (hover: PixiRegionHover | null) => void;
    onSelect?: (region: PixiRegion) => void;
    /** Pointer position in world px on every move (lab placement tools; R-313). */
    onPointer?: (world: { x: number; y: number }) => void;
  };
  /** Stage colour behind the map; match the sea so seams between sprites cannot show a dark line. */
  stageColor?: string;
  seaPatternConfig?: SeaPatternConfig;
  coastFoamConfig?: CoastFoamConfig;
  /**
   * Waterfall overlay tuning (mappa2 pack). Read from a ref every tick: changing it never
   * rebuilds the world — `enabled: false` just hides the overlay container.
   */
  waterfallConfig?: Partial<PixiWaterfallConfig>;
  secondaryWaterConfig?: Partial<PixiSecondaryWaterConfig>;
  /**
   * Ambient land-life tuning (mappa2 pack, PLAN-093). Read from a ref every
   * tick: `enabled: false` hides the overlay container, never a rebuild.
   */
  landLifeConfig?: Partial<PixiLandLifeConfig>;
  ambientDirectorConfig?: Partial<AmbientDirectorConfig>;
  onStats?: (stats: { textures: number; textureMB: number }) => void;
  /** Real boot progress for the title veil: assets resolve in parallel, then the scene builds. */
  onBootProgress?: (progress: PixiBootProgress) => void;
  /** Fired once the world is built, the camera fitted, textures uploaded and the first frames rendered. */
  onReady?: () => void;
  /** Fired when boot fails, so the veil can show the error instead of hanging at <100%. */
  onBootError?: (message: string) => void;
  /**
   * DOM content pinned to world points (POIs, markers). Each node is centred on its
   * point and kept there by the camera on every pan/zoom, without re-rendering React;
   * it keeps its own screen size, like a map marker.
   */
  anchors?: PixiMapAnchor[];
  /**
   * DOM content laid in world pixels and scaled with the map (unlike `anchors`, which keep their screen
   * size). The box is the manifest canvas; the render prop receives its size. It lets pointer events
   * through, so wrap interactive content in an element with `pointer-events: auto`.
   */
  worldLayer?: (canvas: { width: number; height: number }) => ReactNode;
  /**
   * World-space visual overlays rendered above the map but below the event
   * shroud. Use for map-bound progress marks that should be covered by a
   * world event takeover rather than floating over its curtain.
   */
  worldOverlay?: (canvas: { width: number; height: number }) => ReactNode;
}

export interface PixiMapAnchor {
  id: string;
  /** World pixels, same space as the manifest (`coordinateSystem.canvas`). */
  x: number;
  y: number;
  node: ReactNode;
  /** How much the marker grows when the camera zooms in from the resting fit:
   *  screen scale = (zoom / fitZoom)^exp — 0/omitted keeps constant size. */
  zoomScaleExp?: number;
  /** Optional LOD switch: below this zoomRatio the anchor is tagged
   *  `data-poi-zoom="far"`, at/above `"near"` — markers with LOD-aware CSS
   *  (e.g. Zanara halo) restyle without any React re-render (2026-11-14). */
  zoomLod?: number;
}


/** Live-tunable waterfall overlay contract (PLAN-091). All values apply per-tick, no rebuild. */
export interface PixiWaterfallConfig {
  /** Master switch — false hides the whole overlay container (no world rebuild). */
  enabled: boolean;
  /** Downward scroll speed of the streak layer, in world px/s. */
  flowSpeed: number;
  /** Alpha of the streak layer, 0-1. */
  flowStrength: number;
  /** Impact mist density, 0-1 (fraction of the sprite pool active). */
  mistAmount: number;
  /** Basin ripple density, 0-1 (fraction of the ring pool active). */
  ripples: number;
  /** Intermittent brightness pulse on the impact foam, 0-1. */
  foamPulse: number;
  /** PLAN-092: scroll the painted falls tile instead of white streak overlays. */
  paintedFlow: boolean;
  /** PLAN-092 flipbook cadence, painted poses per second — this is the falls speed. */
  flipFps: number;
  /** Impact splash (expanding foam rings + spray), 0-1. */
  splash: number;
  /** Rainbow rare event peak intensity over the plunge mist, 0-1 (0 = never). */
  rainbow: number;
  /** Average seconds between two rainbows (random wait of 0.6x to 1.4x). */
  rainbowEveryS: number;
  /** Bump this number to make a rainbow appear now (Director button). */
  rainbowRequest: number;
  /** Sinusoidal skew amplitude on the painted layer, radians (cap ~0.03). */
  skewAmp: number;
  /** Skew oscillation frequency, Hz. */
  skewFreq: number;
}

/** Live-tunable secondary water contract (PLAN-095). All values apply per-tick, no rebuild. */
export interface PixiSecondaryWaterConfig {
  /** Master switch — false hides the whole secondary-water container (no world rebuild). */
  riversOn: boolean;
  /** Flow scroll speed multiplier, 0-2 (base speed comes from the contract). */
  riverFlowSpeed: number;
  /** Alpha of the river streak sprites, 0-0.6. */
  riverFlowStrength: number;
  /** Alpha of lake/shallow glints, 0-0.6. */
  lakeShimmer: number;
  /** Alpha of confluence foam pulses, 0-0.6. */
  confluenceFoam: number;
  /** Falls-basin ripple poses per second (the user's speed; 0 = still). */
  basinPosesPerS: number;
  /** Bays and river mouths: poses per second (the user's speed; 0 = still). */
  seaPatchPosesPerS: number;
  /** Open sea below the delta: poses per second (0 = still). */
  deltaSeaPosesPerS: number;
}

const DEFAULT_SECONDARY_WATER_CONFIG: PixiSecondaryWaterConfig = {
  riversOn: true,
  riverFlowSpeed: 1.0,
  riverFlowStrength: 0.24,
  lakeShimmer: 0.22,
  confluenceFoam: 0.25,
  basinPosesPerS: 4,
  seaPatchPosesPerS: 3,
  deltaSeaPosesPerS: 3,
};

const DEFAULT_WATERFALL_CONFIG: PixiWaterfallConfig = {
  enabled: true,
  flowSpeed: 130,
  flowStrength: 0.34,
  mistAmount: 0.45,
  ripples: 0.7,
  foamPulse: 0.3,
  paintedFlow: true,
  flipFps: 42,
  splash: 0.6,
  rainbow: 0.7,
  rainbowEveryS: 150,
  rainbowRequest: 0,
  skewAmp: 0.03,
  skewFreq: 0.7,
};

/** Live-tunable ambient land-life contract (PLAN-093). All values apply per-tick, no rebuild. */
export interface PixiLandLifeConfig {
  /** Master switch — false hides the whole land-life container (no world rebuild). */
  enabled: boolean;
  /** Falling-leaf density, 0-1 (fraction of the leaf pool active). */
  leaves: number;
  /** Drifting mote density, 0-1 (fraction of the mote pool active). */
  motes: number;
  /** Butterfly/insect density, 0-1 (fraction of the flutter pool active). */
  flutter: number;
  /** Global motion-speed multiplier. */
  speed: number;
  /** Global alpha multiplier for every land-life sprite, 0-1. */
  opacity: number;
}

const DEFAULT_LAND_LIFE_CONFIG: PixiLandLifeConfig = {
  enabled: true,
  leaves: 0.45,
  motes: 0.55,
  flutter: 0,
  speed: 1,
  opacity: 0.55,
};

const ALL_EFFECTS: PixiWorldMapEffects = { seaPattern: true, coastFoam: true, waves: true, seaMarks: true, cloudShadows: true, birds: true, clouds: true, seabed: true, wonders: true, landLife: true, canopyDetail: false, hiRes: false };

const VERT = `#version 300 es
in vec2 aPosition;
in vec2 aUV;
out vec2 vUV;
uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
void main() {
  mat3 mvp = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((mvp * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
  vUV = aUV;
}
`;

// Same math as WorldSurfaceSeaPatternOverlay, sampled in world px, masked by sea_mask.
const SEA_PATTERN_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uPattern;
uniform sampler2D uSeaMask;
uniform vec4 uSeaSel; // channel that holds the sea mask: .a of sea_mask.webp, or .r of the packed sea_zones.webp
uniform float uTime;
uniform vec2 uWorld;
uniform vec4 uExtent;
uniform float uPatternScale;
uniform float uLineOpacity;
uniform vec3 uLineColor;
uniform float uMotion;
uniform float uMotionAmount;
uniform float uMotionPeriod;
uniform vec2 uMotionDir;
void main() {
  vec2 w = uExtent.xy + vUV * uExtent.zw;
  vec2 maskUV = w / uWorld;
  // Past the painted canvas the mirrored margins are open water all the way.
  float sea = (maskUV.x < 0.0 || maskUV.y < 0.0 || maskUV.x > 1.0 || maskUV.y > 1.0) ? 1.0 : clamp((dot(texture(uSeaMask, maskUV), uSeaSel) - 0.16) * 1.8, 0.0, 1.0);
  vec2 offset = vec2(0.0);
  if (uMotion > 0.5 && uMotionPeriod > 0.0) {
    offset = uMotionDir * uMotionAmount * sin(uTime * 6.2831853 / uMotionPeriod);
  }
  float a = texture(uPattern, (w + offset) / uPatternScale).a * uLineOpacity * sea;
  outColor = vec4(uLineColor * a, a);
}
`;


/* PLAN-092 option 2: the waterfall column is the PAINTED texture sampled through a
 * warping UV — a vertical pan (two half-phase samples crossfaded so the wrap seam
 * never shows) plus a horizontal wobble that grows toward the bottom of the falls.
 * The painting's own streaks ripple and slide: no synthetic overlay, no repaint.
 * WebGL only (meshOk); the Canvas fallback keeps the sprite overlay. */
const WATERFALL_FLOW_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uBase;
uniform sampler2D uMask;
uniform float uTime;
uniform vec2 uWorld;
uniform vec4 uFlowRect;
uniform float uSpeed;
uniform float uAmp;
uniform float uFreq;
uniform float uOsc;
uniform float uStrength;
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
  float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
void main() {
  vec2 w = uFlowRect.xy + vUV * uFlowRect.zw;
  float m = clamp((texture(uMask, w / uWorld).a - 0.18) * 1.9, 0.0, 1.0) * uStrength;
  if (m <= 0.001) { outColor = vec4(0.0); return; }
  // Stepped time (10fps): painted animation cadence — 60fps fluid reads as CG.
  float t2 = floor(uTime * 10.0) / 10.0;
  // Blurred painting: the static painted streaks die out, so the moving streak
  // field is the only crisp detail — no fighting patterns. Colour/form preserved.
  vec4 base = textureLod(uBase, w / uWorld, 3.5);
  float paintLum = dot(base.rgb, vec3(0.30, 0.59, 0.11));
  // Procedural streak field: anisotropic noise (x ~14, y scaled to world px via
  // uFreq), advected DOWNWARD. Seamless by construction — no wrap, no ghosting.
  // Per-lane speed (shear): each column scrolls at its own velocity — uniform
  // scroll is what reads as a sliding shutter.
  float lane = vnoise(vec2(floor(vUV.x * 22.0) * 0.37, 3.7));
  float laneSpeed = uSpeed * (0.62 + 0.85 * lane);
  float ys = (vUV.y * uFlowRect.w - t2 * laneSpeed) * uFreq;
  float s1 = vnoise(vec2(vUV.x * 11.0, ys * 0.5));
  float s2 = vnoise(vec2(vUV.x * 23.0 + 40.0, ys * 1.3));
  float streak = s1 * 0.68 + s2 * 0.32;
  // Crest brightens, trough darkens — luminance modulation scaled by the
  // painting's own brightness so it stays inside the painting's language.
  float band = (streak - 0.5) * (0.16 + paintLum * 0.14) * 2.0;
  // Edge fade + slight acceleration cue: stronger band contrast near the bottom.
  float depth = smoothstep(0.05, 0.6, vUV.y);
  float shade = 1.0 + band * (0.5 + 0.5 * depth);
  // Micro lateral ripple only (~0.5px) so no sideways translation is perceived.
  float ux = w.x / uWorld.x + sin(vUV.y * 40.0 - t2 * 6.0) * uAmp * 0.08 / uWorld.x;
  float uy = w.y / uWorld.y;
  vec4 c = textureLod(uBase, vec2(ux, uy), 3.5);
  outColor = vec4(mix(c.rgb, c.rgb * shade, m), c.a * m);
}
`;


// The sea beyond the painted canvas: the painted sea's own edge colour (blurred along the edge, so no streaks),
// sinking into a deeper teal and a soft fog the further out it goes. No second copy of the map, no mirrored land.
const DEEP_SEA_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uSea;
uniform sampler2D uSeaMask;
uniform vec4 uSeaSel; // see SEA_PATTERN_FRAG
uniform vec4 uExt;
uniform vec2 uWorld;
uniform vec3 uDeep;
uniform vec3 uFog;
uniform float uFade;
uniform float uBand;
uniform float uTime;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 w = uExt.xy + vUV * uExt.zw;
  vec2 uv = w / uWorld;
  bool inside = uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0;
  // Inside the painted canvas the deep sea only lays a fading veil over open water near the edge, so the two
  // meet in a gradient instead of a rectangle.
  float inner = inside ? min(min(uv.x * uWorld.x, (1.0 - uv.x) * uWorld.x), min(uv.y * uWorld.y, (1.0 - uv.y) * uWorld.y)) : 0.0;
  float veil = inside ? (1.0 - smoothstep(48.0, uBand, inner)) * clamp((dot(textureLod(uSeaMask, uv, 0.0), uSeaSel) - 0.16) * 1.8, 0.0, 1.0) : 1.0;
  if (veil <= 0.001) { outColor = vec4(0.0); return; }
  // Explicit mip 0 everywhere: the uv mapping jumps at the canvas edge, and automatic mip selection there picked a
  // coarser level for one pixel row, drawing a thin dark line.
  vec2 c = clamp(uv, vec2(0.0035), vec2(0.9965));
  bool sideEdge = uv.x < 0.0 || uv.x > 1.0;
  bool capEdge = uv.y < 0.0 || uv.y > 1.0;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  for (int i = -6; i <= 6; i++) {
    float o = float(i) * 0.0035;
    vec4 a = sideEdge ? textureLod(uSea, c + vec2(0.0, o), 0.0) : textureLod(uSea, c + vec2(o, 0.0), 0.0);
    // Pixi uploads textures premultiplied: the rgb is already weighted by its alpha.
    acc += a.rgb;
    wsum += a.a;
    if (sideEdge && capEdge) {
      vec4 b = textureLod(uSea, c + vec2(o, 0.0), 0.0);
      acc += b.rgb;
      wsum += b.a;
    }
  }
  vec3 edge = wsum > 0.5 ? acc / wsum : uDeep;
  float dist = max(max(-uv.x * uWorld.x, (uv.x - 1.0) * uWorld.x), max(-uv.y * uWorld.y, (uv.y - 1.0) * uWorld.y));
  float k = smoothstep(0.0, uFade, dist);
  vec3 col = mix(edge, uDeep, k);
  // Slow drifting darker and lighter swells, so the open water is never a flat fill.
  float swell = vnoise(w * 0.0016 + vec2(uTime * 0.01, -uTime * 0.007)) * 0.6 + vnoise(w * 0.0045 - vec2(uTime * 0.014, 0.0)) * 0.4;
  col *= 0.86 + swell * 0.26;
  // Fog of the unexplored: the far edge of the world fades toward the page colour.
  col = mix(col, uFog, smoothstep(uFade * 0.8, uFade * 2.6, dist) * 0.55);
  outColor = vec4(col * veil, veil);
}
`;


// Same math as WorldSurfaceCoastFoam (crests run in and dissolve before the shore).
const COAST_FOAM_FRAG = `#version 300 es
precision highp float;
in vec2 vUV;
out vec4 outColor;
uniform sampler2D uDist;
uniform sampler2D uClean;
uniform sampler2D uBase;
uniform sampler2D uLand;
uniform sampler2D uStrokes;
uniform sampler2D uZones;
uniform vec4 uZoneSel; // .a of surf_zones.webp, or .g of the packed sea_zones.webp
uniform vec2 uWorld;
uniform float uTime;
uniform float uDMax;
uniform vec3 uFoamColor;
uniform float uStrength;
uniform float uDissolveStart;
uniform float uDissolveEnd;
uniform float uCrestSpeed;
uniform float uSwash;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// Swell comes in sets: 5 strong waves (each its own size), then 2 lull waves.
float waveAmp(float idx, float seg) {
  float k = mod(idx, 7.0);
  return k < 4.5 ? mix(0.6, 1.0, hash(vec2(idx, seg) * 0.137)) : 0.15;
}
void main() {
  // Whitelist (masks/surf_zones.webp alpha, or sea_zones.webp G): no surf on the snow peaks rising from the sea, nor on inland lakes.
  float zone = dot(texture(uZones, vUV), uZoneSel);
  if (zone < 0.004) { outColor = vec4(0.0); return; }
  vec4 t = texture(uDist, vUV);
  vec4 cl = texture(uClean, vUV); // water without the painted surf; alpha = where the surf is painted
  // Pixi uploads textures premultiplied: weighting cl.rgb by its alpha again darkened every plate edge
  // into a dark rim around a cyan blob (Director 2026-11-02, «macchie di sporco»). Work in straight colour.
  vec3 clRgb = cl.rgb / max(cl.a, 1e-4);
  float water = smoothstep(0.45, 0.6, t.g);
  float d = t.r * uDMax;
  vec2 w = vUV * uWorld;
  // The painted surf is gone for good: wherever the clean plate covers it, the shader draws
  // LIVE surf instead — fronts that rush up the coast-distance contours, hold as churning
  // lace, then drain back out. Every stretch of coast runs on its own phase (vnoise(w*0.008))
  // so the bay never flashes in sync. Continuous motion at render rate, no bitmap to slide.
  // Hide it on land pixels too: left visible there, the beach line doubled beside its moving copy.
  float hideA = cl.a;
  // Flow map FIRST — the advected painted image feeds both the travelling water and the surf:
  // the painted white strokes themselves are the foam material (same look, same colour as the
  // painting), carried toward the rocks in a seamless two-phase loop.
  vec3 flowed = vec3(0.0);
  float flowOk = 0.0;
  if (water > 0.01 && d <= 140.0) {
    vec2 e = 1.5 / uWorld;
    vec2 grad = vec2(
      texture(uDist, vUV + vec2(e.x, 0.0)).r - texture(uDist, vUV - vec2(e.x, 0.0)).r,
      texture(uDist, vUV + vec2(0.0, e.y)).r - texture(uDist, vUV - vec2(0.0, e.y)).r);
    float gl = length(grad);
    if (gl > 1e-5) {
      vec2 dir = -grad / gl; // d grows seaward -> -grad d points at the rocks
      vec2 amp = vec2(12.0) / uWorld; // ~12 world px of travel per loop (wider blurs the painted shallow ring)
      float loopT = 6.0;
      float t1 = fract(uTime / loopT);
      float t2 = fract(t1 + 0.5);
      vec2 o1 = (t1 - 0.5) * amp * dir;
      vec2 o2 = (t2 - 0.5) * amp * dir;
      // never pull a land pixel into the water
      if (texture(uDist, vUV + o1).g < 0.5) o1 = vec2(0.0);
      if (texture(uDist, vUV + o2).g < 0.5) o2 = vec2(0.0);
      // cubed: one phase dominates except around the swap — an even mix of two copies 6 px apart
      // blurred the painted lace into a veil (bay detail at 80% of the painting, 2026-11-02).
      float w1 = pow(1.0 - abs(2.0 * t1 - 1.0), 3.0);
      float w2 = pow(1.0 - abs(2.0 * t2 - 1.0), 3.0);
      flowed = (texture(uBase, vUV + o1).rgb * w1 + texture(uBase, vUV + o2).rgb * w2) / (w1 + w2);
      flowOk = 1.0;
    }
  }
  float foamA = 0.0;
  vec3 foamPix = vec3(0.96, 0.99, 1.0);
  // SURF AS EVENTS, NOT A COAT OF WHITE (Director 2026-11-02: «il bianco sempre disegnato», «arriva,
  // si ritira», «prima saliva di più»). Research notes in context/research/2026-11-02-foam-surf:
  //  - swell arrives in SETS: a few strong waves, then a lull of small ones (sets of ~3-7);
  //  - on a steep rock face the wave does not spill, it SLAMS: the water is thrown up the face to
  //    ~2x the wave height (much more for the odd big one), hangs, then drains back down in streaks;
  //  - the foam is a PRODUCT of the impact: born at the waterline, pushed seaward by the backwash,
  //    torn into lace and gone before the next wave — between waves the water is dark again.
  // Per stretch of coast (own phase): wave clock T ~ 9 s, impact at 45% of the wave.
  float segPh = vnoise(w * 0.008) * 0.9;
  float tw = uTime * 0.11 + segPh;
  float wi = floor(tw);
  float cyc = fract(tw);
  float seg = floor(vnoise(w * 0.004) * 6.0);
  float ampNow = waveAmp(wi, seg);
  float hit = step(0.45, cyc);
  float aImp = mix(waveAmp(wi - 1.0, seg), ampNow, hit);          // the wave whose impact we are living after
  float tSince = (hit > 0.5 ? cyc - 0.45 : cyc + 0.55) * 9.0;      // seconds since that impact
  // whitewater holds dense for ~1 s, then dissolves (~0 before the next one); decaying from the first
  // instant it was only ever half there — a grey veil, never the painting's white
  float residual = aImp * (tSince < 1.0 ? 1.0 : exp(-(tSince - 1.0) / 1.8));
  float flash = aImp * exp(-tSince / 0.7);                         // the burst of white right at impact
  float lace = smoothstep(0.45, 0.8, vnoise(w * 0.10 + vec2(uTime * 0.10, -uTime * 0.06))
                               + 0.35 * vnoise(w * 0.028 + vec2(0.0, uTime * 0.05)));
  if (cl.a > 0.003) {
    // incoming wave: a thin white face running shoreward along the distance contours
    float frontD = mix(85.0, 0.0, smoothstep(0.0, 0.45, cyc));
    float bore = ampNow * (1.0 - hit) * exp(-pow((d - frontD) * 0.12, 2.0)) * smoothstep(0.05, 0.2, cyc);
    // backwash: the impact foam spreads seaward and thins, then dissolves
    // the whole breaking zone goes white AT ONCE on impact (starting from the waterline it never showed the
    // painted mass in full), then the backwash carries it a little further out while it dissolves
    float spread = 40.0 + 30.0 * (1.0 - exp(-tSince / 1.4));
    float field = residual * (1.0 - smoothstep(spread * 0.45, spread, d));
    float shore = 1.0 - smoothstep(3.0, 16.0, d);
    // THE FOAM IS THE PAINTING: the painted strokes (uStrokes) carry the white, moving with the flow,
    // but only while a wave has put foam there — never as a permanent coat.
    float strkA = 0.0; vec3 strkC = vec3(0.92, 0.98, 1.0);
    if (flowOk > 0.5) {
      vec2 amp = vec2(12.0) / uWorld;
      float loopT = 6.0;
      float t1 = fract(uTime / loopT);
      float t2 = fract(t1 + 0.5);
      vec2 e2 = 1.5 / uWorld;
      vec2 grad = vec2(
        texture(uDist, vUV + vec2(e2.x, 0.0)).r - texture(uDist, vUV - vec2(e2.x, 0.0)).r,
        texture(uDist, vUV + vec2(0.0, e2.y)).r - texture(uDist, vUV - vec2(0.0, e2.y)).r);
      vec2 dir = -grad / max(length(grad), 1e-6);
      vec2 o1 = (t1 - 0.5) * amp * dir;
      vec2 o2 = (t2 - 0.5) * amp * dir;
      // cubed: one phase dominates except around the swap (an even mix of two copies blurred the lace)
      float w1 = pow(1.0 - abs(2.0 * t1 - 1.0), 3.0);
      float w2 = pow(1.0 - abs(2.0 * t2 - 1.0), 3.0);
      vec4 s1 = texture(uStrokes, vUV + o1);
      vec4 s2 = texture(uStrokes, vUV + o2);
      strkA = (s1.a * w1 + s2.a * w2) / (w1 + w2);
      strkC = (s1.rgb * w1 + s2.rgb * w2) / max(strkA * (w1 + w2), 1e-4); // rgb is premultiplied already
    } else {
      vec4 s0 = texture(uStrokes, vUV); // the waterline itself (beach line on land pixels): strokes stay put
      strkA = s0.a;
      strkC = s0.rgb / max(s0.a, 1e-4);
    }
    // the brushwork's own coverage and colour: saturating it to 1 and pushing it to flat white turned the
    // painted lace into a pale cut-out slab at every impact (2026-11-02)
    float strokes = strkA;
    float wave = max(max(bore, field), flash * shore);
    // the impact churn is on every plate pixel at the waterline, the rock foot included (where the painting
    // had its white): high-frequency froth so it reads as whitewater, not a filled shape
    float froth = smoothstep(0.35, 0.65, vnoise(w * 0.19 + vec2(uTime * 0.4, -uTime * 0.7)) + 0.3 * lace);
    float cov = max(strokes * clamp(wave * 2.2, 0.0, 1.0),                 // painted white, while a wave is here
                    max(water * lace * field * 0.8, froth * flash * shore * 1.2)); // churn of the impact itself
    cov = max(cov, water * bore * 0.7);                                     // the incoming face, thin
    foamPix = mix(strkA > 0.02 ? strkC : vec3(0.93, 0.98, 1.0), vec3(0.98, 1.0, 1.0), 0.25 * clamp(wave, 0.0, 1.0));
    // NOT scaled by the strength slider: the plate removes 100% of the painted surf, so its replacement
    // must be able to reach 100% too — capped at strength*2 (0.68 in the lab) the painting's white could
    // never come back, only a grey-blue veil of it (2026-11-02). The slider keeps driving the crest rings.
    foamA = cl.a * cov;
  }
  // THE SLAM CLIMBS THE ROCK: at impact the water is thrown up the face (fast), hangs, then drains
  // down in streaks. Height scales with the wave: set waves climb far, lull waves barely wet the foot.
  // uLand: R = px-to-sea, G = land flag, B = surf adjacency (baked).
  vec4 lt = texture(uLand, vUV);
  if (lt.g > 0.5 && lt.b > 0.05) {
    float ld = lt.r * uDMax;
    // height follows the face's exposure to the surf (lt.b), as the run-up that climbed well did:
    // scaled flat, it painted a thin stack white to the top and drew a line up a sheltered edge.
    // sqrt: the bay's feet sit at adjacency ~0.26 (median), which kept the climb to ~11 px
    float reach = aImp * (26.0 + 34.0 * aImp) * sqrt(lt.b);              // big wave ~30 px median, ~55 px exposed
    // The painting is seen from above at an angle: water reaches a rock only at its FOOT, where the
    // nearest sea lies BELOW on screen. Along the side silhouettes the sea lies beside/behind the rock —
    // climbing there drew a white line up the whole outline of the arch. ld grows away from the sea, so
    // at a foot it grows upward (-y): keep the faces whose distance gradient points up.
    vec2 eL = 5.0 / uWorld; // wide: the 8-bit distance is stepped, a 2 px gradient cut white shards
    vec2 gL = vec2(texture(uLand, vUV + vec2(eL.x, 0.0)).r - texture(uLand, vUV - vec2(eL.x, 0.0)).r,
                   texture(uLand, vUV + vec2(0.0, eL.y)).r - texture(uLand, vUV - vec2(0.0, eL.y)).r);
    float facing = smoothstep(0.1, 0.5, -gL.y / max(length(gL), 1e-5));   // 1 = sea straight below
    reach *= facing;
    // The 8-bit stepped distance field lets the facing gate through in broken fragments on
    // silhouettes whose sea lies behind/beside the rock — and there the spray term alone
    // lit scattered specks on cliff faces (Director 2026-11-02, «piccoli effetti di luce»).
    // Verify the waterline is really below: probe the sea flag in a downward cone at
    // ~the measured sea distance; on those faces every tap stays on land → reach dies.
    float seaBelow = 0.0;
    for (int s = 0; s < 2; s++) {
      float rr = ld * (0.7 + 0.6 * float(s)) + 4.0;
      seaBelow = max(seaBelow, texture(uDist, vUV + vec2(0.0, rr / uWorld.y)).g);
      seaBelow = max(seaBelow, texture(uDist, vUV + vec2(rr * 0.4 / uWorld.x, rr * 0.92 / uWorld.y)).g);
      seaBelow = max(seaBelow, texture(uDist, vUV + vec2(-rr * 0.4 / uWorld.x, rr * 0.92 / uWorld.y)).g);
    }
    reach *= smoothstep(0.3, 0.5, seaBelow);
    if (reach > 2.0 && ld <= reach + 8.0) {
      float rise = smoothstep(0.0, 0.35, tSince);                          // uprush ~0.35 s
      float fall = 1.0 - smoothstep(1.0, 3.0, tSince);                     // hang, then drain
      float ragged = 0.65 + 0.7 * vnoise(vec2(w.x * 0.07 + w.y * 0.03, wi * 3.1));  // tongues, not a ruler line
      float h = reach * ragged * rise * mix(0.25, 1.0, fall);              // the sheet sinks as it drains
      // THE PAINTED FOAM ITSELF CLIMBS: the strokes painted at the foot are carried up the face by h
      // (and slide back down as h sinks) — the real brushwork travelling, not a drawn shape (a procedural
      // body read as flat white shards, 2026-11-02). Two taps stretch the mass into a trail.
      vec4 c1 = texture(uStrokes, vUV + vec2(0.0, h / uWorld.y));
      vec4 c2 = texture(uStrokes, vUV + vec2(0.0, 0.55 * h / uWorld.y));
      // coverage AND colour come from the brushwork (lace with dark gaps); a flat white fill of the
      // stroke footprint read as a pale cut-out slab (2026-11-02)
      float climbA = max(c1.a, 0.8 * c2.a);
      vec3 climbC = (c1.a >= 0.8 * c2.a ? c1.rgb / max(c1.a, 1e-4) : c2.rgb / max(c2.a, 1e-4));
      climbA *= 1.0 - smoothstep(h, h + 5.0, ld);
      // a few flecks of spray thrown past the top at the rush
      float spray = smoothstep(0.62, 0.74, vnoise(w * 0.22 + vec2(0.0, uTime * 1.5)))
                  * (1.0 - smoothstep(h, h + 8.0, ld)) * step(h, ld) * (1.0 - smoothstep(0.3, 0.9, tSince));
      float sheetA = max(climbA, spray);
      if (sheetA * fall > foamA) foamPix = mix(climbC, vec3(0.98, 1.0, 1.0), climbA > spray ? 0.3 : 1.0);
      foamA = max(foamA, clamp(sheetA, 0.0, 1.0) * fall * 0.95);
    }
  }
  // faint crest rings over the open water (as before)
  if (water > 0.01 && d <= 130.0) {
    float u = (d + uTime * uCrestSpeed) / 38.0 + vnoise(w * 0.004) * 1.5;
    float f = fract(u);
    float crest = smoothstep(0.78, 0.9, f) * (1.0 - smoothstep(0.9, 1.0, f));
    crest *= (1.0 - smoothstep(30.0, 110.0, d)) * smoothstep(uDissolveStart, uDissolveEnd, d);
    float lace = smoothstep(0.30, 0.62, vnoise(w * 0.09 + vec2(0.0, uTime * 0.05)));
    foamA = max(foamA, crest * 0.55 * lace * water * uStrength);
  }
  // thin foam reads cyan like the painted strokes; dense foam keeps its painted colour.
  vec3 foamTint = mix(vec3(0.88, 0.97, 1.0), vec3(1.0), smoothstep(0.05, 0.3, foamA));
  vec3 surfCol = foamPix * foamTint * foamA + clRgb * hideA * (1.0 - foamA); // premultiplied (weighted by its alpha)
  float aSurf = foamA + hideA * (1.0 - foamA);
  float aFlow = water * (1.0 - smoothstep(70.0, 110.0, d)) * (1.0 - aSurf) * flowOk;
  vec3 premult = surfCol + flowed * aFlow;
  outColor = vec4(premult, aSurf + aFlow) * zone;
}
`;

/** Extra distance past the sea margin where a cloud starts and ends its crossing. */
const CLOUD_ENTRY_PAD_PX = 200;
/** Open water past the painted sea: its deep colour, the fog of the unexplored, and how far (world px) the edge colour holds. */
const DEEP_SEA_COLOR = '#215c70';
const DEEP_SEA_FOG = '#16394a';
/** Width (world px) of the fade inside the canvas where the deep sea meets the painted sea. */
const DEEP_SEA_BAND_PX = 420;
/* The sea-quad pad lives in `./mapFitRuntime` — it is the renderer-owned constant the
 * CTR-game-005 contract (spec + probe) reads, so it can never drift from the guard. */
/** Cloud layers (far, mid, near): how much further than the ground each slides when the camera pans. */
const CLOUD_PARALLAX = [0.1, 0.22, 0.4] as const;
/* Stacking in the world: the cloud bands sit above the land and above the region rings; the rings sit above the land
 * and below the clouds; the night wash stays over everything. Sorted by zIndex, so the order is explicit, not by the
 * order the layers happened to be added. */
const REGION_RING_Z = 5;
const CLOUD_BAND_Z = 10;
const NIGHT_WASH_Z = 20;
/** Baked rock shade: over the land and canopies, under the region rings and clouds. */
const SKY_WHEEL_Z = 2;
const MOUNTAIN_SHADE_Z = 3;
/** Village roofs where smoke rises (world px), puffs per chimney, and a puff's life. */
const VILLAGE_CHIMNEYS = [
  { x: 2119, y: 1473 },
  { x: 1997, y: 1503 },
  { x: 2254, y: 1525 },
] as const;
const SMOKE_PUFFS = 5;
const SMOKE_LIFE_S = 7;

/** Supersampling of a hovered territory's outline (mask pixels -> outline pixels), so its edge is smooth. */
const REGION_RASTER_SCALE = 2;
/** Colour of a hovered territory's border (ink black, like a board-game province). */
// The HUD's teal (the CTA enamel): the territory outline reads as part of the interface, not as ink.
const REGION_EDGE_RGBA = [27, 83, 96, 255];
/** Douglas–Peucker tolerance for region outlines, in world px: larger = straighter borders. */
const REGION_OUTLINE_SIMPLIFY_PX = 40;
/** Glass globe (hold Alt): how far the map tips toward the pointer, and how far the seabed slides with it (world px). */
const GLOBE_TILT_DEG = 7;
const GLOBE_BED_SHIFT_PX = 140;
/** Pointer dwell before a territory lights up and shows its name. */
/** No two waves or sea marks play at the same time closer than this (world px). */
/** Sea wonders: how often one may surface, how long it stays, how big it is on the map (world px wide). */
const WONDER_LIFETIME_S = 9;
const WONDER_WIDTH_PX = 300;

/** Smooth 0..1 ramp (clamped), for the clouds' birth and dissolve. */
function smoothstep01(x: number): number {
  const v = Math.min(1, Math.max(0, x));
  return v * v * (3 - 2 * v);
}

/** Clouds within this many world px of a map anchor fade to CLOUD_CLEAR_MIN of their opacity. */
const CLOUD_CLEAR_RADIUS_PX = 260;
const CLOUD_CLEAR_MIN = 0.12;

/** Colour and extra softness of a cloud's shadow (on land and sea). */
const CLOUD_SHADOW_COLOR = '#0b1a14';
const CLOUD_SHADOW_BLUR_PX = 10;



const layerUrl = (world: string, file: string) =>
  file.includes('/')
    ? `/assets/atmosphere/${file.split('/').map(encodeURIComponent).join('/')}`
    : `/assets/world/${world}/base/layers/${encodeURIComponent(file)}`;

/** Resolves a file declared by a generated pack against its public pack root. */
const packAssetUrl = (packRoot: string, file: string) =>
  `${packRoot.replace(/\/$/, '')}/${file.replace(/^\//, '')}`;

function quad(w: number, h: number) {
  return new MeshGeometry({
    positions: new Float32Array([0, 0, w, 0, w, h, 0, h]),
    uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
  });
}

function hexToRgb01(hex: string): Float32Array {
  const n = parseInt(hex.slice(1), 16);
  return new Float32Array([((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
}

const smooth = (x: number) => x * x * (3 - 2 * x);
/** Piecewise ease between keyframes, like a CSS keyframe track with ease-in-out. */
function track(p: number, keys: [number, number][]): number {
  if (p <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i += 1) {
    const [p1, v1] = keys[i];
    const [p0, v0] = keys[i - 1];
    if (p <= p1) return v0 + (v1 - v0) * smooth((p - p0) / Math.max(1e-6, p1 - p0));
  }
  return keys[keys.length - 1][1];
}

export function PixiWorldMap({
  manifestPath,
  hiddenLayerIds = [],
  safeFit,
  seaMargin,
  recenterSignal = 0,
  focusRequest = null,
  zoomRequest = null,
  onCameraState,
  effects,
  stageColor = '#0b1a24',
  worldLayer,
  worldOverlay,
  cloudShadowOpacity,
  cloudShadowOffset = { x: 0, y: 0 },
  cloudSpeed = 1,
  cloudOpacityScale = 1,
  cloudTint = '#ffffff',
  seaTone = 0,
  mountainShade,
  mountainClarity,
  seaGrade,
  nightLight,
  skyWheel,
  gpuLight,
  hiLand,
  layersBase,
  baseTiles,
  seabed,
  regions,
  tune: tuneProp,
  ambient,
  wonderRequest = 0,
  seaPatternConfig = DEFAULT_SEA_PATTERN_CONFIG,
  coastFoamConfig = DEFAULT_COAST_FOAM_CONFIG,
  waterfallConfig,
  secondaryWaterConfig,
  landLifeConfig,
  ambientDirectorConfig,
  onStats,
  onBootProgress,
  onReady,
  onBootError,
  anchors = [],
}: PixiWorldMapProps) {
  const { manifest, cameraConfig } = useWorldSurface(manifestPath);
  /* PLAN-140 F1: `rc_*` painted layers resolve under the single rc root
   * (`layersBase`); canonical names (canopy cut-outs, plain layers) keep the
   * `base/layers/` path — identical semantics for both roots. */
  const resolvedLayerUrl = (world: string, file: string) =>
    layersBase && file.startsWith('rc_') ? `${layersBase.replace(/\/$/, '')}/${encodeURIComponent(file)}` : layerUrl(world, file);
  const pack = manifest?.pack;
  const seaMaskUrl = pack ? packAssetUrl(pack.packRoot, pack.maskFiles.sea) : '/assets/atmosphere/terrain/sea_mask.webp';
  const coastDistanceUrl = pack ? packAssetUrl(pack.packRoot, pack.maskFiles.coastDistance) : '/assets/atmosphere/terrain/coast_distance.webp';
  /* GPU budget (2026-11-10): packs that ship `sea_zones.webp` (R = sea mask alpha, G = surf zones alpha, opaque) let
   * the sea veil, sea pattern, seabed and coast surf share ONE texture instead of two alpha-only masks. Shaders read
   * the channel through a selector, so every sample equals the alpha it replaces. Packs without it keep the masks. */
  const seaZonesUrl = pack?.maskFiles.seaZones ? packAssetUrl(pack.packRoot, pack.maskFiles.seaZones) : null;
  const seaFieldUrl = seaZonesUrl ? (gpuLight?.halfSeaField ? seaZonesUrl.replace('.webp', '.half.webp') : seaZonesUrl) : seaMaskUrl;
  const halfSeaTile = Boolean(gpuLight?.halfSeaTile && pack);
  const seaTileUrl = halfSeaTile && pack ? packAssetUrl(pack.packRoot, 'fx/sea_pattern_tile.half.png') : '/assets/world/wanderlust/base/layers/sea_pattern_tile.png';
  const halfDistanceMasks = Boolean(gpuLight?.halfDistanceMasks && pack);
  const foamBaseFromDisplayed = Boolean(gpuLight?.foamBaseFromDisplayed && pack);
  const seaSel = new Float32Array(seaZonesUrl ? [1, 0, 0, 0] : [0, 0, 0, 1]);
  /** Byte offset of the sea mask inside an RGBA pixel of `seaFieldUrl` (CPU readers). */
  const seaFieldByte = seaZonesUrl ? 0 : 3;
  const pointsUrl = pack ? packAssetUrl(pack.packRoot, pack.anchorFiles.points) : '/assets/atmosphere/terrain/points.json';
  const canopyManifestUrl = pack ? undefined : '/assets/world/wanderlust/base/manifest.json';
  const cloudBands = pack?.cloudBands.length ? pack.cloudBands : atmosphereAssets.clouds;
  const cloudAssetUrl = (file: string) => pack ? packAssetUrl(pack.packRoot, file) : `/assets/atmosphere/${file}`;
  const hostRef = useRef<HTMLDivElement>(null);
  const refitRef = useRef<(() => void) | null>(null);
  /** Anchors the clouds must clear: read every frame, so POIs that come and go need no map rebuild. */
  const anchorsRef = useRef(anchors);
  anchorsRef.current = anchors;
  const tuneRef = useRef<PixiMapTune | null>(null);
  if (!tuneRef.current) tuneRef.current = { ...DEFAULT_MAP_TUNE, ...tuneProp };
  Object.assign(tuneRef.current, DEFAULT_MAP_TUNE, tuneProp);
  const seaPatternConfigRef = useRef(seaPatternConfig);
  seaPatternConfigRef.current = seaPatternConfig;
  const coastFoamConfigRef = useRef(coastFoamConfig);
  coastFoamConfigRef.current = coastFoamConfig;
  const waterfallConfigRef = useRef<PixiWaterfallConfig>({ ...DEFAULT_WATERFALL_CONFIG, ...waterfallConfig });
  waterfallConfigRef.current = { ...DEFAULT_WATERFALL_CONFIG, ...waterfallConfig };
  const secondaryWaterConfigRef = useRef<PixiSecondaryWaterConfig>({ ...DEFAULT_SECONDARY_WATER_CONFIG, ...secondaryWaterConfig });
  secondaryWaterConfigRef.current = { ...DEFAULT_SECONDARY_WATER_CONFIG, ...secondaryWaterConfig };
  const landLifeConfigRef = useRef<PixiLandLifeConfig>({ ...DEFAULT_LAND_LIFE_CONFIG, ...landLifeConfig });
  landLifeConfigRef.current = { ...DEFAULT_LAND_LIFE_CONFIG, ...landLifeConfig };
  const ambientDirectorConfigRef = useRef<AmbientDirectorConfig>(mergeAmbientDirectorConfig(ambientDirectorConfig));
  ambientDirectorConfigRef.current = mergeAmbientDirectorConfig(ambientDirectorConfig);
  /** PLAN-108: fauna.json stormo cadence — composed over the lab merge in the director's cfg getter. */
  const faunaStormoRef = useRef<Mappa2StormoConfig | null>(null);
  const cloudOpacityScaleRef = useRef(cloudOpacityScale);
  cloudOpacityScaleRef.current = cloudOpacityScale;
  const cloudTintRef = useRef(cloudTint);
  cloudTintRef.current = cloudTint;
  const seaToneRef = useRef(seaTone);
  seaToneRef.current = seaTone;
  const mountainShadeRef = useRef(mountainShade);
  mountainShadeRef.current = mountainShade;
  const mountainShadeUrl = mountainShade?.url;
  const mountainClarityRef = useRef(mountainClarity);
  mountainClarityRef.current = mountainClarity;
  const mountainClarityUrl = mountainClarity?.url;
  const seaGradeRef = useRef(seaGrade);
  const nightLightRef = useRef(nightLight);
  nightLightRef.current = nightLight;
  const nightMultUrl = nightLight?.multUrl;
  const nightAddUrl = nightLight?.addUrl;
  const nightBioAUrl = nightLight?.bioAUrl;
  const nightBioBUrl = nightLight?.bioBUrl;
  const skyWheelRef = useRef(skyWheel);
  skyWheelRef.current = skyWheel;
  seaGradeRef.current = seaGrade;
  const seaGradeMultUrl = seaGrade?.multUrl;
  const seaGradeAddUrl = seaGrade?.addUrl;
  const forcedWonderRef = useRef(wonderRequest);
  forcedWonderRef.current = wonderRequest;
  const ambientRef = useRef(ambient);
  ambientRef.current = ambient;
  const regionsRef = useRef(regions);
  regionsRef.current = regions;
  const regionsOn = !!regions;
  // Boot callbacks live in refs: a new identity must never rebuild the world.
  const onBootProgressRef = useRef(onBootProgress);
  onBootProgressRef.current = onBootProgress;
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;
  const onBootErrorRef = useRef(onBootError);
  onBootErrorRef.current = onBootError;
  /* Panel toggles change only the fit insets (roster/ledger widths): keep the
   * latest fit in a ref so `refit()` reads it live, and only a margin change
   * (camera bounds) rebuilds the world — not every open/close (PLAN-031 T-A4). */
  const safeFitRef = useRef(safeFit);
  safeFitRef.current = safeFit;
  const focusRef = useRef<((x: number, y: number, zoom?: number) => void) | null>(null);
  const zoomRef = useRef<((factor: number) => void) | null>(null);
  const onCameraStateRef = useRef(onCameraState);
  onCameraStateRef.current = onCameraState;
  const anchorLayerRef = useRef<HTMLDivElement>(null);
  const worldBoxRef = useRef<HTMLDivElement>(null);
  const worldOverlayBoxRef = useRef<HTMLDivElement>(null);
  const worldOverlayLayerRef = useRef<HTMLDivElement>(null);
  /** Current camera, readable by the anchor layer between Pixi frames.
   *  `fitZoom` is the resting zoom captured at the first apply — the reference
   *  for the anchors' zoomScaleExp. */
  const camRef = useRef<{ panX: number; panY: number; zoom: number; fitZoom?: number } | null>(null);
  const syncAnchors = useCallback(() => {
    const layer = anchorLayerRef.current;
    const cam = camRef.current;
    if (!layer) return;
    layer.style.visibility = cam ? 'visible' : 'hidden';
    if (!cam) return;
    const zoomRatio = cam.fitZoom ? cam.zoom / cam.fitZoom : 1;
    for (const child of Array.from(layer.children) as HTMLElement[]) {
      const sx = (Number(child.dataset.worldX) - cam.panX) * cam.zoom;
      const sy = (Number(child.dataset.worldY) - cam.panY) * cam.zoom;
      const exp = Number(child.dataset.zoomExp ?? 0);
      const s = exp > 0 ? Math.min(2.4, Math.max(0.75, Math.pow(zoomRatio, exp))) : 1;
      const lod = Number(child.dataset.zoomLod ?? NaN);
      if (!Number.isNaN(lod)) child.dataset.poiZoom = zoomRatio < lod ? 'far' : 'near';
      child.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)${s === 1 ? '' : ` scale(${s.toFixed(3)})`}`;
    }
    const box = worldBoxRef.current;
    if (box) box.style.transform = `translate3d(${-cam.panX * cam.zoom}px, ${-cam.panY * cam.zoom}px, 0) scale(${cam.zoom})`;
    const overlay = worldOverlayBoxRef.current;
    if (overlay) overlay.style.transform = `translate3d(${-cam.panX * cam.zoom}px, ${-cam.panY * cam.zoom}px, 0) scale(${cam.zoom})`;
    const overlayLayer = worldOverlayLayerRef.current;
    if (overlayLayer) overlayLayer.style.visibility = 'visible';
  }, []);
  const [error, setError] = useState<string | null>(null);
  const fx = { ...ALL_EFFECTS, ...effects };
  const fxKey = JSON.stringify(fx);
  const hiddenKey = hiddenLayerIds.join('|');
  const safeFitKey = safeFit ? JSON.stringify(safeFit) : '';
  const safeFitMarginKey = safeFit ? JSON.stringify({ x: safeFit.seaMarginPx, y: safeFit.seaMarginYPx }) : '';
  const seaMarginRef = useRef(seaMargin);
  seaMarginRef.current = seaMargin;
  const seaMarginKey = seaMargin ? JSON.stringify(seaMargin) : '';

  useEffect(() => {
    const host = hostRef.current;
    if (!host || !manifest || !cameraConfig) return;
    let disposed = false;
    const app = new Application();
    (window as unknown as { __pixiBuildCount?: number }).__pixiBuildCount =
      ((window as unknown as { __pixiBuildCount?: number }).__pixiBuildCount ?? 0) + 1;
    const hidden = new Set(hiddenKey ? hiddenKey.split('|') : []);
    const fit = safeFitRef.current;
    const fxOn = JSON.parse(fxKey) as PixiWorldMapEffects;
    const tn = tuneRef.current!;
    const canvas = manifest.coordinateSystem.canvas;
    const margin = seaMarginRef.current?.xPx ?? fit?.seaMarginPx ?? 0;
    // Vertical sea is only ever the painted sea layer mirrored: land must never be reflected.
    const marginY = seaMarginRef.current?.yPx ?? fit?.seaMarginYPx ?? 0;
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    // PLAN-083: mobile-fit policy — a coarse pointer caps the renderer DPR at
    // `mobileFitConfig.dprCap` (iPhone DPR3 → 2 ≈ 3x fewer pixels; desktop stays 2).
    const mobileFit = getMobileFitConfig();
    const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    let cleanupInput = () => {};
    let bytes = 0;
    let textureCount = 0;

    // Unique textures only: Assets.load caches by url, so a second load() of the same file is not
    // a second GPU texture. The report is a dev/test seam (same pattern as __pixiApp).
    const textureReport = new Map<string, { w: number; h: number }>();
    Object.assign(window as object, {
      __pixiTextureReport: () => [...textureReport].map(([url, t]) => ({ url, w: t.w, h: t.h, mb: +((t.w * t.h * 4 * 1.33) / 1048576).toFixed(2) })),
    });
    const load = async (url: string) => {
      const texture = (await Assets.load(url)) as Texture;
      texture.source.autoGenerateMipmaps = true;
      texture.source.updateMipmaps();
      if (!textureReport.has(url)) {
        textureReport.set(url, { w: texture.source.pixelWidth, h: texture.source.pixelHeight });
        bytes += texture.source.pixelWidth * texture.source.pixelHeight * 4 * 1.33;
        textureCount += 1;
      }
      return texture;
    };

    (async () => {
      await app.init({
        resizeTo: host,
        background: stageColor,
        antialias: false,
        autoDensity: true,
        resolution: Math.min(window.devicePixelRatio || 1, coarsePointer ? mobileFit.dprCap : 2),
        preference: 'webgl',
      });
      if (disposed) {
        app.destroy(KEEP_GLOBAL_RESOURCES);
        return;
      }
      host.appendChild(app.canvas);
      app.canvas.style.display = 'block';
      app.canvas.dataset.testid = 'pixi-world-canvas';
      // Dev/playwright only: lets a test or the console reach the running renderer for diagnostics.
      if (import.meta.env.DEV || import.meta.env.MODE === 'playwright') {
        Object.assign(window as object, { __pixiApp: app });
      }

      const world = new Container();
      world.sortableChildren = true;
      app.stage.addChild(world);

      /* Mesh effects (canopy sway, deep sea, sea pattern, coast foam) need a real GPU renderer:
       * on the Canvas fallback (no WebGL available) there is no 'mesh' render pipe, and a Mesh's
       * renderPipeId crashes validateRenderables — which kills the whole ticker for good.
       * On that path we simply skip the mesh layers; they were never drawn there anyway. */
      const meshOk = 'mesh' in (app.renderer.renderPipes as Record<string, unknown>);

      // ── Base layers (+ mirrored sea margins for the base and sea layers) ──
      /** The painted sea and the deep sea around it: the see-through reveal thins them out as one. */
      const seaSprites: Container[] = [];
      let seaRevealOnly = false; // PLAN-115 D2 b: sea layer shown only during the seabed reveal
      let baseSprite: Sprite | null = null; // PLAN-115 F3: the hi-res tiles go right above it
      const seaToneSprites: { base: Sprite; lift: Sprite; opacity: number }[] = [];
      let seaTexture: Texture | null = null;
      const canopySway: { positions?: Float32Array; orig?: Float32Array; buffer?: { update: () => void }; sprite?: Sprite; baseX?: number; baseY?: number; scale: number; phase: number; visibilityBoost: number }[] = [];
      // ── Boot pipeline (PLAN-031): every asset/JSON the world needs is kicked off in parallel up
      // front, so the sequential build below hits warm caches instead of a ~60-await waterfall.
      // `buildStep()` marks build milestones so the veil's progress keeps moving during the bakes.
      let bootLoaded = 0;
      let bootTotal = 0;
      const emitBootProgress = (phase: PixiBootPhase) => {
        if (!disposed) onBootProgressRef.current?.({ phase, loaded: Math.min(bootLoaded, bootTotal), total: bootTotal });
      };
      const buildStep = () => {
        bootLoaded += 1;
        emitBootProgress('build');
      };
      const pendingJson = new Map<string, Promise<unknown>>();
      const fetchJson = <T,>(url: string): Promise<T> => {
        let cached = pendingJson.get(url) as Promise<T> | undefined;
        if (!cached) {
          cached = fetch(url)
            .then((r) => r.json() as Promise<T>)
            .then((json) => {
              bootLoaded += 1;
              emitBootProgress('assets');
              return json;
            });
          pendingJson.set(url, cached);
        }
        return cached;
      };
      const trackBootLoad = (url: string) =>
        Assets.load(url)
          .catch(() => null)
          .then((tex) => {
            bootLoaded += 1;
            emitBootProgress('assets');
            return tex;
          });
      // The forest canopies, cut from the same base they sway over (see scripts/build-canopy.py): a mesh whose vertices
      // roll in a slow wave, so the crowns breathe with the wind. The base underneath has no canopy to double up with.
      const addCanopies = async (variant: string) => {
        const layered = manifest.pack
          ? { surfaceLayers: manifest.pack.canopyLayers }
          : await fetchJson<{
              surfaceLayers: { id: string; file: string; rect?: { x: number; y: number; width: number; height: number; sourceWidth: number; sourceHeight: number } }[];
            }>(canopyManifestUrl!);
        for (const l of layered.surfaceLayers) {
          if (!l.rect || !/forest|trees/.test(l.id)) continue;
          const stem = l.file.replace('.webp', '');
          let tex: Texture | null = null;
          if (fxOn.canopyDetail) {
            tex = await load(resolvedLayerUrl(manifest.world, `${stem}.canopy.detail.webp`)).catch(() => null);
          }
          if (!tex && hiLand && !variant) tex = await load(resolvedLayerUrl(manifest.world, `${stem}.canopy${hiLand.canopySuffix}.webp`)).catch(() => null);
          if (!tex) tex = await load(resolvedLayerUrl(manifest.world, `${stem}.canopy${variant}.webp`));
          if (disposed) return;
          const r = l.rect;
          const scale = ((r.width / r.sourceWidth) * canvas.width) / tex.width;
          const visibilityBoost = Math.min(2, Math.max(1, Math.sqrt(280000 / (r.width * r.height))));
          if (meshOk) {
            // grid density in WORLD px, so a 2x (hi-res) cut-out sways exactly like the 2752 one (same as tex px at 1x)
            const colsX = Math.max(6, Math.round(((r.width / r.sourceWidth) * canvas.width) / 28));
            const rowsY = Math.max(5, Math.round(((r.height / r.sourceHeight) * canvas.height) / 28));
            const mesh = new MeshPlane({ texture: tex, verticesX: colsX, verticesY: rowsY });
            mesh.position.set((r.x / r.sourceWidth) * canvas.width, (r.y / r.sourceHeight) * canvas.height);
            mesh.scale.set(scale, ((r.height / r.sourceHeight) * canvas.height) / tex.height);
            world.addChild(mesh);
            const positions = mesh.geometry.positions;
            canopySway.push({ positions, orig: Float32Array.from(positions), buffer: mesh.geometry.getBuffer('aPosition'), scale, phase: canopySway.length * 1.7, visibilityBoost });
          } else {
            const sprite = new Sprite(tex);
            const baseX = (r.x / r.sourceWidth) * canvas.width;
            const baseY = (r.y / r.sourceHeight) * canvas.height;
            sprite.position.set(baseX, baseY);
            sprite.scale.set(scale, ((r.height / r.sourceHeight) * canvas.height) / tex.height);
            world.addChild(sprite);
            canopySway.push({ sprite, baseX, baseY, scale, phase: canopySway.length * 1.7, visibilityBoost });
          }
        }
      };
      const layers = manifest.surfaceLayers
        .filter((l) => (l.opacity ?? 1) > 0 && !hidden.has(l.id) && !l.id.startsWith('event_shroud_'))
        .sort((a, b) => a.zIndex - b.zIndex);
      const canopyOn = fxOn.landLife && !reducedMotion && tn.forestSway > 0 && (!manifest.pack || manifest.pack.canopyLayers.length > 0);
      // Enumerate every URL the build below will await — mirroring the same flag conditions — and
      // resolve it all in parallel. Misses fall back to the lazy `await load()` they used to do;
      // extra URLs are only a little speculative bandwidth.
      const bootUrls = new Set<string>();
      const wantAsset = (url: string | undefined | null) => {
        if (url) bootUrls.add(url);
      };
      for (const layer of layers) {
        const swapBase = canopyOn && layer.id === 'base_flat';
        if (layer.id === 'sea' && hiLand?.revealSeaFile && !fxOn.hiRes) {
          // mirrors the build below: the reveal-only sea is fetched only when the seabed can show it
          if (fxOn.seabed && seabed && seabed.opacity > 0) wantAsset(resolvedLayerUrl(manifest.world, hiLand.revealSeaFile));
          continue;
        }
        wantAsset(resolvedLayerUrl(manifest.world, swapBase ? (hiLand && !fxOn.hiRes ? hiLand.baseFile : layer.file.replace('.webp', '.nocanopy.webp')) : hiLand?.fullBaseFile && layer.id === 'base_flat' ? hiLand.fullBaseFile : layer.file));
      }
      wantAsset(seaFieldUrl);
      if (skyWheel?.enabled !== false) {
        wantAsset(skyWheel?.baseUrl);
        wantAsset(skyWheel?.starsUrl);
        wantAsset(skyWheel?.maskUrl);
        wantAsset(skyWheel?.seaGlint?.url);
      }
      if (fxOn.seaPattern || (fxOn.seabed && (seabed?.opacity ?? 0) > 0)) wantAsset(seaTileUrl);
      if (fxOn.coastFoam) wantAsset(halfDistanceMasks && !fxOn.hiRes ? coastDistanceUrl.replace('.webp', '.half.webp') : coastDistanceUrl);
      if (manifest.pack?.waterfall && manifest.pack.fxAtlases.waterfallFlow) {
        wantAsset(packAssetUrl(manifest.pack.packRoot, manifest.pack.fxAtlases.waterfallFlow));
        if (manifest.pack.fxAtlases.waterfallMist) wantAsset(packAssetUrl(manifest.pack.packRoot, manifest.pack.fxAtlases.waterfallMist));
        if (manifest.pack.fxAtlases.waterfallRipple) wantAsset(packAssetUrl(manifest.pack.packRoot, manifest.pack.fxAtlases.waterfallRipple));
        // Painted flipbook poses (PLAN-092): names are already in the manifest —
        // join the parallel phase instead of the mid-build Promise.all at :1535.
        for (const f of manifest.pack.waterfall.paintedFlowFrames ?? []) {
          wantAsset(packAssetUrl(manifest.pack.packRoot, f));
        }
      }
      if (manifest.pack?.landLife) {
        const llFx = manifest.pack.fxAtlases;
        if (llFx.landLifeLeaf) wantAsset(packAssetUrl(manifest.pack.packRoot, llFx.landLifeLeaf));
        if (llFx.landLifeMote) wantAsset(packAssetUrl(manifest.pack.packRoot, llFx.landLifeMote));
        if (llFx.landLifeFlutter) wantAsset(packAssetUrl(manifest.pack.packRoot, llFx.landLifeFlutter));
        void fetchJson(packAssetUrl(manifest.pack.packRoot, manifest.pack.landLife.anchorsFile)).catch(() => null);
        bootTotal += 1;
      }
      if (fxOn.waves) for (const mark of atmosphereAssets.waves?.marks ?? []) wantAsset(`/assets/atmosphere/${mark.src}`);
      if (fxOn.seaMarks && defaultSeaMarksConfig.enabled) for (const mark of defaultSeaMarksConfig.marks) wantAsset(`/assets/atmosphere/${mark.src}`);
      if (fxOn.wonders && seaWonderCatalog.length > 0) {
        for (const w of seaWonderCatalog) wantAsset(`/assets/atmosphere/${w.src}`);
        void fetchJson<{ wonder?: { x: number; y: number }[] }>(pointsUrl);
        bootTotal += 1;
      }
      if (fxOn.birds && atmosphereAssets.birds && atmosphereAssets.birds.flights.length > 0) wantAsset(`/assets/atmosphere/${atmosphereAssets.birds.strip}`);
      if (fxOn.clouds) {
        for (const band of cloudBands) {
          for (const s of band.sprites) {
            wantAsset(cloudAssetUrl(s.src));
            if (fxOn.cloudShadows) wantAsset(cloudAssetUrl(s.shadowSrc));
          }
        }
      }
      const regionsBase = regionsRef.current?.assetBase;
      if (regionsOn && regionsBase) {
        void fetchJson<{ size: [number, number]; regions: PixiRegion[] }>(`${regionsBase}/regions.json`);
        bootTotal += 1;
      }
      if (manifest.pack) {
        // Leaf JSONs the sequential build awaits mid-flight (secondary-water,
        // ambient-director, fauna, sea-life, weather-anchors, village): warming
        // pendingJson now removes their serialized round-trips later — misses
        // fall back to the same lazy fetch the build already does.
        for (const leaf of ['ambient-director.json', 'fauna.json', 'sea-life.json', 'weather-anchors.json']) {
          void fetchJson(packAssetUrl(manifest.pack.packRoot, leaf)).catch(() => null);
          bootTotal += 1;
        }
      }
      // Painted water poses (PLAN-095): ~100 frame files named by secondary-water.json
      // were fetched deep inside the sequential build. Chain them into the parallel
      // swarm as soon as the leaf lands — same pattern as canopyReady.
      const secondaryWaterReady = manifest.pack && manifest.world === 'mappa2'
        ? fetchJson<Mappa2SecondaryWater>(packAssetUrl(manifest.pack.packRoot, 'secondary-water.json'))
            .catch(() => null)
            .then((swData) => {
              bootTotal += 1;
              if (!swData) return null;
              const late: Promise<unknown>[] = [];
              const add = (f: string | undefined) => {
                if (!f) return;
                const url = packAssetUrl(manifest.pack!.packRoot, f);
                if (bootUrls.has(url)) return;
                bootUrls.add(url);
                bootTotal += 1;
                late.push(trackBootLoad(url));
              };
              add(swData.riverFlowTile);
              add(swData.riverFlowMask);
              add(swData.lakeShimmerMask);
              for (const r of swData.rivers ?? []) for (const f of r.flowPoses?.frames ?? []) add(f);
              for (const l of swData.lakes ?? []) for (const f of l.flowPoses?.frames ?? []) add(f);
              for (const f of swData.basin?.flowPoses?.frames ?? []) add(f);
              for (const p of swData.seaPatches ?? []) for (const f of p.flowPoses?.frames ?? []) add(f);
              return Promise.all(late);
            })
        : Promise.resolve();
      // Village plates (PLAN-089): village.json names the shipped plates; the bake
      // stamp goes on the URL, so enumerate them only once the leaf resolves.
      const villageReady = manifest.pack
        ? fetchJson<{ version?: string; bake?: string; plates?: { shipped?: boolean; src?: string }[] }>(
            packAssetUrl(manifest.pack.packRoot, 'fx/village/village.json'),
          )
            .catch(() => null)
            .then((raw) => {
              bootTotal += 1;
              if (!raw) return null;
              const late: Promise<unknown>[] = [];
              const stamp = raw.bake ?? raw.version;
              for (const p of raw.plates ?? []) {
                if (!p.shipped || !p.src) continue;
                const url = packAssetUrl(manifest.pack!.packRoot, `fx/village/${p.src}?v=${stamp}`);
                if (bootUrls.has(url)) continue;
                bootUrls.add(url);
                bootTotal += 1;
                late.push(trackBootLoad(url));
              }
              return Promise.all(late);
            })
        : Promise.resolve();
      // Canopy texture names are known only once the variant sub-manifest resolves; they join the
      // same budget late so the bar keeps moving honestly.
      const canopyReady = canopyOn
        ? (manifest.pack
            ? Promise.resolve({ surfaceLayers: manifest.pack.canopyLayers })
            : fetchJson<{ surfaceLayers: { id: string; file: string; rect?: unknown }[] }>(canopyManifestUrl!)).then((sub) => {
            bootTotal += 1;
            const variant = layers.find((l) => l.id === 'base_flat')?.file.includes('.graded') ? '.graded' : '';
            const late: Promise<unknown>[] = [];
            for (const l of sub.surfaceLayers) {
              if (!l.rect || !/forest|trees/.test(l.id)) continue;
              // Mirror addCanopies' resolution order (detail → hiLand suffix → variant)
              // so the prefetched file is the one the build will actually use —
              // previously this enumerated the 2752 `.canopy.webp` while the build
              // loaded the heavy `.canopy.v2hi.webp` lazily mid-build.
              const stem = l.file.replace('.webp', '');
              const url = resolvedLayerUrl(manifest.world, fxOn.canopyDetail
                ? `${stem}.canopy.detail.webp`
                : hiLand && !variant ? `${stem}.canopy${hiLand.canopySuffix}.webp` : `${stem}.canopy${variant}.webp`);
              if (bootUrls.has(url)) continue;
              bootUrls.add(url);
              bootTotal += 1;
              late.push(trackBootLoad(url));
            }
            return Promise.all(late);
          })
        : Promise.resolve();
      bootTotal += bootUrls.size;
      await Promise.all([...bootUrls].map(trackBootLoad), canopyReady, secondaryWaterReady, villageReady);
      emitBootProgress('build');
      if (disposed) return;

      /* Land-life overlay (PLAN-093): mounts above terrain+canopy but under the
       * painted foreground vignette — the empty container is pinned right after
       * the sea layer and populated later by the dedicated block. */
      const landLifeBox = new Container();
      Object.assign(window as object, { __landLifeBox: landLifeBox }); // dev/test seam (same pattern as __pixiApp)
      const secondaryWaterBox = new Container();
      const ambientSeaLayer = new Container(); // PLAN-094: shoal blobs below secondaryWater/foam
      const hiRes = fxOn.hiRes === true;
      for (const layer of layers) {
        const swapBase = canopyOn && !hiRes && layer.id === 'base_flat';
        const fileName = hiRes && layer.id === 'base_flat'
          ? layer.file.replace('.webp', '.hi.webp')
          : swapBase ? (hiLand ? hiLand.baseFile : layer.file.replace('.webp', '.nocanopy.webp'))
            : hiLand?.fullBaseFile && layer.id === 'base_flat' ? hiLand.fullBaseFile : layer.file;
        const revealOnlySea = Boolean(hiLand?.revealSeaFile && (canopyOn || hiLand.fullBaseFile) && !hiRes && layer.id === 'sea');
        // reveal-only sea with no seabed (e.g. touch profile: the Alt glass globe is unreachable) = never drawn: no load
        const seabedOn = Boolean(fxOn.seabed && seabed && seabed.opacity > 0);
        const texture = revealOnlySea && !seabedOn ? Texture.EMPTY : await load(resolvedLayerUrl(manifest.world, revealOnlySea ? hiLand!.revealSeaFile! : fileName));
        if (disposed) return;
        const place = (sprite: Sprite) => {
          const rect = layer.rect;
          if (rect) {
            sprite.x = (rect.x / rect.sourceWidth) * canvas.width;
            sprite.y = (rect.y / rect.sourceHeight) * canvas.height;
            sprite.width = (rect.width / rect.sourceWidth) * canvas.width;
            sprite.height = (rect.height / rect.sourceHeight) * canvas.height;
          } else {
            sprite.width = canvas.width;
            sprite.height = canvas.height;
          }
          sprite.alpha = layer.opacity ?? 1;
        };
        const sprite = new Sprite(texture);
        place(sprite);
        if (layer.id === 'base_flat') baseSprite = sprite;
        if (hiRes && layer.id !== 'base_flat') sprite.visible = false;
        if (revealOnlySea) {
          sprite.visible = false; // the hi-res base already paints the sea; this copy only serves the seabed reveal
          seaRevealOnly = true;
        }
        world.addChild(sprite);
        if (layer.id === 'sea') {
          const lift = new Sprite(texture);
          place(lift);
          lift.alpha = 0;
          lift.blendMode = 'screen';
          lift.visible = false;
          world.addChild(lift);
          seaToneSprites.push({ base: sprite, lift, opacity: layer.opacity ?? 1 });
          seaSprites.push(sprite);
          seaTexture = texture;
          world.addChild(landLifeBox);
          world.addChild(ambientSeaLayer);
          // PLAN-095 z-order: after `sea` (Mare.webp is opaque over the
          // sea-swallowed river pixels), before waterfall/foreground/clouds.
          // Canopy sprites need no ordering clause: class excludes canopy.
          world.addChild(secondaryWaterBox);
        }
        if (swapBase) await addCanopies(layer.file.includes('.graded') ? '.graded' : '');
      }
      buildStep();

      const ticks: ((seconds: number) => void)[] = [];

      /* PLAN-137 northern sky wheel: a world-space painted sky clipped to the
       * northern sea mask. It sits above the flat sea painting and open-sea
       * pattern (z 0) but below mountain grade, region rings and clouds; the
       * existing night plates still darken it as part of the world. Its scroll
       * comes only from the continuous game clock passed by the page — pause,
       * reload and high speed therefore behave exactly like the Time dial. */
      const skyCfg0 = skyWheelRef.current;
      if (skyCfg0?.enabled !== false) {
        const [skyBaseTex, skyStarsTex, skyMaskTex] = await Promise.all([
          load(skyCfg0!.baseUrl),
          load(skyCfg0!.starsUrl),
          load(skyCfg0!.maskUrl),
        ]);
        if (disposed) return;
        skyBaseTex.source.style.addressMode = 'repeat';
        skyStarsTex.source.style.addressMode = 'repeat';
        const skyLayer = new Container();
        skyLayer.zIndex = SKY_WHEEL_Z;
        const skyBase = new TilingSprite({ texture: skyBaseTex, width: canvas.width, height: skyCfg0!.heightPx });
        const skyStars = new TilingSprite({ texture: skyStarsTex, width: canvas.width, height: skyCfg0!.heightPx });
        skyLayer.addChild(skyBase, skyStars);
        const skyMask = new Sprite(skyMaskTex);
        skyMask.width = canvas.width;
        skyMask.height = canvas.height;
        world.addChild(skyMask);
        skyLayer.mask = skyMask;
        world.addChild(skyLayer);
        ticks.push(() => {
          const cfg = skyWheelRef.current;
          skyLayer.visible = cfg?.enabled !== false;
          if (!cfg) return;
          const offset = (cfg.cycleFraction % 1) * cfg.tileWidthPx * cfg.scrollTilesPerCycle;
          skyBase.tilePosition.x = -offset;
          skyStars.tilePosition.x = -offset;
          skyStars.alpha = Math.max(0, Math.min(1, cfg.starOpacity));
        });
      }

      // PLAN-115 F3 — after `ticks` exists (the tile logic runs on it); the layer is inserted right above the base anyway.
      if (baseTiles && baseSprite && !hiRes && canopyOn) { // cells are canopy-free: only under the swaying cut-outs
        const tiles = await mountBaseTiles({
          world,
          base: baseSprite,
          manifestUrl: baseTiles.manifestUrl,
          budget: { ...DEFAULT_TILE_BUDGET, ...baseTiles.budget },
          camera: () => {
            const c = camRef.current;
            return c ? { panX: c.panX, panY: c.panY, zoom: c.zoom, screenW: app.screen.width, screenH: app.screen.height, resolution: app.renderer.resolution } : null;
          },
          ticks,
          disposed: () => disposed,
        }).catch((err: unknown) => {
          // the tiles are an enhancement: a failure leaves the map on the resident base, never blocks the boot
          console.error('[PixiWorldMap] base tiles disabled:', err);
          return null;
        });
        if (tiles && import.meta.env.DEV) Object.assign(window as object, { __baseTiles: tiles.stats });
      }
      const bandLayers: { layer: Container; parallax: number }[] = [];

      /* ── Waterfall overlay (PLAN-091): interior-only motion over the painted falls.
       * The painting keeps the silhouette; the overlay only scrolls streaks inside it,
       * spawns mist at the impact point and rings in the basin. Sprites + a Graphics
       * mask only — no mesh/shader/texture-mask — so WebGL and the Canvas fallback
       * render it identically. Live config comes from a ref every tick: toggles and
       * sliders never rebuild the world. ── */
      const wf = manifest.pack?.waterfall;
      const wfFx = manifest.pack?.fxAtlases;
      if (wf && pack && wfFx?.waterfallFlow) {
        const wsx = canvas.width / wf.flowRect.sourceWidth;
        const wsy = canvas.height / wf.flowRect.sourceHeight;
        const flowR = { x: wf.flowRect.x * wsx, y: wf.flowRect.y * wsy, w: wf.flowRect.width * wsx, h: wf.flowRect.height * wsy };
        const impactR = { x: wf.impactRect.x * wsx, y: wf.impactRect.y * wsy, w: wf.impactRect.width * wsx, h: wf.impactRect.height * wsy };
        const basinR = { x: wf.basinRect.x * wsx, y: wf.basinRect.y * wsy, w: wf.basinRect.width * wsx, h: wf.basinRect.height * wsy };
        const lakeR = wf.lakeRect ? { x: wf.lakeRect.x * wsx, y: wf.lakeRect.y * wsy, w: wf.lakeRect.width * wsx, h: wf.lakeRect.height * wsy } : null;
        const impactPt = { x: wf.impactPoint.x * wsx, y: wf.impactPoint.y * wsy };
        const box = new Container();
        world.addChild(box);

        const flowTex = await load(packAssetUrl(pack.packRoot, wfFx.waterfallFlow));
        flowTex.source.style.addressMode = 'repeat';
        const tileScale = flowR.w / flowTex.width;
        const flow = new TilingSprite({ texture: flowTex, width: flowR.w, height: flowR.h });
        // Dark-teal lanes over the white falls: the painting itself is white foam
        // on cyan water — darker streaks are what reads as "moving water" on it.
        flow.tint = 0x7fb4c6;
        flow.tileScale.set(tileScale, tileScale);
        flow.position.set(flowR.x, flowR.y);
        // Clip = true mask contour when the pack ships it (pixel-accurate, never spills
        // onto the rocks); tapered inset rect as fallback. Graphics mask — Canvas-safe.
        const clip = new Graphics();
        if (wf.flowPolygon && wf.flowPolygon.length > 2) {
          clip.poly(wf.flowPolygon.flatMap(([px, py]) => [px * wsx, py * wsy]));
        } else {
          const insetX = flowR.w * 0.14;
          const taper = flowR.w * 0.08;
          clip.poly([
            flowR.x + insetX + taper, flowR.y - 2,
            flowR.x + flowR.w - insetX - taper, flowR.y - 2,
            flowR.x + flowR.w - insetX * 0.55, flowR.y + flowR.h,
            flowR.x + insetX * 0.55, flowR.y + flowR.h,
          ]);
        }
        clip.fill(0xffffff);
        box.addChild(clip);
        flow.mask = clip;
        box.addChild(flow);
        // Second, broader streak layer at half speed (Taiji/Zelda trick): the large
        // slow bands are what reads as "falling" at overview zoom — fine streaks
        // alone are sub-pixel there.
        const flowWide = new TilingSprite({ texture: flowTex, width: flowR.w, height: flowR.h });
        flowWide.tint = 0x9fd0dd;
        flowWide.tileScale.set(tileScale * 1.9, tileScale * 1.9);
        flowWide.position.set(flowR.x, flowR.y);
        flowWide.mask = clip;
        box.addChild(flowWide);

        // PLAN-092 core: the PAINTED falls crop, Y-tileable, scrolled + sinusoidal
        // skew — the motion rides the painted pixels, so it reads even on a white
        // falls. Clip = inner-inset polygon (skew never reaches the silhouette).
        let painted: TilingSprite | null = null;
        if (wf.paintedFlowTile) {
          const paintedTex = await load(packAssetUrl(pack.packRoot, wf.paintedFlowTile));
          paintedTex.source.style.addressMode = 'repeat';
          const pR = wf.paintedFlowRect ?? wf.flowRect;
          painted = new TilingSprite({ texture: paintedTex, width: pR.width * wsx, height: pR.height * wsy });
          painted.anchor.set(0.5);
          painted.position.set((pR.x + pR.width / 2) * wsx, (pR.y + pR.height / 2) * wsy);
          const pClip = new Graphics();
          if (wf.paintedFlowClip && wf.paintedFlowClip.length > 2) {
            pClip.poly(wf.paintedFlowClip.flatMap(([px, py]) => [px * wsx, py * wsy]));
          } else {
            pClip.rect(flowR.x, flowR.y, flowR.w, flowR.h);
          }
          pClip.fill(0xffffff);
          box.addChild(pClip);
          painted.mask = pClip;
          box.addChild(painted);
        }

        /* WebGL path (PLAN-092, option 2): a Mesh samples the painted layer through a
         * warped UV — the falls' own painted streaks ripple and slide down, so motion
         * rides the real brushwork instead of an overlaid tile. Canvas fallback keeps
         * the sprite layers below. */
        let wfMesh: Mesh | null = null;
        let wfShader: Shader | null = null;
        // With painted flipbook poses the shader mesh is never shown (see `usePainted`), so skip it: its
        // mask is a full-world 2752x1536 decode and its base_flat load is a second copy of the painting.
        if (meshOk && wf.flowMask && !wf.paintedFlowFrames?.length) {
          const baseTex = await load(resolvedLayerUrl(manifest.world, 'base_flat.webp'));
          const wfMaskTex = await load(packAssetUrl(pack.packRoot, wf.flowMask));
          wfShader = Shader.from({
            gl: { vertex: VERT, fragment: WATERFALL_FLOW_FRAG },
            resources: {
              uBase: baseTex.source,
              uMask: wfMaskTex.source,
              u: {
                uTime: { value: 0, type: 'f32' },
                uWorld: { value: new Float32Array([canvas.width, canvas.height]), type: 'vec2<f32>' },
                uFlowRect: { value: new Float32Array([flowR.x, flowR.y, flowR.w, flowR.h]), type: 'vec4<f32>' },
                uSpeed: { value: 0, type: 'f32' },
                uAmp: { value: 0, type: 'f32' },
                uFreq: { value: 0.126, type: 'f32' },
                uOsc: { value: 0, type: 'f32' },
                uStrength: { value: 1, type: 'f32' },
              },
            },
          });
          wfMesh = new Mesh({ geometry: quad(flowR.w, flowR.h), shader: wfShader });
          wfMesh.position.set(flowR.x, flowR.y);
          wfMesh.visible = false;
          box.addChild(wfMesh);
        }

        // PLAN-092 flipbook (chosen approach B): N painted poses cycled at 10fps —
        // painted cel animation, identical on WebGL and Canvas (plain Sprite + mask).
        let flip: Sprite | null = null;
        // Second sprite on the NEXT pose, faded in by the clock's fraction: poses are tiny steps, so the
        // cross-fade reads as continuous motion at the display rate instead of a stepped flipbook.
        let flipNext: Sprite | null = null;
        let flipTexes: Texture[] = [];
        let flipClock = 0;
        let flipLastT = -1;
        if (wf.paintedFlowFrames?.length) {
          flipTexes = await Promise.all(wf.paintedFlowFrames.map((f) => load(packAssetUrl(pack.packRoot, f))));
          const fR = wf.paintedFlowRect ?? wf.flowRect;
          flip = new Sprite(flipTexes[0]);
          flip.position.set(fR.x * wsx, fR.y * wsy);
          flip.width = fR.width * wsx;
          flip.height = fR.height * wsy;
          const fClip = new Graphics();
          if (wf.paintedFlowClip && wf.paintedFlowClip.length > 2) {
            fClip.poly(wf.paintedFlowClip.flatMap(([px, py]) => [px * wsx, py * wsy]));
          } else {
            fClip.rect(flowR.x, flowR.y, flowR.w, flowR.h);
          }
          fClip.fill(0xffffff);
          box.addChild(fClip);
          flip.mask = fClip;
          box.addChild(flip);
          flipNext = new Sprite(flipTexes[1 % flipTexes.length]);
          flipNext.position.copyFrom(flip.position);
          flipNext.width = flip.width;
          flipNext.height = flip.height;
          const fClipNext = new Graphics();
          if (wf.paintedFlowClip && wf.paintedFlowClip.length > 2) {
            fClipNext.poly(wf.paintedFlowClip.flatMap(([px, py]) => [px * wsx, py * wsy]));
          } else {
            fClipNext.rect(flowR.x, flowR.y, flowR.w, flowR.h);
          }
          fClipNext.fill(0xffffff);
          box.addChild(fClipNext);
          flipNext.mask = fClipNext;
          flipNext.alpha = 0;
          box.addChild(flipNext);
        }

        // Source lake: the same streak tile clipped to the lake polygon, scrolled
        // slowly toward the falls lip — the water feeding the falls reads alive too.
        let lake: TilingSprite | null = null;
        if (lakeR && wf.lakePolygon && wf.lakePolygon.length > 2) {
          const lakeClip = new Graphics()
            .poly(wf.lakePolygon.flatMap(([px, py]) => [px * wsx, py * wsy]))
            .fill(0xffffff);
          box.addChild(lakeClip);
          lake = new TilingSprite({ texture: flowTex, width: lakeR.w, height: lakeR.h });
          lake.tileScale.set(tileScale * 2.2, tileScale * 2.2);
          lake.rotation = Math.PI / 2;
          lake.position.set(lakeR.x, lakeR.y);
          lake.mask = lakeClip;
          lake.alpha = 0.16;
          box.addChild(lake);
        }

        const mistTex = wfFx.waterfallMist ? await load(packAssetUrl(pack.packRoot, wfFx.waterfallMist)) : null;
        const rippleTex = wfFx.waterfallRipple ? await load(packAssetUrl(pack.packRoot, wfFx.waterfallRipple)) : null;
        if (disposed) return;

        const MIST_MAX = 12;
        const mist: { s: Sprite; born: number; life: number; x: number; y: number; drift: number }[] = [];
        if (mistTex) {
          for (let i = 0; i < MIST_MAX; i++) {
            const s = new Sprite(mistTex);
            s.anchor.set(0.5);
            s.visible = false;
            box.addChild(s);
            mist.push({ s, born: -1, life: 2, x: impactPt.x, y: impactPt.y, drift: 0 });
          }
        }
        const foam = mistTex ? new Sprite(mistTex) : null;
        if (foam) {
          foam.anchor.set(0.5);
          foam.position.set(impactPt.x, impactPt.y);
          box.addChild(foam);
        }

        // Lateral droplets: sparse small mist sprites flung just outside the falls
        // edges — the Director asked for "qualche goccia lateralmente", not a wide sheet.
        const DROPS_MAX = 5;
        const drops: { s: Sprite; born: number; life: number; x: number; y: number; vx: number }[] = [];
        if (mistTex) {
          for (let i = 0; i < DROPS_MAX; i++) {
            const s = new Sprite(mistTex);
            s.anchor.set(0.5);
            s.visible = false;
            box.addChild(s);
            drops.push({ s, born: -1, life: 1, x: 0, y: 0, vx: 0 });
          }
        }

        // Impact splash (PLAN-092): fast bright foam rings expanding from the plunge point,
        // plus a few spray puffs thrown up and back down. Sprites only — Canvas-safe.
        const SPLASH_RINGS = 3;
        const SPRAY_MAX = 9;
        const splashRings: { s: Sprite }[] = [];
        const spray: { s: Sprite; born: number; life: number; vx: number; vy: number }[] = [];
        if (rippleTex && mistTex) {
          for (let i = 0; i < SPLASH_RINGS; i++) {
            const s = new Sprite(rippleTex);
            s.anchor.set(0.5);
            s.tint = 0xf4fdff;
            s.visible = false;
            box.addChild(s);
            splashRings.push({ s });
          }
          for (let i = 0; i < SPRAY_MAX; i++) {
            const s = new Sprite(mistTex);
            s.anchor.set(0.5);
            s.tint = 0xffffff;
            s.visible = false;
            box.addChild(s);
            spray.push({ s, born: -1, life: 0.8, vx: 0, vy: 0 });
          }
        }

        // Rainbow rare event (PLAN-092): a soft additive arc over the plunge mist, fading in,
        // holding and out. Procedural canvas texture — no asset, identical on WebGL and Canvas.
        const rainbowCanvas = document.createElement('canvas');
        rainbowCanvas.width = 512;
        rainbowCanvas.height = 256;
        const rbCtx = rainbowCanvas.getContext('2d');
        let rainbow: Sprite | null = null;
        if (rbCtx) {
          const grad = rbCtx.createRadialGradient(256, 256, 150, 256, 256, 250);
          const bands: [number, string][] = [
            [0, 'rgba(120,80,255,0)'], [0.1, 'rgba(140,100,255,0.7)'], [0.25, 'rgba(70,160,255,0.8)'],
            [0.4, 'rgba(90,240,170,0.8)'], [0.55, 'rgba(255,245,100,0.85)'], [0.7, 'rgba(255,170,70,0.85)'],
            [0.87, 'rgba(255,80,80,0.75)'], [1, 'rgba(255,80,80,0)'],
          ];
          bands.forEach(([o, c]) => grad.addColorStop(o, c));
          rbCtx.fillStyle = grad;
          rbCtx.fillRect(0, 0, 512, 256);
          // Fade the arc's feet into the mist instead of a hard horizontal cut.
          rbCtx.globalCompositeOperation = 'destination-in';
          const feet = rbCtx.createLinearGradient(0, 0, 0, 256);
          feet.addColorStop(0, 'rgba(0,0,0,1)');
          feet.addColorStop(0.55, 'rgba(0,0,0,1)');
          feet.addColorStop(1, 'rgba(0,0,0,0)');
          rbCtx.fillStyle = feet;
          rbCtx.fillRect(0, 0, 512, 256);
          rbCtx.globalCompositeOperation = 'source-over';
          rainbow = new Sprite(Texture.from(rainbowCanvas));
          rainbow.anchor.set(0.5, 1);
          rainbow.position.set(impactPt.x, impactPt.y - impactR.h * 0.05);
          rainbow.width = impactR.w * 1.05;
          rainbow.height = (impactR.w * 1.05) / 2;
          rainbow.blendMode = 'screen';
          rainbow.alpha = 0;
          rainbow.visible = false;
          box.addChild(rainbow);
        }
        let rbBorn = -1;
        let rbEvent = 0;
        let rbSeenRequest = waterfallConfigRef.current.rainbowRequest;
        let rbNextAt = -1;

        const ripples: { s: Sprite; born: number; life: number; cx: number; cy: number; maxR: number; squash: number }[] = [];
        const basinCx = basinR.x + basinR.w / 2;
        const basinCy = basinR.y + basinR.h / 2;
        if (rippleTex) {
          // Rings live INSIDE the basin water only: clip the whole ripple layer to
          // the basin contour so no arc ever paints on the rock/shore.
          const rippleLayer = new Container();
          const basinClip = new Graphics();
          if (wf.basinPolygon && wf.basinPolygon.length > 2) {
            basinClip.poly(wf.basinPolygon.flatMap(([px, py]) => [px * wsx, py * wsy]));
          } else {
            basinClip.ellipse(basinCx, basinCy, basinR.w * 0.46, basinR.h * 0.42);
          }
          basinClip.fill(0xffffff);
          box.addChild(basinClip);
          rippleLayer.mask = basinClip;
          box.addChild(rippleLayer);
          for (let i = 0; i < 4; i++) {
            const s = new Sprite(rippleTex);
            s.anchor.set(0.5);
            s.visible = false;
            rippleLayer.addChild(s);
            ripples.push({ s, born: -1, life: 3.2, cx: basinCx, cy: basinCy, maxR: basinR.w * 0.22, squash: 1 });
          }
        }

        /** Deterministic per-slot jitter — no RNG inside the tick, so runs replay identically. */
        const hash01 = (a: number, b: number) => {
          const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };

        ticks.push((t) => {
          const cfg = waterfallConfigRef.current;
          box.visible = cfg.enabled;
          if (!cfg.enabled) return;
          const live = !reducedMotion;
          flow.alpha = cfg.flowStrength;
          flow.tilePosition.y = (t * cfg.flowSpeed) / Math.max(0.0001, tileScale);
          flowWide.alpha = cfg.flowStrength * 0.55;
          flowWide.tilePosition.y = (t * cfg.flowSpeed * 0.55) / Math.max(0.0001, tileScale * 1.9);
          const useFlip = cfg.paintedFlow && Boolean(flip);
          const usePainted = cfg.paintedFlow && !flip && Boolean(painted || wfMesh);
          flow.alpha = usePainted || useFlip ? 0 : cfg.flowStrength;
          flowWide.alpha = usePainted || useFlip ? 0 : cfg.flowStrength * 0.55;
          if (painted) {
            // Canvas fallback only — on WebGL the shader mesh replaces this sprite.
            painted.visible = usePainted && !wfMesh;
            // texture is already world-scale (1 tex px = 1 world px).
            painted.tilePosition.y = t * cfg.flowSpeed;
            painted.skew.x = Math.sin(t * cfg.skewFreq * Math.PI * 2) * cfg.skewAmp;
            painted.alpha = live ? 1 : 0;
          }
          if (wfMesh && wfShader) {
            wfMesh.visible = usePainted;
            const u = wfShader.resources.u.uniforms;
            u.uTime = t;
            u.uSpeed = cfg.flowSpeed;
            u.uAmp = cfg.skewAmp * 160;
            u.uOsc = cfg.skewFreq * 15;
            u.uStrength = Math.min(1, cfg.flowStrength * 2.6);
          }
          if (flip && flipTexes.length) {
            flip.visible = useFlip && live;
            // Cel cadence from config; an accumulated clock so a live speed change
            // never jumps to an unrelated pose.
            if (flipLastT >= 0) flipClock += Math.max(0, t - flipLastT) * cfg.flipFps;
            flipLastT = t;
            const poseIdx = Math.floor(flipClock);
            flip.texture = flipTexes[poseIdx % flipTexes.length];
            if (flipNext) {
              flipNext.visible = flip.visible;
              flipNext.texture = flipTexes[(poseIdx + 1) % flipTexes.length];
              flipNext.alpha = flipClock - poseIdx;
            }
          }
          if (lake) {
            lake.alpha = cfg.flowStrength * 0.32;
            lake.tilePosition.y = (t * cfg.flowSpeed * 0.18) / Math.max(0.0001, tileScale * 2.2);
          }

          // Lateral droplets: fall down just outside the falls edges, sparse and staggered.
          for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            if (!live || i >= 0) {
              d.s.visible = false;
              d.born = -1;
              continue;
            }
            if (d.born < 0 || t - d.born > d.life) {
              const gen = Math.floor(t * 2) + i * 71;
              const side = hash01(i, gen) > 0.5 ? 1 : -1;
              d.born = t + hash01(i, gen + 3) * 0.9;
              d.life = 0.7 + hash01(i, gen + 5) * 0.7;
              // hug the falls edges — drops fly off the lip/edge, not the rocks.
              d.x = flowR.x + flowR.w / 2 + side * flowR.w * (0.3 + hash01(i, gen + 7) * 0.15);
              d.y = flowR.y + flowR.h * (0.1 + hash01(i, gen + 11) * 0.45);
              d.vx = side * (5 + hash01(i, gen + 13) * 12);
            }
            if (t < d.born) {
              d.s.visible = false;
              continue;
            }
            const p = Math.min(1, (t - d.born) / d.life);
            const sc = (0.06 + 0.05 * (1 - p)) * (impactR.w / 420);
            d.s.visible = true;
            d.s.scale.set(sc, sc * 1.8);
            d.s.position.set(d.x + d.vx * p, d.y + 130 * p * p);
            d.s.alpha = Math.sin(p * Math.PI) * 0.4;
          }

          // Splash: staggered expanding rings + spray puffs at the plunge point.
          for (let i = 0; i < splashRings.length; i++) {
            const r = splashRings[i];
            const period = 1.1;
            const p = (((t / period) + i / splashRings.length) % 1);
            const rad = impactR.w * (0.05 + 0.22 * p);
            r.s.visible = live && cfg.splash > 0;
            r.s.position.set(impactPt.x, impactPt.y);
            r.s.scale.set((rad * 2) / r.s.texture.width, ((rad * 2) / r.s.texture.width) * 0.42);
            r.s.alpha = cfg.splash * 0.6 * (1 - p) * (1 - p);
          }
          for (let i = 0; i < spray.length; i++) {
            const sp = spray[i];
            if (!live || cfg.splash <= 0 || i >= Math.max(1, Math.round(cfg.splash * spray.length))) {
              sp.s.visible = false;
              sp.born = -1;
              continue;
            }
            if (sp.born < 0 || t - sp.born > sp.life) {
              const gen = Math.floor(t * 3) + i * 53;
              sp.born = t + hash01(i, gen + 1) * 0.5;
              sp.life = 0.55 + hash01(i, gen + 2) * 0.5;
              sp.vx = (hash01(i, gen + 3) - 0.5) * impactR.w * 0.4;
              sp.vy = impactR.h * (0.18 + hash01(i, gen + 4) * 0.2);
            }
            if (t < sp.born) {
              sp.s.visible = false;
              continue;
            }
            const p = Math.min(1, (t - sp.born) / sp.life);
            const k = impactR.w / 420;
            sp.s.visible = true;
            sp.s.scale.set((0.1 + 0.08 * (1 - p)) * k, (0.14 + 0.1 * (1 - p)) * k);
            sp.s.position.set(
              impactPt.x + (hash01(i, 9) - 0.5) * impactR.w * 0.18 + sp.vx * p,
              impactPt.y - sp.vy * 4 * p * (1 - p),
            );
            sp.s.alpha = Math.sin(p * Math.PI) * 0.5 * cfg.splash;
          }

          // Rainbow rare event.
          if (rainbow) {
            if (rbNextAt < 0) rbNextAt = t + cfg.rainbowEveryS * (0.3 + hash01(rbEvent, 5) * 0.4);
            const forced = cfg.rainbowRequest !== rbSeenRequest;
            if (forced) rbSeenRequest = cfg.rainbowRequest;
            if (rbBorn < 0 && live && cfg.rainbow > 0 && (forced || (cfg.rainbowEveryS > 0 && t >= rbNextAt))) {
              rbBorn = t;
              rbEvent += 1;
              rbNextAt = t + cfg.rainbowEveryS * (0.6 + hash01(rbEvent, 5) * 0.8);
            }
            if (rbBorn >= 0) {
              const age = t - rbBorn;
              const IN = 3.5, HOLD = 7, OUT = 5;
              if (age > IN + HOLD + OUT) {
                rbBorn = -1;
                rainbow.visible = false;
                rainbow.alpha = 0;
              } else {
                const env = age < IN ? age / IN : age < IN + HOLD ? 1 : 1 - (age - IN - HOLD) / OUT;
                const eased = env * env * (3 - 2 * env);
                rainbow.visible = true;
                rainbow.alpha = Math.min(1, cfg.rainbow * 0.8) * eased * (0.9 + 0.1 * Math.sin(t * 0.8));
              }
            }
          }

          if (foam) {
            const pulse = live ? 0.5 + 0.5 * Math.sin(t * 5.2) * Math.sin(t * 1.7 + 1.3) : 0;
            foam.alpha = cfg.foamPulse * (0.15 + 0.3 * pulse);
            const fs = (0.9 + 0.25 * pulse) * (impactR.w / 300);
            foam.scale.set(fs, fs * 0.55);
          }

          const mistTarget = live ? Math.round(cfg.mistAmount * mist.length) : 0;
          for (let i = 0; i < mist.length; i++) {
            const m = mist[i];
            if (i >= mistTarget) {
              m.s.visible = false;
              m.born = -1;
              continue;
            }
            if (m.born < 0 || t - m.born > m.life) {
              const gen = Math.floor(t);
              m.born = t + i * 0.37;
              m.life = 1.6 + hash01(i, gen) * 1.4;
              m.x = impactPt.x + (hash01(i, gen + 7) - 0.5) * impactR.w * 0.55;
              m.y = impactPt.y + (hash01(i, gen + 13) - 0.5) * impactR.h * 0.4;
              m.drift = (hash01(i, gen + 29) - 0.5) * 26;
            }
            if (t < m.born) {
              m.s.visible = false;
              continue;
            }
            const p = Math.min(1, (t - m.born) / m.life);
            const grow = (0.5 + 1.4 * p) * (impactR.w / 420);
            m.s.visible = true;
            m.s.scale.set(grow, grow * 0.75);
            m.s.position.set(m.x + m.drift * p, m.y - 34 * p * (impactR.w / 420 + 0.4));
            m.s.alpha = Math.sin(p * Math.PI) * 0.32;
          }

          // Basin ripples: off-centre, irregular timing/radius/squash — never a
          // perfect metronome of concentric circles.
          const rippleTarget = live ? Math.round(cfg.ripples * ripples.length) : 0;
          for (let i = 0; i < ripples.length; i++) {
            const r = ripples[i];
            if (i >= rippleTarget) {
              r.s.visible = false;
              r.born = -1;
              continue;
            }
            if (r.born < 0 || t - r.born > r.life) {
              const gen = Math.floor(t) + i * 97;
              r.born = t + hash01(i, gen + 2) * 1.4;
              r.life = 2.2 + hash01(i, gen + 4) * 1.8;
              // spawn inside the water: biased toward impact but jittered within
              // the basin's inner 60% so arcs start on water, not on the shore.
              r.cx = basinCx + (hash01(i, gen + 6) - 0.5) * basinR.w * 0.5;
              r.cy = basinCy + (hash01(i, gen + 8) - 0.5) * basinR.h * 0.45;
              r.maxR = basinR.w * (0.08 + hash01(i, gen + 10) * 0.04);
              r.squash = 0.72 + hash01(i, gen + 12) * 0.4;
            }
            if (t < r.born) {
              r.s.visible = false;
              continue;
            }
            const p = Math.min(1, (t - r.born) / r.life);
            const sc = (0.18 + 0.82 * p) * ((r.maxR * 2) / r.s.texture.width);
            r.s.visible = true;
            r.s.scale.set(sc, sc * r.squash);
            r.s.position.set(r.cx, r.cy);
            r.s.alpha = (1 - p) * (1 - p) * 0.5;
          }
        });
      }

      /* ── Secondary water (PLAN-095): the painted river/lakes come alive.
       * Authored corridors + eroded safe-polygons clip everything; oriented
       * TilingSprite streaks scroll along each river leg; deterministic
       * glints breathe on pools/lakes; small foam pulses mark confluences.
       * Graphics masks + sprites only — identical on WebGL and Canvas.
       * Contract: `secondary-water.json` (leaf schema, lab-mandatory);
       * `/game` never fetches it. Live config via ref, never in fxKey. ── */
      if (pack && manifest.world === 'mappa2') {
        const swRaw = await fetchJson<unknown>(packAssetUrl(pack.packRoot, 'secondary-water.json')).catch(() => null);
        const swParsed = swRaw ? Mappa2SecondaryWaterSchema.safeParse(swRaw) : null;
        if (swRaw && !swParsed?.success) {
          throw new Error(`secondary-water.json failed Mappa2SecondaryWaterSchema: ${swParsed?.error.issues[0]?.message ?? 'unknown'}`);
        }
        const swData: Mappa2SecondaryWater | null = swParsed?.success ? swParsed.data : null;
        if (swData && !disposed) {
          const wsx2 = canvas.width / 2752;
          const wsy2 = canvas.height / 1536;
          const tileTex = await load(packAssetUrl(pack.packRoot, swData.riverFlowTile));
          tileTex.source.style.addressMode = 'repeat';
          const glintTex = wfFx?.waterfallMist ? await load(packAssetUrl(pack.packRoot, wfFx.waterfallMist)) : tileTex;
          const wakeTex = wfFx?.waterfallRipple ? await load(packAssetUrl(pack.packRoot, wfFx.waterfallRipple)) : glintTex;

          const segSprites: { sp: TilingSprite; baseScale: number; speed: number }[] = [];
          // PLAN-095 v2: painted flow-map poses (same recipe as the falls flipbook).
          // RGBA poses carry their own feathered water alpha — no clip mask needed.
          const poseSprites: { sp: Sprite; spNext: Sprite | null; texes: Texture[]; enabled: boolean; sea: 0 | 1 | 2 }[] = [];
          const addFlowPoses = async (poses: NonNullable<Mappa2SecondaryWater['rivers'][number]['flowPoses']>, enabled: boolean, sea: 0 | 1 | 2 = 0) => {
            const texes = await Promise.all(poses.frames.map((f) => load(packAssetUrl(pack.packRoot, f))));
            const mk = () => {
              const sp = new Sprite(texes[0]);
              sp.position.set(poses.rect.x * wsx2, poses.rect.y * wsy2);
              sp.width = poses.rect.width * wsx2;
              sp.height = poses.rect.height * wsy2;
              sp.visible = enabled;
              secondaryWaterBox.addChild(sp);
              return sp;
            };
            const sp = mk();
            // Sea patches are repainted keyframes (R-299): crossfade into the next pose every render
            // frame — the same frac-alpha technique as the basin — instead of hard-swapping textures.
            const spNext = sea !== 0 ? mk() : null;
            poseSprites.push({ sp, spNext, texes, enabled, sea });
          };
          const featureBoxes: Record<string, Container> = {};
          const glints: { sp: Sprite; x: number; y: number; ph: number; lake: boolean }[] = [];
          const wakes: { sp: Sprite; x: number; y: number; maxR: number; ph: number }[] = [];
          const hash3 = (a: number, b: number) => {
            const v = Math.sin(a * 269.5 + b * 183.3) * 43758.5453;
            return v - Math.floor(v);
          };

          for (const river of swData.rivers) {
            const fc = new Container();
            fc.visible = river.enabled;
            const clip = new Graphics();
            for (const poly of river.safePolygons) {
              clip.poly(poly.flatMap(([px, py]) => [px * wsx2, py * wsy2]));
            }
            clip.fill(0xffffff);
            fc.addChild(clip);
            fc.mask = clip; // never clip.visible=false (WITNESS-01): visibility lives on the container
            if (river.flowPoses) await addFlowPoses(river.flowPoses, river.enabled);
            const tint = parseInt(river.tint.slice(1), 16);
            // Streak overlay only as fallback for a river without painted poses.
            for (const seg of river.flowPoses ? [] : river.segments) {
              const sp = new TilingSprite({ texture: tileTex, width: seg.length * wsx2, height: seg.width * wsy2 });
              sp.anchor.set(0.5);
              sp.position.set(seg.cx * wsx2, seg.cy * wsy2);
              sp.rotation = seg.angleRad;
              sp.tint = tint;
              const baseScale = Math.max(0.05, (seg.width * wsy2) / 256);
              sp.tileScale.set(baseScale, baseScale);
              fc.addChild(sp);
              segSprites.push({ sp, baseScale, speed: 42 * wsx2 });
            }
            for (const g of river.glintPoints) glints.push({ sp: null as never, x: g.x * wsx2, y: g.y * wsy2, ph: hash3(g.x, g.y), lake: false });
            secondaryWaterBox.addChild(fc);
            featureBoxes[river.id] = fc;
          }

          // Falls basin: outward ripple poses, cross-faded between consecutive poses, own clock and speed.
          let basinSprite: Sprite | null = null;
          let basinNext: Sprite | null = null;
          let basinTexes: Texture[] = [];
          if (swData.basin?.flowPoses) {
            const bp = swData.basin.flowPoses;
            basinTexes = await Promise.all(bp.frames.map((f) => load(packAssetUrl(pack.packRoot, f))));
            const mk = () => {
              const s = new Sprite(basinTexes[0]);
              s.position.set(bp.rect.x * wsx2, bp.rect.y * wsy2);
              s.width = bp.rect.width * wsx2;
              s.height = bp.rect.height * wsy2;
              s.visible = false;
              secondaryWaterBox.addChild(s);
              return s;
            };
            basinSprite = mk();
            basinNext = mk();
          }
          for (const lake of swData.lakes) {
            const fc = new Container();
            fc.visible = lake.enabled;
            const clip = new Graphics();
            for (const poly of lake.safePolygons) {
              clip.poly(poly.flatMap(([px, py]) => [px * wsx2, py * wsy2]));
            }
            clip.fill(0xffffff);
            fc.addChild(clip);
            fc.mask = clip;
            if (lake.flowPoses) await addFlowPoses(lake.flowPoses, lake.enabled);
            for (const g of lake.glintPoints) glints.push({ sp: null as never, x: g.x * wsx2, y: g.y * wsy2, ph: hash3(g.x, g.y), lake: true });
            secondaryWaterBox.addChild(fc);
            featureBoxes[lake.id] = fc;
          }

          let gi = 0;
          for (const g of glints) {
            const sp = new Sprite(glintTex);
            sp.anchor.set(0.5);
            sp.position.set(g.x, g.y);
            const sc = (g.lake ? 0.5 : 0.32) + hash3(gi, 7) * 0.25;
            sp.scale.set(sc);
            sp.tint = 0xd8f4f8;
            secondaryWaterBox.addChild(sp);
            g.sp = sp;
            gi += 1;
          }

          for (const patch of swData.seaPatches ?? []) await addFlowPoses(patch.flowPoses, true, patch.id === 'delta_sea' ? 2 : 1);

          const confBox = new Container();
          // Director 2026-10-29: the ring wakes sat on the banks, not on the water — none are spawned.
          for (const c of [] as typeof swData.confluences) {
            const sp = new Sprite(wakeTex);
            sp.anchor.set(0.5);
            sp.position.set(c.x * wsx2, c.y * wsy2);
            sp.tint = 0xeafcff;
            wakes.push({ sp, x: c.x * wsx2, y: c.y * wsy2, maxR: Math.max(2, c.radiusPx * wsx2 * 6), ph: hash3(c.x, c.y) });
            confBox.addChild(sp);
          }
          secondaryWaterBox.addChild(confBox);

          Object.assign(window as object, {
            __secondaryWaterDebug: { box: secondaryWaterBox, featureBoxes, segCount: segSprites.length, poseCount: poseSprites.length, glintCount: glints.length, wakeCount: wakes.length },
          });

          let poseClock = 0;
          let poseLastT = -1;
          let seaClock = 0;
          let deltaClock = 0;
          let basinClock = 0;
          let basinLastT = -1;
          ticks.push((t) => {
            const cfg = secondaryWaterConfigRef.current;
            secondaryWaterBox.visible = cfg.riversOn;
            if (!cfg.riversOn) return;
            const live = !reducedMotion;
            if (basinSprite && basinNext) {
              // The user's speed: poses per second, accumulated so a live change never jumps a pose.
              if (basinLastT >= 0 && live) basinClock += Math.max(0, t - basinLastT) * cfg.basinPosesPerS;
              basinLastT = t;
              const idx = Math.floor(basinClock);
              const frac = basinClock - idx;
              basinSprite.visible = live && cfg.basinPosesPerS > 0;
              basinNext.visible = basinSprite.visible;
              basinSprite.texture = basinTexes[idx % basinTexes.length];
              basinNext.texture = basinTexes[(idx + 1) % basinTexes.length];
              basinSprite.alpha = 1;
              basinNext.alpha = frac;
            }
            // 12 poses/s at 1x; accumulated so a live speed change never jumps a pose.
            if (poseLastT >= 0 && live) {
              poseClock += Math.max(0, t - poseLastT) * 12 * cfg.riverFlowSpeed;
              seaClock += Math.max(0, t - poseLastT) * cfg.seaPatchPosesPerS;
              deltaClock += Math.max(0, t - poseLastT) * cfg.deltaSeaPosesPerS;
            }
            poseLastT = t;
            for (const ps of poseSprites) {
              ps.sp.visible = ps.enabled && live;
              const clock = ps.sea === 2 ? deltaClock : ps.sea === 1 ? seaClock : poseClock;
              if (ps.spNext) {
                const idx = Math.floor(clock);
                ps.sp.texture = ps.texes[idx % ps.texes.length];
                ps.spNext.texture = ps.texes[(idx + 1) % ps.texes.length];
                ps.spNext.visible = ps.sp.visible;
                ps.spNext.alpha = clock - idx;
              } else {
                ps.sp.texture = ps.texes[Math.floor(clock) % ps.texes.length];
              }
            }
            const z = world.scale.x;
            const lodScale = z >= 0.65 ? 1.0 : z >= 0.32 ? 1.5 : 2.2;
            const lodAlpha = z >= 0.45 ? 1.0 : 0.35 + 0.65 * smooth((z - 0.18) / Math.max(1e-6, 0.45 - 0.18));
            for (const seg of segSprites) {
              seg.sp.alpha = cfg.riverFlowStrength * lodAlpha;
              seg.sp.tileScale.set(seg.baseScale * lodScale);
              if (live) {
                const period = 256 * seg.baseScale * lodScale;
                seg.sp.tilePosition.x = (t * seg.speed * cfg.riverFlowSpeed) % period;
              }
            }
            for (let i = 0; i < glints.length; i += 1) {
              const g = glints[i];
              const p = (t * 0.35 + g.ph) % 1;
              g.sp.alpha = live ? cfg.lakeShimmer * Math.sin(p * Math.PI) : cfg.lakeShimmer * 0.4;
              g.sp.rotation = g.ph * 6.28 + (live ? t * 0.05 : 0);
            }
            for (const w of wakes) {
              const p = (t * 0.5 + w.ph) % 1;
              const r = w.maxR * (0.3 + 0.7 * p);
              w.sp.scale.set(Math.max(0.02, r / 64));
              w.sp.alpha = live ? cfg.confluenceFoam * (1 - p) : 0;
            }
          });
        }
      }

      let stormoMounted = false;
      /* ── AmbientDirector + shoal (PLAN-094): deterministic admission
       * scheduler + zone-based blob pool over real shallows. The Director
       * only admits spawns (spawn log, cooldowns, caps, rare lock);
       * ShoalAdapter owns sprites/lifecycle. Live config via ref. ── */
      const ambAtlasPath = manifest.pack?.fxAtlases.ambientSeaLife;
      if (pack && ambAtlasPath && ambientSeaLayer.parent === world) {
        // leaf file, fetched by name — pack.* stays strict-schema clean
        // (same pattern as secondary-water.json, PLAN-095).
        const adJson = await fetchJson<unknown>(packAssetUrl(pack.packRoot, 'ambient-director.json')).catch(() => null);
        const directorData = adJson ? parseMappa2AmbientDirector(adJson) : null;
        const atlasTex = await load(packAssetUrl(pack.packRoot, ambAtlasPath)).catch(() => null);
        // PLAN-108: fauna leaf — stormo flock zones + cadence. Missing/invalid
        // means NO birds on mappa2, never a legacy fallback (debate r002).
        const faunaJson = await fetchJson<unknown>(packAssetUrl(pack.packRoot, 'fauna.json')).catch(() => null);
        let faunaStormo: Mappa2StormoConfig | null = null;
        let faunaAtlasFile = '';
        let faunaAtlasFrames = 4;
        let faunaCanvasW = 2752;
        let stormoZones: TakeoffZone[] = [];
        if (faunaJson) {
          try {
            const fauna = parseMappa2Fauna(faunaJson);
            faunaStormo = { ...fauna.stormo, enabled: fauna.stormo.enabled && fxOn.birds };
            faunaAtlasFile = fauna.atlas.file;
            faunaAtlasFrames = fauna.atlas.frames;
            faunaCanvasW = fauna.canvas[0];
            stormoZones = fauna.takeoffs.map((t) => ({ id: t.id, biome: t.biome, cx: t.x, cy: t.y, heading: t.heading, weight: t.weight }));
          } catch {
            console.warn('[mappa2] fauna.json failed strict parse — no birds on mappa2');
          }
        } else {
          console.warn('[mappa2] fauna.json missing — no birds on mappa2');
        }
        if (disposed) return;
        if (directorData) {
          const asx = canvas.width / directorData.canvas[0];
          const zones: ShoalZone[] = directorData.zones.map((z) => ({
            id: z.id, biome: z.biome, cx: z.cells[0][0], cy: z.cells[0][1],
            heading: z.heading, maxTravelPx: z.maxTravelPx, tintRow: z.tintRow,
            weight: z.cells[0][2],
          }));
          faunaStormoRef.current = faunaStormo;
          const director = new AmbientDirector({ shoal: zones, stormo: stormoZones }, () => {
            const base = ambientDirectorConfigRef.current;
            const faunaFam = faunaStormoRef.current;
            return faunaFam
              ? { ...base, families: { ...base.families, stormo: faunaFam } }
              : base;
          });
          // read-only occupancy declarations for the rare-event gate
          // (artifact-r003): existing effects stay independent; the
          // registry is the ONLY coupling the Director has to them.
          director.occupancy.declare('seaPattern', 'sea', 0.4);
          director.occupancy.declare('coastFoam', 'coast', 0.3);
          director.occupancy.declare('seaMarks', 'sea', 0.2);
          director.occupancy.declare(faunaStormo ? 'stormo' : 'birds', 'sky', 0.3);
          director.occupancy.declare('clouds', 'sky', 0.3);
          director.occupancy.declare('waterfall', 'land', 0.3);
          director.occupancy.declare('landLife', 'land', 0.3);
          director.occupancy.declare('secondaryWater', 'water', 0.4);
          const shoal = new ShoalAdapter(zones, atlasTex, () => ambientDirectorConfigRef.current, asx);
          ambientSeaLayer.addChild(shoal.container);
          /* PLAN-108: stormo flock adapter — painted atlas birds rising from
           * takeoff anchors, below the cloud band (z=9 < CLOUD_BAND_Z=10). */
          const stormoLayer = new Container();
          stormoLayer.zIndex = CLOUD_BAND_Z - 1;
          world.addChild(stormoLayer);
          let stormo: StormoAdapter | null = null;
          if (faunaStormo) {
            const stormoAtlas = await load(packAssetUrl(pack.packRoot, faunaAtlasFile)).catch(() => null);
            if (stormoAtlas) {
              const fw = stormoAtlas.source.width / faunaAtlasFrames;
              const frames = Array.from({ length: faunaAtlasFrames }, (_, i) =>
                new Texture({ source: stormoAtlas.source, frame: new Rectangle(i * fw, 0, fw, stormoAtlas.source.height) }));
              const asxF = canvas.width / faunaCanvasW;
              const cfgRef = faunaStormo;
              stormo = new StormoAdapter(stormoZones, frames, () => cfgRef, asxF);
              stormoLayer.addChild(stormo.container);
              stormoMounted = true;
            }
          }
          // Director's hinged silhouettes (sea-life.json leaf + png parts); placeholders stay until they load.
          void (async () => {
            const rigJson = await fetchJson<unknown>(packAssetUrl(pack.packRoot, 'sea-life.json')).catch(() => null);
            const parsed = rigJson ? Mappa2SeaLifeSchema.safeParse(rigJson) : null;
            if (!parsed?.success || disposed) return;
            const files = new Set<string>();
            for (const an of Object.values(parsed.data.animals)) for (const part of an.parts) files.add(part.file);
            const texByFile = new Map<string, Texture>();
            await Promise.all([...files].map(async (f) => {
              const t = await load(packAssetUrl(pack.packRoot, f)).catch(() => null);
              if (t) texByFile.set(f, t);
            }));
            if (!disposed) shoal.setRigs(parsed.data.animals, (f) => texByFile.get(f));
          })();
          Object.assign(window as object, {
            __ambientDebug: { layer: ambientSeaLayer, director, shoal, stormo, zones: zones.length },
          });
          let lastMs = -1;
          ticks.push((t) => {
            const cfg = ambientDirectorConfigRef.current;
            ambientSeaLayer.visible = cfg.enabled;
            const nowMs = t * 1000;
            const dMs = lastMs >= 0 ? nowMs - lastMs : 16.7;
            lastMs = nowMs;
            for (const a of director.tick(dMs, () => shoal.activeCount() + (stormo?.activeCount() ?? 0), reducedMotion)) {
              if (a.family === 'stormo') {
                if (!stormo?.spawn(a, t)) director.noteSuppressed(a, 'adapter_rejected');
              } else {
                shoal.spawn(a, t);
              }
            }
            shoal.update(t, reducedMotion);
            stormo?.update(t, reducedMotion);
          });
        }
      }

      // PLAN-098: mist + embers leaf overlay (self-contained mount; no-op off-mappa2).
      if (pack && manifest.world === 'mappa2') {
        await mountRegionalWeather({ pack, world, canvasW: canvas.width, canvasH: canvas.height, load, fetchJson, ticks, reducedMotion, packAssetUrl, disposed: () => disposed });
        // PLAN-089 T-012 pilot: village-cradle stage layer (no-op without village.json).
        await mountVillageZone({ pack, world, load, fetchJson, ticks, packAssetUrl, disposed: () => disposed });
      }

      /* ── Ambient land-life (PLAN-093): micro-life bound to real foliage.
       * Leaves fall/sway out of canopy-mask anchors, motes drift over crowns
       * and candidate biomes, flutters trace small zigzags on warm land.
       * Sprite pools + deterministic hash jitter only — Canvas-safe, no
       * mesh/shader/mask, painting untouched. Live config via ref:
       * `enabled:false` hides the container, sliders retune per-tick. ── */
      const llPack = manifest.pack?.landLife;
      if (pack && llPack && landLifeBox.parent === world) {
        const llFx = pack.fxAtlases;
        type LlAnchor = { x: number; y: number; r: number; w: number };
        const anchorsPayload = await fetchJson<{
          canvas: { width: number; height: number };
          anchors: { id: string; x: number; y: number; biomeId: string; type: string; weight: number; radius: number }[];
        }>(packAssetUrl(pack.packRoot, llPack.anchorsFile)).catch(() => null);
        const asx = anchorsPayload ? canvas.width / anchorsPayload.canvas.width : 1;
        const asy = anchorsPayload ? canvas.height / anchorsPayload.canvas.height : 1;
        const byType: Record<'leaf' | 'mote' | 'flutter', LlAnchor[]> = { leaf: [], mote: [], flutter: [] };
        for (const a of anchorsPayload?.anchors ?? []) {
          const slot = byType[a.type as keyof typeof byType];
          if (slot) slot.push({ x: a.x * asx, y: a.y * asy, r: a.radius * asx, w: a.weight });
        }
        const leafTex = llFx.landLifeLeaf ? await load(packAssetUrl(pack.packRoot, llFx.landLifeLeaf)) : null;
        const moteTex = llFx.landLifeMote ? await load(packAssetUrl(pack.packRoot, llFx.landLifeMote)) : null;
        const flutterTex = llFx.landLifeFlutter ? await load(packAssetUrl(pack.packRoot, llFx.landLifeFlutter)) : null;
        if (disposed) return;

        /** Deterministic per-slot jitter — no RNG inside the tick, runs replay identically. */
        const hash2 = (a: number, b: number) => {
          const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
          return v - Math.floor(v);
        };
        const pickAnchor = (list: LlAnchor[], i: number, gen: number) => list[Math.floor(hash2(i, gen) * list.length)];

        const leaves: { s: Sprite; born: number; life: number; x: number; y: number; fall: number; amp: number; frq: number; ph: number; sc: number }[] = [];
        if (leafTex && byType.leaf.length) {
          const n = Math.min(llPack.maxLeaves, Math.max(4, byType.leaf.length));
          for (let i = 0; i < n; i++) {
            const s = new Sprite(leafTex);
            s.anchor.set(0.5);
            s.visible = false;
            landLifeBox.addChild(s);
            leaves.push({ s, born: -1, life: 7, x: 0, y: 0, fall: 120, amp: 22, frq: 1.4, ph: 0, sc: 0.6 });
          }
        }

        const motes: { s: Sprite; ax: number; ay: number; rx: number; ry: number; f1: number; f2: number; ph: number; sc: number }[] = [];
        if (moteTex && byType.mote.length) {
          const n = Math.min(llPack.maxMotes, byType.mote.length * 2 + 8);
          for (let i = 0; i < n; i++) {
            const a = byType.mote[i % byType.mote.length];
            const s = new Sprite(moteTex);
            s.anchor.set(0.5);
            landLifeBox.addChild(s);
            motes.push({ s, ax: a.x, ay: a.y, rx: a.r * (0.3 + hash2(i, 5) * 0.5), ry: a.r * (0.2 + hash2(i, 9) * 0.35), f1: 0.10 + hash2(i, 13) * 0.16, f2: 0.07 + hash2(i, 17) * 0.13, ph: hash2(i, 21) * Math.PI * 2, sc: 0.5 + 0.35 * hash2(i, 71) });
          }
        }

        const flutters: { s: Sprite; ax: number; ay: number; r: number; ph: number; f1: number; f2: number }[] = [];
        if (flutterTex && byType.flutter.length) {
          const n = Math.min(llPack.maxFlutters, byType.flutter.length * 2);
          for (let i = 0; i < n; i++) {
            const a = byType.flutter[i % byType.flutter.length];
            const s = new Sprite(flutterTex);
            s.anchor.set(0.5);
            s.visible = false;
            landLifeBox.addChild(s);
            flutters.push({ s, ax: a.x, ay: a.y, r: a.r, ph: hash2(i, 31) * Math.PI * 2, f1: 0.9 + hash2(i, 37) * 0.7, f2: 1.6 + hash2(i, 41) * 1.1 });
          }
        }

        ticks.push((t) => {
          const cfg = landLifeConfigRef.current;
          landLifeBox.visible = cfg.enabled;
          if (!cfg.enabled) return;
          const live = !reducedMotion;
          const ts = t * cfg.speed;

          const leafTarget = live ? Math.round(cfg.leaves * leaves.length) : 0;
          for (let i = 0; i < leaves.length; i++) {
            const L = leaves[i];
            if (i >= leafTarget) { L.s.visible = false; L.born = -1; continue; }
            if (L.born < 0 || ts - L.born > L.life) {
              const gen = Math.floor(ts) * 7 + i * 53;
              const a = pickAnchor(byType.leaf, i, gen);
              L.born = ts + hash2(i, gen + 2) * 1.8;
              L.life = 6 + hash2(i, gen + 4) * 4;
              L.x = a.x + (hash2(i, gen + 6) - 0.5) * a.r * 0.55;
              L.y = a.y + (hash2(i, gen + 8) - 0.5) * a.r * 0.22;
              L.fall = 36 + hash2(i, gen + 10) * 34;
              L.amp = 6 + hash2(i, gen + 12) * 9;
              L.frq = 1.1 + hash2(i, gen + 14) * 1.2;
              L.ph = hash2(i, gen + 16) * Math.PI * 2;
              L.sc = 0.14 + hash2(i, gen + 18) * 0.12;
            }
            if (ts < L.born) { L.s.visible = false; continue; }
            const p = Math.min(1, (ts - L.born) / L.life);
            L.s.visible = true;
            L.s.position.set(L.x + Math.sin(ts * L.frq + L.ph) * L.amp * (0.3 + 0.7 * p), L.y + L.fall * p);
            L.s.rotation = Math.sin(ts * L.frq * 0.8 + L.ph) * 0.55;
            L.s.scale.set(L.sc);
            L.s.alpha = Math.sin(p * Math.PI) * 0.75 * cfg.opacity;
          }

          const moteTarget = live ? Math.round(cfg.motes * motes.length) : Math.round(0.4 * motes.length);
          for (let i = 0; i < motes.length; i++) {
            const M = motes[i];
            M.s.visible = i < moteTarget;
            if (!M.s.visible) continue;
            M.s.position.set(M.ax + Math.sin(ts * M.f1 + M.ph) * M.rx, M.ay + Math.cos(ts * M.f2 + M.ph * 1.3) * M.ry);
            M.s.scale.set(M.sc);
            M.s.alpha = Math.max(0, 0.35 + 0.3 * Math.sin(ts * 0.9 + M.ph * 2.1)) * cfg.opacity;
          }

          const flutTarget = live ? Math.round(cfg.flutter * flutters.length) : 0;
          for (let i = 0; i < flutters.length; i++) {
            const F = flutters[i];
            F.s.visible = i < flutTarget;
            if (!F.s.visible) continue;
            F.s.position.set(
              F.ax + Math.sin(ts * F.f1 + F.ph) * F.r * 0.45 + Math.sin(ts * F.f2 + F.ph * 2) * 16,
              F.ay + Math.cos(ts * F.f1 * 0.8 + F.ph) * F.r * 0.35 + Math.sin(ts * 3.1 + F.ph) * 6,
            );
            F.s.rotation = Math.cos(ts * F.f1 + F.ph) * 0.5;
            F.s.scale.set(0.8 * (0.7 + 0.3 * Math.abs(Math.sin(ts * 14 + F.ph))), 0.8);
            F.s.alpha = (0.7 + 0.3 * Math.sin(ts * 1.7 + F.ph)) * cfg.opacity;
          }
        });
      }

      // Time of day: a multiply wash over the whole world (no filter: a world-sized filter renders off-screen at a lower
      // resolution and blurred everything). Night tints blue-grey and darker, dawn and dusk amber; eased slowly.
      const wash = new Sprite(Texture.WHITE);
      wash.blendMode = 'multiply';
      wash.visible = false;
      const lit = { light: 1, warm: 0 };
      ticks.push(() => {
        const target = ambientRef.current ?? { light: 1, warm: 0 };
        lit.light += (target.light - lit.light) * 0.015;
        lit.warm += (target.warm - lit.warm) * 0.015;
        const grade = washGradeFor(lit, !!nightLightRef.current);
        if (!grade.visible) {
          wash.visible = false;
          return;
        }
        wash.tint = grade.tint;
        wash.zIndex = NIGHT_WASH_Z;
        if (wash.parent !== world) world.addChild(wash);
        wash.position.set(-margin - 2000, -marginY - 2000);
        wash.width = canvas.width + 2 * margin + 4000;
        wash.height = canvas.height + 2 * marginY + 4000;
        wash.visible = true;
      });
      if (mountainShadeUrl) {
        const shadeTex = await load(mountainShadeUrl);
        // Two stacked multiply passes: opacity >1 keeps compounding the sheet's darkness (look-dev "più scuro").
        const shade = new Sprite(shadeTex);
        const shade2 = new Sprite(shadeTex);
        for (const sp of [shade, shade2]) {
          sp.blendMode = 'multiply';
          sp.zIndex = MOUNTAIN_SHADE_Z;
          sp.width = canvas.width;
          sp.height = canvas.height;
          sp.visible = false;
          world.addChild(sp);
        }
        ticks.push(() => {
          const o = Math.max(0, mountainShadeRef.current?.opacity ?? 0);
          shade.alpha = Math.min(1, o);
          shade2.alpha = Math.min(1, Math.max(0, o - 1));
          shade.visible = shade.alpha > 0.001;
          shade2.visible = shade2.alpha > 0.001;
        });
      }
      if (mountainClarityUrl) {
        const detTex = await load(mountainClarityUrl);
        const det = new Sprite(detTex);
        det.zIndex = MOUNTAIN_SHADE_Z + 0.5;
        det.width = canvas.width;
        det.height = canvas.height;
        world.addChild(det);
        ticks.push(() => {
          det.alpha = Math.min(1, Math.max(0, mountainClarityRef.current?.opacity ?? 0));
          det.visible = det.alpha > 0.001;
        });
      }
      if (seaGradeMultUrl && seaGradeAddUrl) {
        const [multTex, addTex] = await Promise.all([load(seaGradeMultUrl), load(seaGradeAddUrl)]);
        const mult = new Sprite(multTex);
        const add = new Sprite(addTex);
        mult.blendMode = 'multiply';
        add.blendMode = 'add';
        for (const sp of [mult, add]) {
          sp.zIndex = MOUNTAIN_SHADE_Z;
          sp.width = canvas.width;
          sp.height = canvas.height;
          world.addChild(sp);
        }
        ticks.push(() => {
          const o = Math.min(1, Math.max(0, seaGradeRef.current?.opacity ?? 0));
          mult.alpha = o;
          add.alpha = o / (seaGradeRef.current?.addScale ?? 2); // the additive sheet is stored x addScale
          mult.visible = add.visible = o > 0.001;
        });
      }
      if (nightMultUrl && nightAddUrl) {
        const [multTex, addTex, bioATex, bioBTex] = await Promise.all([
          load(nightMultUrl), load(nightAddUrl),
          nightBioAUrl ? load(nightBioAUrl) : Promise.resolve(null), nightBioBUrl ? load(nightBioBUrl) : Promise.resolve(null),
        ]);
        const nMult = new Sprite(multTex);
        const nAdd = new Sprite(addTex);
        nMult.blendMode = 'multiply';
        nAdd.blendMode = 'add';
        // bioluminescence: two blob patterns of the same glowing field, cross-faded so the plankton shimmers in patches
        const bio = [bioATex, bioBTex].filter((t): t is Texture => Boolean(t)).map((t) => { const sp = new Sprite(t); sp.blendMode = 'add'; return sp; });
        for (const sp of [nMult, nAdd, ...bio]) {
          sp.zIndex = NIGHT_WASH_Z;
          sp.width = canvas.width;
          sp.height = canvas.height;
          sp.visible = false;
          world.addChild(sp);
        }
        let amount = 0;
        ticks.push((t) => {
          const nl = nightLightRef.current;
          if (!nl) return;
          const light = ambientRef.current?.light ?? 1;
          const target = Math.min(1, Math.max(0, (1 - light) / nl.fullNightAt));
          amount += (target - amount) * nl.easePerFrame;
          if (amount < 0.003) { nMult.visible = nAdd.visible = false; for (const b of bio) b.visible = false; return; }
          nMult.visible = nAdd.visible = true;
          // the sea glows only in the deep night (it starts after the windows), and breathes slowly
          const bioOn = Math.min(1, Math.max(0, (amount - nl.bio.startAt) / (1 - nl.bio.startAt)));
          bio.forEach((b, i) => {
            const phase = 0.5 + 0.5 * Math.sin(t * nl.bio.speed + i * Math.PI);
            b.alpha = bioOn * (nl.bio.floor + (1 - nl.bio.floor) * phase);
            b.visible = b.alpha > 0.003;
          });
          nMult.alpha = amount;
          // windows and lava breathe a little: two slow incommensurate waves (depth/frequencies from config)
          const br = nl.lightsBreath;
          nAdd.alpha = amount * (1 - br.depth + br.depth * Math.sin(t * br.freqA) * Math.sin(t * br.freqB + 1.1));
        });
      }
      ticks.push((t) => {
        for (const c of canopySway) {
          const ts = t * tn.forestSwaySpeed;
          const ampWorld = tn.forestSway * c.visibilityBoost;
          if (c.sprite) {
            const wave = Math.sin(ts * 0.8 + c.baseX! * 0.014 + c.baseY! * 0.01 + c.phase) + 0.45 * Math.sin(ts * 1.9 + c.baseX! * 0.05 - c.baseY! * 0.04 + c.phase * 2);
            c.sprite.x = c.baseX! + ampWorld * wave * 0.6;
            c.sprite.y = c.baseY! + ampWorld * Math.cos(ts * 0.7 + c.baseX! * 0.011 - c.baseY! * 0.012 + c.phase) * 0.35;
            continue;
          }
          const amp = ampWorld / c.scale;
          const { positions: pos, orig } = c;
          if (!pos || !orig || !c.buffer) continue;
          for (let i = 0; i < pos.length; i += 2) {
            const x = orig[i];
            const y = orig[i + 1];
            // A slow wave of wind rolling over the crowns, with a quicker flutter riding on it.
            const wave = Math.sin(ts * 0.8 + x * 0.014 + y * 0.01 + c.phase) + 0.45 * Math.sin(ts * 1.9 + x * 0.05 - y * 0.04 + c.phase * 2);
            pos[i] = x + amp * wave * 0.6;
            pos[i + 1] = y + amp * Math.cos(ts * 0.7 + x * 0.011 - y * 0.012 + c.phase) * 0.35;
          }
          c.buffer.update();
        }
      });
      // Clouds (and their shadows) cross the whole mirrored world, entering and leaving beyond what the camera can
      // show: they never pop into view half-formed at the edge of the screen.
      const cloudX = (p: number, w: number) => -margin - w - CLOUD_ENTRY_PAD_PX + p * (canvas.width + 2 * margin + 2 * w + 2 * CLOUD_ENTRY_PAD_PX);

      ticks.push(() => {
        const tone = seaToneRef.current;
        for (const entry of seaToneSprites) {
          if (tone < 0) {
            const shade = Math.max(0, 1 + tone);
            entry.base.tint = (Math.round(shade * 255) << 16) | (Math.round(shade * 255) << 8) | Math.round(shade * 255);
          } else {
            entry.base.tint = 0xffffff;
          }
          entry.lift.visible = tone > 0;
          entry.lift.alpha = Math.max(0, tone) * entry.opacity;
        }
      });

      // ── Deep sea around the painted canvas (replaces the mirrored copies of the map) ──
      if (seaTexture && (margin > 0 || marginY > 0) && meshOk) {
        const edge = seaTexture as Texture;
        const deepSeaMask = await load(seaFieldUrl);
        edge.source.style.addressMode = 'clamp-to-edge';
        // Reach past the pan bounds (±margin): the quad edge is fog-flat and unreachable,
        // so the stage colour can never draw a bright line at the screen border.
        const extX = -margin - SEA_QUAD_PAD;
        const extY = -marginY - SEA_QUAD_PAD;
        const extW = canvas.width + 2 * (margin + SEA_QUAD_PAD);
        const extH = canvas.height + 2 * (marginY + SEA_QUAD_PAD);
        const shader = Shader.from({
          gl: { vertex: VERT, fragment: DEEP_SEA_FRAG },
          resources: {
            uSea: edge.source,
            uSeaMask: deepSeaMask.source,
            u: {
              uSeaSel: { value: seaSel, type: 'vec4<f32>' },
              uExt: { value: new Float32Array([extX, extY, extW, extH]), type: 'vec4<f32>' },
              uWorld: { value: new Float32Array([canvas.width, canvas.height]), type: 'vec2<f32>' },
              uDeep: { value: hexToRgb01(tn.deepSeaColor ?? DEEP_SEA_COLOR), type: 'vec3<f32>' },
              uFog: { value: hexToRgb01(tn.deepSeaFog ?? DEEP_SEA_FOG), type: 'vec3<f32>' },
              uFade: { value: tn.deepSeaFadePx, type: 'f32' },
              uBand: { value: DEEP_SEA_BAND_PX, type: 'f32' },
              uTime: { value: 0, type: 'f32' },
            },
          },
        });
        const deepSea = new Mesh({ geometry: quad(extW, extH), shader });
        deepSea.position.set(extX, extY);
        world.addChild(deepSea);
        // NOT in seaSprites: the drag reveal only thins the painted sea (shallow water);
        // the deep margin stays opaque — and the capped seabed below has nothing to show out there.
        ticks.push((t) => {
          shader.resources.u.uniforms.uTime = reducedMotion ? 0 : t;
        });
      }

      // ── See-through sea: a seabed under the painted water, shown only while the map is dragged ──
      // Absorption-style look: the water thins out over a light, sandy floor (so it reads as clear water, not
      // as darker water), with two depth layers that slide at different speeds and tilt with the drag, a
      // refraction wobble and moving caustics. The sea mask keeps it off the land.
      const seabedReveal = { target: 0, value: 0, tiltX: 0, tiltY: 0, tiltTargetX: 0, tiltTargetY: 0 };
      let seabedShift: (panX: number, panY: number, viewW: number, viewH: number) => void = () => {};
      if (fxOn.seabed && seabed && seabed.opacity > 0 && seaSprites.length > 0) {
        const pad = 420;
        // Shallow-water effect: the bed only needs to reach a little past the painted shore.
        // Capped so the ruins and chests keep their scale no matter how wide the open sea grows —
        // and the deep margin above stays opaque anyway (the reveal only thins the painted sea).
        const bedMarginX = Math.min(margin, 700);
        const bedMarginY = Math.min(marginY, 400);
        const extX = -bedMarginX - pad;
        const extY = -bedMarginY - pad;
        const extW = canvas.width + 2 * (bedMarginX + pad);
        const extH = canvas.height + 2 * (bedMarginY + pad);
        const texW = Math.min(2048, Math.round(extW / 2));
        const art = createSeabedArt(texW, Math.round((texW * extH) / extW));
        const glintCanvas = document.createElement('canvas');
        glintCanvas.width = 32;
        glintCanvas.height = 32;
        const gctx = glintCanvas.getContext('2d');
        if (gctx) {
          const g = gctx.createRadialGradient(16, 16, 0, 16, 16, 16);
          g.addColorStop(0, 'rgba(255,236,170,0.95)');
          g.addColorStop(1, 'rgba(255,236,170,0)');
          gctx.fillStyle = g;
          gctx.fillRect(0, 0, 32, 32);
          gctx.fillStyle = 'rgba(255,246,210,0.9)';
          gctx.fillRect(15, 2, 2, 28);
          gctx.fillRect(2, 15, 28, 2);
        }
        const glintTexture = Texture.from(glintCanvas);
        const seaMaskForBed = await load(seaFieldUrl);
        const causticTexture = await load(seaTileUrl);
        causticTexture.source.style.addressMode = 'repeat';
        if (disposed) return;

        // Far layer: sand floor + caustics drifting over it.
        const far = new Container();
        const floor = new Sprite(Texture.from(art.floor));
        floor.width = extW;
        floor.height = extH;
        far.addChild(floor);
        const caustics = new TilingSprite({ texture: causticTexture, width: extW, height: extH });
        caustics.tileScale.set(halfSeaTile ? 3.2 : 1.6); // same world size whichever tile resolution is loaded
        caustics.tint = 0xfff6d8;
        caustics.alpha = 0.55;
        caustics.blendMode = 'add';
        far.addChild(caustics);
        ticks.push((t) => {
          caustics.tilePosition.set(Math.sin(t * 0.21) * 40 + t * 6, Math.cos(t * 0.17) * 40 + t * 4);
        });

        // Near layer: rocks, ruins, chests and their glints.
        const near = new Container();
        const objects = new Sprite(Texture.from(art.objects));
        objects.width = extW;
        objects.height = extH;
        near.addChild(objects);
        art.glints.forEach((glint, index) => {
          const star = new Sprite(glintTexture);
          star.anchor.set(0.5);
          star.x = glint.u * extW;
          star.y = glint.v * extH;
          star.scale.set(1.6);
          star.alpha = 0;
          near.addChild(star);
          if (!reducedMotion || index === 0) {
            ticks.push((t) => {
              const p = (((t + glint.phase) % glint.period) + glint.period) % glint.period / glint.period;
              star.alpha = reducedMotion ? 0.5 : Math.max(0, Math.sin(p * Math.PI)) ** 3 * 0.9;
            });
          }
        });

        // One mask for the whole bed: the painted sea mask inside the canvas (its open water lifted to full
        // strength — it fades to ~75% near the edges, which drew a rectangle) and open water all around it.
        const maskScale = 0.25;
        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = Math.ceil(extW * maskScale);
        maskCanvas.height = Math.ceil(extH * maskScale);
        const mctx = maskCanvas.getContext('2d', { willReadFrequently: true });
        if (mctx) {
          const cx = Math.round((0 - extX) * maskScale);
          const cy = Math.round((0 - extY) * maskScale);
          const cw = Math.round(canvas.width * maskScale);
          const ch = Math.round(canvas.height * maskScale);
          mctx.drawImage(seaMaskForBed.source.resource as CanvasImageSource, cx, cy, cw, ch);
          const data = mctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height);
          for (let y = 0; y < maskCanvas.height; y += 1) {
            for (let x = 0; x < maskCanvas.width; x += 1) {
              const i = (y * maskCanvas.width + x) * 4;
              const inside = x >= cx && x < cx + cw && y >= cy && y < cy + ch;
              const a = inside ? Math.min(255, Math.max(0, (data.data[i + seaFieldByte] - 40) * 1.8)) : 255;
              data.data[i] = 255;
              data.data[i + 1] = 255;
              data.data[i + 2] = 255;
              data.data[i + 3] = a;
            }
          }
          mctx.putImageData(data, 0, 0);
        }
        const bedMask = new Sprite(Texture.from(maskCanvas));
        bedMask.x = extX;
        bedMask.y = extY;
        bedMask.width = extW;
        bedMask.height = extH;
        const bedBox = new Container();
        bedBox.mask = bedMask;
        bedBox.addChild(far, near);
        bedBox.visible = false;

        // Refraction: a slow wobble over the whole bed (only while it is visible).
        const noise = new Sprite(Texture.from(createRefractionNoise()));
        noise.texture.source.style.addressMode = 'repeat';
        noise.renderable = false;
        noise.scale.set(6);
        const refraction = new DisplacementFilter({ sprite: noise, scale: 14, resolution: app.renderer.resolution });
        ticks.push((t) => {
          noise.x = t * 18;
          noise.y = t * 11;
        });

        // The bed goes right under the painted sea, above the land base: the sea is what turns transparent.
        // The sea sprites overlap their mirrors by a few px, so they are thinned out as one flattened group
        // (AlphaFilter): per-sprite alpha would double up in the overlaps and draw the old canvas rectangle.
        const seaIndex = Math.min(...seaSprites.map((sprite) => world.getChildIndex(sprite)));
        const seaGroup = new Container();
        for (const sprite of seaSprites) seaGroup.addChild(sprite);
        world.addChildAt(seaGroup, seaIndex);
        const seaAlpha = new AlphaFilter({ alpha: 1, resolution: app.renderer.resolution, antialias: 'inherit' });
        world.addChildAt(noise, seaIndex);
        world.addChildAt(bedMask, seaIndex);
        world.addChildAt(bedBox, seaIndex + 2);

        const clearest = 1 - seabed.opacity;
        ticks.push(() => {
          const r = seabedReveal;
          r.value += (r.target - r.value) * (r.target > r.value ? 0.12 : 0.05);
          r.tiltX += (r.tiltTargetX - r.tiltX) * 0.12;
          r.tiltY += (r.tiltTargetY - r.tiltY) * 0.12;
          const on = r.value > 0.004;
          bedBox.visible = on;
          bedBox.filters = on && !reducedMotion ? [refraction] : null;
          seaAlpha.alpha = 1 - (1 - clearest) * r.value;
          seaGroup.filters = on ? [seaAlpha] : null;
          if (seaRevealOnly) for (const sprite of seaSprites) sprite.visible = on;
        });

        const depthNear = seabed.parallax;
        const depthFar = Math.max(0.4, seabed.parallax - 0.12);
        seabedShift = (panX, panY, viewW, viewH) => {
          // Centre-relative parallax per depth, plus the tilt: the drag leans the view, so the far floor lags
          // more than the near ruins, as if the sea were a glass block seen at an angle.
          const ox = panX - (canvas.width / 2 - viewW / 2);
          const oy = panY - (canvas.height / 2 - viewH / 2);
          const tx = seabedReveal.tiltX;
          const ty = seabedReveal.tiltY;
          far.position.set(extX + (1 - depthFar) * ox + tx * 1.6, extY + (1 - depthFar) * oy + ty * 1.6);
          near.position.set(extX + (1 - depthNear) * ox + tx * 0.7, extY + (1 - depthNear) * oy + ty * 0.7);
        };
        ticks.push(() => {
          const cam = camRef.current;
          if (cam) seabedShift(cam.panX, cam.panY, app.screen.width / cam.zoom, app.screen.height / cam.zoom);
        });
      }

      // ── Cloud shadows: each drifting cloud carries its own soft-edged shadow on the ground ──
      // Only the shared layer and the silhouette baker live here (below every later layer). The shadow
      // sprites themselves are spawned by the cloud block, one per cloud — a shadow that drifts without
      // a cloud above it is the decoupled replay this replaced.
      let cloudShadowLayer: Container | null = null;
      let bakeCloudShadow: ((src: string) => Promise<Texture>) | null = null;
      if (fxOn.cloudShadows) {
        const layer = new Container();
        const shadowTextures = new Map<string, Texture>();
        // The shipped shadow sprites are pale blurred clouds (made for a multiply blend, which barely darkens):
        // only their shape is kept, blurred once more and filled with a dark green-black, baked into a texture.
        bakeCloudShadow = async (src: string) => {
          const cached = shadowTextures.get(src);
          if (cached) return cached;
          const tex = await load(cloudAssetUrl(src));
          const pad = CLOUD_SHADOW_BLUR_PX * 2;
          const c = document.createElement('canvas');
          c.width = tex.width + pad * 2;
          c.height = tex.height + pad * 2;
          const ctx = c.getContext('2d');
          if (ctx) {
            ctx.filter = `blur(${CLOUD_SHADOW_BLUR_PX}px)`;
            ctx.drawImage(tex.source.resource as CanvasImageSource, pad, pad);
            ctx.filter = 'none';
            ctx.globalCompositeOperation = 'source-in';
            ctx.fillStyle = CLOUD_SHADOW_COLOR;
            ctx.fillRect(0, 0, c.width, c.height);
          }
          const baked = Texture.from(c);
          shadowTextures.set(src, baked);
          return baked;
        };
        cloudShadowLayer = layer;
        world.addChild(layer);
      }

      buildStep();
      // ── Open-sea pattern (shader) ──
      if (fxOn.seaPattern && meshOk) {
        const pattern = await load(seaTileUrl);
        pattern.source.style.addressMode = 'repeat';
        const seaMask = await load(seaFieldUrl);
        const rad = (seaPatternConfig.motionAngle * Math.PI) / 180;
        const shader = Shader.from({
          gl: { vertex: VERT, fragment: SEA_PATTERN_FRAG },
          resources: {
            uPattern: pattern.source,
            uSeaMask: seaMask.source,
            u: {
              uSeaSel: { value: seaSel, type: 'vec4<f32>' },
              uTime: { value: 0, type: 'f32' },
              uWorld: { value: new Float32Array([canvas.width, canvas.height]), type: 'vec2<f32>' },
              // Same reach as the deep-sea quad (SEA_QUAD_PAD past the pan bounds).
              uExtent: { value: new Float32Array([-margin - SEA_QUAD_PAD, -marginY - SEA_QUAD_PAD, canvas.width + 2 * (margin + SEA_QUAD_PAD), canvas.height + 2 * (marginY + SEA_QUAD_PAD)]), type: 'vec4<f32>' },
              uPatternScale: { value: seaPatternConfig.patternScale, type: 'f32' },
              uLineOpacity: { value: seaPatternConfig.lineOpacity, type: 'f32' },
              uLineColor: { value: hexToRgb01(seaPatternConfig.lineColor), type: 'vec3<f32>' },
              uMotion: { value: seaPatternConfig.motionEnabled && !reducedMotion ? 1 : 0, type: 'f32' },
              uMotionAmount: { value: seaPatternConfig.motionAmount, type: 'f32' },
              uMotionPeriod: { value: seaPatternConfig.motionPeriod, type: 'f32' },
              uMotionDir: { value: new Float32Array([Math.cos(rad), Math.sin(rad)]), type: 'vec2<f32>' },
            },
          },
        });

        const seaQuad = quad(canvas.width + 2 * (margin + SEA_QUAD_PAD), canvas.height + 2 * (marginY + SEA_QUAD_PAD));
        const seaMesh = new Mesh({ geometry: seaQuad, shader });
        seaMesh.position.set(-margin - SEA_QUAD_PAD, -marginY - SEA_QUAD_PAD);
        world.addChild(seaMesh);
        ticks.push((t) => {
          const cfg = seaPatternConfigRef.current;
          const uniforms = shader.resources.u.uniforms;
          uniforms.uTime = t;
          uniforms.uPatternScale = cfg.patternScale;
          uniforms.uLineOpacity = cfg.lineOpacity;
          uniforms.uLineColor = hexToRgb01(cfg.lineColor);
          uniforms.uMotion = cfg.motionEnabled && !reducedMotion ? 1 : 0;
          uniforms.uMotionAmount = cfg.motionAmount;
          uniforms.uMotionPeriod = cfg.motionPeriod;
          const liveRad = (cfg.motionAngle * Math.PI) / 180;
          uniforms.uMotionDir = new Float32Array([Math.cos(liveRad), Math.sin(liveRad)]);
        });
      }

      /* PLAN-137 sea glint: one broken sun/moon path clipped to the sea mask.
       * It is deliberately a single weak additive sprite, not a physical reflection;
       * its position and strength come only from the same continuous clock/ambient. */
      if (skyWheelRef.current?.enabled !== false && skyWheelRef.current?.seaGlint) {
        const glintCfg = skyWheelRef.current.seaGlint;
        const [glintTex, glintMaskTex] = await Promise.all([load(glintCfg.url), load(seaMaskUrl)]);
        if (disposed) return;
        const glint = new Sprite(glintTex);
        glint.anchor.set(0.5, 0);
        glint.width = glintCfg.widthWorldPx;
        glint.height = glintCfg.heightWorldPx;
        glint.y = glintCfg.topWorldPx;
        glint.blendMode = 'add';
        const glintMask = new Sprite(glintMaskTex);
        glintMask.width = canvas.width;
        glintMask.height = canvas.height;
        world.addChild(glintMask);
        glint.mask = glintMask;
        world.addChild(glint);
        ticks.push(() => {
          const cfg = skyWheelRef.current;
          const gc = cfg?.seaGlint;
          if (!cfg || !gc || cfg.enabled === false) { glint.visible = false; return; }
          const amb = ambientRef.current ?? { light: 1, warm: 0 };
          glint.x = seaGlintX(cfg.cycleFraction, canvas.width, gc.widthWorldPx, gc.travelMarginWorldPx);
          glint.alpha = seaGlintOpacity(amb.light, amb.warm, gc);
          glint.visible = glint.alpha > 0.004;
          const night = Math.min(1, Math.max(0, (gc.fullNightAtLight - amb.light) / gc.fullNightAtLight));
          glint.tint = night > amb.warm ? 0xbfd7ff : 0xffc982;
        });
      }

      // ── Painted waves and sea marks: fade in, hold, fade out, drift ──
      const seaMaskForMarks = fxOn.waves || fxOn.seaMarks ? await load(seaMaskUrl) : null;
      /** Every wave and sea mark, for the spacing rule (also read by the sea creatures). */
      const liveMarks: { x: number; y: number; active: boolean; cycle: number }[] = [];
      const addMarks = async (
        marks: { src: string; x: number; y: number; width: number; height: number; delaySeconds: number; flip?: boolean; driftX?: number; driftY?: number }[],
        cycleSeconds: number,
        visibleFraction: number,
        opacity: number,
        motion: (p: number, visible: number, mark: (typeof marks)[number]) => { dx: number; dy: number },
      ) => {
        const layer = new Container();
        if (seaMaskForMarks) {
          const mask = new Sprite(seaMaskForMarks);
          mask.width = canvas.width;
          mask.height = canvas.height;
          world.addChild(mask);
          layer.mask = mask;
        }
        const visible = Math.min(0.99, Math.max(0.01, visibleFraction));
        for (const mark of marks) {
          const slot = { x: mark.x + mark.width / 2, y: mark.y + mark.height / 2, active: false, cycle: -1 };
          liveMarks.push(slot);
          const tex = await load(`/assets/atmosphere/${mark.src}`);
          const sprite = new Sprite(tex);
          sprite.anchor.set(0.5, 0);
          const scale = Math.min(mark.width / tex.width, mark.height / tex.height);
          sprite.scale.set(scale * (mark.flip ? -1 : 1), scale);
          const baseX = mark.x + mark.width / 2;
          sprite.x = baseX;
          sprite.y = mark.y;
          sprite.alpha = 0;
          layer.addChild(sprite);
          ticks.push((t) => {
            const p = (((t + mark.delaySeconds) % cycleSeconds) + cycleSeconds) % cycleSeconds / cycleSeconds;
            // A mark only plays a cycle when no other wave or mark is on screen near it: they never bunch up.
            const cycle = Math.floor((t + mark.delaySeconds) / cycleSeconds);
            if (cycle !== slot.cycle) {
              slot.cycle = cycle;
              slot.active = !liveMarks.some((o) => o !== slot && o.active && Math.hypot(o.x - slot.x, o.y - slot.y) < tn.markSpacingPx);
            }
            sprite.alpha = slot.active ? opacity * track(p, [[0, 0], [visible * 0.22, 1], [visible * 0.78, 1], [visible, 0], [1, 0]]) : 0;
            const { dx, dy } = motion(p, visible, mark);
            sprite.x = baseX + dx;
            sprite.y = mark.y + dy;
          });
        }
        world.addChild(layer);
      };
      // Recomposed packs ship `atmosphere-marks.json`: the same authored mark
      // anchors remapped onto the new geography, so painted waves/foam play on
      // the recomposed coasts instead of ghosting on the canonical shoreline.
      const atmosphereMarks = pack
        ? await fetchJson<{
            seaMarks?: { coast?: { x: number; y: number }[]; open?: { x: number; y: number }[] };
            waves?: { marks?: { x: number; y: number }[] };
          }>(packAssetUrl(pack.packRoot, 'atmosphere-marks.json')).catch(() => null)
        : null;
      if (fxOn.seaMarks && defaultSeaMarksConfig.enabled) {
        const cfg = defaultSeaMarksConfig;
        const points = atmosphereMarks?.seaMarks;
        const marks = points
          ? buildMarksFromPoints([...(points.coast ?? []), ...(points.open ?? [])], SEA_MARKS_SEED)
          : cfg.marks;
        await addMarks(marks, cfg.cycleSeconds, cfg.visibleFraction, cfg.opacity, (p, visible, m) => ({
          dx: track(p, [[0, 0], [visible * 0.78, 0], [visible, m.driftX ?? 0], [1, m.driftX ?? 0]]),
          dy: track(p, [[0, m.driftY ?? 0], [visible * 0.22, 0], [visible * 0.78, 0], [visible, -(m.driftY ?? 0)], [1, -(m.driftY ?? 0)]]),
        }));
      }
      if (fxOn.waves) {
        const cfg = atmosphereAssets.waves;
        const overrides = atmosphereMarks?.waves?.marks;
        const marks = overrides?.length === cfg.marks.length
          ? cfg.marks.map((m, i) => ({ ...m, x: overrides[i].x, y: overrides[i].y }))
          : cfg.marks;
        await addMarks(marks, cfg.cycleSeconds, cfg.visibleFraction, cfg.opacity, (p, visible) => ({
          dx: 0,
          dy: track(p, [[0, cfg.bobWorldPx], [visible, -cfg.bobWorldPx], [1, -cfg.bobWorldPx]]),
        }));
      }
      const wonderLayer = new Container();
      // ── Sea wonders (kraken, whale, pirate ship): a rare one surfaces in open water, stays, sinks ──
      if (fxOn.wonders && seaWonderCatalog.length > 0) {
        const points = await fetchJson<{ wonder?: { x: number; y: number }[] }>(pointsUrl);
        const anchors = points.wonder ?? [];
        const sprites = await Promise.all(seaWonderCatalog.map(async (w) => ({ w, tex: await load(`/assets/atmosphere/${w.src}`) })));
        if (disposed) return;
        const layer = wonderLayer;
        const live: { x: number; y: number; until: number }[] = [];
        let seenForcedWonder = forcedWonderRef.current;
        // Rare by design: the first one comes somewhere in the first half of the interval, then one every
        // `wonderEveryS` seconds on average (a random wait of 0.6x to 1.4x, so it never looks metronomic).
        let nextAt = tn.wonderEveryS * (0.2 + Math.random() * 0.4);
        const spawnWonder = (t: number) => {
          const free = anchors.filter(
            (a) =>
              !live.some((o) => Math.hypot(o.x - a.x, o.y - a.y) < wonderSpawnDefaults.minWonderSpacing) &&
              !liveMarks.some((m) => m.active && Math.hypot(m.x - a.x, m.y - a.y) < wonderSpawnDefaults.minDistanceFromWaveMarks),
          );
          if (free.length === 0) return false;
          const at = free[Math.floor(Math.random() * free.length)];
          const { w, tex } = sprites[Math.floor(Math.random() * sprites.length)];
          const sprite = new Sprite(tex);
          sprite.anchor.set(0.5);
          const base = WONDER_WIDTH_PX / tex.width;
          sprite.scale.set(base);
          sprite.alpha = 0;
          layer.addChild(sprite);
          const born = t;
          const inS = (w.animation === 'rise' ? wonderSpawnDefaults.riseDurationMs : wonderSpawnDefaults.fadeDurationMs) / 1000;
          const outS = wonderSpawnDefaults.fadeDurationMs / 1000;
          const entrance = w.entrance;
          const sailRad = ((entrance?.sailAngle ?? 0) * Math.PI) / 180;
          const sailBack = ((entrance?.sailDistance ?? 0) / 100) * WONDER_WIDTH_PX;
          live.push({ x: at.x, y: at.y, until: t + WONDER_LIFETIME_S });
          const tick = (now: number) => {
            const age = now - born;
            if (age > WONDER_LIFETIME_S) {
              layer.removeChild(sprite);
              sprite.destroy();
              ticks.splice(ticks.indexOf(tick), 1);
              return;
            }
            const enter = Math.min(1, age / inS);
            const ease = 1 - (1 - enter) ** 3;
            const leave = Math.min(1, Math.max(0, (age - (WONDER_LIFETIME_S - outS)) / outS));
            sprite.alpha = w.opacity * ease * (1 - leave);
            if (entrance?.type === 'sail') {
              // Sails in along its bow, keeps gliding, fades out.
              const travel = -sailBack * (1 - ease) + age * 14;
              sprite.x = at.x + Math.cos(sailRad) * travel;
              sprite.y = at.y + Math.sin(sailRad) * travel;
            } else {
              // Breaks the surface from below: rises and grows, then sinks back as it fades.
              const off = ((entrance?.riseOffset ?? 0) / 100) * tex.height * base;
              const grow = entrance?.riseScale ?? 1;
              sprite.x = at.x;
              sprite.y = at.y + off * (1 - ease) + off * 0.6 * leave;
              sprite.scale.set(base * (grow + (1 - grow) * ease) * (1 - 0.15 * leave));
            }
          };
          ticks.push(tick);
          return true;
        };
        if (import.meta.env.DEV || import.meta.env.MODE === 'playwright') {
          Object.assign(window as object, { __wonders: () => live.length });
        }
        ticks.push((t) => {
          for (let i = live.length - 1; i >= 0; i -= 1) if (live[i].until < t) live.splice(i, 1);
          if (forcedWonderRef.current !== seenForcedWonder) {
            // The Director asked for one now: it ignores the timer (still one at a time, still never on land).
            seenForcedWonder = forcedWonderRef.current;
            if (live.length < wonderSpawnDefaults.maxActiveWonders) spawnWonder(t);
            return;
          }
          if (reducedMotion || t < nextAt || live.length >= wonderSpawnDefaults.maxActiveWonders) return;
          nextAt = t + tn.wonderEveryS * (0.6 + Math.random() * 0.8);
          spawnWonder(t);
        });
      }

      buildStep();
      // ── Coastal foam (shader) ──
      if (fxOn.coastFoam && meshOk) {
        const hiSuf = hiRes ? '.hi' : '';
        // distance fields: full / .hi (hi-res base) / .half (gpuLight) — smooth fields, sampled in world px (uWorld)
        const distSuf = hiRes ? '.hi' : halfDistanceMasks ? '.half' : '';
        const dist = await load(coastDistanceUrl.replace('.webp', `${distSuf}.webp`));
        // clean plate under the painted surf (pipeline: masks/foam_clean.webp); absent -> the surf just stays put
        const foamSuf = hiRes ? '.hi' : gpuLight?.halfFoamMasks ? '.half' : '';
        const clean = await load(coastDistanceUrl.replace('coast_distance.webp', `foam_clean${foamSuf}.webp`)).catch(() => null);
        // painted base, re-sampled at displaced uv for the flow map (the water itself travels)
        const displayedBase = hiLand ? `layers/${hiLand.baseFile}` : 'layers/base_flat.nocanopy.webp';
        const baseFile = foamBaseFromDisplayed && !hiRes && canopyOn ? displayedBase : `layers/base_flat${hiSuf}.webp`;
        const baseTex = pack ? await load(packAssetUrl(pack.packRoot, baseFile)).catch(() => null) : null;
        // land distance + surf adjacency: the whitewater that climbs the rock faces (pipeline: masks/land_distance.webp)
        const landDist = await load(coastDistanceUrl.replace('coast_distance.webp', `land_distance${distSuf}.webp`)).catch(() => null);
        // extracted painted surf strokes — the foam material is the painting itself (pipeline: masks/foam_strokes.webp)
        const strokes = await load(coastDistanceUrl.replace('coast_distance.webp', `foam_strokes${foamSuf}.webp`)).catch(() => null);
        // where the surf may exist at all (pipeline: masks/surf_zones.webp); absent -> everywhere, as before
        const zonesPacked = Boolean(seaZonesUrl) && !hiRes; // the hi-res surf keeps its own .hi zones mask
        const zones = zonesPacked
          ? await load(seaFieldUrl)
          : await load(coastDistanceUrl.replace('coast_distance.webp', `surf_zones${hiSuf}.webp`)).catch(() => null);
        const c = coastFoamConfig;
        const shader = Shader.from({
          gl: { vertex: VERT, fragment: COAST_FOAM_FRAG },
          resources: {
            uDist: dist.source,
            uClean: (clean ?? Texture.EMPTY).source,
            uBase: (baseTex ?? Texture.EMPTY).source,
            uLand: (landDist ?? Texture.EMPTY).source,
            uStrokes: (strokes ?? Texture.EMPTY).source,
            uZones: (zones ?? Texture.WHITE).source,
            u: {
              uZoneSel: { value: new Float32Array(zonesPacked ? [0, 1, 0, 0] : [0, 0, 0, 1]), type: 'vec4<f32>' },
              uTime: { value: 0, type: 'f32' },
              uWorld: { value: new Float32Array([canvas.width, canvas.height]), type: 'vec2<f32>' },
              uDMax: { value: 160, type: 'f32' },
              uFoamColor: { value: new Float32Array(c.color), type: 'vec3<f32>' },
              uStrength: { value: c.strength, type: 'f32' },
              uDissolveStart: { value: c.dissolveStartWorldPx, type: 'f32' },
              uDissolveEnd: { value: c.dissolveEndWorldPx, type: 'f32' },
              uCrestSpeed: { value: c.crestSpeedWorldPxPerSecond, type: 'f32' },
              uSwash: { value: clean ? 1 : 0, type: 'f32' },
            },
          },
        });
        world.addChild(new Mesh({ geometry: quad(canvas.width, canvas.height), shader, label: 'coast-foam' }));
        ticks.push((t) => {
          const cfg = coastFoamConfigRef.current;
          const uniforms = shader.resources.u.uniforms;
          uniforms.uTime = reducedMotion ? 3 : t;
          uniforms.uFoamColor = new Float32Array(cfg.color);
          uniforms.uStrength = cfg.strength;
          uniforms.uDissolveStart = cfg.dissolveStartWorldPx;
          uniforms.uDissolveEnd = cfg.dissolveEndWorldPx;
          uniforms.uCrestSpeed = cfg.crestSpeedWorldPxPerSecond;
        });
      }

      // ── Birds: flocks crossing on a cycle, wings from a horizontal frame strip ──
      if (fxOn.birds && !stormoMounted && atmosphereAssets.birds && atmosphereAssets.birds.flights.length > 0) {
        const cfg = atmosphereAssets.birds;
        const strip = await load(`/assets/atmosphere/${cfg.strip}`);
        const fw = strip.source.width / cfg.frameCount;
        const frames = Array.from(
          { length: cfg.frameCount },
          (_, i) => new Texture({ source: strip.source, frame: new Rectangle(i * fw, 0, fw, strip.source.height) }),
        );
        const layer = new Container();
        const rnd = (min: number, max: number) => min + Math.random() * (max - min);
        for (const base of cfg.flights) {
          // Same per-session randomisation as WorldSurfaceBirds, so flocks never repeat exactly.
          const rawDx = base.dx * rnd(0.6, 1.4);
          const flight = {
            ...base,
            originX: Math.max(0, base.originX + rnd(-300, 300)),
            originY: Math.max(0, base.originY + rnd(-150, 150)),
            dx: rawDx,
            dy: base.dy * rnd(0.7, 1.3),
            startDelaySeconds: rnd(0, base.cycleSeconds),
            flightSeconds: base.flightSeconds * rnd(0.7, 1.4),
            cycleSeconds: base.cycleSeconds * rnd(0.8, 1.2),
            flapSeconds: base.flapSeconds * rnd(0.8, 1.3),
            opacity: Math.min(1, base.opacity * rnd(0.8, 1.1)),
          };
          const span = Math.min(0.99, Math.max(0.005, flight.flightSeconds / flight.cycleSeconds));
          for (const bird of base.birds) {
            const sprite = new Sprite(frames[0]);
            sprite.anchor.set(0.5);
            sprite.width = bird.width;
            sprite.height = bird.height;
            if (rawDx < 0) sprite.scale.x *= -1;
            const x0 = flight.originX + bird.offsetX + rnd(-20, 20) + bird.width / 2;
            const y0 = flight.originY + bird.offsetY + rnd(-10, 10) + bird.height / 2;
            const delay = Math.max(0, Math.min(1, bird.delayFraction + rnd(-0.05, 0.05))) * flight.flightSeconds - flight.startDelaySeconds;
            sprite.alpha = 0;
            layer.addChild(sprite);
            ticks.push((t) => {
              const p = ((((t - delay) % flight.cycleSeconds) + flight.cycleSeconds) % flight.cycleSeconds) / flight.cycleSeconds;
              const along = Math.min(1, p / span);
              sprite.x = x0 + flight.dx * along;
              sprite.y = y0 + flight.dy * along;
              sprite.alpha = flight.opacity * track(p, [[0, 0], [span * 0.12, 1], [span * 0.7, 1], [span, 0], [1, 0]]);
              sprite.texture = frames[Math.floor(t / (flight.flapSeconds / cfg.frameCount)) % cfg.frameCount];
            });
          }
        }
        world.addChild(layer);
      }

      buildStep();
      // ── Clouds: the same bands as their shadows, drifting above everything ──
      // Wonders sit above the sea pattern, the waves and the coast foam.
      world.addChild(wonderLayer);

      // ── Land life: smoke from the village ──
      if (fxOn.landLife && !reducedMotion) {
        // Smoke: a few soft puffs rise from the roofs, lean with the same wind, and thin out.
        const smokeCanvas = document.createElement('canvas');
        smokeCanvas.width = 64;
        smokeCanvas.height = 64;
        const sctx = smokeCanvas.getContext('2d');
        if (sctx) {
          const g = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
          g.addColorStop(0, 'rgba(236,230,218,0.85)');
          g.addColorStop(1, 'rgba(236,230,218,0)');
          sctx.fillStyle = g;
          sctx.fillRect(0, 0, 64, 64);
        }
        const smokeTexture = Texture.from(smokeCanvas);
        const smokeLayer = new Container();
        world.addChild(smokeLayer);
        for (const chimney of VILLAGE_CHIMNEYS) {
          for (let i = 0; i < SMOKE_PUFFS; i += 1) {
            const puff = new Sprite(smokeTexture);
            puff.anchor.set(0.5);
            puff.alpha = 0;
            smokeLayer.addChild(puff);
            const offset = (i / SMOKE_PUFFS) * SMOKE_LIFE_S + chimney.x * 0.003;
            ticks.push((t) => {
              const life = (((t + offset) % SMOKE_LIFE_S) + SMOKE_LIFE_S) / SMOKE_LIFE_S % 1;
              puff.x = chimney.x + life * 46 + Math.sin(life * 5 + chimney.y) * 4;
              puff.y = chimney.y - life * 78;
              puff.scale.set(0.35 + life * 0.85);
              puff.alpha = Math.sin(Math.PI * Math.min(1, life * 1.15)) * 0.42 * tn.smokeAmount;
            });
          }
        }

      }

      if (fxOn.clouds) {
        const bandIndex: Record<string, number> = { far: 0, mid: 1, near: 2 };
        for (const band of cloudBands) {
          // Each band is a layer of its own at its own height: higher clouds slide further against the ground when
          // the camera pans (parallax), drift with a slight wind shear, and every cloud slowly changes shape.
          const level = bandIndex[band.name] ?? 1;
          const layer = new Container();
          const parallax = CLOUD_PARALLAX[level] * tn.cloudParallax;
          bandLayers.push({ layer, parallax });
          layer.zIndex = CLOUD_BAND_Z;
          world.addChild(layer);
          // Clouds are born at the upwind edge and carried across by the wind: a new one every so often, each
          // formed from a sprite of the band with its own size, height and shape, and dissolved at the far edge.
          const pool: { tex: Texture; shadowTex: Texture | null; width: number; y: number }[] = [];
          for (const s of band.sprites) {
            pool.push({
              tex: await load(cloudAssetUrl(s.src)),
              shadowTex: bakeCloudShadow ? await bakeCloudShadow(s.shadowSrc) : null,
              width: s.width * band.scale,
              y: s.y,
            });
          }
          if (disposed || pool.length === 0) continue;
          const crossing = () => band.driftSeconds / cloudSpeed;
          type Cloud = { sp: Sprite; sh: Sprite | null; shBase: number; t0: number; w: number; baseScale: number; h: number; phase: number; y: number; shown: number };
          const alive: Cloud[] = [];
          let nextBirth = 0;
          const birthCloud = (t0: number) => {
            const k = pool[Math.floor(Math.random() * pool.length)];
            const sp = new Sprite(k.tex);
            sp.anchor.set(0.5);
            const w = k.width * (0.9 + Math.random() * 0.2);
            const baseScale = w / k.tex.width;
            sp.scale.set(baseScale);
            sp.alpha = band.opacity * cloudOpacityScaleRef.current;
            sp.tint = cloudTintRef.current;
            layer.addChild(sp);
            // Every cloud carries its own shadow: born with it, drifting with it, gone with it.
            let sh: Sprite | null = null;
            let shBase = 0;
            if (cloudShadowLayer && k.shadowTex) {
              sh = new Sprite(k.shadowTex);
              sh.anchor.set(0.5);
              // The baked texture carries blur padding on every side: scale so the silhouette
              // (the padding-free core) matches the cloud's own width.
              shBase = w / (k.shadowTex.width - CLOUD_SHADOW_BLUR_PX * 4);
              sh.scale.set(shBase);
              cloudShadowLayer.addChild(sh);
            }
            alive.push({
              sp, sh, shBase, t0, w, baseScale, h: k.tex.height * baseScale,
              phase: Math.random() * Math.PI * 2,
              // Anywhere over the map, sea included: a random height across the whole painted canvas
              // plus the sea margins, not the narrow band of the sprite's authored y.
              y: -marginY + Math.random() * (canvas.height + 2 * marginY),
              shown: 1,
            });
          };
          // Start the sky already populated: one cloud per sprite of the band, at random points of their crossing.
          for (let i = 0; i < pool.length * 2; i += 1) birthCloud(-Math.random() * crossing());
          nextBirth = 0;
          ticks.push((t) => {
            // Spawn: the next cloud is born at the upwind edge (the sprite is parked off-world until its crossing starts).
            const D = crossing();
            if (t >= nextBirth) {
              birthCloud(t);
              nextBirth = t + (D / pool.length) * (0.6 + Math.random() * 0.8);
            }
            for (let i = alive.length - 1; i >= 0; i -= 1) {
              const c = alive[i];
              const p = (t - c.t0) / D;
              if (p >= 1) {
                layer.removeChild(c.sp);
                c.sp.destroy();
                c.sh?.destroy();
                alive.splice(i, 1);
                continue;
              }
              const sp = c.sp;
              sp.x = cloudX(p, c.w) + c.w / 2;
              // Born and dissolving: formed over the first 12% of the crossing, gone over the last 12%.
              const formed = smoothstep01(p / 0.12) * (1 - smoothstep01((p - 0.88) / 0.12));
              const h = c.h;
              // Wind shear: the higher the layer, the more its path meanders across the map.
              sp.y = c.y + h / 2 + Math.sin(t * 0.045 + c.phase) * (14 + level * 16);
              if (!reducedMotion) {
                sp.scale.set(c.baseScale * (1 + 0.045 * tn.cloudMorph * Math.sin(t * 0.11 + c.phase)), c.baseScale * (1 + 0.04 * tn.cloudMorph * Math.sin(t * 0.083 + c.phase * 1.7)));
                sp.rotation = 0.02 * tn.cloudMorph * Math.sin(t * 0.07 + c.phase);
              }
              // A cloud over a point of interest thins out instead of hiding it.
              let want = 1;
              for (const anchor of anchorsRef.current) {
                const dx = Math.max(0, Math.abs(sp.x + layer.x - anchor.x) - c.w / 2);
                const dy = Math.max(0, Math.abs(sp.y + layer.y - anchor.y) - h / 2);
                const d = Math.hypot(dx, dy) / CLOUD_CLEAR_RADIUS_PX;
                want = Math.min(want, CLOUD_CLEAR_MIN + (1 - CLOUD_CLEAR_MIN) * Math.min(1, d));
              }
              c.shown += (want - c.shown) * 0.08;
              sp.alpha = band.opacity * cloudOpacityScaleRef.current * c.shown * formed;
              sp.tint = cloudTintRef.current;
              // The shadow tracks its cloud: same drift, same meander, same morph — offset by the
              // sun's projection. It fades with `formed` (born/dissolve) but not with `shown`:
              // a cloud thinned over a POI still casts its shadow.
              if (c.sh) {
                c.sh.x = sp.x + cloudShadowOffset.x;
                c.sh.y = sp.y + cloudShadowOffset.y;
                if (!reducedMotion) {
                  c.sh.scale.set(c.shBase * (1 + 0.045 * tn.cloudMorph * Math.sin(t * 0.11 + c.phase)), c.shBase * (1 + 0.04 * tn.cloudMorph * Math.sin(t * 0.083 + c.phase * 1.7)));
                  c.sh.rotation = sp.rotation;
                }
                c.sh.alpha = (cloudShadowOpacity ?? band.shadowOpacity) * formed;
              }
            }
          });
        }
        ticks.push(() => {
          const cam = camRef.current;
          if (!cam) return;
          const cx = canvas.width / 2 - app.screen.width / cam.zoom / 2;
          const cy = canvas.height / 2 - app.screen.height / cam.zoom / 2;
          for (const { layer, parallax } of bandLayers) layer.position.set(-parallax * (cam.panX - cx), -parallax * (cam.panY - cy));
        });
      }

      if (disposed) return;
      onStats?.({ textures: textureCount, textureMB: Math.round(bytes / 1048576) });

      const start = performance.now();
      app.ticker.add(() => {
        const t = reducedMotion ? 0 : (performance.now() - start) / 1000;
        for (const tick of ticks) tick(t);
      });

      buildStep();
      // ── Camera: safe-fit like the DOM kit, pan bounded to canvas ± sea margin ──
      const cam = { panX: 0, panY: 0, zoom: 1, fitZoom: undefined as number | undefined };
      // Coverage floor only: the viewport must stay inside the sea the camera can reach
      // (canvas + margins). It is NOT the content floor — refit() picks the resting zoom
      // and the margins are wide enough that this only binds at extreme aspect ratios.
      const floorZoom = () =>
        Math.max(app.screen.width / (canvas.width + 2 * margin), app.screen.height / (canvas.height + 2 * marginY));
      /* PLAN-083: effective zoom bounds. Below `mobileFit.breakpointPx` coverage is
       * primary — `min = max(coverScale, wheelMin)` kills the portrait letterbox and
       * `max = max(wheelMax, min·factor)` keeps a non-empty pinch range. At ≥768 the
       * wheel pair is returned verbatim: desktop stays emit-identical by construction. */
      const coverScale = () =>
        Math.max(app.screen.width / canvas.width, app.screen.height / canvas.height);
      const zoomBounds = () =>
        resolveEffectiveZoomBounds(
          app.screen.width,
          coverScale(),
          cameraConfig.minZoom ?? 0,
          cameraConfig.maxZoom,
        );
      // For the user's own zoom-out the manifest's minZoom also applies (readability floor):
      // stricter than coverage, but only on wheel — the fit must be free to go lower.
      // In mobile-fit mode the effective minimum IS the cover scale (R-274).
      const userFloor = () => {
        const zb = zoomBounds();
        return zb.mobile ? zb.min : Math.max(floorZoom(), cameraConfig.minZoom ?? 0);
      };
      let lastZoomNotified = -1;
      const apply = () => {
        const zb = zoomBounds();
        cam.zoom = Math.min(zb.max, Math.max(zb.mobile ? zb.min : floorZoom(), cam.zoom));
        if (onCameraStateRef.current && Math.abs(cam.zoom - lastZoomNotified) > 1e-4) {
          lastZoomNotified = cam.zoom;
          onCameraStateRef.current({ zoom: cam.zoom });
        }
        const visW = app.screen.width / cam.zoom;
        const visH = app.screen.height / cam.zoom;
        cam.panX = Math.min(Math.max(cam.panX, -margin), Math.max(-margin, canvas.width + margin - visW));
        cam.panY = Math.min(Math.max(cam.panY, -marginY), Math.max(-marginY, canvas.height + marginY - visH));
        world.scale.set(cam.zoom);
        world.position.set(-cam.panX * cam.zoom, -cam.panY * cam.zoom);
        seabedShift(cam.panX, cam.panY, visW, visH);
        /* The first apply lands on the resting fit: that zoom is the reference
         *  for the anchors' zoomScaleExp (marker grows only from here up). */
        if (cam.fitZoom === undefined) cam.fitZoom = cam.zoom;
        camRef.current = cam;
        // Test seam only (dev / playwright builds): lets a test read the camera to find where the painted canvas edges land on screen.
        if (isMapFitTestRuntime)
          Object.assign(window as object, {
            __worldCam: { ...cam, width: canvas.width, height: canvas.height },
            __canopySway: canopySway,
            __meshOk: meshOk,
            __renderPipes: Object.keys(app.renderer.renderPipes as Record<string, unknown>),
            // PLAN-083: effective zoom bounds the camera is running under
            // (wheel pair verbatim at >=768, clamped effective pair below).
            __worldCamBounds: zoomBounds(),
          });
        syncAnchors();
      };
      const refit = () => {
        const W = app.screen.width;
        const H = app.screen.height;
        // Read the live fit: panel toggles change only the insets and must refit, not rebuild.
        const liveFit = safeFitRef.current;
        /* PLAN-083 portrait/mobile fit: cover the viewport on the short axis
         * (`effectiveMinZoom = max(cover, wheelMin)`) centred on the authored
         * `mapFocal` — the painted sea fills whatever the land does not, so
         * no letterbox and no protected-edge violation to solve (T-01: only
         * the camera moves; world bounds/margins/mask are untouched). */
        if (liveFit && isMobileFitViewport(W)) {
          const zb = zoomBounds();
          cam.zoom = zb.min;
          cam.panX = mobileFit.mapFocal.x * canvas.width - W / 2 / cam.zoom;
          cam.panY = mobileFit.mapFocal.y * canvas.height - H / 2 / cam.zoom;
        } else if (liveFit) {
          const left = liveFit.insets.left ?? 0;
          const right = liveFit.insets.right ?? 0;
          const freeW = W - left - right;
          const freeH = H - liveFit.insets.top - liveFit.insets.bottom;
          const land = liveFit.landBounds;
          cam.zoom = Math.max(floorZoom(), Math.min(freeW / (land.x1 - land.x0), freeH / (land.y1 - land.y0)));
          cam.panX = (land.x0 + land.x1) / 2 - (left + freeW / 2) / cam.zoom;
          // When the sea floor forces a zoom taller than the free area (wide, short windows) a centred
          // land would slide under BOTH the top plaque and the nav. The island must sit just above the
          // nav instead: pin its south edge to the free-area boundary and let the excess go north.
          const landH = (land.y1 - land.y0) * cam.zoom;
          cam.panY =
            landH > freeH
              ? land.y1 - (H - liveFit.insets.bottom) / cam.zoom
              : (land.y0 + land.y1) / 2 - (liveFit.insets.top + freeH / 2) / cam.zoom;
        } else {
          cam.zoom = Math.max(W / canvas.width, H / canvas.height);
          cam.panX = (canvas.width - W / cam.zoom) / 2;
          cam.panY = (canvas.height - H / cam.zoom) / 2;
        }
        apply();
      };
      refit();
      // Recentering restores the resting contract: clear userMoved so later resizes refit
      // instead of only re-clamping a stale user camera (userMoved is declared below —
      // the closure assigns it at call time, after declaration).
      refitRef.current = () => {
        userMoved = false;
        refit();
      };
      /* Test seam (CTR-game-005): lets the spec/probe drive the camera to an exact
       * pan bound / fractional zoom deterministically instead of simulating long
       * drags, and restore the resting fit the way the recenter control does.
       * `userMoved`/`apply` are declared later in this closure — they are only
       * dereferenced at call time, after mount has initialized them. */
      if (isMapFitTestRuntime)
        Object.assign(window as object, {
          __worldCamCtl: {
            set: (partial: { panX?: number; panY?: number; zoom?: number }) => {
              if (partial.panX !== undefined) cam.panX = partial.panX;
              if (partial.panY !== undefined) cam.panY = partial.panY;
              if (partial.zoom !== undefined) cam.zoom = partial.zoom;
              userMoved = true;
              apply();
            },
            refit: () => refitRef.current?.(),
          },
        });
      // Glide to a world point, centred in the free area; zooms in a little when the map is at its widest.
      let glide = 0;
      focusRef.current = (wx, wy, zoomWanted) => {
        cancelAnimationFrame(glide);
        const left = safeFitRef.current?.insets.left ?? 0;
        const right = safeFitRef.current?.insets.right ?? 0;
        const top = safeFitRef.current?.insets.top ?? 0;
        const bottom = safeFitRef.current?.insets.bottom ?? 0;
        const zoomTo = zoomWanted ?? Math.min(cameraConfig.maxZoom, Math.max(cam.zoom, floorZoom() * 1.5));
        const freeW = app.screen.width - left - right;
        const freeH = app.screen.height - top - bottom;
        const target = { zoom: zoomTo, panX: wx - (left + freeW / 2) / zoomTo, panY: wy - (top + freeH / 2) / zoomTo };
        const from = { ...cam };
        const started = performance.now();
        const duration = reducedMotion ? 0 : 700;
        const step = (now: number) => {
          const k = duration === 0 ? 1 : Math.min(1, (now - started) / duration);
          const e = 1 - (1 - k) ** 3;
          cam.zoom = from.zoom + (target.zoom - from.zoom) * e;
          cam.panX = from.panX + (target.panX - from.panX) * e;
          cam.panY = from.panY + (target.panY - from.panY) * e;
          userMoved = true;
          apply();
          if (k < 1) glide = requestAnimationFrame(step);
        };
        glide = requestAnimationFrame(step);
      };

      let userMoved = false;
      let drag: { x: number; y: number } | null = null;
      /* Page chrome step-zoom (+/− controls): same anchor math as the wheel,
       * pivot at the viewport centre, user floor and manifest max still apply. */
      zoomRef.current = (factor) => {
        const sx = app.screen.width / 2;
        const sy = app.screen.height / 2;
        const wx = cam.panX + sx / cam.zoom;
        const wy = cam.panY + sy / cam.zoom;
        cam.zoom = Math.min(zoomBounds().max, Math.max(userFloor(), cam.zoom * factor));
        cam.panX = wx - sx / cam.zoom;
        cam.panY = wy - sy / cam.zoom;
        userMoved = true;
        apply();
      };

      buildStep();
      // ── Clickable regions: one 8-bit id map, one highlight sprite per hovered territory ──
      let cleanupRegions = () => {};
      if (regionsOn && regionsRef.current) {
        const base = regionsRef.current.assetBase;
        const [meta, idBitmap] = await Promise.all([
          fetchJson<{ size: [number, number]; regions: PixiRegion[] }>(`${base}/regions.json`),
          // The id map is only ever READ on the CPU: decode it straight to a bitmap, not to a Pixi texture
          // (a world-size RGBA decode kept alive for nothing).
          fetch(`${base}/region_ids.png`)
            .then((r) => r.blob())
            .then((b) => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })),
        ]);
        if (disposed) {
          idBitmap.close();
          return;
        }
        const [mw, mh] = meta.size;
        const idCanvas = document.createElement('canvas');
        idCanvas.width = mw;
        idCanvas.height = mh;
        const idCtx = idCanvas.getContext('2d', { willReadFrequently: true });
        idCtx?.drawImage(idBitmap, 0, 0, mw, mh);
        idBitmap.close();
        const idRgba = idCtx?.getImageData(0, 0, mw, mh).data;
        // One byte per pixel (the red channel is the id); the RGBA readback is dropped right away.
        let ids: Uint8Array | undefined;
        if (idRgba) {
          ids = new Uint8Array(mw * mh);
          for (let i = 0; i < ids.length; i += 1) ids[i] = idRgba[i * 4];
        }
        idCanvas.width = 0;
        idCanvas.height = 0;
        const regionByIndex = new Map(meta.regions.map((r) => [r.index, r]));
        const idAt = (wx: number, wy: number) => {
          if (!ids || wx < 0 || wy < 0 || wx >= canvas.width || wy >= canvas.height) return 0;
          const x = Math.floor((wx / canvas.width) * mw);
          const y = Math.floor((wy / canvas.height) * mh);
          return ids[y * mw + x];
        };
        const highlights = new Map<number, Sprite>();
        const highlightFor = (index: number) => {
          let sprite = highlights.get(index);
          if (sprite) return sprite;
          const c = document.createElement('canvas');
          c.width = mw;
          c.height = mh;
          const ctx = c.getContext('2d');
          if (ctx && ids) {
            // Manga-style outline: the territory's mask is smoothed up to a higher resolution (so no stair steps), the
            // ink line is a solid band cut inside the shape by erosion (crisp, no blur halo), over a faint warm wash.
            const U = REGION_RASTER_SCALE;
            const W = mw * U;
            const H = mh * U;
            c.width = W;
            c.height = H;
            // Outline: the territory's boundary is walked on the id grid and simplified (Douglas–Peucker), so the ink
            // runs in straight-ish segments that follow the shape rather than its stair steps. The ink is clipped to the
            // shape, so only its inner half shows, and the warm wash fills the same polygon.
            const thickW = Math.max(2, Math.round((tn.regionLinePx * W) / canvas.width));
            const loops = traceBoundaryLoops(mw, mh, (x, y) => x >= 0 && y >= 0 && x < mw && y < mh && ids[y * mw + x] === index)
              .map((loop) => simplifyLoop(loop, REGION_OUTLINE_SIMPLIFY_PX * (mw / canvas.width)));
            const tracePath = () => {
              ctx.beginPath();
              for (const loop of loops) {
                loop.forEach(([px, py], i) => (i === 0 ? ctx.moveTo(px * U, py * U) : ctx.lineTo(px * U, py * U)));
                ctx.closePath();
              }
            };
            ctx.save();
            tracePath();
            ctx.fillStyle = 'rgba(255, 236, 190, 0.12)';
            ctx.fill('evenodd');
            tracePath();
            ctx.clip('evenodd');
            tracePath();
            ctx.strokeStyle = `rgb(${REGION_EDGE_RGBA[0]}, ${REGION_EDGE_RGBA[1]}, ${REGION_EDGE_RGBA[2]})`;
            ctx.lineWidth = thickW * 2;
            ctx.lineJoin = 'round';
            ctx.stroke();
            ctx.restore();
          }
          sprite = new Sprite(Texture.from(c));
          sprite.width = canvas.width;
          sprite.height = canvas.height;
          sprite.alpha = 0;
          sprite.visible = false;
          sprite.zIndex = REGION_RING_Z;
          world.addChild(sprite);
          highlights.set(index, sprite);
          return sprite;
        };
        let hoverIndex = 0;
        const fade = new Map<number, number>();
        ticks.push((_t) => {
          for (const [index, sprite] of highlights) {
            const want = index === hoverIndex ? 1 : 0;
            const now = fade.get(index) ?? 0;
            const next = now + (want - now) * 0.18;
            fade.set(index, Math.abs(next - want) < 0.01 ? want : next);
            sprite.alpha = fade.get(index) ?? 0;
            sprite.visible = sprite.alpha > 0.01;
          }
        });
        const el2 = app.canvas;
        const worldPoint = (e: MouseEvent) => {
          const r = el2.getBoundingClientRect();
          const sx = e.clientX - r.left;
          const sy = e.clientY - r.top;
          return { sx, sy, wx: cam.panX + sx / cam.zoom, wy: cam.panY + sy / cam.zoom };
        };
        // The territory lights up and is named only after the pointer has rested on it for a moment: sweeping
        // across the map must not flash every province on the way.
        let pendingIndex = 0;
        let dwellTimer = 0;
        const report = (index: number) => {
          const region = regionByIndex.get(index);
          if (!region) {
            regionsRef.current?.onHover?.(null);
            return;
          }
          const sx = (region.center[0] * canvas.width - cam.panX) * cam.zoom;
          const sy = (region.center[1] * canvas.height - cam.panY) * cam.zoom;
          regionsRef.current?.onHover?.({ region, x: sx, y: sy });
        };
        const onHoverMove = (e: MouseEvent) => {
          const { wx, wy } = worldPoint(e);
          regionsRef.current?.onPointer?.({ x: wx, y: wy });
          const index = drag ? 0 : idAt(wx, wy);
          if (drag) el2.dataset.cursor = 'move';
          else if (regionByIndex.has(index)) el2.dataset.cursor = 'point';
          else delete el2.dataset.cursor;
          if (index === pendingIndex) return;
          pendingIndex = index;
          window.clearTimeout(dwellTimer);
          if (hoverIndex) {
            hoverIndex = 0;
            regionsRef.current?.onHover?.(null);
          }
          if (!index) return;
          dwellTimer = window.setTimeout(() => {
            hoverIndex = index;
            highlightFor(index);
            report(index);
          }, tn.regionHoverDelayS * 1000);
        };
        const onLeave = () => {
          window.clearTimeout(dwellTimer);
          pendingIndex = 0;
          hoverIndex = 0;
          regionsRef.current?.onHover?.(null);
        };
        // The name plate rides on the territory, so it follows pan and zoom.
        ticks.push(() => {
          if (hoverIndex) report(hoverIndex);
        });
        let downAt: { x: number; y: number } | null = null;
        const onDownR = (e: MouseEvent) => {
          downAt = { x: e.clientX, y: e.clientY };
        };
        const onUpR = (e: MouseEvent) => {
          const start = downAt;
          downAt = null;
          if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) return;
          const { wx, wy } = worldPoint(e);
          const region = regionByIndex.get(idAt(wx, wy));
          /* Selecting a territory never moves the camera (Director 2026-10-16, PLAN-043 D7): it only reports the
           * selection. Camera focus stays for explicit requests (`focusRequest`, e.g. a ledger row with a place). */
          if (region) regionsRef.current?.onSelect?.(region);
        };
        el2.addEventListener('mousemove', onHoverMove);
        el2.addEventListener('mouseleave', onLeave);
        el2.addEventListener('mousedown', onDownR);
        el2.addEventListener('mouseup', onUpR);
        cleanupRegions = () => {
          el2.removeEventListener('mousemove', onHoverMove);
          el2.removeEventListener('mouseleave', onLeave);
          el2.removeEventListener('mousedown', onDownR);
          el2.removeEventListener('mouseup', onUpR);
        };
        /* Test seam (PLAN-033 BV-6, dev / playwright builds only): audits the live
         * layer stack so a spec can assert ring sprites stay under the cloud bands,
         * and reports the camera / canvas rect needed to aim a pointer at a region. */
        if (isMapFitTestRuntime)
          Object.assign(window as object, {
            __worldLayers: () => ({
              sortable: world.sortableChildren,
              rings: [...highlights.values()].map((s) => s.zIndex),
              clouds: bandLayers.map(({ layer }) => layer.zIndex),
              nightWash: NIGHT_WASH_Z,
              mapSize: { width: canvas.width, height: canvas.height },
              cam: { ...cam },
              canvasRect: (() => {
                const r = el2.getBoundingClientRect();
                return { left: r.left, top: r.top, width: r.width, height: r.height };
              })(),
              cursor: el2.dataset.cursor ?? null,
              hoverDelayS: tn.regionHoverDelayS,
            }),
          });
      }

      const el = app.canvas;
      const onDown = (e: MouseEvent) => {
        drag = { x: e.clientX, y: e.clientY };
        el.dataset.cursor = 'move';
      };
      const onMove = (e: MouseEvent) => {
        if (!drag) return;
        cam.panX -= (e.clientX - drag.x) / cam.zoom;
        cam.panY -= (e.clientY - drag.y) / cam.zoom;
        drag = { x: e.clientX, y: e.clientY };
        userMoved = true;
        apply();
      };
      const onUp = () => {
        if (drag) delete el.dataset.cursor;
        drag = null;
      };

      // Glass globe: while Alt (Option) is held the whole map tilts toward the pointer, as if the world were a glass
      // slab tipped in the hands, and the sea turns clear so the seabed shows beneath, sliding with the tilt.
      const tiltRoot = host.parentElement;
      let tilting = false;
      const setTilt = (rx: number, ry: number) => {
        if (!tiltRoot) return;
        tiltRoot.style.transition = 'transform 380ms cubic-bezier(.2,.8,.2,1)';
        tiltRoot.style.transformOrigin = '50% 50%';
        tiltRoot.style.transform = rx || ry ? `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg) scale(1.06)` : '';
      };
      const tiltFrom = (e: MouseEvent) => {
        const r = el.getBoundingClientRect();
        const nx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
        const ny = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
        setTilt(-ny * GLOBE_TILT_DEG, nx * GLOBE_TILT_DEG);
        seabedReveal.tiltTargetX = -nx * GLOBE_BED_SHIFT_PX;
        seabedReveal.tiltTargetY = -ny * GLOBE_BED_SHIFT_PX;
      };
      let lastPointer: MouseEvent | null = null;
      const onTiltMove = (e: MouseEvent) => {
        lastPointer = e;
        if (tilting) tiltFrom(e);
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.key !== 'Alt') return;
        const down = e.type === 'keydown';
        if (down === tilting) return;
        tilting = down;
        seabedReveal.target = down ? 1 : 0;
        if (down && lastPointer) tiltFrom(lastPointer);
        if (!down) {
          setTilt(0, 0);
          seabedReveal.tiltTargetX = 0;
          seabedReveal.tiltTargetY = 0;
        }
      };
      const onBlur = () => onKey(new KeyboardEvent('keyup', { key: 'Alt' }));
      window.addEventListener('mousemove', onTiltMove);
      window.addEventListener('keydown', onKey);
      window.addEventListener('keyup', onKey);
      window.addEventListener('blur', onBlur);
      const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        const r = el.getBoundingClientRect();
        const sx = e.clientX - r.left;
        const sy = e.clientY - r.top;
        const wx = cam.panX + sx / cam.zoom;
        const wy = cam.panY + sy / cam.zoom;
        // Proportional step (R-331): a wheel notch (~100 px) keeps the legacy ±10 %, a
        // trackpad's small deltas zoom smoothly instead of jumping a full step each.
        const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * r.height : e.deltaY;
        cam.zoom *= Math.pow(1.1, -px / 100);
        cam.zoom = Math.min(zoomBounds().max, Math.max(userFloor(), cam.zoom));
        cam.panX = wx - sx / cam.zoom;
        cam.panY = wy - sy / cam.zoom;
        userMoved = true;
        apply();
      };
      /* The map owns the zoom gesture on every page that mounts it (R-331): a wheel over the
       * fixed chrome is a dead zone otherwise, and ctrl/meta+wheel must never become a browser
       * page-zoom — that scales the HUD instead of the world. Scrollable ancestors (panels,
       * lists) keep their native scroll; a map that is pointer-none (covered view) stays out. */
      const onGlobalWheel = (e: WheelEvent) => {
        if (e.ctrlKey || e.metaKey) e.preventDefault();
        if (el.contains(e.target as Node)) return;
        if (getComputedStyle(el).pointerEvents === 'none') return;
        for (let node = e.target as HTMLElement | null; node; node = node.parentElement) {
          if (node === document.body || node === document.documentElement) break;
          const s = getComputedStyle(node);
          if ((s.overflowY === 'auto' || s.overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) return;
        }
        onWheel(e);
      };
      /* Resize with a user camera must never let the protected land slide under
       * the fixed chrome (CTR-game-005 INV-2). The user's zoom survives only
       * while the land still fits the free area: if a shrink made it taller
       * than the band, the zoom is pulled back to the fit (the fit is allowed
       * to sit below the user readability floor — userFloor governs wheel, not
       * protection). panY is then re-pinned like refit does — centred when the
       * land fits, south edge on the free-area boundary when it doesn't.
       * Horizontal pan is left to the sea-margin clamp (left/right insets are
       * floating panels, not fixed chrome). */
      const onResize = () => {
        if (!userMoved) {
          refit();
          return;
        }
        apply();
        const liveFit = safeFitRef.current;
        // PLAN-083: in mobile-fit mode the resting contract is cover+focal —
        // a resized user camera only needs the bound re-clamp in apply().
        if (!liveFit || isMobileFitViewport(app.screen.width)) return;
        const W = app.screen.width;
        const H = app.screen.height;
        const freeW = W - (liveFit.insets.left ?? 0) - (liveFit.insets.right ?? 0);
        const freeH = H - liveFit.insets.top - liveFit.insets.bottom;
        const land = liveFit.landBounds;
        const fitZoom = Math.max(
          floorZoom(),
          Math.min(freeW / (land.x1 - land.x0), freeH / (land.y1 - land.y0)),
        );
        if (cam.zoom > fitZoom) cam.zoom = fitZoom;
        const panYMin = land.y1 - (H - liveFit.insets.bottom) / cam.zoom;
        const panYMax = land.y0 - liveFit.insets.top / cam.zoom;
        cam.panY = panYMin > panYMax ? panYMin : Math.min(Math.max(cam.panY, panYMin), panYMax);
        apply();
      };
      /* ── Touch gestures (PLAN-083, R-274): DOM Pointer Events on the canvas
       * wrapper — one finger pans, two fingers pinch-zoom. `pointerType ===
       * 'touch'` only: the mouse keeps the legacy mousedown/mousemove/wheel
       * path verbatim (desktop emit-identical). Gesture ownership is single:
       * this recognizer is the only writer of `cam` for touch pointers.
       * `touch-action: none` keeps the browser from hijacking the gesture;
       * pointercancel restores the pre-gesture transform (contract: the pinch
       * never leaves a half-applied zoom). A pinch→one-finger transition
       * rebinds the pan to the remaining pointer's CURRENT position — no jump. */
      el.style.touchAction = 'none';
      const touches = new Map<number, { x: number; y: number }>();
      let panFinger: { id: number; x: number; y: number } | null = null;
      let pinchStart: {
        dist: number;
        zoom: number;
        midX: number;
        midY: number;
        panX: number;
        panY: number;
      } | null = null;
      const dist2 = (a: { x: number; y: number }, b: { x: number; y: number }) =>
        Math.hypot(a.x - b.x, a.y - b.y);
      const onTouchDown = (e: globalThis.PointerEvent) => {
        if (e.pointerType !== 'touch') return;
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* pointer already released — the up/cancel path still runs */
        }
        if (touches.size === 1) {
          panFinger = { id: e.pointerId, x: e.clientX, y: e.clientY };
          pinchStart = null;
        } else if (touches.size === 2) {
          panFinger = null;
          const [p1, p2] = [...touches.values()];
          const r = el.getBoundingClientRect();
          pinchStart = {
            dist: Math.max(dist2(p1, p2), 1),
            zoom: cam.zoom,
            midX: (p1.x + p2.x) / 2 - r.left,
            midY: (p1.y + p2.y) / 2 - r.top,
            panX: cam.panX,
            panY: cam.panY,
          };
        }
      };
      const onTouchMove = (e: globalThis.PointerEvent) => {
        if (e.pointerType !== 'touch' || !touches.has(e.pointerId)) return;
        touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pinchStart && touches.size >= 2) {
          const [p1, p2] = [...touches.values()];
          const r = el.getBoundingClientRect();
          const zb = zoomBounds();
          const nextZoom = Math.min(
            zb.max,
            Math.max(zb.min, (pinchStart.zoom * dist2(p1, p2)) / pinchStart.dist),
          );
          // The world point under the gesture midpoint at pinch start stays
          // under the live midpoint — zoom anchored where the fingers are.
          const wx = pinchStart.panX + pinchStart.midX / pinchStart.zoom;
          const wy = pinchStart.panY + pinchStart.midY / pinchStart.zoom;
          const midX = (p1.x + p2.x) / 2 - r.left;
          const midY = (p1.y + p2.y) / 2 - r.top;
          cam.zoom = nextZoom;
          cam.panX = wx - midX / nextZoom;
          cam.panY = wy - midY / nextZoom;
          userMoved = true;
          apply();
        } else if (panFinger && e.pointerId === panFinger.id) {
          cam.panX -= (e.clientX - panFinger.x) / cam.zoom;
          cam.panY -= (e.clientY - panFinger.y) / cam.zoom;
          panFinger = { id: e.pointerId, x: e.clientX, y: e.clientY };
          userMoved = true;
          apply();
        }
      };
      const onTouchEnd = (e: globalThis.PointerEvent) => {
        if (e.pointerType !== 'touch' || !touches.has(e.pointerId)) return;
        touches.delete(e.pointerId);
        try {
          el.releasePointerCapture(e.pointerId);
        } catch {
          /* capture was never taken */
        }
        if (e.type === 'pointercancel' && pinchStart) {
          cam.zoom = pinchStart.zoom;
          cam.panX = pinchStart.panX;
          cam.panY = pinchStart.panY;
          apply();
        }
        if (touches.size === 1) {
          const [id, p] = [...touches.entries()][0];
          panFinger = { id, x: p.x, y: p.y };
        } else if (touches.size === 0) {
          panFinger = null;
        }
        if (touches.size < 2) pinchStart = null;
      };
      el.addEventListener('pointerdown', onTouchDown);
      el.addEventListener('pointermove', onTouchMove);
      el.addEventListener('pointerup', onTouchEnd);
      el.addEventListener('pointercancel', onTouchEnd);
      el.addEventListener('mousedown', onDown);
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      el.addEventListener('wheel', onWheel, { passive: false });
      window.addEventListener('wheel', onGlobalWheel, { passive: false });
      app.renderer.on('resize', onResize);
      cleanupInput = () => {
        cleanupRegions();
        el.removeEventListener('pointerdown', onTouchDown);
        el.removeEventListener('pointermove', onTouchMove);
        el.removeEventListener('pointerup', onTouchEnd);
        el.removeEventListener('pointercancel', onTouchEnd);
        el.removeEventListener('mousedown', onDown);
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        el.removeEventListener('wheel', onWheel);
        window.removeEventListener('wheel', onGlobalWheel);
        window.removeEventListener('mousemove', onTiltMove);
        window.removeEventListener('keydown', onKey);
        window.removeEventListener('keyup', onKey);
        window.removeEventListener('blur', onBlur);
        if (tiltRoot) tiltRoot.style.transform = '';
        refitRef.current = null;
        focusRef.current = null;
        zoomRef.current = null;
        camRef.current = null;
      };

      // ── Warmup: push every texture to the GPU and let the first frames render behind the veil,
      // so the reveal is already settled — no upload jank on the first pan, no pre-fit corner flash.
      emitBootProgress('warmup');
      if (disposed) return;
      try {
        await app.renderer.prepare.upload(world);
      } catch {
        /* best-effort: the reveal is still correct, just less warm */
      }
      if (disposed) return;
      // Two rendered frames so shader compiles and first-draw uploads are done; the timeout keeps
      // boot honest on hidden tabs, where the ticker is throttled.
      await Promise.race([
        new Promise<void>((resolve) => {
          let frames = 0;
          const tick = () => {
            frames += 1;
            if (disposed || frames >= 2) {
              try {
                app.ticker.remove(tick);
              } catch {
                /* ticker already torn down */
              }
              resolve();
            }
          };
          app.ticker.add(tick);
        }),
        new Promise<void>((resolve) => setTimeout(resolve, 500)),
      ]);
      emitBootProgress('ready');
      onReadyRef.current?.();
    })().catch((e: unknown) => {
      const message = e instanceof Error ? e.message : String(e);
      setError(message);
      onBootErrorRef.current?.(message);
    });

    return () => {
      disposed = true;
      cleanupInput();
      try {
        app.destroy(KEEP_GLOBAL_RESOURCES, { children: true, texture: false });
      } catch {
        /* init may not have finished */
      }
    };
  }, [manifest, cameraConfig, hiddenKey, safeFitMarginKey, seaMarginKey, fxKey, cloudShadowOpacity, cloudShadowOffset.x, cloudShadowOffset.y, cloudSpeed, seabed?.opacity, seabed?.parallax, regionsOn, onStats, syncAnchors]);

  // New or moved anchors get placed before paint, not on the next camera move.
  useLayoutEffect(syncAnchors);

  useEffect(() => {
    if (recenterSignal > 0) refitRef.current?.();
  }, [recenterSignal]);

  // Panel open/close changes only the fit insets: refit the camera in place
  // (the old behaviour tore down and rebuilt the whole Pixi app — a visible hitch).
  useEffect(() => {
    refitRef.current?.();
  }, [safeFitKey]);

  useEffect(() => {
    if (!focusRequest || !manifest) return;
    const { width, height } = manifest.coordinateSystem.canvas;
    focusRef.current?.(focusRequest.x * width, focusRequest.y * height, focusRequest.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusRequest?.n]);

  useEffect(() => {
    if (!zoomRequest || !manifest) return;
    zoomRef.current?.(zoomRequest.factor);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomRequest?.n]);

  return (
    <div style={{ position: 'absolute', inset: 0 }}>
      <div ref={hostRef} className="cursor-grab" style={{ position: 'absolute', inset: 0 }} />
      {worldOverlay && manifest && (
        <div
          ref={worldOverlayLayerRef}
          data-testid="pixi-world-overlay"
          style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', visibility: 'hidden', zIndex: 5 }}
        >
          <div
            ref={worldOverlayBoxRef}
            data-testid="pixi-world-overlay-world-box"
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: manifest.coordinateSystem.canvas.width,
              height: manifest.coordinateSystem.canvas.height,
              transformOrigin: '0 0',
              pointerEvents: 'none',
            }}
          >
            {worldOverlay(manifest.coordinateSystem.canvas)}
          </div>
        </div>
      )}
      {/* Anchors (POI markers) sit after the route overlay at the same z-index: the journey line and the party token pass UNDER the markers. */}
      <div
        ref={anchorLayerRef}
        data-testid="pixi-world-anchors"
        style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', visibility: 'hidden', zIndex: 5 }}
      >
        {anchors.map((anchor) => (
          <div
            key={anchor.id}
            data-anchor-id={anchor.id}
            data-world-x={anchor.x}
            data-world-y={anchor.y}
            data-zoom-exp={anchor.zoomScaleExp ?? 0}
            data-zoom-lod={anchor.zoomLod}
            style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'auto' }}
          >
            {anchor.node}
          </div>
        ))}
      </div>
      {worldLayer && manifest && (
        // Above the map and above an event shroud (z 6) closing over it: the world-space event card appears on the clouds.
        <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 7 }}>
          <div
            ref={worldBoxRef}
            data-testid="pixi-world-layer"
            style={{ position: 'absolute', left: 0, top: 0, width: manifest.coordinateSystem.canvas.width, height: manifest.coordinateSystem.canvas.height, transformOrigin: '0 0', pointerEvents: 'none' }}
          >
            {worldLayer(manifest.coordinateSystem.canvas)}
          </div>
        </div>
      )}
      {error && <p style={{ position: 'absolute', top: 8, left: 8, color: '#f87171' }}>{error}</p>}
    </div>
  );
}

export default PixiWorldMap;

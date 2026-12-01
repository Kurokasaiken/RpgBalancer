/**
 * solveStageLayout — PLAN-043 WS-2, rewritten for the FREE-WINDOWS stage
 * (Director ruling 2026-12-01: «va bene che quando li apro si aprano in un
 * punto specifico di default, ma non voglio snap e cose del genere… solo una
 * docking zone»).
 *
 * The three-zone allocation system is gone: there is no zone competition, no
 * LRU demotion, no suspension, no strip rails, no run regime. Every open
 * panel is a free window:
 *
 *  - position = the user's committed drag placement when one exists,
 *    otherwise the panel's declarative `dock` anchor (roster top-left,
 *    stash bottom-left, quest/questDetail center — config-first);
 *  - panels may overlap freely — stacking is openSeq order (click-to-front
 *    lives in the React surface, the solver stays geometric);
 *  - a minimized panel renders as a small floating tab AT ITS OWN POSITION —
 *    never a rail, never a zone edge;
 *  - `clusterEnvelope` is always computed from the viewport: the quest
 *    theatre (`QuestStageCluster` internals) keeps its geometry whether or
 *    not a run is live, because the quest window is now a panel like any
 *    other.
 *
 * The solver stays pure and bit-deterministic: same inputs → same output,
 * no DOM reads, no clocks, no Math.random.
 *
 * Stored user intent (`placements`, `userCenterX`, `presentationIntent`) is
 * never rewritten by derived geometry: the solver clamps a copy.
 */

import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';

type StageZonesConfig = (typeof DEFAULT_GAME_FRAME_CONFIG)['stageZones'];
type StageZonesPanels = StageZonesConfig['panels'];

/** @deprecated zones survive only as occupancy bookkeeping keys — they no
 *  longer allocate anything. */
export type StageZoneId = 'leftWing' | 'centerStage' | 'rightWing';
export type PanelPresentation = 'expanded' | 'strip';
/** Zone-managed + overlay panel ids — keys of `stageZones.panels`. */
export type StagePanelId = keyof StageZonesPanels & string;

export interface StageRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** One zone occupancy entry (ordered by `openSeq` inside the zone list). */
export interface StageOccupant {
  panelId: StagePanelId;
  /** User choice — never overwritten by the solver. */
  presentationIntent: PanelPresentation;
  /** Reducer-assigned activation order (higher = more recent). Doubles as
   *  the z-order key: click-to-front bumps it. */
  openSeq: number;
}

export interface StageIntent {
  /** Per-panel committed drop rect (raw px, never clamped at rest). `w`/`h`
   *  freeze the size the panel had at commit — a dragged panel never
   *  resizes (Director ruling 2026-11-20: «senza cambiare di dimensioni»). */
  placements: Partial<Record<StagePanelId, { x: number; y: number; w?: number; h?: number } | null>>;
  /** F5 cluster drag intent — the run-cluster's user-chosen center x. */
  userCenterX: number | null;
}

export interface SolverInputs {
  viewport: { w: number; h: number };
  /** Ordered occupancy stacks per zone (all open panels). The zone key is
   *  bookkeeping only — every occupant renders, regardless of zone. */
  occupancy: Record<StageZoneId, readonly StageOccupant[]>;
  intent: StageIntent;
}

export interface PanelResolution {
  /** Expanded rect — `null` unless the panel renders expanded. */
  rect: StageRect | null;
  /** Floating minimized-tab rect — `null` unless the panel is minimized. */
  stripRect: StageRect | null;
  /** What the panel actually paints as; `null` when closed. */
  presentationEffective: PanelPresentation | null;
  /** Kept for shape compatibility — always `false` in the free-windows
   *  stage (nothing ever suspends). */
  suspended: boolean;
  /** The panel's declarative home zone (config bookkeeping, not geometry). */
  zone: StageZoneId;
}

export interface StageLayout {
  /** The whole stage region between the chrome bands — the drag clamp and
   *  the dock anchors read it. */
  envelope: StageRect;
  panels: Record<StagePanelId, PanelResolution>;
  /** The quest theatre's allocation envelope — always computed. */
  clusterEnvelope: StageRect | null;
  /** Deterministic signature of the resolved rect set (diagnostics/probes). */
  signature: string;
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max));

const ZONE_IDS: readonly StageZoneId[] = ['leftWing', 'centerStage', 'rightWing'];

/** Expanded panel width: `naturalWidthPx` for every panel — the zone-fill
 *  elastic behaviour died with the zones (free windows never resize). */
function expandedWidth(config: StageZonesConfig, panelId: StagePanelId, envelopeW: number): number {
  return Math.min(config.panels[panelId].naturalWidthPx, envelopeW);
}

/**
 * The docking rect for a panel that has no committed placement yet —
 * the Director's «punto specifico di default» (2026-12-01). Anchored inside
 * the chrome-bounded envelope; `center` centers horizontally and nudges
 * down from the stage top so the window never hides under the chrome.
 * Missing `dock` falls back to the panel's legacy home zone edge.
 */
function dockTopLeft(
  config: StageZonesConfig,
  panelId: StagePanelId,
  envelope: StageRect,
  w: number,
  h: number,
): { x: number; y: number } {
  const dock = config.panels[panelId].dock;
  const anchor = dock?.anchor ?? (config.panels[panelId].zone === 'rightWing' ? 'top-right' : config.panels[panelId].zone === 'centerStage' ? 'center' : 'top-left');
  const ox = dock?.offsetXPx ?? 0;
  const oy = dock?.offsetYPx ?? 0;
  let x: number;
  let y: number;
  switch (anchor) {
    case 'top-left':
      x = envelope.x;
      y = envelope.y;
      break;
    case 'bottom-left':
      x = envelope.x;
      y = envelope.y + envelope.h - h;
      break;
    case 'center':
      x = envelope.x + Math.max(0, (envelope.w - w) / 2);
      y = envelope.y + Math.max(0, (envelope.h - h) / 2);
      break;
    case 'top-right':
      x = envelope.x + envelope.w - w;
      y = envelope.y;
      break;
    case 'bottom-right':
      x = envelope.x + envelope.w - w;
      y = envelope.y + envelope.h - h;
      break;
  }
  return { x: x + ox, y: y + oy };
}

/** Clamp a rect inside the envelope — the only geometric constraint the
 *  free-windows stage keeps (a window must stay reachable, BV-10). Never a
 *  snap: the clamp only bites outside the stage bounds. */
function clampToEnvelope(rect: StageRect, envelope: StageRect): StageRect {
  const x = clamp(rect.x, envelope.x, Math.max(envelope.x, envelope.x + envelope.w - rect.w));
  const y = clamp(rect.y, envelope.y, Math.max(envelope.y, envelope.y + envelope.h - rect.h));
  return { ...rect, x, y };
}

/**
 * Solve the stage for one input snapshot. Pure: identical inputs → identical
 * output, so render, drag-clamp and the probes all agree bit-for-bit.
 */
export function solveStageLayout(config: StageZonesConfig, inputs: SolverInputs): StageLayout {
  const { viewport, occupancy, intent } = inputs;
  const stageTop = config.chrome.topPx;
  const stageH = Math.max(0, viewport.h - config.chrome.topPx - config.chrome.bottomPx);
  const envelope: StageRect = { x: config.outer.edgePx, y: stageTop, w: Math.max(0, viewport.w - 2 * config.outer.edgePx), h: stageH };

  /* The quest theatre envelope — always computed (R-253 overlap allowance
   *  unchanged: the quest window may paint over the chrome bands). */
  const ovl = config.questChromeOverlap;
  const clusterTop = Math.max(0, config.chrome.topPx - ovl.topPx);
  const clusterH = Math.max(0, viewport.h - clusterTop - Math.max(0, config.chrome.bottomPx - ovl.bottomPx));
  const clusterEnvelope: StageRect = { x: envelope.x, y: clusterTop, w: envelope.w, h: clusterH };

  const panels = {} as Record<StagePanelId, PanelResolution>;

  for (const zone of ZONE_IDS) {
    for (const o of occupancy[zone]) {
      const panel = config.panels[o.panelId];
      if (!panel) continue;
      const place = intent.placements[o.panelId] ?? null;

      if (o.presentationIntent === 'strip') {
        /* Minimized: a small floating tab AT THE PANEL'S OWN POSITION — no
         *  rail, no zone edge (Director ruling 2026-12-01). */
        const { wPx, hPx } = config.strip.centerTab;
        const anchor = place
          ? { x: place.x, y: place.y }
          : dockTopLeft(config, o.panelId, envelope, expandedWidth(config, o.panelId, envelope.w), panel.naturalHeightPx);
        const stripRect = clampToEnvelope({ x: anchor.x, y: anchor.y, w: wPx, h: hPx }, envelope);
        panels[o.panelId] = { rect: null, stripRect, presentationEffective: 'strip', suspended: false, zone };
        continue;
      }

      /* Expanded: committed placement wins verbatim (size frozen at commit);
       *  otherwise the declarative dock. */
      const w = place?.w ?? expandedWidth(config, o.panelId, envelope.w);
      const h = place?.h ?? Math.min(panel.naturalHeightPx, envelope.h);
      const topLeft = place ? { x: place.x, y: place.y } : dockTopLeft(config, o.panelId, envelope, w, h);
      const rect = clampToEnvelope({ x: topLeft.x, y: topLeft.y, w, h }, envelope);
      panels[o.panelId] = { rect, stripRect: null, presentationEffective: 'expanded', suspended: false, zone };
    }
  }

  fillAbsentPanels(config, panels);
  return { envelope, panels, clusterEnvelope, signature: layoutSignature(viewport, panels, clusterEnvelope) };
}

/** Panels that never entered occupancy (closed or overlay-managed) still get
 *  a defined resolution — callers may index `panels[id]` unconditionally. */
function fillAbsentPanels(config: StageZonesConfig, panels: Record<StagePanelId, PanelResolution>): void {
  for (const id of Object.keys(config.panels) as StagePanelId[]) {
    if (!panels[id]) {
      panels[id] = { rect: null, stripRect: null, presentationEffective: null, suspended: false, zone: config.panels[id].zone };
    }
  }
}

/** Deterministic layout signature — the resolved rect set serialized in a
 *  stable order (probes compare these, diagnostics diff them). */
export function layoutSignature(
  viewport: { w: number; h: number },
  panels: Record<StagePanelId, PanelResolution>,
  clusterEnvelope: StageRect | null,
): string {
  const r = (v: number) => Math.round(v * 1000) / 1000;
  const rect = (rect: StageRect | null) => (rect ? `${r(rect.x)},${r(rect.y)},${r(rect.w)},${r(rect.h)}` : '-');
  const panelPart = (Object.keys(panels) as StagePanelId[])
    .sort()
    .map((id) => `${id}=${rect(panels[id].rect)}~${rect(panels[id].stripRect)}~${panels[id].presentationEffective ?? 'c'}`)
    .join('|');
  return `${r(viewport.w)}x${r(viewport.h)}|${panelPart}|cluster=${rect(clusterEnvelope)}`;
}

/**
 * stageZonesReducer — PLAN-043 WS-2, rewritten for the FREE-WINDOWS stage
 * (Director ruling 2026-12-01). The deterministic state machine behind
 * `useGameStageZones`: owns open/close bookkeeping, `openSeq` (assigned
 * INSIDE the reducer — it doubles as the z-order key for click-to-front),
 * the single global `activeDrag`, committed placements and the
 * `{state, revision}` commit protocol — every transition bumps `revision`.
 *
 * Gone with the zone system: zone competition, LRU demotion to strip,
 * suspension, strip rails, the run regime and its open rejection, wing
 * collapse hysteresis. Every open panel renders; panels overlap freely;
 * stacking follows `openSeq` (RAISE bumps it). Visibility is never stored:
 * whether a panel is expanded or a floating tab is DERIVED by
 * `solveStageLayout` from occupancy + `presentationIntent`.
 */

import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import type { StageOccupant, StagePanelId, StageZoneId } from './solveStageLayout';

type StageZonesConfig = (typeof DEFAULT_GAME_FRAME_CONFIG)['stageZones'];

export interface StageZonesState {
  /** Monotone commit counter owned by the reducer (§A.5). */
  revision: number;
  /** Allocation order counter — assigned inside the reducer, never by callers. */
  openSeqCounter: number;
  /** All open panels per zone key, ascending openSeq. The zone key is pure
   *  bookkeeping (the panel's declarative home) — it allocates nothing. */
  occupancy: Record<StageZoneId, StageOccupant[]>;
  pinned: ReadonlySet<StagePanelId>;
  /** Committed drop rects, raw px — never clamped, never overwritten by
   *  geometry. `w`/`h` freeze the size the panel had when the drag
   *  committed (Director 2026-11-20: no snap, no resize). */
  placements: Partial<Record<StagePanelId, { x: number; y: number; w?: number; h?: number }>>;
  /** F5 cluster drag intent. */
  userCenterX: number | null;
  /** WS-4: vertical half of the cluster drag intent (companion to `userCenterX`). */
  userTopY: number | null;
  /** The single live stage drag; a second pointerdown during it is ignored.
   *  `startRevision` is the revision the DRAG_START itself landed on — a drop
   *  is stale iff any other commit happened during the drag. */
  activeDrag: { panelId: StagePanelId; pointerId: number; startRevision: number } | null;
  viewport: { w: number; h: number };
  /** Effect hints consumed by the provider's revision-guarded layout effects. */
  pendingEffects: {
    /** Panels whose live pointer capture must be cancelled (pointer + id so
     *  window listeners can match the event). */
    pointerCancel: Array<{ panelId: StagePanelId; pointerId: number }>;
    /** Revision a DRAG_CANCEL landed on — drag hooks abort on it. */
    dragAbortedAt: number;
  };
}

export type StageZonesAction =
  | { type: 'OPEN'; panelId: StagePanelId }
  | { type: 'CLOSE'; panelId: StagePanelId }
  | { type: 'PIN'; panelId: StagePanelId }
  | { type: 'UNPIN'; panelId: StagePanelId }
  | { type: 'MINIMIZE'; panelId: StagePanelId }
  | { type: 'EXPAND'; panelId: StagePanelId }
  /** Click-to-front: bumps the panel's openSeq without touching its
   *  presentation — stacking order is openSeq order. */
  | { type: 'RAISE'; panelId: StagePanelId }
  | { type: 'DROP'; panelId: StagePanelId; pointer: { x: number; y: number }; point: { x: number; y: number }; size?: { w: number; h: number } }
  | { type: 'VIEWPORT_CHANGED'; w: number; h: number }
  | { type: 'DRAG_START'; panelId: StagePanelId; pointerId: number }
  | { type: 'DRAG_MOVE' }
  | { type: 'DRAG_CANCEL' }
  | { type: 'STAGE_DRAG'; userCenterX: number | null; userTopY: number | null }
  | { type: 'RESET_PLACEMENT'; panelId: StagePanelId };

const ZONE_IDS: readonly StageZoneId[] = ['leftWing', 'centerStage', 'rightWing'];

/** Initial state. */
export function initStageZones(_config: StageZonesConfig, viewport: { w: number; h: number }): StageZonesState {
  return {
    revision: 0,
    openSeqCounter: 0,
    occupancy: { leftWing: [], centerStage: [], rightWing: [] },
    pinned: new Set(),
    placements: {},
    userCenterX: null,
    userTopY: null,
    activeDrag: null,
    viewport,
    pendingEffects: { pointerCancel: [], dragAbortedAt: -1 },
  };
}

/** Remove a panel from every zone's occupancy list (occupancy is unique —
 *  a panel lives in exactly one zone key at a time). */
function removeOccupant(occupancy: StageZonesState['occupancy'], panelId: StagePanelId): StageZonesState['occupancy'] {
  return {
    leftWing: occupancy.leftWing.filter((o) => o.panelId !== panelId),
    centerStage: occupancy.centerStage.filter((o) => o.panelId !== panelId),
    rightWing: occupancy.rightWing.filter((o) => o.panelId !== panelId),
  };
}

function findOccupant(state: StageZonesState, panelId: StagePanelId): StageOccupant | undefined {
  for (const zone of ZONE_IDS) for (const o of state.occupancy[zone]) if (o.panelId === panelId) return o;
  return undefined;
}

/** The highest openSeq currently allocated — RAISE is a no-op when the
 *  panel already sits on top (avoids a useless commit per click). */
function topOpenSeq(state: StageZonesState): number {
  let top = 0;
  for (const zone of ZONE_IDS) for (const o of state.occupancy[zone]) top = Math.max(top, o.openSeq);
  return top;
}

/** The atomic transition. Every action bumps `revision` — even a rejected
 *  drop, so stale revision guards see the commit they raced. */
export function stageZonesReducer(config: StageZonesConfig, state: StageZonesState, action: StageZonesAction): StageZonesState {
  const bump = (next: Partial<StageZonesState>): StageZonesState => ({
    ...state,
    ...next,
    revision: state.revision + 1,
  });

  switch (action.type) {
    case 'OPEN': {
      const panel = config.panels[action.panelId];
      if (!panel || panel.overlay) return state;
      const existing = findOccupant(state, action.panelId);
      const seq = state.openSeqCounter + 1;
      /* Re-open of an already-open panel = re-activation: new openSeq (it
       *  lands on top), same zone key, expanded intent restored — a
       *  minimized panel re-expands on open. */
      const zone = existing ? existingZone(state, action.panelId)! : panel.zone;
      const occupant: StageOccupant = { panelId: action.panelId, presentationIntent: 'expanded', openSeq: seq };
      const occupancy = removeOccupant(state.occupancy, action.panelId);
      occupancy[zone] = [...occupancy[zone], occupant];
      return bump({ occupancy, openSeqCounter: seq });
    }

    case 'CLOSE': {
      /* Committed placement intent is kept so a later open restores the
       *  position the user chose (§D.4). */
      if (!findOccupant(state, action.panelId)) return state;
      return bump({ occupancy: removeOccupant(state.occupancy, action.panelId) });
    }

    case 'PIN':
    case 'UNPIN': {
      if (!findOccupant(state, action.panelId)) return state;
      const pinned = new Set(state.pinned);
      if (action.type === 'PIN') pinned.add(action.panelId);
      else pinned.delete(action.panelId);
      return bump({ pinned });
    }

    case 'MINIMIZE': {
      if (!findOccupant(state, action.panelId)) return state;
      const occupancy = mapOccupant(state.occupancy, action.panelId, (o) => ({ ...o, presentationIntent: 'strip' as const }));
      return bump({ occupancy });
    }

    case 'EXPAND': {
      const occupant = findOccupant(state, action.panelId);
      if (!occupant) return state;
      /* Expand in place — no demotion cascade, no zone competition: every
       *  other panel keeps exactly what it had. The expander rises on top. */
      const seq = state.openSeqCounter + 1;
      const occupancy = mapOccupant(state.occupancy, action.panelId, (o) => ({ ...o, presentationIntent: 'expanded' as const, openSeq: seq }));
      return bump({ occupancy, openSeqCounter: seq });
    }

    case 'RAISE': {
      const occupant = findOccupant(state, action.panelId);
      if (!occupant) return state;
      if (occupant.openSeq === topOpenSeq(state)) return state;
      const seq = state.openSeqCounter + 1;
      const occupancy = mapOccupant(state.occupancy, action.panelId, (o) => ({ ...o, openSeq: seq }));
      return bump({ occupancy, openSeqCounter: seq });
    }

    case 'DROP': {
      /* Stale-drag guard: the drop is valid only if no commit landed between
       *  DRAG_START and now (a viewport change, another open would make the
       *  geometry the drag saw obsolete). */
      if (!state.activeDrag || action.panelId !== state.activeDrag.panelId || state.revision !== state.activeDrag.startRevision) {
        return bump({ activeDrag: null });
      }
      const panel = config.panels[action.panelId];
      const occupant = findOccupant(state, action.panelId);
      if (!panel || !occupant || panel.overlay) return bump({ activeDrag: null });

      /* Director ruling 2026-11-20 «tutti si può spostare ovunque senza
       *  snap, senza cambiare di dimensioni»: a drop commits the free rect
       *  the drag painted — no snap, no resize, no zone transfer. A
       *  minimized tab dragged anywhere re-expands in place at the drop
       *  point (same gesture as before). */
      const placement = action.size
        ? { x: action.point.x, y: action.point.y, w: action.size.w, h: action.size.h }
        : action.point;
      const placements = { ...state.placements, [action.panelId]: placement };
      /* A drop is also an activation — the dragged panel rises on top. */
      const seq = state.openSeqCounter + 1;
      if (occupant.presentationIntent === 'strip') {
        const occupancy = mapOccupant(state.occupancy, action.panelId, (o) => ({ ...o, presentationIntent: 'expanded' as const, openSeq: seq }));
        return bump({ occupancy, placements, openSeqCounter: seq, activeDrag: null });
      }
      const occupancy = mapOccupant(state.occupancy, action.panelId, (o) => ({ ...o, openSeq: seq }));
      return bump({ occupancy, placements, openSeqCounter: seq, activeDrag: null });
    }

    case 'VIEWPORT_CHANGED':
      return bump({ viewport: { w: action.w, h: action.h } });

    case 'DRAG_START': {
      /* Single global drag: a second pointerdown while one is live is ignored. */
      if (state.activeDrag) return state;
      if (!findOccupant(state, action.panelId)) return state;
      return bump({ activeDrag: { panelId: action.panelId, pointerId: action.pointerId, startRevision: state.revision + 1 } });
    }

    case 'DRAG_MOVE':
      /* Movement is committed at DROP; DRAG_MOVE exists for instrumentation
       *  and future constraints — intentionally state-identical. */
      return state;

    case 'DRAG_CANCEL': {
      if (!state.activeDrag) return state;
      return bump({
        activeDrag: null,
        pendingEffects: { pointerCancel: [{ panelId: state.activeDrag.panelId, pointerId: state.activeDrag.pointerId }], dragAbortedAt: state.revision + 1 },
      });
    }

    case 'STAGE_DRAG':
      return bump({ userCenterX: action.userCenterX, userTopY: action.userTopY });

    case 'RESET_PLACEMENT': {
      /* Double-click on the handle: the panel returns to its dock — the
       *  placement intent is cleared, not clamped back. */
      if (!(action.panelId in state.placements)) return state;
      const placements = { ...state.placements };
      delete placements[action.panelId];
      return bump({ placements });
    }

    default:
      return state;
  }
}

/** The zone key an occupant currently lives in (bookkeeping only). */
function existingZone(state: StageZonesState, panelId: StagePanelId): StageZoneId | null {
  for (const zone of ZONE_IDS) if (state.occupancy[zone].some((o) => o.panelId === panelId)) return zone;
  return null;
}

function mapOccupant(occupancy: StageZonesState['occupancy'], panelId: StagePanelId, fn: (o: StageOccupant) => StageOccupant): StageZonesState['occupancy'] {
  return {
    leftWing: occupancy.leftWing.map((o) => (o.panelId === panelId ? fn(o) : o)),
    centerStage: occupancy.centerStage.map((o) => (o.panelId === panelId ? fn(o) : o)),
    rightWing: occupancy.rightWing.map((o) => (o.panelId === panelId ? fn(o) : o)),
  };
}

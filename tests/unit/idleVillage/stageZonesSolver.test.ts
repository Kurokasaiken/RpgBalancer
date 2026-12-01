/**
 * PLAN-043 WS-2 — unit coverage for the pure solver + reducer, rewritten for
 * the FREE-WINDOWS stage (R-413, Director ruling 2026-12-01).
 *
 * The old zone-competition suite (BV-01 zero-overlap, LRU demotion, regime
 * flip, hysteresis) is RETIRED: overlapping windows are now legal by design,
 * nothing ever suspends or demotes, the run regime no longer exists.
 *
 * What the new stage must guarantee:
 *  - solver purity: identical inputs → bit-identical signature;
 *  - every open panel resolves a rect — no suspension, ever;
 *  - chrome-clear: no rendered rect intersects the fixed chrome bands;
 *  - dock defaults: roster top-left, stash bottom-left, quest/questDetail center;
 *  - committed placement wins verbatim over the dock (no snap, no resize);
 *  - EXPAND never demotes a co-open panel;
 *  - minimize → floating tab at the panel's own position; expand in place;
 *  - RAISE / DROP ordering: openSeq is the z-order key;
 *  - no run regime: `quest` opens like any panel, opens are never rejected.
 */
import { describe, it, expect } from 'vitest';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import {
  solveStageLayout,
  layoutSignature,
  type SolverInputs,
  type StagePanelId,
  type StageRect,
} from '@/ui/idleVillage/components/gameFrame/stageZones/solveStageLayout';
import { initStageZones, stageZonesReducer, type StageZonesState } from '@/ui/idleVillage/components/gameFrame/stageZones/stageZonesReducer';

const cfg = DEFAULT_GAME_FRAME_CONFIG.stageZones;
const VP = { w: 1280, h: 720 };

function inputs(state: StageZonesState): SolverInputs {
  return {
    viewport: state.viewport,
    occupancy: state.occupancy,
    intent: { placements: state.placements, userCenterX: state.userCenterX },
  };
}

function solve(state: StageZonesState) {
  return solveStageLayout(cfg, inputs(state));
}

function openAll(s: StageZonesState, ids: StagePanelId[]): StageZonesState {
  return ids.reduce((acc, id) => stageZonesReducer(cfg, acc, { type: 'OPEN', panelId: id }), s);
}

const ALL_PANELS: StagePanelId[] = ['roster', 'villageStash', 'questDetail', 'events', 'merchant'];

/** Chrome bands: no rendered rect may intersect top 92px / bottom 100px. */
function expectChromeClear(layout: ReturnType<typeof solveStageLayout>, vh: number) {
  for (const [id, p] of Object.entries(layout.panels)) {
    for (const r of [p.rect, p.stripRect]) {
      if (!r || r.w <= 0 || r.h <= 0) continue;
      expect(r.y >= cfg.chrome.topPx, `${id} enters top chrome`).toBe(true);
      expect(r.y + r.h <= vh - cfg.chrome.bottomPx, `${id} enters bottom chrome`).toBe(true);
    }
  }
}

/** Mulberry32 — deterministic PRNG so the random suite itself is reproducible. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('solveStageLayout — free windows (R-413)', () => {
  // INV:CTR-game-006.INV-1
  it('every open panel resolves an expanded rect — nothing ever suspends, coexistence is legal', () => {
    let s = initStageZones(cfg, VP);
    s = openAll(s, ALL_PANELS);
    const layout = solve(s);
    for (const id of ALL_PANELS) {
      const p = layout.panels[id];
      expect(p.rect, `${id} must render expanded`).not.toBeNull();
      expect(p.presentationEffective).toBe('expanded');
      expect(p.suspended).toBe(false);
    }
    /* Two same-zone panels (roster + stash share leftWing bookkeeping) both
     *  render — the zone competition is gone. */
    expect(layout.panels.roster.rect).not.toBeNull();
    expect(layout.panels.villageStash.rect).not.toBeNull();
  });

  // INV:CTR-game-006.INV-1
  it('chrome-clear across contracted viewports', () => {
    for (const vp of [
      { w: 1280, h: 720 },
      { w: 1280, h: 800 },
      { w: 1920, h: 1080 },
      { w: 2560, h: 1440 },
    ]) {
      let s = initStageZones(cfg, vp);
      s = openAll(s, ALL_PANELS);
      const layout = solve(s);
      expect(
        Object.values(layout.panels).filter((p) => p.rect !== null || p.stripRect !== null).length,
      ).toBeGreaterThan(0);
      expectChromeClear(layout, vp.h);
    }
  });

  // INV:CTR-game-006.INV-1
  it('dock defaults: roster top-left, stash bottom-left, questDetail center (Director ruling 2026-12-01)', () => {
    let s = initStageZones(cfg, VP);
    s = openAll(s, ['roster', 'villageStash', 'questDetail']);
    const layout = solve(s);
    const env = layout.envelope;

    const roster = layout.panels.roster.rect!;
    expect(roster.x).toBe(env.x);
    expect(roster.y).toBe(env.y);

    const stash = layout.panels.villageStash.rect!;
    expect(stash.x).toBe(env.x);
    expect(stash.y + stash.h).toBeCloseTo(env.y + env.h, 5);

    const detail = layout.panels.questDetail.rect!;
    const centerX = env.x + (env.w - detail.w) / 2;
    expect(Math.abs(detail.x - centerX)).toBeLessThan(1);
  });

  // INV:CTR-game-006.INV-1
  it('committed placement wins verbatim over the dock — no snap, no resize', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'roster' });
    s = stageZonesReducer(cfg, s, { type: 'DRAG_START', panelId: 'roster', pointerId: 1 });
    s = stageZonesReducer(cfg, s, {
      type: 'DROP',
      panelId: 'roster',
      pointer: { x: 500, y: 300 },
      point: { x: 500, y: 300 },
      size: { w: 320, h: 240 },
    });
    const layout = solve(s);
    const r = layout.panels.roster.rect!;
    expect(r.x).toBe(500);
    expect(r.y).toBe(300);
    expect(r.w).toBe(320);
    expect(r.h).toBe(240);
  });

  // INV:CTR-game-006.INV-1
  it('EXPAND never demotes a co-open panel — no LRU cascade, no strip forcing', () => {
    let s = initStageZones(cfg, VP);
    s = openAll(s, ['roster', 'villageStash']);
    s = stageZonesReducer(cfg, s, { type: 'MINIMIZE', panelId: 'roster' });
    s = stageZonesReducer(cfg, s, { type: 'EXPAND', panelId: 'roster' });
    const layout = solve(s);
    expect(layout.panels.roster.presentationEffective).toBe('expanded');
    expect(layout.panels.villageStash.presentationEffective).toBe('expanded');
    /* And the reducer-level intent of the bystander is untouched. */
    const stash = [...s.occupancy.leftWing, ...s.occupancy.centerStage, ...s.occupancy.rightWing].find((o) => o.panelId === 'villageStash');
    expect(stash?.presentationIntent).toBe('expanded');
  });

  // INV:CTR-game-006.INV-1
  it('minimize paints a floating tab AT the panel position — expand restores in place', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'merchant' });
    s = stageZonesReducer(cfg, s, { type: 'DRAG_START', panelId: 'merchant', pointerId: 1 });
    s = stageZonesReducer(cfg, s, {
      type: 'DROP',
      panelId: 'merchant',
      pointer: { x: 700, y: 150 },
      point: { x: 700, y: 150 },
      size: { w: 360, h: 420 },
    });
    s = stageZonesReducer(cfg, s, { type: 'MINIMIZE', panelId: 'merchant' });
    let layout = solve(s);
    const tab = layout.panels.merchant.stripRect!;
    expect(layout.panels.merchant.rect).toBeNull();
    expect(tab).not.toBeNull();
    /* The tab sits where the panel was — never railed to a zone edge. */
    expect(tab.x).toBe(700);
    expect(tab.y).toBe(150);
    expect(tab.w).toBe(cfg.strip.centerTab.wPx);

    s = stageZonesReducer(cfg, s, { type: 'EXPAND', panelId: 'merchant' });
    layout = solve(s);
    const r = layout.panels.merchant.rect!;
    expect(r.x).toBe(700);
    expect(r.y).toBe(150);
    expect(r.w).toBe(360);
    expect(r.h).toBe(420);
  });

  // INV:CTR-game-006.INV-1
  it('RAISE is the z-order key: openSeq order, no-op when already on top', () => {
    let s = initStageZones(cfg, VP);
    s = openAll(s, ['roster', 'events']);
    const seqOf = (id: StagePanelId) =>
      [...s.occupancy.leftWing, ...s.occupancy.centerStage, ...s.occupancy.rightWing].find((o) => o.panelId === id)?.openSeq ?? 0;
    expect(seqOf('events')).toBeGreaterThan(seqOf('roster'));
    const revBefore = s.revision;
    s = stageZonesReducer(cfg, s, { type: 'RAISE', panelId: 'roster' });
    expect(seqOf('roster')).toBeGreaterThan(seqOf('events'));
    /* Already on top → no commit. */
    const revAfterRaise = s.revision;
    s = stageZonesReducer(cfg, s, { type: 'RAISE', panelId: 'roster' });
    expect(s.revision).toBe(revAfterRaise);
    expect(revAfterRaise).toBeGreaterThan(revBefore);
  });

  // INV:CTR-game-006.INV-1
  it('no run regime: quest opens like any panel, every open admitted during a run', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'quest' });
    /* Opening quest must not flip anything: other panels still open normally. */
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'roster' });
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'merchant' });
    const layout = solve(s);
    expect(layout.panels.quest.presentationEffective).toBe('expanded');
    expect(layout.panels.roster.presentationEffective).toBe('expanded');
    expect(layout.panels.merchant.presentationEffective).toBe('expanded');
    /* No rejection machinery survives on the state shape. */
    expect('rejectedAtRevision' in s).toBe(false);
    expect('regime' in s).toBe(false);
  });

  // INV:CTR-game-006.INV-1
  it('RESET_PLACEMENT returns the panel to its dock', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'roster' });
    s = stageZonesReducer(cfg, s, { type: 'DRAG_START', panelId: 'roster', pointerId: 1 });
    s = stageZonesReducer(cfg, s, {
      type: 'DROP',
      panelId: 'roster',
      pointer: { x: 500, y: 300 },
      point: { x: 500, y: 300 },
      size: { w: 320, h: 240 },
    });
    expect(solve(s).panels.roster.rect!.x).toBe(500);
    s = stageZonesReducer(cfg, s, { type: 'RESET_PLACEMENT', panelId: 'roster' });
    const layout = solve(s);
    expect(layout.panels.roster.rect!.x).toBe(layout.envelope.x);
    expect(layout.panels.roster.rect!.y).toBe(layout.envelope.y);
  });

  // INV:CTR-game-006.INV-1
  it('close keeps the placement intent: reopen restores the user position', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'events' });
    s = stageZonesReducer(cfg, s, { type: 'DRAG_START', panelId: 'events', pointerId: 1 });
    s = stageZonesReducer(cfg, s, {
      type: 'DROP',
      panelId: 'events',
      pointer: { x: 640, y: 100 },
      point: { x: 640, y: 100 },
      size: { w: 300, h: 520 },
    });
    s = stageZonesReducer(cfg, s, { type: 'CLOSE', panelId: 'events' });
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'events' });
    const r = solve(s).panels.events.rect!;
    expect(r.x).toBe(640);
    expect(r.y).toBe(100);
  });

  // INV:CTR-game-006.INV-1
  it('solver purity: 200 random intent streams replay bit-identical', () => {
    for (let iter = 0; iter < 200; iter++) {
      const rand = rng(iter * 7919 + 13);
      const build = () => {
        let s = initStageZones(cfg, VP);
        const steps = 3 + Math.floor(rand() * 5);
        for (let i = 0; i < steps; i++) {
          const id = ALL_PANELS[Math.floor(rand() * ALL_PANELS.length)];
          const pick = rand();
          if (pick < 0.5) s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: id });
          else if (pick < 0.65) s = stageZonesReducer(cfg, s, { type: 'MINIMIZE', panelId: id });
          else if (pick < 0.8) s = stageZonesReducer(cfg, s, { type: 'EXPAND', panelId: id });
          else if (pick < 0.9) s = stageZonesReducer(cfg, s, { type: 'RAISE', panelId: id });
          else s = stageZonesReducer(cfg, s, { type: 'CLOSE', panelId: id });
        }
        return s;
      };
      /* The stream uses the shared rand sequence twice identically by
       *  reseeding — build is deterministic given the seed. */
      const reseeded = () => {
        const rand2 = rng(iter * 7919 + 13);
        let s = initStageZones(cfg, VP);
        const steps = 3 + Math.floor(rand2() * 5);
        for (let i = 0; i < steps; i++) {
          const id = ALL_PANELS[Math.floor(rand2() * ALL_PANELS.length)];
          const pick = rand2();
          if (pick < 0.5) s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: id });
          else if (pick < 0.65) s = stageZonesReducer(cfg, s, { type: 'MINIMIZE', panelId: id });
          else if (pick < 0.8) s = stageZonesReducer(cfg, s, { type: 'EXPAND', panelId: id });
          else if (pick < 0.9) s = stageZonesReducer(cfg, s, { type: 'RAISE', panelId: id });
          else s = stageZonesReducer(cfg, s, { type: 'CLOSE', panelId: id });
        }
        return s;
      };
      const a = solve(build());
      const b = solve(reseeded());
      expect(a.signature).toBe(b.signature);
    }
  });

  // INV:R-253-chrome-overlap — the quest cluster envelope keeps its chrome
  // overlap allowance and is ALWAYS computed (no run regime gate).
  it('clusterEnvelope is always computed with the questChromeOverlap allowance (R-253)', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'quest' });
    const layout = solve(s);
    const env = layout.clusterEnvelope!;
    expect(env).not.toBeNull();
    expect(env.y).toBe(Math.max(0, cfg.chrome.topPx - cfg.questChromeOverlap.topPx));
    expect(env.y + env.h).toBe(VP.h - Math.max(0, cfg.chrome.bottomPx - cfg.questChromeOverlap.bottomPx));
    /* And it exists even with NO quest open — the theatre is regime-free. */
    const empty = solve(initStageZones(cfg, VP));
    expect(empty.clusterEnvelope).not.toBeNull();
  });

  // INV:CTR-game-006.INV-1
  it('dragged rect clamps inside the envelope — never a snap, only reachability', () => {
    let s = initStageZones(cfg, VP);
    s = stageZonesReducer(cfg, s, { type: 'OPEN', panelId: 'roster' });
    s = stageZonesReducer(cfg, s, { type: 'DRAG_START', panelId: 'roster', pointerId: 1 });
    s = stageZonesReducer(cfg, s, {
      type: 'DROP',
      panelId: 'roster',
      pointer: { x: -400, y: -400 },
      point: { x: -400, y: -400 },
      size: { w: 320, h: 240 },
    });
    const r = solve(s).panels.roster.rect!;
    expect(r.x).toBeGreaterThanOrEqual(solve(s).envelope.x);
    expect(r.y).toBeGreaterThanOrEqual(solve(s).envelope.y);
  });

  it('layoutSignature is stable in shape for diagnostics', () => {
    const s = openAll(initStageZones(cfg, VP), ALL_PANELS);
    const layout = solve(s);
    expect(layout.signature).toBe(layoutSignature(VP, layout.panels, layout.clusterEnvelope));
  });
});

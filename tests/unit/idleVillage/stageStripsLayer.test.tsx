/**
 * R-413 — StageStripsLayer floating minimized tabs (free-windows stage).
 *
 * The wing rails are gone with the zone system (Director ruling 2026-12-01):
 * a minimized panel collapses to a small floating tab at its OWN position —
 * never a rail, never a zone edge. The layer paints nothing when nothing is
 * minimized, one tab per minimized panel otherwise.
 */
import React, { useEffect } from 'react';
import { describe, it, expect } from 'vitest';
import { render, act } from '@testing-library/react';
import {
  GameStageProvider,
  StageStripsLayer,
  useGameStageZonesState,
  type GameStageApi,
} from '@/ui/idleVillage/components/gameFrame/stageZones/useGameStageZones';

/** Mounts the real stage owner + strip layer; exposes the commit api. */
function Harness({ onApi }: { onApi?: (api: GameStageApi) => void }) {
  const stage = useGameStageZonesState();
  useEffect(() => {
    onApi?.(stage.api);
  }, [stage.api, onApi]);
  return (
    <GameStageProvider value={stage}>
      <StageStripsLayer />
    </GameStageProvider>
  );
}

const tabs = () => document.querySelectorAll('[data-hud-strip-tab]');
const tab = (id: string) => document.querySelector(`[data-hud-strip-tab="${id}"]`);
const rails = () => document.querySelectorAll('[data-stage-rail]');

describe('StageStripsLayer — floating tabs (R-413)', () => {
  // INV:CTR-game-006.INV-1
  it('paints nothing on an empty stage — and no rail artifact survives', () => {
    render(<Harness />);
    expect(tabs()).toHaveLength(0);
    expect(rails()).toHaveLength(0);
  });

  // INV:CTR-game-006.INV-1
  it('an open panel is NOT tabbed — only minimized panels paint a tab', () => {
    let api: GameStageApi | null = null;
    render(<Harness onApi={(a) => (api = a)} />);
    act(() => api!.open('roster'));
    expect(tab('roster')).toBeNull();
    act(() => api!.minimize('roster'));
    expect(tab('roster')).not.toBeNull();
  });

  // INV:CTR-game-006.INV-1
  it('multiple minimized panels each keep their own floating tab — no cap, no LRU eviction', () => {
    let api: GameStageApi | null = null;
    render(<Harness onApi={(a) => (api = a)} />);
    act(() => {
      api!.open('roster');
      api!.open('villageStash');
      api!.open('events');
      api!.minimize('roster');
      api!.minimize('villageStash');
      api!.minimize('events');
    });
    expect(tab('roster')).not.toBeNull();
    expect(tab('villageStash')).not.toBeNull();
    expect(tab('events')).not.toBeNull();
  });

  // INV:CTR-game-006.INV-1
  it('expand removes the tab (re-expansion in place is reducer-level)', () => {
    let api: GameStageApi | null = null;
    render(<Harness onApi={(a) => (api = a)} />);
    act(() => {
      api!.open('merchant');
      api!.minimize('merchant');
    });
    expect(tab('merchant')).not.toBeNull();
    act(() => api!.expand('merchant'));
    expect(tab('merchant')).toBeNull();
  });
});

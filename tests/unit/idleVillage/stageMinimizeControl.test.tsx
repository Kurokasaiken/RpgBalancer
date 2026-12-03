/**
 * R-416 (Director 2026-12-02): «attualmente non ci serve più il − in quei
 * pulsanti; in caso dovrebbe stare accanto alla X, lascialo di default non
 * attivo». The free-windows minimize control is config-gated OFF; when enabled
 * it seats beside the panel's own close control.
 */
import React, { useEffect } from 'react';
import { describe, it, expect } from 'vitest';
import { render, act } from '@testing-library/react';
import { DEFAULT_GAME_FRAME_CONFIG } from '@/balancing/config/idleVillage/gameFrameConfig';
import {
  GameStageProvider,
  StagePanelFrame,
  useGameStageZonesState,
  type GameStageApi,
} from '@/ui/idleVillage/components/gameFrame/stageZones/useGameStageZones';

function Harness({ onApi }: { onApi?: (api: GameStageApi) => void }) {
  const stage = useGameStageZonesState();
  useEffect(() => {
    onApi?.(stage.api);
  }, [stage.api, onApi]);
  return (
    <GameStageProvider value={stage}>
      <StagePanelFrame panelId="roster">
        <button type="button" data-panel-close="">x</button>
      </StagePanelFrame>
    </GameStageProvider>
  );
}

describe('StagePanelFrame — minimize control (R-416)', () => {
  // INV:use-game-stage-zones.R-416-minimize-off
  it('is disabled by default and seated beside close when switched on', () => {
    expect(DEFAULT_GAME_FRAME_CONFIG.stageZones.minimizeControl).toEqual({ enabled: false, seat: 'beside-close', gapPx: 6 });
  });

  // INV:use-game-stage-zones.R-416-minimize-off
  it('an expanded panel paints no minimize button by default', () => {
    let api: GameStageApi | null = null;
    render(<Harness onApi={(a) => (api = a)} />);
    act(() => api!.open('roster'));
    expect(document.querySelector('[data-stage-panel="roster"]')).not.toBeNull();
    expect(document.querySelector('[data-stage-minimize]')).toBeNull();
  });
});

---
id: CTR-game-006
kind: integration
components:
  - use-game-stage-zones
  - stage-band
  - quest-stage-cluster
  - hud-panel
  - floating-panel
  - hero-sheet-panel
  - quest-expedition-detail
  - quest-run-window
external_dependencies: []
fast_checks:
  - tests/unit/idleVillage/stageZonesSolver.test.ts
  - tests/unit/idleVillage/heroSheetPlacement.test.ts
e2e_checks:
  - tests/e2e/idleVillage/gameQuestPlannerLayout.spec.ts
e2e_trigger_globs:
  - src/ui/idleVillage/components/gameFrame/stageZones/**
  - src/ui/idleVillage/components/gameFrame/HeroSheetPanel.tsx
  - src/ui/idleVillage/components/gameFrame/QuestStageCluster.tsx
  - src/ui/idleVillage/components/gameFrame/QuestRunWindow.tsx
  - src/ui/idleVillage/components/FloatingPanel.tsx
  - src/ui/idleVillage/skins/primitives/HudPanel.tsx
  - src/ui/idleVillage/questS1Lab/hud/**
  - src/ui/idleVillage/quests/QuestExpeditionDetail.tsx
invariants:
  - id: CTR-game-006.INV-1
    source: plan
    source_ref: PLAN-043
    statement: >-
      EMENDATO R-413 (ruling Director 2026-12-01 — ritira la semantica a zone di PLAN-043): lo stage è free-windows.
      Il solver è deterministico (replay di intent stream identici bit-identico) e chrome-clear su tutti i viewport
      contrattati; ogni pannello aperto risolve SEMPRE un rect (niente suspension, niente demotion LRU, niente
      overlap proibito — le finestre possono sovrapporsi e lo z-order segue openSeq/click-to-front); la posizione è
      il placement committato verbatim (no snap, no resize) oppure il dock dichiarato in config (roster top-left,
      stash bottom-left, quest/questDetail center); minimizzare produce una tab flottante alla posizione del
      pannello (niente rail); il regime run non esiste — la quest è una finestra come le altre e ogni apertura è
      ammessa sempre. (R-253 preservato: clusterEnvelope si estende sul chrome per questChromeOverlap, ora sempre
      computato.) La semantica precedente — apertura che sospende il conflitto, flip di regime, zone occupancy —
      è RITIRATA.
    test_refs:
      - tests/unit/idleVillage/stageZonesSolver.test.ts
  - id: CTR-game-006.INV-2
    source: plan
    source_ref: PLAN-043
    statement: >-
      Il placement della scheda eroe (heroSheet) non copre mai la carta che descrive né il planner; resta dentro lo
      schermo col margine e fuori dal chrome fisso HUD (barra top, navigazione); a parità di scelta sacrifica prima il
      roster che il planner, e in assenza di posti liberi minimizza la copertura.
    test_refs:
      - tests/unit/idleVillage/heroSheetPlacement.test.ts
  - id: CTR-game-006.INV-3
    source: plan
    source_ref: PLAN-043
    statement: >-
      Il planner (Dispatch Table / QuestExpeditionDetail) su `/game` non ha overflow interno a viewport ≥720px, tiene
      CTA e sidecar sullo schermo, si clampa dentro il viewport anche su drag verso gli angoli (l'ala pinnata non si
      muove) e mantiene la parità tastiera completa (tray pick, reorder token, bag pick, CTA reason senza pointer).
    test_refs:
      - tests/e2e/idleVillage/gameQuestPlannerLayout.spec.ts
---
# CTR-game-006 — Stage a 3 zone: orchestrazione pannelli/planner/teatro + placement scheda eroe

**id:** `CTR-game-006`

**components:** `stageZones/*` (`useGameStageZones`, `stageZonesReducer`), `StageBand`, `QuestStageCluster`, `HudPanel`, `FloatingPanel`, `HeroSheetPanel`, `QuestExpeditionDetail`, `QuestRunWindow`

**state:** `/game` caricato con pannelli HUD e planner/teatro orchestrati dal solver delle 3 zone (`resolveQuestShellLayout`, stageZonesReducer) — desktop e regime run.

**invariant:**
1. `INV-1` — EMENDATO R-413 (ruling Director 2026-12-01): stage free-windows — solver deterministico e chrome-clear; ogni pannello aperto risolve sempre un rect (niente suspension/demotion/overlap proibito; z-order openSeq click-to-front); posizione = placement committato verbatim oppure dock config (roster top-left, stash bottom-left, quest/questDetail center); minimize → tab flottante in loco (niente rail); niente regime run. R-253 preservato (clusterEnvelope sempre computato con overlap chrome). La semantica a zone PLAN-043 è ritirata.
2. `INV-2` — Il placement della scheda eroe (heroSheet) non copre mai la carta che descrive né il planner; resta dentro lo schermo col margine e fuori dal chrome fisso HUD (barra top, navigazione); a parità di scelta sacrifica prima il roster che il planner, e in assenza di posti liberi minimizza la copertura.
3. `INV-3` — Il planner (Dispatch Table / QuestExpeditionDetail) su `/game` non ha overflow interno a viewport ≥720px, tiene CTA e sidecar sullo schermo, si clampa dentro il viewport anche su drag verso gli angoli (l'ala pinnata non si muove) e mantiene la parità tastiera completa (tray pick, reorder token, bag pick, CTA reason senza pointer).

**source:** `PLAN-043` (WS-3 Dispatch Table geometry, stage zones, heroSheet placement) | `src/docs/docs/idle_village/COMPONENT_MASTER_INDEX.md` righe mission-planner / quest

**check:**

- `npm run test -- tests/unit/idleVillage/stageZonesSolver.test.ts tests/unit/idleVillage/heroSheetPlacement.test.ts`
- `npx playwright test tests/e2e/idleVillage/gameQuestPlannerLayout.spec.ts` (preview build `mode playwright`)

**status:** `active`

**evidence:** `.mw/runs/plan054-t003-integration-contracts/`

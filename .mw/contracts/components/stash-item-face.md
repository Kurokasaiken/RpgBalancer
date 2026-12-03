---
id: stash-item-face
kind: component
role: ui-component
tier: 2
root_file: "src/ui/idleVillage/components/gameFrame/stashItemFace.tsx"
scope_files:
  - "src/ui/idleVillage/components/gameFrame/stashItemFace.tsx"
fast_checks:
  - tests/unit/idleVillage/villageStash.itemFace.test.tsx
  - tests/unit/idleVillage/questExpedition.trayFace.test.tsx
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: stash-item-face.R-419-rich-step
    source: director-spec
    source_ref: R-419
    statement: >-
      R-419 (Director 2026-12-02 «1 — dentro i pannelli»): la card ricca ancorata legge due passi sopra il tooltip compatto (corpo 14, covers 13, hint 12, nome 17, tipo 14); il tooltip compatto resta a 12px; `StashQtyBadge compact` = 12px nell'angolo, default 14px (vassoio planner).
    test_refs:
      - tests/unit/idleVillage/r419HudLegibility.test.tsx
  - id: stash-item-face.INV-1
    source: director-spec
    source_ref: R-417
    statement: >-
      R-417/PLAN-142 T-005/T-007 (correzione visiva Director 2026-12-03): `StashItemTooltipBody` in modalità
      `rich` segue la grammatica del mockup — icona painted nel socket ornato 64px con badge quantità «×N»
      sovrapposto, titolo serif pergamena in title-case (non caps oro), kind in serif attenuato, descrizione/effetto
      in corsivo, statistiche coperte, divisore ornamentale con diamante, e slot action/hint in fondo.
      Niente emoji visibili per item con arte reale; il tile e il badge quantità restano la stessa item-face del planner.
    test_refs:
      - tests/unit/idleVillage/villageStash.itemFace.test.tsx

---
# stash-item-face

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054.
Root: `src/ui/idleVillage/components/gameFrame/stashItemFace.tsx`.

Vocabolario condiviso dello stash (R-270): tile lacquer, badge quantità «×N»
angolare e corpo tooltip (nome, descrizione, stat coperte, stock) usati
identici da `VillageStashPanel` (shelf) e `QuestExpeditionDetail` (tray/bag).

## Scope

- `src/ui/idleVillage/components/gameFrame/stashItemFace.tsx`

## Decision history

Partizione generata meccanicamente da `componentInventory.ts` (PLAN-054 T-002);
contratto popolato in sessione R-270 (stash-uniformity, ruling Director
2026-10-23: container diversi, stessa item-face/badge/tooltip/tokens).

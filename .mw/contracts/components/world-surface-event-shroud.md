---
id: world-surface-event-shroud
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/components/WorldSurfaceEventShroud.tsx
scope_files:
  - src/ui/idleVillage/components/WorldSurfaceEventShroud.tsx
  - src/ui/idleVillage/trailer/trailer.css
fast_checks: []
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: world-surface-event-shroud.INV-1
    source: director-bug
    source_ref: R-418
    statement: >-
      A chiusura completata lo shroud deve coprire tutta la viewport: i bordi alpha degli asset non possono lasciare
      strisce di mappa visibili.
    test_refs:
      - tests/unit/idleVillage/worldSurfaceEventShroud.test.ts
---
# world-surface-event-shroud

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054. Root: `src/ui/idleVillage/components/WorldSurfaceEventShroud.tsx`.

<!-- plan054:notes -->

<!-- /plan054:notes -->

<!-- plan054:generated -->

## Scopo

Coreografia invasione: peel→marker, card ripiegata nel registro (CTR-game-004).

## Scope

- `src/ui/idleVillage/components/WorldSurfaceEventShroud.tsx`
- `src/ui/idleVillage/trailer/trailer.css`

## Decision history

- PLAN-054 T-002: partizione generata meccanicamente da `componentInventory.ts`.
- PLAN-043 WS-5 scheda `invasion-marker` (batch B4-map, ratified); decisione — Director "approvo" 2026-10-18 — ratifica audit WS-5, disposizioni come proposte; proposta — keep — niente rework; ri-verifica fold con invasione live; stato — keep — fold ledger ha target su /game (verificato); ri-verifica live a F0.

<!-- /plan054:generated -->

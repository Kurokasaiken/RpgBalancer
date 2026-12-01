---
id: hud-plaque
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/skins/primitives/HudPlaque.tsx
scope_files:
  - src/ui/designSystem/primitives/geometry/cartouchePath.ts
  - src/ui/idleVillage/skins/primitives/HudPlaque.tsx
fast_checks:
  - tests/unit/idleVillage/cartouchePath.test.ts
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: hud-plaque.INV-1
    source: code-baseline
    statement: >-
      cartouchePath produce silhouette chiuse (M…Z) e contenute nel box per le
      forme panel/hang/plinth, con spalle simmetriche.
    test_refs:
      - tests/unit/idleVillage/cartouchePath.test.ts
  - id: hud-plaque.INV-2
    source: director-spec
    source_ref: R-406
    statement: >-
      I pin ottone ai 4 angoli e la hairline incisa della contro-cornice sono esclusivi della
      shape `recess`: nessuna altra shape (field/panel/hang/plinth) li dipinge. Regression test
      del merge accidentale 00cd031d2 che li rendeva globali (Director 2026-12-01: "togliere
      i punti ai 4 angoli").
    test_refs:
      - tests/unit/idleVillage/hudPlaque.test.tsx
---

# hud-plaque

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054. Root: `src/ui/idleVillage/skins/primitives/HudPlaque.tsx`.

<!-- plan054:notes -->

<!-- /plan054:notes -->

<!-- plan054:generated -->

## Scopo

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054.
Root: `src/ui/idleVillage/skins/primitives/HudPlaque.tsx`.

## Scope

- `src/ui/designSystem/primitives/geometry/cartouchePath.ts`
- `src/ui/idleVillage/skins/primitives/HudPlaque.tsx`

## Decision history

- PLAN-054 T-002: partizione generata meccanicamente da `componentInventory.ts`.

<!-- /plan054:generated -->

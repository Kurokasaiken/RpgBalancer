---
id: hero-level-decor
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/rosterV2/HeroLevelDecor.tsx
scope_files:
  - src/ui/idleVillage/rosterV2/HeroLevelDecor.tsx
fast_checks:
  - tests/unit/idleVillage/heroLevelUp.test.tsx
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: R-234-level-badge-clear-of-name
    source: director-bug
    source_ref: R-234
    statement: >-
      Il badge di livello non copre mai il nome: il suo bordo destro si ferma 2 px prima del nome, può coprire il
      ritratto (PLAN-067 T-A6)
    test_refs:
      - tests/unit/idleVillage/heroLevelDecor.nameClear.test.tsx
  - id: R-423-compact-level-seat
    source: director-spec
    source_ref: R-423
    statement: >-
      R-423 (Director 2026-12-03, emenda R-416): se la riga compact riserva il posto del livello
      (`data-roster-level-seat` nella riga meta sotto il nome) lo scudo si posa sul posto,
      allineato a sinistra (left = seat.left, top = seat.top, nessuna traslazione), e non
      attraversa piu' la ghiera del medaglione. Senza posto vale R-353-compact-badge-corner.
    test_refs:
      - tests/unit/idleVillage/r423RosterMetaLine.test.tsx
  - id: R-353-compact-badge-corner
    source: plan
    source_ref: R-353
    statement: >-
      R-416 (Director 2026-12-02, emenda R-353): in densità `compact` lo scudetto di livello pende
      dal medaglione — centrato sotto il ritratto (left = centro portrait, translateX(-50%)) e
      risale di 10px sul bordo inferiore (top = portrait.bottom − 10) così resta dentro la riga da
      40px; sagoma shield via border-radius, `data-hero-level-shield`. Mai sotto il nome né a fine
      riga; fuori densità compact vale il contratto top-right (R-234-level-badge-clear-of-name).
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
  - id: R-234-levelup-rises
    source: director-bug
    source_ref: R-234
    statement: The Director level-up raises the shown hero level by one (mock, in memory), 4 to 5
    test_refs:
      - tests/unit/idleVillage/heroLevelCeremony.test.tsx
  - id: R-234-levelup-ceremony
    source: director-bug
    source_ref: R-234
    statement: One plate per hero with the roman numeral seal and the real gains from config; continue closes it (LVL = B)
    test_refs:
      - tests/unit/idleVillage/heroLevelCeremony.test.tsx
  - id: R-234-levelup-opens-roster
    source: director-bug
    source_ref: R-234
    statement: 'A rejected first try opens the roster and retries until a card mounts: the Director level-up never fails silently'
    test_refs:
      - tests/unit/idleVillage/heroLevelCeremony.test.tsx
---
# hero-level-decor

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054. Root: `src/ui/idleVillage/rosterV2/HeroLevelDecor.tsx`.

<!-- plan054:notes -->

<!-- /plan054:notes -->

<!-- plan054:generated -->

## Scopo

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054.
Root: `src/ui/idleVillage/rosterV2/HeroLevelDecor.tsx`.

## Scope

- `src/ui/idleVillage/rosterV2/HeroLevelDecor.tsx`

## Decision history

- PLAN-054 T-002: partizione generata meccanicamente da `componentInventory.ts`.

<!-- /plan054:generated -->

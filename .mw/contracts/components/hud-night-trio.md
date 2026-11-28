---
id: hud-night-trio
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/hudReal/HudNightTrioCapsule.tsx
scope_files:
  - src/ui/idleVillage/hudReal/HudNightTrioCapsule.tsx
  - src/ui/idleVillage/hudReal/HudTrioSocketButton.tsx
fast_checks:
  - tests/unit/idleVillage/hudCornerButtons.test.ts
  - tests/unit/idleVillage/hudNightTrioCapsule.test.tsx
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: hud-night-trio.INV-1
    source: plan
    source_ref: R-392
    statement: >-
      /game mounts the extracted Night 11 horizontal capsule in the bottom-right corner and preserves the stable
      command hooks: menu on hud-menu-trigger with Esc, conditional Director on hud-director-trigger with D, and
      hide/show HUD on hud-hide-toggle with the configured hide key.
    test_refs:
      - tests/unit/idleVillage/hudCornerButtons.test.ts
  - id: hud-night-trio.INV-2
    source: plan
    source_ref: R-392
    statement: >-
      The seat rhythm and proportions are source-derived from the versioned Night 11 extraction recipe,
      hash-locked and proportional to the measured disk spacing; they are not hand-invented chrome. Director
      ruling 2026-11-27 supersedes the shell: the Night 11 capsule is retired in favour of the V0 floating-discs
      look (no painted support) — the discs are deterministic emerald-enamel derivatives of the increment-1
      round socket matrix, hash-locked in socket-emerald-recipe-v1.json, brass rings and outer bezel untouched.
    test_refs:
      - tests/unit/idleVillage/hudCornerButtons.test.ts
  - id: hud-night-trio.INV-3
    source: plan
    source_ref: R-392
    statement: >-
      In the three-command configuration menu, Director and hide are live buttons in the three measured seats and
      each preserves its click behavior.
    test_refs:
      - tests/unit/idleVillage/hudNightTrioCapsule.test.tsx
  - id: hud-night-trio.INV-4
    source: plan
    source_ref: R-392
    statement: >-
      In the two-command configuration only menu and hide are commands; the centre seat is inert, has no hit area,
      and never masquerades as the Director command.
    test_refs:
      - tests/unit/idleVillage/hudNightTrioCapsule.test.tsx
  - id: hud-night-trio.INV-5
    source: plan
    source_ref: R-392
    statement: >-
      Button state uses the shared increment-1 round socket matrix — normal, hover, pressed, selected art plus the
      geometric emerald pennant and a distinct focus ring — never colour alone.
    test_refs:
      - tests/unit/idleVillage/hudNightTrioCapsule.test.tsx
---
# hud-night-trio

Contratto vivo PLAN-137 SP-5 / R-392: la capsula orizzontale Night 11 a tre dischi sostituisce il cluster bronzeo
bottom-right di `/game` senza cambiare quali comandi esistono né le loro shortcut.

Per ruling Director 2026-11-27 la capsula Night 11 è ritirata: il trio torna ai dischi flottanti V0 (nessun supporto
dipinto) con interni smeraldo — derivati deterministici della matrice socket incremento-1, hash-lock in
`socket-emerald-recipe-v1.json`; ottone e bezel esterno invariati. I dischi
riusano la matrice socket round incremento-1 in sola lettura. Il pin centrale del mockup è trattato come sede vuota:
non è un comando Director.

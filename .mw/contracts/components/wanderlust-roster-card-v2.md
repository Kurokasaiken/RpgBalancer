---
id: wanderlust-roster-card-v2
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/rosterV2/WanderlustRosterCardV2.tsx
scope_files:
  - src/ui/idleVillage/rosterV2/WanderlustRosterCardV2.tsx
fast_checks: []
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: wanderlust-roster-card-v2.R-420-fill-tone
    source: director-spec
    source_ref: R-420
    statement: >-
      R-420 (Director 2026-12-02 «2 — Con colore»): ritratti compact 38px (`--skin-roster-compact-row-portrait-size`), righe placca in rilievo semi-trasparente; la barra HP usa `toneByFill`: sotto 60% ambra, sotto 40% rosso (riempimento e numero, token `--skin-statbar-warn-*`/`--skin-statbar-danger-*`); la stamina non cambia colore.
    test_refs:
      - tests/unit/idleVillage/r420RosterStashVivid.test.tsx
  - id: wanderlust-roster-card-v2.R-419-legibility
    source: director-spec
    source_ref: R-419
    statement: >-
      R-419 (Director 2026-12-02 «1 — dentro i pannelli»): nella riga compact i numeri HP/stamina usano `--skin-roster-compact-stat-value-size` (≥12px) nel serif del gioco (`--skin-roster-compact-stat-value-font`), colonna valori 52px; il nome usa `--skin-roster-compact-name-size` (≥15px) e la cifra LV `--skin-roster-compact-level-size` (≥11px). Il token condiviso `--skin-hud-name-size` resta 13px.
    test_refs:
      - tests/unit/idleVillage/r419HudLegibility.test.tsx
  - id: wanderlust-roster-card-v2.R-424-oil-body
    source: director-spec
    source_ref: R-424
    statement: >-
      R-424 (Director 2026-12-03 «il pattern d bg.png dentro le pg card (oil prev?)»): il corpo della riga compact (`--skin-roster-compact-row-bg` e `-hover`) e' un velo scuro su `panel-oil-emerald.webp` (pennellate di bg.png ricolorate smeraldo, cotte a monte: 215 KB, nessun filter/blend a runtime, un solo file condiviso dalle righe).
    test_refs:
      - tests/unit/idleVillage/r424RosterBlackWell.test.tsx
  - id: wanderlust-roster-card-v2.R-423-meta-line
    source: director-spec
    source_ref: R-423
    statement: >-
      R-423 (Director 2026-12-03 «sistema stamina, badge livello e stato … mettere il nome + in alto e
      sotto il livello e le icone x lo stato ed eventuali altri status»; emenda R-416): nella riga compact
      il nome sta in alto in una colonna identita' (`data-roster-identity`); sotto, la riga meta
      (`data-roster-meta`) apre con il posto del livello (`data-roster-level-seat`, sul quale
      HeroLevelDecor posa lo scudo) e prosegue con le icone di stato incise, senza disco dietro.
    test_refs:
      - tests/unit/idleVillage/r423RosterMetaLine.test.tsx
  - id: wanderlust-roster-card-v2.R-423-stamina-tone
    source: director-spec
    source_ref: R-423
    statement: >-
      R-423: la barra stamina e la sua icona nella riga compact non usano l'ottone della cornice: la
      riga ripunta `--skin-statbar-stamina-*` sui token `--skin-roster-stamina-*` (argento chiaro),
      distinti da `--skin-icon-color` e dalla stamina globale.
    test_refs:
      - tests/unit/idleVillage/r423RosterMetaLine.test.tsx
  - id: wanderlust-roster-card-v2.INV-1
    source: plan
    source_ref: R-353
    statement: >-
      R-353 mockup row (mockup-stash-grid.jpg, ruling: restyle estetico, pannelli flottanti):
      la strip compact monta il medaglione firmato C1 (data-wanderlust-portrait wrappa
      C1Medallion ring+ritratto), nome oro display, doppia barra valori HP/stamina e
      hairline incisa — nessun filetto-box; `data-density="compact"` marca la riga per
      l'anchor badge del decor.
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
  - id: wanderlust-roster-card-v2.INV-2
    source: director-spec
    source_ref: R-416
    statement: >-
      R-416 (Director 2026-12-02 «le componenti interne di ogni pg danno un aspetto piatto»; stato
      «icone accanto al medaglione»): ogni medaglione compact ha la ghiera oro
      (`data-roster-medallion`, token `--skin-roster-medallion-*`) con o senza livello; uno stato
      non-active e' un'icona incisa (`data-roster-status-icon`, aria-label tradotto), mai una parola
      in maiuscoletto — emendato R-423: l'icona sta nella riga meta sotto il nome, non piu' sulla
      spalla del medaglione, senza disco smaltato dietro (regola 6b); barre `sm`
      6px con colonna valore fissa 46px e numeri attenuati; righe come placche in lacca (sheen
      dall'alto, ombra incisa), pitch 40px.
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
  - id: wanderlust-roster-card-v2.INV-3
    source: director-spec
    source_ref: R-417
    statement: >-
      R-417/PLAN-142 T-004 (correzione Director 2026-12-03 «la scritta STA è completamente sbagliata»):
      la seconda statistica compact è semanticamente decodificabile come stamina SOLO tramite il glifo inciso
      `ico-bolt` — nessuna sigla testuale (`STA`/simili sono vietate in riga); il valore resta numerico e la
      riga non introduce alcun contatore capacità `X/Y`.
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
  - id: wanderlust-roster-card-v2.INV-5
    source: director-spec
    source_ref: R-417
    statement: >-
      R-417 correzione Director 2026-12-03 («nn c'è bisogno di scrivere LV, mettiamo solo uno scudo con dentro
      il livello»): in densità compact il badge livello è uno scudo contenente il solo numero di livello —
      nessun prefisso testuale «Lv»/«LV» dentro lo scudo (l'aria-label resta tradotta e completa).
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
  - id: wanderlust-roster-card-v2.INV-4
    source: director-spec
    source_ref: R-417
    statement: >-
      R-417/PLAN-142 T-004: il pip di stato accanto al medaglione resta icona smaltata, ma è spiegato dalla
      grammatica `HudTooltip` su hover/focus e conserva un aria-label tradotto; il significato dello stato non
      deve essere memorizzato dal giocatore.
    test_refs:
      - tests/unit/idleVillage/r353RosterRow.test.tsx
---

# wanderlust-roster-card-v2

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054. Root: `src/ui/idleVillage/rosterV2/WanderlustRosterCardV2.tsx`.

<!-- plan054:notes -->

<!-- /plan054:notes -->

<!-- plan054:generated -->

## Scopo

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054.
Root: `src/ui/idleVillage/rosterV2/WanderlustRosterCardV2.tsx`.

## Scope

- `src/ui/idleVillage/rosterV2/WanderlustRosterCardV2.tsx`

## Decision history

- PLAN-054 T-002: partizione generata meccanicamente da `componentInventory.ts`.

<!-- /plan054:generated -->

## Emendamento R-405

La strip compact si compatta per il footprint roster tipo Stash: altezza minima 34px, portrait 28px, padding verticale 2px, barre `xs` e metriche di riga lette dai token `--skin-roster-compact-*`. Il contenuto informativo resta invariato (nome, stato, HP, stamina e drag semantics); la riga resta sopra il minimo interattivo di 32px.

## Emendamento R-416

Supera le metriche R-405: riga compact 40px (portrait 32px, gap 4px, padding 4px), barre `sm` 6px. Quattro righe intere visibili nella vasca dipinta del roster a 320px. Lo stato diventa icona accanto al medaglione; il fallback diurno di una riga non trascinabile senza altro stato e' `assigned` (o `exhausted` oltre la soglia fatica) — una riga solo sbiadita sembrava un bug.

## Emendamento R-417

PLAN-142 T-004 (2026-12-03): la clarity pass rende la stamina immediatamente riconoscibile (`ico-bolt` + sigla localizzata) e aggancia il pip di stato alla grammatica HUD tooltip su hover/focus. Non cambia drag semantics, metriche R-416 né divieto dei contatori capacità `X/Y`.

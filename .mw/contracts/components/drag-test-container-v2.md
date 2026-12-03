---
id: drag-test-container-v2
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/rosterV2/DragTestContainerV2.tsx
scope_files:
  - src/ui/idleVillage/rosterV2/DragTestContainerV2.tsx
fast_checks:
  - tests/unit/idleVillage/rosterV2Controls.test.tsx
e2e_checks:
  - tests/e2e/idleVillage/gameFirstInteraction.spec.ts
e2e_trigger_globs: []
invariants:
  - id: drag-test-container-v2.INV-1
    source: director-bug
    source_ref: R-238
    statement: >-
      Ogni punto dell'area visibile dei pill filtro/sort hit-testa al `<select>` nativo (select trasparente esteso su
      tutta la label, valore replicato sotto): il gesto diretto apre il picker ovunque sul pill, non solo sul rettangolo
      nativo (R-238 Bug B)
    test_refs:
      - tests/e2e/idleVillage/gameFirstInteraction.spec.ts
  - id: drag-test-container-v2.INV-2
    source: director-bug
    source_ref: R-257
    statement: >-
      Roster filtrato: assign/remove cambia il set filtrato — con scrollbar classica la banda verticale ruba larghezza
      interna → banda orizzontale + reflow ('resize con le bande'). La lista deve pinnare la geometria: overflow-x
      hidden + scrollbar-gutter riservato, mai bande che appaiono/scompaiono.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-3
    source: director-spec
    source_ref: R-391
    statement: >-
      I controlli rotondi header del roster (filter, sort, close) usano il socket canonico Events
      `round-socket-events-v1` tramite il vocabolario condiviso `data-ctl="round"`; non sono ammessi ring/pill
      divergenti o asset slicekit legacy. Gli stati selected/hover/focus sono effetti DOM/CSS dello stesso socket.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-4
    source: director-spec
    source_ref: R-403
    statement: >-
      EMENDAMENTO R-412 (2026-12-01): il roster compatto HUD non e' piu' una placca con frame slice-kit:
      il pannello e' la costruzione dipinta dello Stash (`stash-frame-no-grid.webp`, aspect 1146:831)
      montata da `RosterStashPanel`. Titolo, controlli e righe sono DOM vivo seduto nelle zone misurate
      sull'asset (titolo P(20.5,3.6,40,10.5); righe x45..1101 y130..790). Lo Stash originale resta intoccato;
      il vecchio percorso slice-kit resta solo confronto esplicito `?rosterstash=0`/`?frame=`.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-8
    source: director-spec
    source_ref: R-409
    statement: >-
      I controlli rotondi utility header del roster compatto (filtro/sort/direzione/lock)
      scala verso la misura del titolo («grandi quanto la scritta roster», Director 2026-12-01):
      `--round-size` nel wrapper controlli e' il token roster-scoped
      `--skin-roster-compact-control-size` (18px), con icona svg proporzionale (0.47×).
      EMENDAMENTO R-412: nel pannello dipinto il wrapper controlli continua a consumare il token;
      il close segue invece il seat Stash e resta 30px. Il default HUD 30px resta per le altre surface.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-7
    source: director-spec
    source_ref: R-408
    statement: >-
      Spazio attorno come il test hub storico: nel roster compatto la clearance della placca
      e' il token roster-scoped `--skin-roster-compact-plaque-clearance` (4px), non il 12px
      condiviso `--skin-hud-plaque-clearance` — righe quasi a filo del frame dipinto.
      Il token condiviso resta invariato per le altre placche HUD.
      EMENDAMENTO R-412: nella shell dipinta non esiste piu' la placca roster; il token non va applicato
      perche' il contenuto e' seduto nelle zone misurate dell'asset.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-6
    source: director-spec
    source_ref: R-406
    statement: >-
      Sul roster il frame `stash-frame` si monta SENZA i quattro pezzi corner (lo scrollwork
      con gemma che sporge ~11-17px oltre la placca): restano edge tile e gemme di meta' lato.
      Il manifest generato non si edita; il filtro e' derivato nello scope roster. I corner
      restano disponibili solo nei frame di confronto dietro override `?frame=`.
      EMENDAMENTO R-410 (2026-12-01): il kit a vitine e' RITIRATO dal default — il roster
      monta `stash-painted-frame`, lo slice-kit generato dal dipinto R-367 dello Stash
      (chest emblem rimosso via mirror-patch TR→TL, e' identita' dello Stash). Il kit
      vitine resta dietro override `?frame=stashvine`.
      EMENDAMENTO R-412: ogni frame slice-kit esce dal default; la shell dipinta e' l'unico percorso
      standard e i manifest slice-kit restano solo confronto esplicito `?rosterstash=0`/`?frame=`.
      EMENDAMENTO R-414 (2026-12-02): la ruling cornerless si riapplica alla shell dipinta —
      la variante roster `stash-frame-roster-nocorners.webp` (scripts/hud-real/stash-painted-prep-cornerless.py)
      rimuove i quattro scrollwork+gemme d'angolo dal dipinto via mirror-patch delle edge adiacenti;
      il chest vive dentro lo scrollwork TL e viene rimosso con esso (identita' dello Stash, R-410).
      Scrollbar: dentro la shell HudScrollBand e' sostituita dal primitive condiviso
      `PaintedScrollTrack` (stessi asset e stessa matematica dello Stash, sede asset-derived).
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-5
    source: director-spec
    source_ref: R-405
    statement: >-
      Il roster compatto deve occupare un footprint ridotto vicino allo Stash senza diventare una feritoia:
      almeno 3-4 righe sempre visibili, hit-area riga sopra il minimo interattivo di 32px.
      EMENDAMENTO R-412 (2026-12-01): la finestra lista non e' piu' il massimo legacy 178px della placca;
      la lista riempie la zona righe dipinta y130..790. A larghezza stage 320px quella zona e' ~184px,
      quindi restano cinque righe compatte visibili (5×34 + 4×2 = 178px) con scroll oltre il quinto PG.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: drag-test-container-v2.INV-9
    source: director-spec
    source_ref: R-417
    statement: >-
      R-417/PLAN-142 T-004: i controlli icon-only filter/sort dell'header roster non usano `title` nativo:
      la pill/wrapper riceve la grammatica condivisa `HudTooltip`, aperta da hover e focus keyboard, così la
      funzione dei controlli resta riconoscibile senza memorizzare i glifi.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx

---
# drag-test-container-v2

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054. Root: `src/ui/idleVillage/rosterV2/DragTestContainerV2.tsx`.

<!-- plan054:notes -->

<!-- /plan054:notes -->

<!-- plan054:generated -->

## Scopo

Unità `ui-component` (tier 2, default) — contratto vivo PLAN-054.
Root: `src/ui/idleVillage/rosterV2/DragTestContainerV2.tsx`.

## Scope

- `src/ui/idleVillage/rosterV2/DragTestContainerV2.tsx`

## Decision history

- PLAN-054 T-002: partizione generata meccanicamente da `componentInventory.ts`.

<!-- /plan054:generated -->

## Emendamento R-391/PLAN-136

Il roster eredita il socket Events canonico attraverso `skinScope.css [data-ctl="round"]`; nessuna modifica meccanica ai select nativi o alla hit-area R-238. Il controllo resto-roster è quindi allineato a stash e tempo per filtro/sort/close.

## Emendamento R-403

La cornice visiva del roster compatto passa al manifest slice-kit `stash-frame` già generato per lo Stash. Il cambio è limitato alla decorazione della `HudPlaque`: contenuto, filtri, ordinamento, drag/drop e geometria interna restano del roster; il rim superiore continua a derivare da `frameTopRimPx(manifest)` e non da costanti manuali.


## Emendamento R-405

Il footprint del roster compatto scende verso il formato Stash: larghezza naturale stage 320px e finestra lista default da quattro righe (142px). La densità compact usa righe da 34px, gap 2px, portrait 28px e barre `xs`; la virtualizzazione usa lo stesso pitch completo riga+gap (36px) così lo scroll non sovrappone o taglia le card.


## Emendamento R-412

Il roster compact `/game` adotta la shell dipinta `RosterStashPanel`: stesso asset e stessa grammatica costruttiva dello Stash, ma componente e contenuto restano roster. Il cambio e' visuale/strutturale, non una riscrittura di filtri, ordinamento, drag o viewModel. La shell e' default; `?rosterstash=0` conserva il vecchio slice-kit come confronto temporaneo. Il contatore accessibile `resident-count` e' ripristinato come testo sr-only nel cluster controlli.

---
id: roster-stash-panel
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/components/gameFrame/RosterStashPanel.tsx
scope_files:
  - src/ui/idleVillage/components/gameFrame/RosterStashPanel.tsx
fast_checks:
  - tests/unit/idleVillage/rosterV2Controls.test.tsx
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: roster-stash-panel.R-420-marble-well
    source: director-spec
    source_ref: R-420
    statement: >-
      R-420 (Director 2026-12-02 «2 — Con colore»): Roster e Stash montano `HudMarbleWell` subito dopo il dipinto della cornice: strato pietra (`--skin-hud-marble-stone`, marmo `ground.webp` dei pozzi quest, filtro `--skin-hud-marble-stone-filter`) + strato luce (`--skin-hud-marble-light/-shadow`), in percentuali misurate sull'asset (`ROSTER_STASH_MARBLE_WELL`, `STASH_MARBLE_WELL` che copre anche la fascia sotto la griglia).
    test_refs:
      - tests/unit/idleVillage/r420RosterStashVivid.test.tsx
  - id: roster-stash-panel.R-424-black-well
    source: director-spec
    source_ref: R-424
    statement: >-
      R-424 (Director 2026-12-03 «rimetti lo sfondo nero dietro le card … c'è un frame verde dentro il frame, eliminalo … il frame va sopra», emenda R-420 solo per il Roster): il pozzo del Roster monta `HudMarbleWell variant="black"` (`data-well-variant="black"`) — fondo `--skin-roster-well-bg` (nero del Cassetto), ombra `--skin-roster-well-shadow` senza anello/alone verde, angoli `--skin-roster-well-radius` (11px = raggio 40px del bacino dipinto, arrotondato dallo script) cosi' il pozzo non copre le code d'ornamento del frame dipinto; nessuno strato pietra/luce. Lo Stash resta sul marmo (variante di default `marble`).
    test_refs:
      - tests/unit/idleVillage/r424RosterBlackWell.test.tsx
  - id: roster-stash-panel.R-424-corner-ornament
    source: director-spec
    source_ref: R-424
    statement: >-
      R-424 (Director 2026-12-03 «in basso a destra e basso a sinistra … il frame va sopra»): la shell Roster non ha piu' un angolo scuro quadrato sopra le curve d'ottone e le gemme dei due angoli bassi. `scripts/hud-real/build-roster-frame-emblem.py` rimette sopra il rim ri-posato i pixel d'ornamento della sorgente (`restore_bottom_corner_ornament`, `CORNER_PATCHES`) e scrive `stash-frame-roster-emblem-corners.webp` (solo quell'ornamento, stessa scatola 1146×831); `RosterStashPanel` lo monta subito dopo il pozzo (`data-roster-frame-corners`), sopra il pozzo E sopra la zona righe (z-index 2 > 1): la curva d'ottone si dipinge sopra l'angolo quadrato di una card (Director 2026-12-03 «mettere il frame sopra e nn sotto»).
    test_refs:
      - tests/unit/idleVillage/r424RosterBlackWell.test.tsx
  - id: roster-stash-panel.INV-1
    source: director-spec
    statement: >-
      R-416 (Director 2026-12-02 «va bene come Stash», supera R-406 INV-6 e R-414 nocorners): la shell
      e' il dipinto Stash `stash-frame-no-grid.webp` con angoli, gemme e rim identici, in variante
      `stash-frame-roster-emblem.webp` (build `scripts/hud-real/build-roster-frame-emblem.py`): lo
      scrigno nel medaglione TL diventa l'emblema gruppo e la vasca interna e' riposizionata a
      y 122..790. Width-driven, aspect 1146:831; niente slice-kit, `VillageStashPanel` intatto.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: roster-stash-panel.INV-2
    source: director-spec
    statement: >-
      Titolo, controlli e righe sono DOM vivo seduto nelle zone misurate sull'asset:
      titolo P(20.5,3.6,40,10.5), righe dentro la vasca dipinta x58..1090/y130..784
      (`ROSTER_STASH_ROWS_ZONE`, nessuna linea dipinta attraversa una riga), scrollbar dipinta nel
      seat `ROSTER_STASH_SCROLL_SEAT`, close nel seat Stash da 30px.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: roster-stash-panel.INV-3
    source: director-spec
    statement: >-
      R-414 (2026-12-02): dentro la shell la scrollbar e' il primitive condiviso `PaintedScrollTrack`
      (asset `stash-scroll-track/thumb.webp`, thumb proporzionale min 18%, drag sulla track) seduta
      alle stesse percentuali asset-derived dello Stash — HudScrollBand resta solo fuori shell.
      Righe in alcova: letto enamel-deep 78%, incisione scura sopra + contro-luce champagne sotto;
      hover inciso (hairline oro 58%, filo champagne interno, alone esterno lieve) senza layout shift;
      caps di stato nella famiglia display canonica, non system-ui.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
---
# roster-stash-panel

Unita `ui-component` (tier 2) — shell visuale del roster compact introdotta da R-412.

## Emendamento R-412

Il pannello usa la costruzione dipinta dello Stash come shell del roster. E' un componente separato:
lo Stash originale resta intoccato e il contenuto roster (filtri, sort, drag, viewModel) resta fuori
dalla shell.

## R-414 ripresa — debiti aperti (Director 2026-12-02, «hai scazzato il frame, il layout è da sistemare, pgCard stile differente»)

1. **Corner grezzi**: il mirror-patch `stash-painted-prep-cornerless.py` lascia cuciture e angoli
   spogli — il target è la vite continua del witness approvato R-410
   (`test-results/roster-paintedframe-r410/roster-1440x900.png`). Direzione migliore: ricomporre
   il rim delle zone angolari tilando i pezzi edge del slicekit `stash-painted-frame` (tileSafe,
   wrapBlend) sopra la pergamena specchiata, non copie specchiate secche. Iterare con zoom angoli.
2. **Layout righe**: pitch 36px non allineato alle linee dipinte; chip LV distaccato a destra;
   ritratto cerchio nudo; righe monotone. Riferimento layout: `test-results/r353-sbs-roster.png`.
3. **pgCard stile differente** (leggibilità): medaglione ornato (pgCardFrameConfig heroic/bronze o
   asset ghiera), scudetto livello integrato al portrait (HeroLevelDecor riposizionato sotto/sul
   medaglione, non chip rettangolare distaccato), gerarchia nome>barre>numeri con famiglie canoniche.

## R-416 — chiusura debiti R-414 (Director 2026-12-02)

1. Corner: risolto tornando al dipinto Stash completo (decisione Director: «va bene come Stash»), non ricucendo il nocorners.
2. Layout righe: le righe vivono nella vasca dipinta riposizionata; pitch 40px, quattro righe intere a 320px.
3. pgCard: ghiera oro per tutti, scudetto livello sotto il medaglione, stato come icona accanto al medaglione, barre 6px a lunghezza costante.
4. Contatore nel titolo: escluso dal Director.
Witness: `test-results/r416-roster-stash-frame/` (probe `scripts/probes/r416-roster-witness.mjs`).

## Emendamento R-417

PLAN-142 T-004 (2026-12-03): i controlli filter/sort nell'header della shell roster adottano tooltip HUD hover/focus al posto dei `title` nativi. La geometria della shell e le zone misurate R-416 restano invariate; il contatore nel titolo continua a essere escluso.

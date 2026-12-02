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
  - id: roster-stash-panel.INV-1
    source: director-spec
    statement: >-
      La shell e' il dipinto Stash in variante roster `stash-frame-roster-nocorners.webp`
      (R-414: stesso dipinto dello Stash meno i quattro corner scrollwork+gemme, INV-6 ripristinata;
      chest rimosso con lo scrollwork TL), width-driven con aspect 1146:831;
      il componente non ricostruisce il frame con slice-kit ne' altera `VillageStashPanel`.
    test_refs:
      - tests/unit/idleVillage/rosterV2Controls.test.tsx
  - id: roster-stash-panel.INV-2
    source: director-spec
    statement: >-
      Titolo, controlli e righe sono DOM vivo seduto nelle zone misurate sull'asset:
      titolo P(20.5,3.6,40,10.5), righe x45..1101/y130..790, close nel seat Stash da 30px.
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

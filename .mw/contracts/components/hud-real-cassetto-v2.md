---
id: hud-real-cassetto-v2
kind: component
role: ui-component
tier: 2
root_file: src/ui/idleVillage/hudReal/HudRealCassettoV2.tsx
scope_files:
  - src/ui/idleVillage/hudReal/HudRealCassettoV2.tsx
  - src/ui/idleVillage/hudReal/HudRealCassettoDetail.tsx
  - src/ui/idleVillage/hudReal/HudRealCassettoHost.tsx
fast_checks:
  - tests/unit/idleVillage/r374CassettoV2.test.ts
  - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
e2e_checks: []
e2e_trigger_globs: []
invariants:
  - id: cassetto-v2-mounted
    source: director-spec
    source_ref: R-374 (Director 2026-11-21)
    statement: >-
      La superficie montata è `HudRealCassettoV2` (via `ExpeditionDrawer`); `HudRealCassetto.tsx` V1 è una baseline
      FROZEN (hud_real_cassetto_trusted.md) — non si modifica in place, resta importabile per spec/test.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-cta-panel-centre
    source: director-spec
    source_ref: R-374 F2 (audit 2026-11-21); amended OB-7 app-2 (Director 2026-11-21)
    statement: >-
      Il CTA CONFIRM è centrato sull'asse della card smaltata PERCEPITA (`CTA_CENTER_U = 560` — il campo visibile inizia
      ~u120 dove finisce il fade-in) — lo stesso asse su cui è centrata la colonna contenuto (padL u148 / padR u52),
      così pozzi e CTA non derivano. Amend OB-7 app-2: «componenti troppo vicini al frame a sinistra, spazio vuoto a
      destra» — l'asse u530 (card geometrica u36..1024) leggeva spostato a sx.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-well-clearance
    source: director-spec
    source_ref: R-374 F1; pads amended OB-7 app-2 (Director 2026-11-21)
    statement: >-
      I contenuti dei pozzi (party, supplies, journey, risk/reward) hanno clearance reale dalla fascia della cornice
      dipinta (padding top/bottom ≥ ~u28–44), mai appoggiati alla filettatura; e le cornici interne non toccano la
      cornice esterna della colonna (padL u148 oltre il bordo rotaia ~u101, padR u52; journey pill inset u56).
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-frame-grammar
    source: director-spec
    source_ref: R-374 F3
    statement: >-
      Tutti i pozzi usano la stessa grammatica di cornice dipinta (`paintedBoxFrame`) — nessun bordo manuale arrotondato
      che legga come un altro componente.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-cqw-geometry
    source: director-spec
    source_ref: R-374 F5
    statement: >-
      La geometria interna della colonna scala in `cqw` (seat columns/gap, icone journey) — niente px fissi o `zoom`
      (non supportato su Firefox) dentro una superficie `containerType: inline-size`.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-overflow-fade
    source: director-spec
    source_ref: R-374 F6
    statement: >-
      Lo scroller party mostra un lembo del quarto seat e sfuma ai bordi (fade-mask + peek): l'overflow è leggibile
      senza pulsanti freccia.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-object-glyphs
    source: director-spec
    source_ref: R-374 rev2 (Director 2026-11-21 «gli slot x i consumables dovevano essere dei +»)
    statement: >-
      La nicchia supplies vuota mostra il segno «+» (affordance `cassetto-supplies-band`); il glifo pouch proposto in
      audit è stato revertito per ruling Director.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-no-dead-api
    source: plan
    source_ref: R-374
    statement: '`CassettoQuest.subtitle` è rimosso: era popolato dai producer ma mai renderizzato (il mockup non lo prevede).'
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-reward-visible
    source: director-spec
    source_ref: OB-7 app-5 + ruling rivisto (Director 2026-11-21, charter cassetto R-375); amended R-378 (Director 2026-11-24)
    statement: >-
      I pozzi risk/reward NON portano le label testuali RISK/REWARD; la % sta SOPRA la scala di emblemi lit/dimmed e
      allineata tra i due pozzi; il reward concreto (icone+qty) è VISIBILE sotto la % di vittoria — in vista prima
      dell'impegno (Pillar 4), il tooltip porta il dettaglio. Amend R-378 (Director 2026-11-24 «elimina i 5 forzieri
      speculari ai 5 teschi (i teschi rimangono)»): la scala di forzieri è rimossa — solo il risk conserva i teschi
      lit/dimmed; `rewardLevel` resta nel modello come dato di tier ma non è più dipinto.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-cta-jewels
    source: director-spec
    source_ref: R-378 (Director 2026-11-24 «quando è completo si illuminano i gioielli»)
    statement: >-
      Quando `canSend` è vero i tre smeraldi dipinti della placca CTA si accendono con un pulse animato
      (`data-testid="cassetto-cta-jewels"`, glow in screen blend sui centri misurati della placca) — l'affordance «ora
      cliccabile»; a `canSend` falso non si monta nulla. Rispetta prefers-reduced-motion.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-journey-glyphs
    source: director-spec
    source_ref: >-
      R-378 rev3 (Director 2026-11-24 «le icone del viaggio sono brutte, guarda il mockup» —
      mockup-cassetto-goblin-v3.webp)
    statement: >-
      Le tre gambe del viaggio portano i glifi incisi del mockup v3 come ASSET DIPINTI, non SVG piatti:
      `journey-ico-outbound.webp` (marcia — rosa dei venti), `journey-ico-atsite.webp` (campo — spade
      incrociate), `journey-ico-return.webp` (ritorno — frecce circolari), emessi dalla spec slice
      `cassetto.json` dalla sheet Gemini `.mw/specs/expedition-ui/refs/icon-journey-glyphs.png`, regradati
      `goldHue` sullo champagne delle label (stesso colore delle scritte, rev4). Icona sopra la label,
      più grande della scritta, senza toccare il bordo della pillola.
      Niente glifi flat `ico-*`/`EngravedIcon` sulle gambe.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-seats-autofit
    source: director-bug
    source_ref: R-378
    statement: >-
      slot PG ancora troppo grandi (64px fissi): toccano il frame del well, troppo vicini tra loro, spazio morto ai lati
      — geometria auto-proporzionata al well (window=interno, seat derivata, gap reale, visual scalato alla colonna)
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-disabled-cursor
    source: director-spec
    source_ref: R-378 rev4 (Director 2026-11-25 «il divieto d'accesso grigio»)
    statement: >-
      la placca CONFIRM disabilitata porta `cursor: not-allowed` all'hover — il passaggio del mouse
      stesso dice che non è cliccabile. Il trattamento −40% saturazione lacca è confermato a occhio
      dal Director nella stessa sessione («mi sembra accettabile»).
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-well-marmo
    source: director-spec
    source_ref: R-378 rev7 (Director 2026-11-25, fork3 board3-venature.png — scelta «C3 velo minimo»)
    statement: >-
      i pozzi interni sono «marmo vellutato»: la pietra del campo esterno (ground.webp) sotto un velo
      MINIMO (12%→22%) così le venature si leggono chiaramente; glow smeraldo dall'alto che tiene i pozzi
      nella famiglia teal, vignettatura profonda in basso, rim light oro sul bordo interno superiore che
      rafforza il frame in ottone. SUPERA rev6 «velluto+vignettatura» a soli gradienti («debolucci») —
      rinominato da cassetto-v2-well-velluto; il marmo rejected in round 1 a velo 45-62% («troppo nero»)
      è ciò che il Director ha scelto una volta sceso al velo minimo.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
  - id: cassetto-v2-captions-floor-12
    source: director-spec
    source_ref: R-378 rev5 (Director 2026-11-25 «oro + saliente e anche + grande … solo leader»)
    statement: >-
      il floor tipografico del cassetto è 12px (CASSETTO_MIN_LABEL_PX=12, era 11 — a 1280×800 metà
      dei caption stava esattamente al floor, misura witness 2026-11-25); i caption minori lasciano
      lo champagne muted per oro pieno a peso 600 (days/total viaggio, label seat). La copy del seat
      leader è «Leader» in tutte le lingue (non «Expedition leader»/«Capospedizione»).
      AMENDA il floor di INV:cassetto-captions-min-size per la superficie V2; V1 frozen resta a 11.
    test_refs:
      - tests/unit/idleVillage/r374CassettoV2.test.ts
      - tests/unit/idleVillage/questContentLocale.test.ts
  - id: R-421-stake-well
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «Ricomposto va bene, ma % di morte e % di successo devono essere mostrate»)
    statement: >-
      Rischio e ricompensa stanno in UN solo pozzo «posta in gioco» con cornice dipinta: teschio a sinistra, forziere
      specchiato a destra, filetto oro con gemma smeraldo in mezzo. Le due % restano sempre: % morte sopra la scala dei
      teschi, % vittoria (verde) sopra la ricompensa concreta; prima della simulazione tengono il trattino tenue
      (regola 2026-11-20). Niente etichette (OB-7 app-5), niente scala forzieri (R-378). AMENDA cassetto-v2-reward-visible
      per la disposizione (due pozzi → uno).
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
  - id: R-421-party-protagonist
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «Ricomposto va bene»; board opzione 2 = 1 + gerarchia)
    statement: >-
      Il pozzo squadra è il protagonista: tutti i posti di una quest a quattro sono visibili senza banda (PARTY_VISIBLE=4,
      la banda appare solo oltre quattro), il primo posto vuoto respira (alone oro→smeraldo, :has, reduced-motion fermo),
      e le provviste vivono NELLO STESSO pozzo sotto un filetto: nicchie = socket ornato dello Stash, nicchia vuota =
      fantasma desaturato del glifo consumabili dello Stash (niente «+»). Lo strato invisibile del seat hud64 non fa più
      scorrere la riga (overflow-x clip). AMENDA cassetto-v2-seats-autofit (3 visibili + peek) e cassetto-v2-object-glyphs.
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
  - id: R-421-journey-line
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «Ricomposto va bene»)
    statement: >-
      Il viaggio è UNA riga sottile senza pozzo né pillola: glifo inciso + giorni per tappa (nome tappa nel tooltip e nel
      nome accessibile), giunti smeraldo, «= totale» in fondo (nome accessibile = journeyTotal). AMENDA la striscia
      pillola 2026-11-21 per /game (gli asset journey-pill restano sul disco).
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
  - id: R-421-marble
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «Ricomposto va bene»); materiale = R-420
    statement: >-
      I pozzi del cassetto vestono lo stesso marmo di Roster/Stash (R-420): pietra schiarita cotta in ground-lifted.webp
      (stesso filtro di --skin-hud-marble-stone-filter, scripts/hud-real/build-marble-lifted.py), stessa scala delle
      venature, token di luce --skin-hud-marble-light; il filetto oro interno resta. AMENDA cassetto-v2-well-marmo (velo C3).
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
  - id: R-421-title-ornament
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «c'è una piccola imperfezione tra il titolo e la descrizione, va fixato»)
    statement: >-
      L'ornamento con gemma tra titolo e descrizione è cart-gem-clean.webp: nessuna isola d'oro staccata (la fetta del
      golden ne portava una in alto a destra, sotto la «M» del titolo). Originale cart-gem.webp intatto
      (scripts/hud-real/clean-cart-gem-speck.py).
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
  - id: R-421-reward-chests
    source: director-spec
    source_ref: R-421 (Director 2026-12-02 «Forzieri + oro piccolo»)
    statement: >-
      Nel pozzo «posta in gioco» la ricompensa si legge come i teschi: scala di forzieri (chest.webp) accesi dal tier
      autorato del POI (main 5/5, normal 3/5 — tier mancante = normal, come il marker sulla mappa), nota prima della
      simulazione, specchiata (si accende dal forziere grande verso l'esterno); l'oro concreto resta in piccolo accanto
      alla % di vittoria. AMENDA R-378 2026-11-24 «elimina i 5 forzieri speculari ai 5 teschi».
    test_refs:
      - tests/unit/idleVillage/r421CassettoRecomposed.test.tsx
---

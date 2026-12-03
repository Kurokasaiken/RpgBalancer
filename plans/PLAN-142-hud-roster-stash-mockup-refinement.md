---
title: "PLAN-142: HUD Roster/Stash — mockup Wanderlust, rich tooltip con Use e icona roster painted"
status: in_progress
created: 2026-12-03
baptism: 2026-12-03 — Director «procedi»
relates: R-417; estende R-416; non riapre R-413/R-414/PLAN-138
---

# PLAN-142 — HUD Roster/Stash mockup refinement

> **BATTEZZATO 2026-12-03** — Director: «procedi». T-003 resta gated sul visual-fork icona roster.

## 0. Richiesta e rulings del Director

Richiesta verbatim (2026-12-02):

*«ho questo nuovo mockup. dobbiamo prendere Statsh, roster, l'immagine con il mouse over che viene mostrata nello stash, dobbiamo far creare una icona del roster + bella e in stile cn il baule di stash, ecc. Poi prendi questa discussione con GPT e dimmi cosa abbiamo e cosa nn abbiamo e dovremmo implementare. Sempre no al X/Y in roster e stash, anche se c'è nel mockup. Mi serve un plan»*

Rulings di chiarimento (2026-12-03):

1. *«1) si»* — il divieto `X/Y` vale per i **contatori di capacità/header** tipo `3/4` roster e `10/15` stash. Non vieta i valori HP `195/195` né le quantità item `×N`.
2. *«2) ancorata si»* — il dettaglio oggetto resta una **card/tooltip ancorata** all'item, non un pannello dettaglio fisso.
3. *«3) no, fa la stessa cosa che se se clicchi sul compoennte (se c'è aperto un quest planner si aggiunge se ci sn slot liveri disponibili)»* — il controllo `Use` dentro la card **non consuma l'oggetto**: invoca la stessa authority del click sulla cella, cioè assegna l'item al primo slot libero della bisaccia del quest planner aperto, se eleggibile.

Reference visiva preservata: `.mw/specs/expedition-ui/refs/ref-hud-roster-stash-mockup-2026-12-02.jpg`, sha256 `c449eb383830…`.

## 1. Goal

Portare Roster, Stash e icona nav roster verso il mockup Wanderlust senza perdere la grammatica `/game` già approvata:

- Stash più funzionale: item leggibili, quantità chiare, dettaglio ricco on-hover/focus, azione `Use` coerente col click esistente.
- Roster più gestionale: HP/stamina decodificabili, stati operativi comprensibili, controlli header meno criptici.
- Navbar: icona roster nuova, bella e coerente col baule stash painted.
- Mappa protagonista: niente overlay o pannelli fissi nuovi che coprono la mappa.

## 2. Vincoli e non-scope

### Vincoli vincolanti

- **Mai `X/Y` di capacità** in Roster o Stash.
- **Card ancorata** all'item; niente pannello dettaglio fisso.
- `Use` = stessa authority `useStashPack` del click: planner-bound, primo slot libero, nessuna nuova semantica di consumo.
- Tutto config-first, i18n EN/IT, skin tokens/primitives, niente testo hardcoded.
- Tutte le prove runtime in headless/background; nessuna finestra foreground.
- Nessun commit/push senza approvazione esplicita del Director.

### Fuori scope

- Niente riorganizzazione dock/free-windows: questo plan **non riapre** la lane R-413 né la geometria corrente dei pannelli.
- Niente implementazione del mockup “Improvement Plan”, “Overall Assessment” o annotazioni editoriali GPT.
- Niente nuove meccaniche di consumo item, cooldown, target o uso diretto in villaggio.
- Niente categorie Resources/Materials finte finché il catalogo reale non le possiede.
- Niente redesign mappa, top chrome, Castle Siege/Eventi.

### Nota desiderata

La desiderata v38 FROZEN descriveva la colonna sinistra segmentata `Roster|Stash`; il lavoro successivo PLAN-124/R-413/R-416 ha portato a superfici separate/free windows. Questo plan **non risolve né aggrava** quella divergenza: interviene su contenuto, leggibilità, tooltip e icone delle superfici attuali, non sul loro docking.

## 3. Cosa esiste già (baseline reale)

### Stash

- `VillageStashPanel` è già una shell painted 1:1 con backing image, alcove quadrate, filtri kind, scroll track/thumb painted e celle filler.
- La griglia è 5 colonne con icone painted e badge `×N`.
- Esiste già la shared item vocabulary in `stashItemFace.tsx`: `StashItemTile`, `StashQtyBadge`, `StashItemTooltipBody`, `stashItemCovers`.
- Esiste già una tooltip Radix hover/focus con nome, descrizione, stat coperte e stock.
- Esiste già la single assign authority `useStashPack`: click sulla cella planner-bound → `assign(owner,itemId)` nel primo slot libero, focus sullo slot riempito, reject annunciati via live region.
- In read-only (nessun planner bound) la cella non è un bottone e non offre mutation affordance.

### Roster

- `RosterStashPanel` usa già la shell dipinta Stash in variante roster.
- Le righe PG hanno medaglione, livello, HP/stamina, barre, numeri e icone stato accanto al medaglione.
- Il contatore header tipo `3/4` è già assente/vietato.
- I controlli sort/filter esistono ma restano icon-heavy.

### Navbar

- Stash usa il baule painted approvato (`nav-stash-ground-128.webp`).
- Roster usa ancora il glifo inciso/group; `nav-roster-128.webp` esiste ma non è adeguato come baseline finale (nero/affollato/poco coerente).
- Il decision log precedente diceva roster nav inciso; la nuova richiesta Director cambia direzione e va registrata dopo il ruling visivo.

## 4. Gap accettati dal mockup/GPT

| Area | Gap da chiudere | Nota |
|---|---|---|
| Stash detail | Tooltip attuale è testuale/basic, non una card ricca | Portare icona grande, tipo, effetto, stock e `Use` dentro card ancorata |
| Stash quantities | Badge `×N` presente ma poco leggibile | Dimensione/contrasto/posizione costante |
| Stash icons | Asset painted presenti ma copertura/qualità non uniformi | Audit e completamento solo per item realmente visibili |
| Stash filters | Filtri presenti ma criptici | Tooltip/label migliori; niente tassonomia finta |
| Roster stamina | Seconda stat presente ma dot non decodificabile | Glifo energia/fulmine o sigla, più tooltip/accessibile label |
| Roster states | Stati presenti come icone ma non auto-esplicativi | Tooltip/legibility pass, niente semantica nuova non richiesta |
| Roster controls | Filtri/sort poco comprensibili | Tooltip Radix + aria/visible hint dove serve |
| Nav roster | Icona non coerente col baule stash | Nuovo asset painted/line-art, visual fork obbligatorio |
| Hierarchy | Interni ancora potenzialmente competitivi con contenuti | Solo polish dopo funzionalità; cornice esterna resta ricca |

## 5. Decisioni visive e visual-fork gate

- **Mockup HUD/Stash/Roster:** `visual-fork: skipped — baseline fornita direttamente dal Director — .mw/specs/expedition-ui/refs/ref-hud-roster-stash-mockup-2026-12-02.jpg (sha256 c449eb383830…)`.
- **Icona roster nav:** visual-fork **obbligatorio**. Nessuna implementazione prima della card e del ruling Director.
- **Stamina icon:** `visual-fork: skipped — il mockup Director mostra già il fulmine/energia come semantica stamina; l'esecuzione deve restare nel linguaggio inciso/painted corrente`.
- **Badge quantità e tooltip ricca:** `visual-fork: skipped — adattamento funzionale della baseline mockup Director, vincolato alla grammatica tooltip ancorata già approvata`.
- Se durante T-002 emergono più forme visive non coperte dalla baseline, STOP e card prima di implementare.

## 6. Task

### T-001 — Gap matrix canonica e confini di scope

**Prerequisito:** battesimo avvenuto (Director «procedi», 2026-12-03).

**Lavoro**
- Scrivere `.mw/specs/expedition-ui/hud-roster-stash-gap-2026-12-02.md`.
- Mappare ogni punto GPT su `presente | parziale | mancante | rifiutato/fuori scope`.
- Citare reference sha256, i tre rulings Director e la nota v38/free-windows.
- Dichiarare che la discussione GPT è PROPOSAL/RESEARCH, non canon.

**Acceptance**
- Artifact presente e leggibile.
- Nessuna modifica runtime.
- `Use` documentato come alias della stessa assign authority del click.

**Documentation impact:** REQUIRED (solo documento spec + RICHIESTE).

---

### T-002 — Visual fork icona roster nav

**Prerequisito:** T-001 chiuso.

**Lavoro**
- Creare `.mw/specs/icons/nav-roster/` con `design-intent.md`, `identity.md`, `prompt.md`.
- Produrre 3–4 candidati coerenti col baule stash:
  1. gruppo/compagnia frontale semplice;
  2. medaglione/banner compagnia;
  3. tre busti stilizzati;
  4. eventuale variante scroll/roster solo se leggibile.
- Costruire visual-fork card in layout quadrato 2×2, con prova a dimensione reale nav (~27px) e asset 128px.
- Vincoli: champagne-gold/painted family dello stash, no black-box background, no viola/marrone, no micro-dettaglio illeggibile.

**Acceptance**
- Card completa con provenance + sha256 dei candidati.
- Il Director sceglie una sola baseline.
- Nessun file runtime modificato in questo task.

**Gate:** senza ruling Director non si passa a T-003.

---

### T-003 — Implementazione icona roster navbar

**Prerequisito:** T-002 con baseline scelta.

**Lavoro**
- Integrare l'asset finale in `public/assets/ui/nav/` con provenance registrata.
- Collegare l'id roster/nav corretto nel registry icone/config esistente, rimuovendo l'override inciso solo se coerente col ruling.
- Aggiornare test nav e documentazione/decision log: la nuova icona painted supera la precedente linea “roster inciso”.
- Witness headless `/hud-lab` e `/game` a 1440×900 e 1280×800.

**Acceptance**
- Icona roster painted visibile nella navbar.
- Niente sfondo nero/box; alpha pulito.
- Stash/village/map invariati.
- `npm run test -- tests/unit/idleVillage/navNight11.test.ts` verde (o test nav successore aggiornato).
- Regression test permanente copre mapping e assenza dell'override inciso non voluto.

---

### T-004 — Roster clarity pass

**Prerequisito:** T-001 chiuso; indipendente da T-002/T-003.

**Lavoro**
- Rendere stamina immediatamente decodificabile: glifo fulmine/energia o sigla breve, con label accessibile/tooltip.
- Aggiungere tooltip/hint sugli stati non-normali (`injured`, `away`, `exhausted`, `assigned`, `dead` secondo vocabolario reale).
- Migliorare la comprensibilità dei controlli header filter/sort con tooltip Radix e label coerenti.
- Preservare drag/drop e semantica click esistenti; nessuna nuova selezione persistente non richiesta.
- Nessun contatore `X/Y` nel titolo/header.

**Acceptance**
- Una riga mostra in modo comprensibile: identità, livello, HP, stamina, stato non normale.
- Hover/focus rivela il significato dello stato.
- Test permanenti aggiornati: `r353RosterRow.test.tsx`, `rosterV2Controls.test.tsx` e/o nuovo test specifico.
- Witness headless roster 1440×900 e 1280×800.

---

### T-005 — Rich anchored item card nello Stash

**Prerequisito:** T-001 chiuso.

**Lavoro**
- Evolvere la tooltip/cell hover in una **rich anchored card**:
  - icona item grande;
  - nome;
  - categoria/kind reale;
  - descrizione/effetto;
  - stat coperte;
  - stock disponibile;
  - controllo `Use`.
- La card resta ancorata alla cella e deve essere usabile da mouse/tastiera; se il bottone richiede interazione dentro la card, implementare hover/focus pinning senza trasformarla in pannello fisso.
- `Use` chiama la stessa authority `useStashPack` del click cella.
  - planner aperto + item eleggibile → assegna al primo slot libero;
  - planner assente/item non eleggibile/bag piena → controllo disabilitato o assente secondo la superficie, con motivazione accessibile;
  - nessuna consumazione stock o nuova meccanica.
- Mantenere il click sulla cella invariato.

**Acceptance**
- Hover e focus mostrano la card ancorata.
- `Use` e click cella producono lo stesso esito osservabile nel ledger/focus sullo slot.
- In read-only nessuna mutation affordance ambigua.
- Test permanenti aggiornati: `villageStash.test.tsx`, `villageStash.itemFace.test.tsx`, ledger/assignment test esistente o nuovo.
- Witness headless card aperta su almeno due item con stati diversi (eligible/non eligible).

---

### T-006 — Quantità e filtri stash più leggibili

**Prerequisito:** T-005 avviato o completato, per evitare doppie modifiche sulla stessa cella.

**Lavoro**
- Migliorare badge `×N`: dimensione, contrasto, posizione bottom-right costante, backing minimo se serve.
- Aggiungere tooltip/label ai filtri kind esistenti.
- Non inventare Resources/Materials; usare solo kind reali del catalogo.
- Verificare che il testo resti sopra i floor tipografici della HUD.

**Acceptance**
- Quantità leggibile nei witness a dimensione reale.
- Filtri comprensibili senza memorizzare icone.
- Nessun `X/Y` di capacità introdotto.
- Test permanenti aggiornati e witness headless 1440×900/1280×800.

---

### T-007 — Audit/completamento iconografia item

**Prerequisito:** T-005 completato, così la card mostra correttamente le icone grandi.

**Lavoro**
- Audit di tutti gli item visibili nello stash: asset dedicato, asset riusato, mismatch semantico, fallback engraved/emoji.
- Generare/sostituire solo gli asset necessari, con pipeline visiva/provenance progetto.
- Mappare gli asset in config/catalogo, mai hardcoding disperso.
- Se più direzioni estetiche sono plausibili, aprire visual-fork prima della produzione.

**Acceptance**
- Tutte le celle non vuote visibili hanno icona painted riconoscibile e coerente.
- Nessuna emoji/fallback generico visibile nello stash reale.
- Witness grid completa + crop leggibile.
- Test asset mapping/provenance aggiornati se già esistenti.

---

### T-008 — Polish gerarchia, witness integrato e chiusura

**Prerequisito:** T-003…T-007 completati o esplicitamente esclusi dal Director.

**Lavoro**
- Polish finale solo dove il contenuto compete con decorazioni interne.
- Witness integrato headless/background:
  - roster solo;
  - stash solo;
  - roster+stash aperti insieme;
  - rich card stash aperta;
  - navbar con nuova icona roster;
  - 1440×900 e 1280×800.
- Verificare click-to-front/overlap free-windows senza cambiarne la logica.
- Aggiornare contratti e docs: `village-stash-panel`, `roster-stash-panel`, `wanderlust-roster-card-v2`, nav/charter, master index, decision log, RICHIESTE, handoff.
- Scrivere regression tests permanenti per ogni comportamento mutato.

**Acceptance misurabile**
- `npm run lint -- <scope>` verde o debito dichiarato foreign/baseline.
- `npm run test -- tests/unit/idleVillage/villageStash.test.tsx tests/unit/idleVillage/villageStash.itemFace.test.tsx tests/unit/idleVillage/villageStashLedger.test.ts tests/unit/idleVillage/r353RosterRow.test.tsx tests/unit/idleVillage/rosterV2Controls.test.tsx tests/unit/idleVillage/navNight11.test.ts` verde.
- `npm run build:check` verde.
- Nuovo/aggiornato witness script headless produce report JSON con `errors: []` e screenshot in `test-results/r417-hud-roster-stash/`.
- `verify:bundle` prodotto; `closure:lint`/`governance:check` verdi oppure debiti baseline/foreign esplicitamente classificati.
- Nessun contatore `X/Y` visibile/DOM in Roster/Stash.

## 6.5 Execution log (2026-12-03)

| Task | Stato | Evidenza |
|---|---|---|
| T-001 | completato | `.mw/specs/expedition-ui/hud-roster-stash-gap-2026-12-02.md` + aggiornamento `...-2026-12-03.md` |
| T-002 | completato | `.mw/specs/icons/nav-roster/VISUAL_FORK.md`; ruling Director **A — solid group** |
| T-003 | completato | nav roster usa `/assets/ui/nav/nav-group-128.webp`; `navNight11.test.ts` 6/6; decisione in `context/DECISION_LOG.md` |
| T-004 | completato | stamina `ico-bolt`/sigla, tooltip stato e header; `r353RosterRow` + `rosterV2Controls` verdi |
| T-005 | completato | rich anchored card + `Use` sulla stessa assign authority; witness `useAssigned: true` |
| T-006 | completato | badge quantità contrastato e tooltip filtri; test stash verdi |
| T-007 | completato | `.mw/specs/expedition-ui/stash-item-iconography-audit-2026-12-03.md`; nessuna emoji visibile sulle celle reali |
| T-008 | in chiusura | witness headless `test-results/r417-hud-roster-stash/` con `errors: []` a 1440×900/1280×800; build:check PASS; verify bundle prodotto in `.mw/runs/r417-hud-roster-stash/bundle.json` (OB-1/2/3/4/7 PASS, OB-5/6 in attesa signoff human-eye); closure/governance classificati nel report finale |


## 7. Contratto di chiusura

| OB | Tipo | Verifica |
|---|---|---|
| OB-1 | state | Test unitari stash/roster/nav sopra verdi |
| OB-2 | state | Regression test permanente per `Use` = stessa assign authority del click |
| OB-3 | state | Regression test permanente no `X/Y` capacity counter in Roster/Stash |
| OB-4 | state | `npm run build:check` verde |
| OB-5 | witness | Report JSON headless + screenshot `test-results/r417-hud-roster-stash/` con errori pagina zero |
| OB-6 | human-eye | Director eye su card/icona/roster a pari viewport; obbligatorio per chiusura visiva |
| OB-7 | docs | Contratti/master index/decision log/RICHIESTE aggiornati |
| OB-8 | governance | `closure:lint`/`governance:check` verdi o debiti baseline dichiarati |

## 8. Rischi e trappole

- **T-04:** nessun claim visivo chiuso senza witness reale headless che mostri la scena.
- **T-13:** worktree condiviso/sessioni parallele possono sporcare closure/governance; classificare debito foreign, non nasconderlo.
- **Radix tooltip interattiva:** il bottone `Use` dentro una tooltip richiede pinning/hover-card ben progettato; non trasformare la card in pannello fisso.
- **Duplicazione semantica:** `Use` deve chiamare la stessa authority del click, non una copia divergente.
- **Icona nav:** la dimensione reale è piccola; un bel 128px affollato può fallire a 27px.
- **Assets item:** non usare emoji né asset sbagliati solo per riempire celle.

## 9. Resume point se la sessione si interrompe

Riprendere da:

1. leggere `RICHIESTE.md` R-417;
2. leggere questo plan;
3. se non battezzato, chiedere battesimo;
4. se battezzato, partire da T-001 e poi T-002 visual-fork icona roster;
5. nessuna implementazione runtime prima del battesimo.

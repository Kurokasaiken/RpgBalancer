---
title: "PLAN-143: Events hero mockups + deterministic invasion trailer slice"
status: in_progress
created: 2026-12-02
relates: R-415; estende PLAN-033 e PLAN-138; non riapre R-414
documentation_impact: REQUIRED
---

# PLAN-143 — Events hero mockups + deterministic invasion trailer slice

> **Status:** battezzato dal Director il 2026-12-03 («continua cn il plan, battezato»); implementazione in corso.

## 0. Richiesta Director

R-415, interpretazione aggiornata:

- gli eventi restano **mockati**, senza ripercussioni di gameplay;
- all'apertura di `/game` la barra deve essere quieta/serena, tipo **Nice Day** / “cielo sereno” / “niente all'orizzonte”, con immagine conforme alle regole hero;
- servono mockup/config per **Goblin Invasion**, **Castle Siege**, **Knights Tournament**, **Mage Request** e per lo stato vuoto;
- nella richiesta originale era previsto un avvio dopo **X tempo configurabile**, ma il ruling Director successivo lo supera: la sequenza **non deve essere automatica**; il Director preme il pulsante esistente e registra in separata sede;
- il pannello aperto deve avere filtri interni e righe evento; se non c'è altro deve mostrare una sola riga quieta;
- il redesign del pulsante/trigger Director è esplicitamente rimandato dopo i mockup.

## 1. Esito deliberazione multi-AI

Run canonica: `.mw/runs/20261202-124400-r415-events-trailer-plan-groq/`.

- La run automatica è terminata `EXTRACTION_SUSPECT`: il planner `openai/gpt-oss-120b` ha prodotto un piano, ma il critic slot B è fallito e il fallback `openrouter/free` ha risposto `ERROR: None`.
- Il critic è stato completato manualmente con lo stack MW, senza subagent Devin:
  - `manual-critique-qwen.md` — critic esterno `qwen/qwen3.8-27b`, 7 critique;
  - `manual-critique-gptoss.md` — controllo addizionale `openai/gpt-oss-120b`, utile solo come segnale perché contiene assunzioni errate sul contratto del panel.
- Review finale dopo síntesi e rulings Director: `manual-review-qwen-manual-trigger-final.md` — `critique_count 0`, **GO** per battesimo Director. La critica sul timing automatico è stata superata dal ruling manuale; l'ambiguità audio è stata chiusa specificando che il witness verifica soppressione, non playback.

### Critiche accettate

1. La bozza iniziale inventa architettura (`EventQueue`, selettori CSS, percorsi inesistenti): **rifiutata**.
2. `hero-villaggio.png` non è arte hero conforme: **rifiutato come Nice Day**.
3. Il synthetic click è la strada sbagliata: eredita telemetry/audio da gesto utente e non è deterministicamente controllabile. Serve un ramo first-class `interactionMode: 'user' | 'trailer'`.
4. `WorldSurfaceEventCard` è goblin-specifico: non va forzato su Castle/Knights/Mage.
5. Il catalogo mock e il trigger non possono restare “open” dentro il piano implementativo.
6. Knights/Mage non hanno copy i18n esistente: va aggiunta, non hardcoded.
7. Il performance budget esiste già (`gamePerfBudgets.ts`): niente VM Windows/PDF/Confluence inventati.

### Critiche non accettate o corrette

- Non si accetta la proposta di hardcodare inglese nel trailer: le superfici `/game` restano production UI e usano i18n.
- Non si accetta un overlay che copre/bypassa `HudRealEventsPanel`: il panel esiste già e va riusato/verificato.
- Il marker mock non viola di per sé il divieto “strategic events are never map markers”: non è un `StrategicEventDefinition`, è un marker teatrale effimero del mock Goblin Invasion.
- Nice Day **non** è un evento finto con countdown: è lo stato vuoto/quiet del ledger.

## 2. Interpretazione proposta da ratificare

1. **Quiet = empty state.** “Nice Day/cielo sereno” è la rappresentazione visuale dell'assenza eventi, non una riga evento e non un `typeId` nuovo.
2. **Default `/game` quiet.** Castle Siege non resta più montato di default; torna attivabile solo come preview/mock esplicito.
3. **Trigger manuale esistente.** La sequenza non parte da sola: il Director preme il pulsante `invasion` del DirectorPanel e registra in separata sede. Nessuna query `eventsTrailer`, nessun timer di avvio automatico.
4. **Solo Goblin entra nel teatro.** La sequenza del primo slice usa Goblin Invasion perché il teatro esistente è legittimamente goblin-specifico. Castle Siege, Knights Tournament e Mage Request sono mock della famiglia hero/panel, non vengono spinti dentro la card goblin.
5. **Mock runtime parallelo, mai il path reale.** Il trailer usa stato React locale effimero; non scrive `invasion_v1`, non usa il `dueDay` reale, non modifica clock/store/persistenza.
6. **Niente telemetry nel ramo trailer.** Il click utente reale resta invariato; il ramo trailer auto-conferma senza `world_surface_event_ack`. L'audio resta config-first e default-off nel mock per evitare dipendenze autoplay; può essere riattivato solo per cattura esplicita.
7. **Il marker è teatrale.** Non viene registrato in `eventsConfig.ts` né in `StrategicEventDefinition`; vive solo per la cattura mock.
8. **Director trigger non redesignato.** Il pulsante/panel Director resta com'è nella forma; in questo slice viene solo ri-collegato al runtime mock perché il panel è già dichiarato strumento test/trailer, non product UI.

## 3. Goal e non-scope

### Goal

- Aperture `/game` quiet con hero art conforme e copy esistente “Nessun evento all'orizzonte.”
- Catalogo config-first dei quattro mock eventi, con titoli i18n, tipo/tone, countdown fittizio, anchor visuale e art id.
- Produzione asset hero conformi PLAN-138 per quiet/Nice Day, Goblin Invasion, Knights Tournament, Mage Request; Castle Siege è già baseline esistente.
- Sequenza trailer deterministica a trigger manuale: quiet → shroud → card Goblin → peel/morph → marker effimero → row nel ledger/panel aperto.
- Witness headless che dimostri stato quiet, sequenza, filtri/righe/empty state, assenza persistenza/telemetry e performance entro budget esistente.

### Non-scope

- Nessun motore eventi reale, scheduling reale, consequences, difesa villaggio o persistence.
- Nessuna modifica a `eventsConfig.ts`/`StrategicEventDefinition` per i mock teatrali.
- Nessun redesign del DirectorPanel/trigger in questo slice.
- Nessun generic event-announcement system per tutti i tipi: valutazione successiva, dopo il mock Goblin.
- Nessun asset placeholder finale 1×1/rectangle e niente riuso del composito `hero-villaggio.png` come hero production.
- Nessuna nuova superficie debug dock, Confluence, PDF o VM-specific budget.

## 4. Architettura proposta

### 4.1 Config e copy

Nuovo modulo Zod: `src/balancing/config/idleVillage/heroEventMocksConfig.ts`.

Non estende `trailerConfig.ts`: quel modulo è `@trailer-only`, non validato Zod e copre il teaser video completo. Qui invece il catalogo mock e la quiet bar toccano superfici production `/game`, quindi devono restare config-first, tipati e i18n-safe. Il vecchio `trailerConfig.capture.seed` resta il riferimento per il principio deterministico; non si importano nel runtime `/game` asset/scene del teaser completo.

Contenuto concettuale:

```ts
{
  quiet: {
    artId: 'nice-day',
    emptyCopyKey: 'gameFrame.events.empty',
  },
  theatre: {
    triggerEventId: 'mock-invasion',
    autoConfirmDelayMs: X,
    audioEnabled: false,
  },
  events: {
    'mock-invasion': {
      typeId: 'threat',
      titleKey: 'gameFrame.events.fixtures.invasion',
      artId: 'invasion',
      daysLeft: 5,
      at: { x, y },
      theatre: 'goblin-invasion',
    },
    'castle-siege': { typeId: 'threat', titleKey: 'gameFrame.events.fixtures.castleSiege', artId: 'castle-siege', ... },
    'knights-tournament': { typeId: 'visit', titleKey: 'gameFrame.events.fixtures.knightsTournament', artId: 'knights-tournament', ... },
    'mage-request': { typeId: 'quest', titleKey: 'gameFrame.events.fixtures.mageRequest', artId: 'mage-request', ... },
  }
}
```

Note:

- `artId` è separato dall'id runtime, così il mock `mock-invasion` può riusare l'arte canonica `invasion` senza collidere con la row/persistenza reale.
- I type iniziali restano dentro il registry esistente (`threat`, `quest`, `visit`); nuovi type evento solo se il Director li battezza.
- `X` non è hardcoded nel componente: è il delay config-first tra card armata e auto-confirm del mock. L'avvio dello shroud resta manuale dal pulsante Director.

### 4.2 Quiet hero empty state

`HudRealEventsBar` oggi ha due rami separati:

- evento selezionato con `heroBar.arts[selected.id]` → body/velo/painting;
- nessun evento → composito `bar-battle-empty.webp`, che visivamente è ancora una scena da assedio/castello in fiamme.

Il piano aggiunge un ramo empty-hero:

- se non c'è `selected` e `heroBar.arts[quiet.artId]` esiste, renderizza gli stessi tre layer hero con la copy empty live;
- il testo resta live i18n, non dipinto nell'immagine;
- il vecchio composito resta solo fallback legacy finché il nuovo asset non è registrato;
- `heroEventShowcaseEnabled` viene riletto: default nessun Castle; `?eventsPreview=castle-siege` o lista esplicita attiva preview/mock.

### 4.3 Mock runtime effimero

In `game-mappa2.tsx` il path reale resta presente ma non viene più attivato dal pulsante Director in questo slice. Il DirectorPanel è già dichiarato strumento test/trailer: la sua azione `invasion` viene ri-collegata al runtime mock. Flusso:

1. il Director preme `invasion`;
2. `mockTheatre` entra in `shroud`;
3. alla peak si apre la card;
4. la card auto-conferma dopo `autoConfirmDelayMs` tramite ramo first-class;
5. parent crea `mockInvasion` locale, non `invasion` persistente;
6. marker mock riceve `data-testid="mock-invasion-goblin-marker"`;
7. row mock riceve `data-event-id="mock-invasion"` e `artId: 'invasion'`;
8. card fold nella row; panel Events si apre come già fa il path reale;
9. marker resta visuale/statico per la cattura; niente marcia legata ai giorni reali;
10. reset Director cancella anche tutto lo stato mock.

Il freeze clock di PLAN-033 resta proprietà del path reale. Il trailer mock **non** pausa/riprende il clock e non tocca lo store: il mondo dietro continua nel suo stato corrente. Se in futuro il Director vorrà anche il freeze visivo per la cattura, sarà una deroga esplicita separata; non è parte di questo slice.

**Determinismo dichiarato:** l'avvio è manuale, quindi non serve alcuna ancora di boot. Il contratto è: stesso trigger → stesso ordine di stati → stesse transizioni → stesso output visuale. I witness non dormono mai “a occhio”: leggono/attendono stati DOM espliciti (`data-events-trailer-stage` o equivalente) e possono avanzare il controller tramite seam test-only, così la prova non dipende da frame pacing.

### 4.4 Card Goblin: ramo trailer senza synthetic click

`WorldSurfaceEventCard` non viene generalizzato in questo slice. Si aggiunge solo un contratto minimo, ad esempio:

```ts
interactionMode?: 'user' | 'trailer';
autoConfirmDelayMs?: number;
```

- `user` default: comportamento attuale invariato, telemetry + audio legati al click.
- `trailer`: quando la card è `armed`, parte il timer config e invoca la stessa transizione interna, ma bypassa telemetry e audio.
- Nessun click sintetico DOM.
- Gli asset/copy restano Goblin; non si passano Castle/Knights/Mage dentro questa card.

### 4.5 Art pipeline hero

Pipeline canonica già esistente:

- prompt sorgente in `.mw/specs/hud-eventi/sagoma/gemini/prompts/`;
- montaggio con `scripts/hud-real/mount-eventi-painting.py`;
- produzione tre layer + manifest con `scripts/hud-real/build-eventi-hero-assets.py`;
- output in `public/assets/ui/hud-real/events/hero/<event-id>-{body,velo,painting}.webp` e `<event-id>.manifest.json`;
- registrazione in `EVENTS_BAR_CONFIG.heroBar.arts`.

Ordine produzione proposto:

1. `nice-day` — prompt già esistente `00-vuoto-villaggio.txt`;
2. `invasion` — prompt già esistente `01-invasion.txt`;
3. `knights-tournament` — prompt da scrivere nella stessa forma;
4. `mage-request` — prompt da scrivere nella stessa forma;
5. `castle-siege` — già produzione, solo verifica/witness.

Ogni asset passa dal gate visuale prima del montaggio definitivo. Nessuna integrazione di un'immagine solo perché “c'è”.

## 5. Task

### T-001 — Catalogo mock + copy i18n ✓

**Files:** `src/balancing/config/idleVillage/heroEventMocksConfig.ts`, `src/ui/idleVillage/components/gameFrame/HudEventLedger.tsx`, `src/localization/i18n.types.ts`, `public/locales/*/idleVillage.json`, test unit mirati.

- Creare schema Zod e config export.
- Estendere `HudEvent` con `artId?: string` solo come metadato visuale opzionale; default resta `id`.
- Aggiungere copy `knightsTournament`, `mageRequest` e eventuale copy quiet breve se ratificata.
- Mantenere l'empty copy esistente come default (`Nothing on the horizon.` / `Nessun evento all'orizzonte.`).

**Acceptance:** schema valido; nessuna stringa user-facing hardcoded; test unit su id/artId/type/copy.

✓ T-001 completato 2026-12-03: schema/config `heroEventMocksConfig`, `HudEvent.artId`, copy en/it + pseudo/types generati; test `heroEventMocksConfig` 3/3 verdi.

### T-002 — Asset quiet `nice-day` ⏳

**Files:** prompt esistente, output asset hero, manifest, spec `EVENTS-HERO-BAR.md`.

- Generare/valutare la scena quiet da `00-vuoto-villaggio.txt`.
- Montarla con la pipeline canonica e produrre `nice-day-{body,velo,painting}.webp` + manifest.
- Witness visuale inline prima dell'integrazione.

**Acceptance:** niente barra/frame dipinti dentro la scena; sagoma rispettata; copy live leggibile; asset registrato in config.

⏳ Stato 2026-12-03: asset production registrato dal candidato `mount-web2-b-fit-s95-sq75` (`scale .95`, `dx 0`, `squash-y .75`, fronte D canonico comune painting+velo, `fronteVisibilita 0`), generato via Gemini web reference-conditioned dopo il rifiuto del primo web-1. Il candidato B toglie ogni architettura nitida dalla metà sinistra e usa montagne luminose/fumo nella parte alta, così la D resta leggibile senza violare il fronte canonico. Placement invariante confermato: `paintingShiftXPx = 60` globale anche per quiet, nessun override per-art, `quietText` x125/y24/180×24; tipografia quiet caption 14/oro centrata. Witness reale `/game`: `quiet-web2b-sq75-capture-full.png`, shift runtime `translateX(60px)`, errori browser `[]`; test `eventsHeroBar` 11/11 e `build:check` PASS. Manca ancora il battesimo estetico esplicito del candidato.

### T-003 — Quiet default sulla collapsed bar ✓

**Files:** `eventsBarConfig.ts`, `HudRealEventsBar.tsx`, `nextEvent.ts`, `eventsHeroBar.test.tsx`, `game-mappa2.tsx`.

- Introdurre rendering empty-hero a tre layer.
- Usare `selected.artId ?? selected.id` per la lookup hero, preservando Castle Siege e consentendo `mock-invasion` → arte `invasion`.
- Spegnere il default Castle Siege introdotto da R-414.
- Ripristinare/preservare preview esplicita Castle tramite query/dev seam.

**Acceptance:** `/game` senza query mostra quiet hero, non Castle; click apre il panel; witness 1440×900 conferma leggibilità e nessuna copertura del testo.

✓ T-003 completato: default quiet senza Castle (`eventsPreview` esplicito-only), lookup `selected.artId ?? selected.id`, empty-hero branch pronto; test `eventsHeroBar` 11/11 e witness quiet verdi. Finché `nice-day` non è registrato resta il fallback legacy INV-14, registrato come nota witness.

### T-004 — Asset hero per Invasion, Knights, Mage ⏳

**Files:** prompt Knights/Mage, output asset hero, manifest, config.

- Produrre `invasion` dal prompt esistente.
- Scrivere prompt Knights Tournament e Mage Request nella stessa struttura canonica.
- Produrre e montare entrambi gli asset; Castle resta baseline già esistente.
- Registrare tutti gli `artId` in `heroBar.arts`.

**Acceptance:** ogni evento mock ha arte conforme; niente duplicazione semantica `goblin-invasion` vs `invasion` senza alias esplicito; manifest presenti.

### T-005 — Trigger Director manuale e runtime effimero ✓

**Files:** `game-mappa2.tsx`, nuovo hook/componente locale mirato, config mock, test.

- Ri-collegare l'azione Director `invasion` al mock runtime, senza redesign visuale del bottone.
- Introdurre uno stato/esplicito `theatreSource: 'real' | 'mock'` o equivalente, così shroud/card sanno quale path stanno eseguendo.
- Stato mock separato da `invasion` reale.
- Disaccoppiare lo shroud visuale dal freeze clock: il freeze resta solo nel path reale.
- Marker e row namespaced (`mock-invasion`), nessuna collisione con path reale.
- Nessun `saveData(INVASION_KEY, …)` nel ramo mock.
- Reset Director cancella mock shroud/card/marker/row senza toccare persistenza reale.

**Acceptance:** click sul pulsante Director avvia il mock; reload riparte da quiet; `PersistenceService` non riceve la key invasion dal mock; real invasion path e mock path non scrivono lo stesso record; reset pulisce il mock; il marker mock resta visibile nel sistema anchor/culling della mappa sia a zoom/pan iniziale sia dopo un pan di verifica.

✓ T-005 completato: hook `useMockInvasionTheatre`, `theatreSource` real/mock, trigger Director manuale, marker/row `mock-invasion`, nessuna scrittura `invasion_v1`; test `mockInvasionTheatre` 2/2 e witness persistence/reload verdi.

### T-006 — Auto-confirm first-class della card Goblin ✓

**Files:** `WorldSurfaceEventCard.tsx`, test unit/e2e mirati.

- Aggiungere `interactionMode` e `autoConfirmDelayMs` config-driven.
- Estrarre internamente il passaggio di conferma così user e trailer condividono la stessa transizione visiva ma non gli stessi side-effect.
- In trailer: no telemetry, no audio/autoplay, nessuna mutation gameplay.

**Acceptance:** click manuale esistente invariato; in trailer la sequenza avanza senza input; spy/test dimostra zero `world_surface_event_ack` dal ramo trailer; con `audioEnabled:false` il witness verifica **soppressione** audio (nessuna creazione/resume di `AudioContext`, nessun warning autoplay), non playback.

✓ T-006 completato: `interactionMode` + `autoConfirmDelayMs`, auto-confirm first-class dopo arming, zero telemetry/WebAudio nel ramo trailer; test `worldSurfaceEventCard.armed` 2/2 e witness AudioContext=0 verdi. Seam DOM esplicita `data-stage`/`data-armed` aggiunta per evitare di leggere la warm card invisibile.

### T-007 — Panel aperto: filtri, righe, empty state ✓

**Files:** `HudRealEventsPanel.tsx`, test unit/e2e esistenti o mirati.

- Non ricostruire il panel.
- Verificare/adattare filtri circolari, sorting, scrolling/maxRows, glyph/title/countdown.
- Verificare empty state esattamente una riga quieta quando non ci sono eventi.
- Verificare righe mock quando la preview lista è attiva.

**Acceptance:** witness dimostra sia empty-one-row sia lista popolata; nessuna riga duplicata; filtri funzionano con type esistenti.

✓ T-007 completato: empty state esattamente una riga quieta, mock row una sola volta, filtro quest→empty e threat→row verificati nel witness; test `eventsPanel.mockRows` 3/3.

### T-008 — Witness deterministico completo ✓

**Files:** `tests/e2e/idleVillage/*eventsTrailer*.spec.ts` o witness script dedicato, `test-results/plan143-events-trailer/`.

Capture minima:

1. `/game` default quiet;
2. click sul pulsante Director `invasion`;
3. shroud chiuso;
4. card visibile/armata;
5. peel/flight;
6. marker mock visibile;
7. row mock nel panel aperto;
8. panel con filtri e empty state;
9. reload → ritorno quiet, nessun marker residuo.

**Acceptance:** screenshot/DOM witness vedono davvero gli stati (T-04); zero errori browser; niente finestre foreground.

✓ T-008 completato 2026-12-03: witness headless `scripts/verification/plan143EventsTrailerWitness.mjs` verde su build playwright/production (`http://127.0.0.1:5179/game?poiDemo=0`). Copre quiet default `nice-day`, empty panel, shroud, card armed, peel/flight, marker/row mock, filtri, reload quiet, persistence/telemetry/audio e zero page errors. Evidenza canonica `test-results/plan143-events-trailer/`; screenshot chiave ispezionati inline (T-04). La metrica performance resta tracciata in T-009.

### T-009 — Performance e governance ⏳

**Files:** `gamePerfProbe.ts` solo se serve un segmento nuovo, test esistenti, docs.

- Riutilizzare `GAME_PERF_BUDGETS`; niente budget inventato Windows VM.
- Misurare la sequenza trailer come gesture/segmento headless con slack documentato.
- Safeguard: lint scoped, test scoped, `build:check`, `closure:lint`, `governance:check` se richiesto dal bundle.
- Documentare gap baseline se closure/governance restano rossi per debito foreign.

**Acceptance:** performance report compatto; nessuna regressione nota del teatro reale PLAN-033.

⏳ T-009 quasi completato: probe `__gamePerf` riusa i budget canonici; il witness misura il trailer in seconda passata senza screenshot. SwiftShader è ambientalmente invalido, quindi il witness usa ANGLE/Metal headless. La misura sul dev server è risultata un artefatto non autoritativo: il CPU profile (`test-results/plan143-events-trailer-profile-1/`) mostra i frame lunghi dominati da `jsxDEV` React dev-mode, con rumore aggiuntivo dei mount boot differiti (warm card + auto-reveal quest). Dopo attesa esplicita del settling boot e rebuild production playwright: **PASS** `p95=17.6ms<=49.5`, `longFrames=0<=4`, `worst=17.7ms`, `frames=336` (`test-results/plan143-events-trailer/verdict.json`). Il witness default ora punta alla preview 5179; un target dev 5173 viene marcato non autoritativo. Safeguard finora: scoped tests 21/21, lint scoped exit 0 (warning preesistenti/ignore pattern), `build:check` PASS. `closure:lint` resta rosso solo per debito baseline/foreign documentato (piece-kit/slice-kit/cassetto, visual-fork marker, file R-417/R-418 non mappati); il resource-lifecycle gate torna PASS dopo kill della preview 5179 e l’eccezione PLAN-143 `EXC-20261203084836-d672` copre `GoblinInvasionWindow.tsx`. `governance:check` resta rosso nel gate full `contracts:check` (116s, oltre budget hook) per debito baseline/foreign e per living-contract sync da risolvere in chiusura coordinata; 10/11 check passano, inclusi persistence, skin, agents, foreground, shutdown, contracts:index-sync, trusted, i18n validate e probe-launch. Documentazione finale/T-010 ancora aperta. Coverage exceptions PLAN-143 registrate; red-first `worldSurfaceEventCard.armed` ri-registrato.

### T-010 — Docs, contract e handoff ⏳

**Files:** `EVENTS-HERO-BAR.md`, `.mw/contracts/components/game-top-chrome.md`, `context/GAME_INVASION_SEQUENCE.md`, `PLAN-033`, `PLAN-138`, `RICHIESTE.md`, `SESSION_HANDOFF.md`.

- Documentare distinzione path reale persistente vs mock trailer effimero.
- Aggiornare contratto hero/empty/panel solo dopo witness.
- Registrare ruling Director e cosa resta fuori scope.

**Acceptance:** documentazione allineata prima di chiusura; `Documentation Impact: REQUIRED` soddisfatto.

⏳ T-010 in corso 2026-12-03: `EVENTS-HERO-BAR.md`, `game-top-chrome.md`, `GAME_INVASION_SEQUENCE.md` e `SESSION_HANDOFF.md` aggiornati con stato candidato `nice-day`, witness production verde e non-authoritative dev-server performance. Dopo la correzione Director sul posizionamento, `EVENTS-HERO-BAR.md` e `game-top-chrome.md` ora fissano esplicitamente il placement canonico quiet: shift painting globale 60 anche senza countdown, divieto di override/per-art left-shift, `quietText` x125/y24/180×24, tipografia quiet ripristinata caption 14/oro, montaggio candidato `scale .95`, `dx 0`, `squash-y .75` da `mount-web2-b-fit-s95-sq75` con fronte D canonico e alfa applicata conservata nel repo. Restano battesimo estetico Director sul quiet, asset T-004 e chiusura finale del contratto/documentazione dopo quei gate.

## 6. Acceptance finale dello slice

1. `/game` default: quiet/Nice Day conforme, zero Castle forzato.
2. Il panel vuoto mostra esattamente una riga quieta.
3. Il catalogo contiene quattro mock eventi con copy i18n e art id canonici.
4. Tutte le arti hero richieste sono conformi PLAN-138; Castle Siege resta validato.
5. Il pulsante Director `invasion` avvia manualmente la sequenza Goblin; dopo la comparsa della card non servono altri input.
6. La sequenza produce shroud → card → split/morph → row + marker visuale.
7. Il panel aperto mostra filtri/righe reali del componente esistente.
8. Nessuna scrittura persistence/gameplay/telemetry dal ramo trailer; reload riparte quiet.
9. Performance entro il budget canonico o deviazione esplicitamente registrata.
10. La forma visuale del trigger Director è invariata; il suo collegamento al runtime mock è documentato, mentre il redesign visuale resta rimandato.

## 7. Rischi e mitigazioni

| Rischio | Mitigazione |
|---|---|
| Quiet art generata ma non conforme/leggibile | Gate visuale prima del montaggio; niente integrazione automatica |
| Mock e real invasion collidono | id runtime namespaced + `artId` separato; persistenza solo nel path reale |
| Auto-confirm eredita side effect | refactor interno first-class, mai synthetic click |
| Pulsante Director confuso con path reale | il panel è già test/trailer; il plan documenta che in questo slice il bottone usa il runtime mock e il path reale resta per il futuro emitter |
| Castle/Knights/Mage sembrano promesse gameplay | copy/spec dicono mock visuali; niente emitter reale |
| Nuovi type evento creano semantica prematura | usare type esistenti finché il Director non battezza nuovi type |
| Card Goblin riusata troppo a lungo | scope esplicito: generalizzazione centrale solo in slice successivo |

## 8. Rulings Director e decisioni residue

### Rulings ricevuti (2026-12-02)

1. **Trigger manuale:** «nn deve essere automatica, premo quel pulsante e registro in separata sede» — la sequenza parte dal pulsante Director esistente; niente avvio automatico né query seam dedicata.
2. **Teatro singolo:** solo Goblin Invasion entra in shroud/card/morph; Castle/Knights/Mage restano hero/panel mock.
3. **Type system aperto:** il panel deve restare estensibile perché in futuro appariranno anche quest, job, esplorazioni ecc. Per questo `typeId` resta config-driven; non si hardcoded una tassonomia chiusa ai quattro mock.

### Interpretazioni operative adottate

4. **Copy quiet:** il Director non ha scelto perché il termine non era chiaro. “Copy” significa la scritta/testo mostrato nella barra. Default operativo: tenere la scritta esistente `Nessun evento all'orizzonte.`; si può cambiare dopo il primo witness visivo senza rifare architettura.
5. **Type mapping iniziale:** Knights Tournament usa il type esistente più vicino (`visit`), Mage Request usa `quest`. Questo non vieta futuri type dedicati: il mock catalog li legge da config.
6. **Arte richiesta per chiusura:** il slice è completo solo quando quiet/Nice Day + invasion + Knights + Mage sono prodotti e registrati; Castle Siege è già baseline. Se serve una landing intermedia, può essere solo tecnica/non battezzata.

Battesimo ricevuto dal Director il 2026-12-03: «continua cn il plan, battezato».

## 9. Contratto di chiusura

La chiusura richiede bundle/verifica con almeno:

- test unit aggiornati su config/helper/bar/card/panel;
- witness headless completo in `test-results/plan143-events-trailer/`;
- screenshot inline degli asset e degli stati chiave;
- assenza dimostrata di persistence/telemetry nel ramo trailer;
- `build:check` PASS;
- `closure:lint` PASS oppure analisi esplicita del debito baseline/foreign se resta rosso;
- docs target aggiornati (`Documentation Impact: REQUIRED`).

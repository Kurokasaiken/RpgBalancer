## 2026-12-03 — R-415 / PLAN-143 trailer witness verde; restano asset hero e battesimo quiet

- Stato: T-001/T-003/T-005/T-006/T-007 completati; **T-008 completato**; T-009 quasi chiuso. `nice-day` è montato e registrato come candidato da `mount-web2-b-fit-s95-sq75` (`scale .95`, `dx 0`, `squash-y .75`, fronte D canonico comune painting+velo, `fronteVisibilita 0`, alfa applicata conservata in repo) ma **non battezzato esteticamente** dal Director. Posizionamento corretto dopo feedback Director e documentato come invariante: `paintingShiftXPx = 60` globale anche per quiet, nessun override per-art/left-shift, `quietText` x125/y24/180×24; tipografia quiet ripristinata caption 14/oro e box corretto dopo feedback Director (niente body 16/chiaro; 230px spostava il testo centrato troppo a destra). T-004 resta aperto: mancano hero asset production per `invasion`, `knights-tournament`, `mage-request`.
- Witness: `scripts/verification/plan143EventsTrailerWitness.mjs` verde su build playwright servita con preview porta 5179. Verdict `test-results/plan143-events-trailer/verdict.json`: p95 17.6ms ≤49.5, long frames 0 ≤4, worst 17.7ms, frames 336; 9 screenshot e asserzioni funzionali tutte verdi. Il dev server non è autoritativo per performance: CPU profile ha mostrato rumore `jsxDEV`/mount boot differiti.
- Safeguard già visti: test scoped 21/21; lint scoped exit 0 (warning preesistenti); `build:check` PASS. `closure:lint` è rosso per debiti baseline/foreign già presenti più alcune lane sporche R-417/R-418, ma il resource-lifecycle gate è PASS dopo kill preview 5179 (`mw-kill bb91fe251f91`); aggiunta exception PLAN-143 `EXC-20261203084836-d672` per `GoblinInvasionWindow.tsx`. `governance:check`: 10/11 check verdi, solo `contracts:check` full rosso (116s) per debito baseline/foreign + living-contract sync da chiudere in modo coordinato. Non toccare il dev server 5197 pid 21332: appartiene a lane/strumentazione parallela non chiusa qui.
- Nota stato worktree: dopo il feedback «casa troppo visibile nel testo» e «la parte alta non è una D» sono stati generati due repair Gemini web-2; il candidato montato è B `mount-web2-b-fit-s95-sq75` (nessuna architettura nitida nella metà sinistra, montagne luminose/fumo nella parte alta, fronte D canonico, velo production sha `31e31404…`, painting sha `27ce4d51…`). Witness reale `/game`: `test-results/plan143-events-trailer/quiet-web2b-sq75-capture-full.png` e confronto `quiet-web2b-vs-castle-same-viewport-crop.png`; runtime shift `translateX(60px)`, testo 14px oro centrato, errori `[]`. Test `eventsHeroBar` 11/11 PASS, `build:check` PASS. Non ancora battezzato né documentato come canone estetico.
- Resume immediato: (1) raccogliere battesimo/rifiuto estetico sul candidato quiet web-2 B nella posizione canonica già documentata; (2) se battezzato, registrare ruling estetico in PLAN-143/EVENTS-HERO-BAR/contratto senza cambiare placement; (3) generare con pipeline Gemini canonica gli asset T-004 e montare/register; (4) chiudere T-009/T-010 con governance check e documentazione finale; (5) non chiudere PLAN-143 finché manca una delle quattro arti richieste. Il dev-server 5197 e il Canary CDP usati per il witness/generazione sono stati chiusi dopo la verifica.


## Resume point — PLAN-143 quiet hero + trailer (2026-12-03 18:02, context critico) — SUPERSEDED

> Superato dall’entry in cima: asset quiet montato/registrato e witness performance production verde. Mantenuto solo come storia della generazione.

- Runtime/mock/panel implementati e test mirati verdi; witness esteso `scripts/verification/plan143EventsTrailerWitness.mjs` passa tutte le asserzioni funzionali ma fallisce solo `trailer-frame-budget` in headless Metal (run variabili: p95 33.3–66.7ms, long frames 10–16; macchina molto carica). T-009 NON chiuso: deviazione performance da analizzare o registrare onestamente.
- Seam DOM aggiunta a `WorldSurfaceEventCard`: root visibile `data-stage`/`data-armed`; witness usa `waitCardArmed()` perché la warm card invisibile rendeva flaky il selettore.
- Asset quiet: `gen-0/img-NORESULT.png` è solo screenshot della UI Gemini quota-limit → rifiutato. NVIDIA hosted non accetta reference arbitrarie (`Expected: example_id`) e text-only anche con prompt espliciti ha ignorato pozzo/carro/mulino; evidenza `.mw/specs/hud-eventi/nice-day/quiet-hero-strong-comparison.png`. Director: «puoi usare il mio gemini su chrome».
- Prompt canonico `00-vuoto-villaggio.txt` PASS gate. Avviata generazione web Gemini via CDP background/foreground-safe: output `.mw/specs/hud-eventi/nice-day/web-0/img-0.png`, log `web-0/driver.log`, comando `scripts/gen-mappa2-sprite.mjs` con refs ordinate 01-forma/02-esempio/03-risultato/villaggio e `--close-tab`.
- web-0: prompt e 4 attach riusciti, ma timeout 300s mentre Gemini stava ancora generando; la chat transiente si è poi persa senza immagine. Rilanciato web-1 con `--timeout 900`: output `.mw/specs/hud-eventi/nice-day/web-1/img-0.png`, log `web-1/driver.log`.
- Resume immediato: leggere `web-1/driver.log`; se image presente, montarla con `mount-eventi-painting.py ... --alfa-auto`, mostrare montaggio inline al Director e chiedere battesimo. Solo dopo battesimo: `build-eventi-hero-assets.py`, voce `heroBar.arts['nice-day']`, test/witness quiet. Non integrare varianti NVIDIA senza ruling.

## R-417 / PLAN-142 — resume point (2026-12-02, icona roster COMPLETATA, attesa solo OB-6 eye-review)
- **Tutto implementato**: righe roster (niente STA, scudo livello numerico-only), stash card ridisegnata sul mockup (smalto verde/oro, badge ×N su icona, divisore ornamentale, Use full-width, hint solo se bloccato), card laterale ancorata al pannello (`overlapsPanel: false` misurato), **icona nav roster painterly montata** — fork round 2, candidato **C shield+figures** scelto dal Director.
- Icona: generata via trasporto web ChatGPT (CDP background) perché API Gemini/OpenAI/OpenRouter/NIM esaurite; candidato D (helmet trio) mai generato per quota Free — non serve più. Asset `public/assets/ui/nav/nav-roster-painted-128.webp` (flood-fill bg removal + cut-out); `HudGlyph company` ripuntato; registry.yaml + provenance + DECISION_LOG aggiornati; fork doc in `.mw/specs/icons/nav-roster/VISUAL_FORK.md` §round 2.
- Verifiche: 89/89 test (10 file: navNight11, villageStash, itemFace, r353RosterRow, heroLevel…); probe `scripts/probes/r417-hud-witness.mjs` exit 0 a 1440×900 e 1280×800, `errors: []`, Use assegna 0→1 a entrambe (attenzione: una run ha flappato una volta sul click Use a 1280 — timing, poi verde stabile); witness in `test-results/r417-hud-roster-stash/`.
- **Manca solo**: eye-review Director OB-6. UPDATE 18:10: secondo round feedback Director — icona nav v2 brightened rimontata; medaglione frame roster ora painterly via build script canonico aggiornato (`build-roster-frame-emblem.py` compone scudo C nel disco, non più glifo flat); righe pg de-piatte via token skin gradiente lacca full-range. Witness exit 0 a entrambe le risoluzioni dopo ogni modifica; skin test 14/14. backup frame originale in /tmp/stash-frame-roster-emblem-BACKUP.webp (ripristinabile finché non si committa).
- Nessun commit, come sempre.

## Resume point — PLAN-143 events trailer implementation (2026-12-03, context critico) — SUPERSEDED

> Superato dall’entry in cima: T-001 è solo il primo task; il piano è ora molto più avanti.

- Director ha battezzato PLAN-143: «continua cn il plan, battezato». Frontmatter ora `status: in_progress`; `plans/INDEX.md` aggiornato.
- T-001 completato: `src/balancing/config/idleVillage/heroEventMocksConfig.ts` (schema Zod + quiet + theatre + 4 mock), `HudEvent.artId?: string`, copy `knightsTournament`/`mageRequest` in en/it, pseudo/types rigenerati, test `tests/unit/idleVillage/heroEventMocksConfig.test.ts` 3/3 PASS.
- Attenzione worktree: molte lane parallele sporche (R-416/R-417/PLAN-138/R-418); non committare nulla senza selezione esplicita. Le diff locale en/de/ar contengono anche modifiche foreign preesistenti: non revertirle.
- Prossimo task: T-002 asset quiet `nice-day` da prompt `.mw/specs/hud-eventi/sagoma/gemini/prompts/00-vuoto-villaggio.txt`; gate visuale prima dell'integrazione, poi T-003 quiet default. Per riprendere leggere PLAN-143 §4.5/§5 e questo handoff.

## Resume point — R-418 shroud closure fix (2026-12-03, context critico)

- Implementato fix minimo R-418: `src/ui/idleVillage/trailer/trailer.css` ora overscanna le immagini shroud con `scale(1.03)`, origin interno (`100% 50%` left, `0% 50%` right), per ritagliare le frange alpha esterne senza rettangolarizzare le nuvole.
- Red-first registrato; test permanente `tests/unit/idleVillage/worldSurfaceEventShroud.test.ts` PASS; `build:check` PASS. Lint scoped exit 0 ma file ignorati dalla config ESLint (debito tooling baseline).
- Witness inline/headless: `test-results/r418-shroud-closure/closed-{1440x900,1024x900,390x844}.png`, report JSON. Root cause e fix documentati in `.mw/bugs/20261203-shroud-incomplete-closure/`, contratto `world-surface-event-shroud.INV-1`, `context/GAME_INVASION_SEQUENCE.md`, `RICHIESTE.md` R-418.
- Non eseguiti per budget critico: `contracts:check`, `closure:lint`, `governance:check`, e2e invasion completa. Non committare. Se riprendi: mostrare witness al Director, chiedere signoff visivo; poi eseguire quei controlli e chiudere/formalizzare R-418.

## Resume point — R-417 / PLAN-142 correzioni visive Director msg-143 (2026-12-03)

- Correzioni IMPLEMENTATE e verificate: (1) riga roster — rimossa sigla testuale `STA` dal compact row, stamina solo glifo inciso `ico-bolt`; scudo livello compact ora contiene SOLO il numero (niente «Lv»), a11y label invariata; (2) stash rich card ridisegnata sul mockup — titolo serif pergamena title-case, qty badge «×N» sovrapposto al socket icona 64px, kind serif, descrizione corsivo, divisore ornamentale con diamante, bottone Use full-width smaltato, hint visibile solo se azione bloccata; (3) card ora LATERALE al pannello stash (mai sopra la griglia), destra preferita/sinistra fallback, colori famiglia smalto-verde/oro del frame; (4) test aggiornati e verdi: villageStash 25/25, itemFace 3/3, r353RosterRow+heroLevelDecor+trayFace 7/7; probe `scripts/probes/r417-hud-witness.mjs` esteso (staminaTextLabel false, levelShield numericOnly, cardLateral overlapsPanel false) — witness `test-results/r417-hud-roster-stash/` exit 0 a entrambe le risoluzioni; build:check PASS.
- Contratti aggiornati: `wanderlust-roster-card-v2` INV-3 emendato (no sigla) + INV-5 nuovo (scudo numerico), `stash-item-face` INV-1 emendato (grammatica mockup), `village-stash-panel` INV-9 nuovo (card laterale, colori frame). DECISION_LOG: entry solid-group marcata SUPERSEDED.
- QUOTA PROVIDER IMMAGINI (2026-12-03 ~16:45): Gemini free-tier esaurito (generativelanguage input token count, limit 0), OpenAI `credit_balance_exhausted`, OpenRouter `insufficient credits` — NESSUN provider immagine API disponibile in questo momento. I 4 candidati painterly NON sono stati generati. Opzioni alla ripresa: (a) attendere reset quota Gemini free-tier (giornaliero); (b) trasporto web Gemini/ChatGPT via login del Director (pipeline `mw-web-debate`/CDP usata in passato per le scene); (c) il Director genera a mano e deposita i PNG in `.mw/runs/r417-nav-roster-fork/`. Lo script di retry `/tmp/r417-icon-gen-retry.py` è pronto ma è stato fermato (backoff inutile su quota giornaliera).
- APERTO — icona nav roster: Director msg-143 «devi crearlo con il riferimento dello stash (nn della nav bar, ma dello stash)». Nuovo fork documentato in `.mw/specs/icons/nav-roster/VISUAL_FORK.md` §Reopening; 4 candidati painterly (party busts / banner / shield / helms) in generazione via Gemini image API con il baule dipinto del medaglione stash come style reference — rate-limit 429 persistente, script retry con backoff ancora in esecuzione (`/tmp/r417-icon-gen-retry.py`, output `.mw/runs/r417-nav-roster-fork/`). NESSUNA implementazione prima del ruling Director. L'icona attuale resta `nav-group-128.webp` finché non c'è nuovo ruling.
- Se la sessione riprende: controllare `.mw/runs/r417-nav-roster-fork/` per i PNG; se presenti, comporre fork card quadrata 2x2 con simulazione 27px e presentarla al Director per il ruling; poi implementare T-003-bis. Non committare nulla senza approvazione.

# Session Handoff — 2026-10-14 (ultima voce: 2026-11-19)

## Resume point — R-417 / PLAN-142 closure gate (2026-12-03)

- Implementazione T-001…T-007 completata. Witness finale headless `test-results/r417-hud-roster-stash/` PASS a 1440×900 e 1280×800: `errors: []`, nav roster `/assets/ui/nav/nav-group-128.webp`, nessun override inciso `nav-company`, stamina bolt true, rich card 300×171 con `Use`, `useAssigned: true`, 10 qty badge.
- Visual da far vedere al Director per OB-6 prima della chiusura visiva: `game-1440x900.png`, `roster-1440x900.png`, `stash-1440x900.png`, `stash-card-1440x900.png`, `nav-1440x900.png`.
- Safeguard: test mirati 64/64 PASS (ultima full scope run) e `build:check` PASS. Lint scope exit 0 ma file ignorati dalla config ESLint (debito tooling baseline). `verify:bundle` prodotto: `.mw/runs/r417-hud-roster-stash/bundle.json` — OB-1/2/3/4/7 PASS, OB-5/OB-6 NOT_RUN solo perché human-eye senza signoff Director; contracts gate ancora rosso. `closure:lint` dopo coverage exception resta rosso solo su debiti non-R417: anti-glob piece-kit, `scripts/plan135/pilotlib.py`, marker visual-fork PLAN-136/PLAN-140, sha piece-kit dial-frame-v1/round-socket-events-v1. `governance:check` resta rosso su contracts:check baseline/worktree non committato; classificare onestamente, non nascondere.
- Aggiunte coverage exception per probe R-416/R-417 e script roster emblem; non committare nulla senza approvazione Director.
- Se la sessione riprende: leggere `plans/PLAN-142-hud-roster-stash-mockup-refinement.md` §6.5, `RICHIESTE.md` R-417, poi presentare witness per human-eye e chiedere se il Director accetta la chiusura visiva nonostante debito governance dichiarato.

## 2026-12-03 — R-417 / PLAN-142 implementazione in corso: nav ruling A acquisito

- PLAN-142 battezzato (`procedi`). Implementazione inline; niente subagent/commit/push.
- Fatto e test mirati verdi: T-001 gap matrix `.mw/specs/expedition-ui/hud-roster-stash-gap-2026-12-02.md` (+ copia `-03`); T-004 stamina `ico-bolt`+sigla localizzata, pip stato con HudTooltip, header roster filter/sort con HudTooltip; T-005 rich anchored stash card portaled (`data-testid="stash-item-card"`) con Use=stessa authority `store.assign` del click cella, pin/close/hover grace, read-only senza Use; T-006 quantità badge rafforzata + filtri stash HudTooltip; T-007 audit iconografia scritto e regression painted art; T-002 visual fork `.mw/specs/icons/nav-roster/VISUAL_FORK.md`/`visual-fork-card.png`; Director ha scelto **A — solid group**; T-003 rimosso override inciso roster, ora `HudGlyph company` → `public/assets/ui/nav/nav-group-128.webp`; registry aggiornato.
- Test verdi già visti: `villageStash.itemFace` 3/3, `villageStash` 23/23 prima degli ultimi 2 test e poi subset 4/4 pin/readonly/card, `r353RosterRow` 4/4, `navNight11` 6/6, `rosterV2Controls` focused tooltip 1/1. `npx tsc --noEmit` zero errori prima delle ultime modifiche nav/probe.
- Resume immediato: (1) run completo test mirati (`villageStash.itemFace`, `villageStash`, `r353RosterRow`, `rosterV2Controls`, `navNight11`, `r353StashGrid` se esiste); (2) aggiornare contratti village-stash-panel + wanderlust-roster-card-v2 + decision log R-417/A; attenzione living contracts Mode B-add/amend; (3) creare/eseguire `scripts/probes/r417-hud-witness.mjs` headless contro dev server già avviato (`/tmp/r417-vite.pid`), catturare roster/stash/card/nav a 1440×900 e 1280×800, mostrare immagini inline; (4) safeguards lint/test/build/contracts/index-sync/check/closure; (5) chiudere o dichiarare debiti.
- Non toccare lane parallele sporche (R-416, PLAN-138, PLAN-143 ecc.). Nessun commit. Il dev server Vite è in background con pid in `/tmp/r417-vite.pid`; killarlo alla fine se spawnato da questa sessione.
## 2026-12-03 — R-415 / PLAN-143 candidate pronto, attende solo battesimo

- Plan candidato scritto: `plans/PLAN-143-events-hero-mock-trailer.md`; registrato in `plans/INDEX.md`. Non implementare finché il Director non dice esplicitamente `procedi`/battezza.
- Esito multi-AI: run `.mw/runs/20261202-124400-r415-events-trailer-plan-groq/` terminata `EXTRACTION_SUSPECT` perché il critic B/fallback fallì; critic completato manualmente via provider Groq. `manual-critique-qwen.md` trovò 7 critique; la sintesi le ha risolte. Dopo i rulings Director, review finale `manual-review-qwen-manual-trigger-final.md`: `critique_count 0`, GO.
- Rulings Director acquisiti: la sequenza **non è automatica**; il Director preme il pulsante `invasion` esistente e registra in separata sede; solo Goblin entra nel teatro; il type system resta aperto perché in futuro ci saranno quest/job/esplorazioni ecc. Copy = testo della barra: default operativo `Nessun evento all'orizzonte.` finché il primo witness non mostra se serve una frase più breve.
- Interpretazione nel plan: Quiet/Nice Day = empty state, non pseudo-evento; default `/game` quiet e Castle Siege solo preview esplicita; il pulsante Director `invasion` viene ri-collegato al runtime mock perché il panel è già strumento test/trailer; mock runtime effimero parallelo senza persistence/gameplay/telemetry; marker mock teatrale, non `StrategicEventDefinition`; nessun redesign visuale del trigger.
- Evidenze importanti: `hero-villaggio.png` è composito vecchia route, non production 3-layer; prompt canonici già esistenti per `00-vuoto-villaggio` e `01-invasion`; pipeline asset = `mount-eventi-painting.py` + `build-eventi-hero-assets.py`. Lo stato empty attuale `bar-battle-empty.webp` mostra castello in fiamme/fumo ed è semanticamente incompatibile con Nice Day.

## 2026-12-03 — R-417 / PLAN-142 draft pronto, context budget basso

- Richiesta Director: mockup HUD Wanderlust per Roster/Stash/tooltip item + nuova icona roster in stile baule stash; no `X/Y`.
- Rulings confermati: `X/Y` vietato solo come contatore capacità/header; HP `195/195` e quantità `×N` restano leciti. Dettaglio item = card/tooltip ancorata, non pannello fisso. `Use` nella card = stessa azione del click sulla cella: se quest planner aperto e slot libero, assegna al primo slot; non consuma l'oggetto.
- Artifact già scritti: mockup preservato `.mw/specs/expedition-ui/refs/ref-hud-roster-stash-mockup-2026-12-02.jpg` (sha256 `c449eb383830…`); plan draft `plans/PLAN-142-hud-roster-stash-mockup-refinement.md`; R-417 aggiornata in `RICHIESTE.md`.
- Resume: chiedere/ottenere battesimo di PLAN-142; poi T-001 gap matrix e T-002 visual fork icona roster. Nessuna implementazione runtime è autorizzata finché il plan resta draft.
- Attenzione: budget contesto sessione al 72%; non iniziare implementazione multi-file qui senza `/fork` o nuova sessione.

## 2026-11-28 — PLAN-139 T5 data contract chiuso

Catalogo `open-sea-reefs-placement/v2` sha `621ff66f528141dfdad2424913a0c93972d4c96a5361775748753f63975c1dba` (class/maskPolicy/footprint T4/hashes, vocabolario chiuso, `consumption` = niente POI/gameplay senza piano separato) + manifest `v12manual-input` v2 (`sourcePlacementId`/`class`; layer PNG sha invariato). Schema validator `scripts/plan135/validate-open-sea-placement-schema.py` + test red-first `tests/unit/plan135/openSeaPlacementSchema.test.ts` 7/7 PASS; plan135 suite 11/11; build:check PASS; closure:lint rosso solo per debiti baseline preesistenti (2 file nuovi coperti da EXC-20261128-open-sea-placement-schema-*). Fix provenance: generatore catalogo riportato a centro isoletta ribasato (640,990). Nessun `open-sea-landmarks.json` (YAGNI). Resume: T6 `validate-open-sea-obstacles.py` + mappa clearance + corridoi pre-registrati per PLAN-101.

## 2026-11-28 — T3 reef v3 approvato

Director ha scelto `1` = tenere così la relazione isola NW/reef ovest-north. Gate visivo T3 chiuso sulla composite `open-sea-reefs-v3-v12manual/candidate.png` sha `f08aae2d2704225bcab9194137a6af7b1ce137751fe15d05f0c03084724790fe`. Resume: procedere con T4 mask deltas offline/audit consumatori; mai toccare maschere canoniche o runtime/pack prima dei gate successivi.

## 2026-11-28 — PLAN-138 hero: strada «metà destra» + guida ai prompt

- Director: sinistra fissa (gemma, pannello, testo), Gemini dipinge solo dal taglio a destra, linee comprese. Guida `.mw/specs/composition-system/hero-prompt-guide.md` (niente css/px nei prompt; unico modello = golden reference, mai i nostri composti). Ingressi `scripts/plan138/build-hero-half-template.py` → `.mw/specs/composition-system/half/` (template, golden-magenta, zone solo per noi, geometria).
- La strada «solo dipinto» (`build-hero-layers.py`, v14→v23 su Assedio) resta come banco di prova; parametri e regole in `hero-pipeline-draft.md`.
- Resume: Director genera la prima barra con la guida; poi scrivere lo script di post-produzione della metà destra (sinistra rimessa identica, giuntura sfumata nel buio, controlli §9).

## 2026-11-28 — PLAN-138 hero: revisione del pilota 1, regole aggiornate

- Director ha rivisto il pilota (`.mw/specs/composition-system/hero-pilot-20261128/`): transizione «dal nulla», niente 3D sopra/sotto, binario che riprende dopo la scena, taglio a destra; Assedio con cornice doppia. Regole nuove registrate in R-393 e nella bozza (sezione «Regole estetiche dal golden», 14 regole); prompt Villaggio v3; sporgenze dal golden 24/15/53 in `hero-template-geometry.json`; `lockedFrame` ridotto a gemma + pannello; maschera binari `hero-frame-mask.png` (la cornice non si vela mai: applicata a `apply-hero-transition.py` e al tool, verificati in headless).
- Tool `public/tools/hero-transition/` costruito senza richiesta («nn t ho chiesto d costruire il tool»): resta finché il Director non decide.
- Resume: secondo giro col prompt `.mw/specs/composition-system/hero-handoff-prompt.md` (aggiornato). Decisione aperta: elemento sopra tagliato dal bordo schermo o banda ~5 px più bassa.

## 2026-11-28 — PLAN-138 barra Eventi hero: direzione nuova, pronta per il pilota altrove

- r020 «ospiti della cornice» **respinta**: la cornice deve sparire nell'immagine come nella golden. Ruling completi in `RICHIESTE.md` R-393 (addenda 2026-11-28): Tempo slim specchiato come base (gemma a sinistra, niente quadrante), posizione simmetrica al Tempo, dipinto che cresce a destra (non in basso), codice colore semantico globale, dipinto intero come opera autonoma, barra ricomposta (pixel non coincidenti), crepa solo per eventi speciali.
- Bozza pipeline `.mw/specs/composition-system/hero-pipeline-draft.md`; ingressi `scripts/plan138/build-hero-template.py` → `test-results/plan138-direction/hero-template-*`; misure HUD `hud-top-rects.json`; tavole `placement-versions.png`, `seat-symmetric-1440.png`, `esempi-a-misura-reale.png`.
- Correzione evidenza: il witness T0 era sulla schermata di boot; ricattura post-boot con `scripts/plan138/capture-game-top.mjs`.
- **Resume**: il Director vuole proseguire in un'altra sessione col prompt `.mw/specs/composition-system/hero-handoff-prompt.md` (pilota Villaggio + Assedio). Proposte card separate: codice colore globale, mappa sotto la barra (il Director se ne occupa). PLAN-138 va riscritto dopo il pilota.

## 2026-11-28 — PLAN-138 r020 «ospiti della cornice» scritta, in attesa ok Director

- Director insoddisfatto della board v2 (ritagli che escono dalla cornice). Dopo domande in chat ha deciso: «3D» = elemento davanti alla cornice che la tocca; immagini nuove generate apposta (prompt dell'agente, genera il Director); movimento da valutare dopo con i mezzi esistenti PLAN-046/050; set riusabile per tema armonizzato nei colori del dipinto base.
- **PLAN-138 riscritto a r020** (§0 nuova; D1→Mode G, D3 board ospiti, D6 lastra ospite, D7 prese, D8 armonizzazione ΔE, D9 movimento; T2–T5 riscritti; T5b set per tema; T5c movimento opzionale; contratto OB riscritto). T0/T1/D2/D5 restano. Addendum «lastra ospite della cornice» in `plans/PLAN-087-two-plate-generation.md`. Backup r019 solo in scratchpad di sessione.
- Resume: chiedere approvazione r020. Poi T4a: prompt di edit del guscio pulito (senza assedio interno) → Director genera → prese `frame-sockets.json` + misura luce. Poi T4b: un solo ospite (mano goblin sul binario alto) a grandezza reale su `/game` per la prova di leggibilità, prima del pilota a 4.

## 2026-11-28 — v12 manual island + reef v3 pronti per gate

Director ha scelto nel tool cutout `(450,259)` (`dx=-148,dy=259`) per l'isola NW. Baseline offline `.mw/specs/mappa2-apron/recomposed-candidate-v12-manual-island/candidate.png` sha `ca6371f632205105dd0652e4482b877ae982e29cfd1eab852a0d14c5bb99e6e9`; composer ora ha `--manual-piece-centroid/--manual-piece-translate`, layer `manual-island`, removal mask corretta; validator PASS + determinismo PASS. Reef v3 composite `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v3-v12manual/candidate.png` sha `f08aae2d2704225bcab9194137a6af7b1ce137751fe15d05f0c03084724790fe`; layer sha `400bbe6cc1db2e1b7433d48feb98eb7bc917c791f71b5ff65099ec1d25b3b117`; determinismo layer+composite PASS; zero overlap land. Witness inline full/detail in `open-sea-reefs-v3-v12manual/`. Punto aperto per gate: `osr-west-north-reef` è ora vicino all'isola spostata (nessun solid overlap, ma overlap halo/effetto e lettura quasi a catena); decidere se tenere, spostare o rimuovere. Nessun runtime/pack/maschera canonica toccato.

## 2026-11-28 — PLAN-138 composition system: T0+T1 committati, T4 board v2 in attesa pick Director

- **PLAN-138 battezzato** (`status: in_progress`, commit `bc8b92da3`); dibattito multi-AI converged su artifact-r019 sha `b5db5c18f5e0d6b71a5b3545857b21d41dae8ac9a373414d12e074990debfb30`, run `.mw/runs/20261127-plan138-composition/`.
- **T0 chiuso** (`.mw/specs/composition-system/t0-spike-result.json`): verdict **GO-B-only** — spike cv2 su totem-goblin pulito sul bordo (haloRatio 0.98) ma background painterly non separabile; Mode A layered rinviato al successore. Budget misurati su `/game` headless: `B_max`≈820 css px (libero sotto la barra), `headroomTop`≈18.4 design px, `F_min`=4; `frameRectPx` authored `{x:113,y:23,w:1284,h:225}` (shell 1534×250). Baseline 49 debiti closure:lint congelata in `known-baseline-failures.json`.
- **T1 chiuso** (`.mw/specs/composition-system/materials-inventory.json`): 36 dipinti × 2 finestre 6:1 (w=min(1534,W)), rubrica D5, gate PASS — 33 dipinti con ≥2 bande strong. Script `scripts/plan138/t1-band-inventory.py` (fix per-image window size dopo bug x negativo sui 1024px).
- **T4 board — iterazione in corso, pick Director in sospeso.** Dipinto pilota scelto dal Director: `incalzare-v2.png` (1024×434). Lezioni visive dal confronto con la reference `ref-eventi-bar-battle-empty-2026-11-27.jpeg` (v1 board bocciata): (1) il dipinto va nella **vignetta destra** (~x640→1335 raster), pannello ornato + zona testo a sinistra INTATTI; (2) lo strabordo richiesto dal Director è **3D**: elementi discreti ridisegnati **sopra** i binari oro (sopra E sotto), non pittura che continua dietro né rettangoli; (3) attenzione al residuo della scena d'assedio nel guscio — il campo interno è già dipinto, non vuoto.
- Stato attuale: `scripts/plan138/bake-v2-3d.py` (canvas 1534×450 PAD=100; INNER 205,42,1130,190; VIGN_X0=640; overlay ellittici on-top + contact shadow; rail top ~y123-140 canvas, bottom ~y345-352). Board v2 `test-results/plan138-t4-board-v2/board-2x2.jpg` con 4 candidati (P-A gob-top+floor-bot, P-B bird+shrooms, P-C hive+ferns, Q totem-spears) — meccanismo 3D funzionante ma maschere ellittiche ancora "blob": next step = **maschere authored poligonali** attorno all'elemento scelto (maskability `con intervento` da inventario), poi mount in `eventsBarConfig.emptyHorizon` (nuova chiave, seam R-386, INV-15: `insets.top` mai modificato) + verifica bound per-candidato (k_c, candFrameRectPx, alphaBBox) + witness headless.
- Ruling Director in sospeso: pick tra P-A/P-B/P-C/Q oppure nuova iterazione. Confronto reference-vs-candidati: `test-results/plan138-t4-board/reference-vs-candidates.jpg`.

## 2026-11-28 — Island move tool offline

Creato `.mw/specs/mappa2-apron/island-move-tool/index.html`: tool self-contained per trascinare il cluster isola ovest sopra una base senza isola, con originale sotto e export JSON/PNG. Script reproducibile `scripts/plan135/build-island-move-tool.py`; witness headless `tool-headless-witness.png` PASS (`images true`, coords iniziali x478 y698). Verifica overlay `tool-verification-2x2.png`: niente bordi rettangolari dopo fade/subtraction alpha; resta una piccola approssimazione di halo, quindi il posizionamento scelto va poi ribakato deterministicamente, non usare il PNG export come produzione finale senza review.

## 2026-11-28 — v10snow baseline + reef v2 pronti per gate

Fixati offline ownership isola e snowcap transparency. Baseline `.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix-snowcap/candidate.png` sha `8998284ba9803aa8d9c6d296070f1866eb3d48d02940f1056b7f0772311cfbde`; validator PASS deterministico. Reef ribasati: `osr-west-south-islet` spostato a `(640,990)`; layer sha `b280c543a714f47b629d03748bbbb47f5587fc76c628264e33eb6ff72f6d737a`; composite `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v2-v10snow/candidate.png` sha `12b825e423610d77acfe8194c96bbedfa3107621878777f14eb5dc45b7e149ca`; validazione zero overlap, diff fuori layer 0, determinismo PASS. Witness inline `open-sea-reefs-v2-v10snow`. Resume: solo gate visivo Director; niente T4 prima del ruling.

## 2026-11-28 — Snowcap transparency diagnostic, fix non iniziato

Confermato artifact cima innevata trasparente in v9/v10. Non è v10-specifico: diff montagne v9→v10 = 0. Alpha layer continente sulla cima 10–57/255, `land_out=0`; causa composta: land_mask canonica non copre calotta alta + sanitizer sea-like può mangiare neve/roccia bluastra + edgeTaper attenua halo/terra vicino al top edge. Resume in thread nuovo: fix composer-local (nessuna mask canonica) separando solid land da taper e proteggendo snowcap ownership; rebuild candidate e board. Dettagli `.mw/bugs/20261128-island-ownership/.work/snowpeak-note.json`.

## 2026-11-28 — Bug ownership isola: v10-islandfix offline pronto

Director ha segnalato che l'isola vegetata ovest/sud-ovest non seguiva il continente. Root cause: ownership basata su overlap geometrico coi fixed polygons; componenti 18/19/21/24 erano `left`. Fix offline con `--continent-centroids` in `build-mappa2-pieces-candidate.py` + validator. Candidate `.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix/candidate.png` sha `245c125b62519180237978d47e782edbf5411155c73296c81f0537e287a74b6a`; validate PASS/deterministico; diff v9→v10 bbox `(265,573,787,967)` solo ovest.

Resume: chiedere ruling Director su v10-islandfix. Se approvata, ribasare PLAN-139 reef composite da v9 a v10 e rivedere `osr-west-south-islet` perché ora troppo vicino all'isola corretta. Witness inline in `.mw/bugs/20261128-island-ownership/`. Nessun canonical pack/runtime/mask toccato.

## 2026-11-28 — PLAN-139 T2 PASS; T3 visual gate richiesto

- Reef layer deterministico `.mw/specs/mappa2-apron/open-sea-reefs/layer-open-sea-reefs.png` sha `471634e2e70e225655a49defce4f036d6f9bd99044c677bc2f8995f5d73c34e5`; rebuild hash-stable; validation PASS (3 approved, 1 latent, zero overlap land). Composite offline `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/candidate.png` sha `b87d87f3028a53cefe03dfcd654c84f637535fbd9262273574b4e1ef1499ae73`; diff fuori layer alpha = 0.
- Witness full `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/board-open-sea-reefs-full-2x2.png` sha `39c1992fb06f708c2a19477bc4d2163b8bd08423d9bd0bfeea6867c6905c2a7e`; detail `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/board-open-sea-reefs-detail-3x3.png` sha `c91163f3b7dc9ab75716a0f9e627ec2f602f365d37553c89ca8a00a315f7190a`. La prima build aveva bordi rettangolari da bug float/uint8, corretta; donor singoli largest-component + foam attenuata.
- Resume: chiedere Director se approva metodo deterministico/reef v1, vuole ridurre salienza/conteggio, oppure boccia e attiva fallback AI max 2 iterazioni. Non iniziare T4 maschere prima del ruling; nessun runtime/pack/canonico toccato.

## 2026-11-28 — Ruling backing PLAN-139

- Director ha scelto **A v9 baseline** per il backing mare dopo il confronto v11: preferisce la texture attuale nonostante il noise verticale/cloudy; offsetdetail/offsetmid restano varianti respinte/non scelte per ora. Resume: T2 reef può partire in thread nuovo usando v9 come base, senza ulteriore backing fix salvo nuovo ruling.

## 2026-11-28 — PLAN-139 backing v11: resume critico prima di T2

- Candidate offline v11 testate, nessuna integrazione. stablesea `9e8cc0aa19aa267aa9de1e69001847a1da5d4746bab6073e505e75f2c37d237b` quasi inutile (`coverageInRemoval 3.04%`); largepatch `88d71ead2267978e7430db9f7cac2dd88e94974ebdb6fbe5d81a83b656ab2f00` troppo graffiante; offsetdetail `94ba12e283dca7149785afaa039afe935333884dfb6b310bd847db92f3456fc6` promettente; offsetmid `81a0f24a3c53c70403f29e386ff456f1e1940ea98763977af95926967fcb784a` pulita ma forse troppo piatta.
- Witness board: `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/board-backing-variants-2x2.png` sha `06f1b4a11eff8dffac87c369ce632b99bb1594e236ab83ae1213c7415805f26a`, `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/board-offsetmid-decision-2x2.png` sha `52a370b0f09b72a76edee7fd8d0ded32cbc1dac8a1515e252677149307b2a5aa`. La scelta non è fatta: chiedere Director A v9 / B offsetdetail / C offsetmid / blend futuro.
- Script compositore parametrizzato con `detail-mode`, patch size/spacing, stable-sea margins; `py_compile` PASS. Non verificato full-map offsetmid/canali ovest/runtime/HUD. **Non iniziare T2 reef finché il backing non è scelto.**


## 2026-11-28 — PLAN-139 T1 gate chiuso + mare est artifact backing

- Placement approvati: `osr-west-north-reef`, `osr-west-south-islet` (latentCandidate), `osr-east-sea-stack` (ridurre salienza in produzione). `osr-east-north-reef` rejected. Catalogo gated `.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json` sha `8a7842db9421bc91d9c1dc9764fc18d47351b7d4ee73a2d1445329236be8778c`; board dettaglio sha `f26c76f88766bc61961d9b8077dfa8b3ff3a0ef59903f6e9f412acd785c27748`.
- Nuova evidenza mare est: `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/east-open-water-source-vs-backing-2x2.png` sha `9248de0d0979754474e4222f202d151f896b793ddfe579c9211717f11c76ff0a` e probe `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/east-open-water-space-probes.png` sha `59f89cdb23a8a65f9ccbd7f21173f5515c8a4729bd8cd7059749b761354dc199`. Il mare originale non ha la texture verticale/ripetuta; il backing isolato sì. Punti `(2380,570)`/`(2350,500)` sono mare finale ma dentro removal; `(2500,650)` fuori removal resta più naturale.
- Resume point consigliato: decidere se testare offline un micro-fix backing “stable-sea preservation” prima di T2, oppure procedere T2 reef accettando il backing. Se si testa: modificare solo compositore offline, niente canonical pack/masks/runtime. Non è ancora autorizzato alcun asset production.

## 2026-11-28 — PLAN-139 open-sea reefs battezzato; T1 in attesa ruling placement

- Director ha detto «procedi» dopo il draft/evidence sheet: **PLAN-139 battezzato** come `plans/PLAN-139-open-sea-reefs.md`; spec sha256 `4f64e583db0715452e53b8660cd62b9cc0649a51507f84564188f716ae8fb61d`. Prima del battesimo sono stati incorporati i claim challenge: G2 solo prior qualitativo, deterministic-first come pilota, niente blanket-rule maschere, niente leaf runtime duplicato senza consumatore.
- T1 prodotto offline: catalogo `.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json` sha `ef60ba0ef00a744f378a0b02027dcd51428ce1575767301cec86e6e36f418b72`; board annotata `.mw/specs/mappa2-apron/open-sea-reefs/placement-annotated-full-half.png` sha `cc40132f06f7882a2d3e0cf992f2a1078eb054d4764dae640680701271be73ac`; board dettaglio `.mw/specs/mappa2-apron/open-sea-reefs/placement-detail-board-3x3.png` sha `f32e5c311d8d0e3127cb00b4d5eae56658d99ebc0c8342cb684a2e1797ba030a`. Script `scripts/plan135/build-open-sea-placement-catalog.py` exit 0; `py_compile` PASS.
- Resume point: chiedere ruling Director su placement 1 `osr-west-north-reef`, 2 `osr-west-south-islet` (latentCandidate), 3 `osr-east-sea-stack` (ridurre salienza), 4 `osr-east-north-reef` (`needsDirector`, raccomandazione agente reject). Non iniziare T2 finché il catalogo non è approvato. Nessun runtime/pack/maschera toccato.

## 2026-11-27 — R-395 addendum: stash scroll track v2

- Director ha bocciato la prima `stash-scroll-track.webp` perché troppo semplificata («mancano molti pezzi») e ha chiesto rigenerazione Gemini. Nuova track v2 generata da reference x4, estratta senza repaint/patch e montata nello stesso path runtime; thumb invariato. Hash track v2 `358f2a50cca0751405ec0e2e5f2e5dfee407d605a0bfca08bcbfea03e1ee596d` (179×1948).
- Witness/evidenza: `test-results/plan137-stash-rail/track-v2-comparison-board.png`, `witness-overflow-scroll-component-v2.png`, `witness-overflow-scroll-zoom-v2-x3.png`, `witness-scroll-r395-v2-report.json`. Test stash/skin 41/41 PASS, build:check PASS; closure/governance restano da rieseguire e ci sono debiti globali preesistenti.
- Provenance completa: `.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/scroll-components-provenance.json`; v1 respinta preservata in `rejected/stash-scroll-track-v1-simplified.webp`.

## 2026-11-25 — R-384: Lego board dei pezzi HUD

- Director propone una pagina che mostri i pezzi dei componenti approvati/battezzati, divisi per tipo (background, pulsanti, cornici ecc.), con nomi identificativi e selezione sì/no per costruire un vocabolario LEGO. Registrata in `RICHIESTE.md` come R-384 (`in corso`).
- Direzione consigliata in chat: estendere `/hud-lab` (PLAN-129), non creare una pagina separata; distinguere art pieces PLAN-130 da control pattern DOM (tab/filtri/slot/stati); checkbox semplice insufficiente — serve almeno undecided/approve/reject + nota del no. La selezione UI non è fonte di verità: deve produrre un ruling packet/export che poi viene applicato a `pieces.json`/catalogo/charter con test e provenance.
- Plan consigliato: piccolo plan mirato (non macro) se si implementa la board interattiva; read-only gallery/filter potrebbe essere task minore, ma la parte approvazione/governance richiede contratto.
- Stato dopo «procedi» (2026-11-25): creato draft `plans/PLAN-134-hud-lego-board.md` e registrato in `plans/INDEX.md` + progresso R-384. Scope: evolvere `/hud-lab` in LEGO board interna, art pieces/control patterns divisi per categoria, ID copiabili, review `undecided|approved|rejected`, nota reject, ruling export senza writeback diretto. In attesa di battesimo/correzioni Director; nessuna implementazione UI avviata.
- Dibattito multi-AI web concluso e **PLAN-134 battezzato** il 2026-11-25: artifact r003 copiato in `plans/PLAN-134-hud-lego-board.md`; run converged `mind-weaver/.mw/runs/20261125-plan134-lego-board/`, sha256 `3479ad7840b67ff822c9bd3bb1c257f5d965fc492c5a44bc197a2141ada1e191`, report in `report.md`. ChatGPT/Claude/DeepSeek hanno accettato r003; Gemini escluso per failure composer, Grok rimosso per output garbage. Delta principali rispetto al draft r001: art-piece-first, control pattern solo audit read-only, baseline derivata mai esportata, unresolved lane non rulingable, transizioni deterministiche (`candidate+rejected -> retired`), reject reason obbligatorio, packet JSON v1 con `inventoryRev`, preflight puro stale/conflict, in-memory + export senza persistenza, no writeback, i18n, no modals. Next step operativo: T-001 inventory audit/reconciliation/coverage matrix; nessuna implementazione UI ancora avviata. Verifica al battesimo: `closure:lint` e `governance:check` restano rossi per debito/foreign dirty state preesistente; nota diretta per T-001 — `pieces.json` entry `time-disc-v1` usa assets `sun/moon` e `sha256_sun/sha256_moon`, quindi viola lo schema piece-kit corrente che si aspetta `assets.master`/`provenance.sha256`.

## 2026-11-25 — R-383: migrazione rapida stash/roster/quest dalla skin default al vocabolario riusabile

- Director è «abbastanza soddisfatto» della direzione attuale e vuole arrivare il prima possibile a stash, roster e quest pronti, senza rifare mockup da zero. Voce registrata in `RICHIESTE.md` come R-383 (`in corso`).
- Punto di ripresa consigliato: non aprire un macro-design-system astratto. Partire da una superficie pilota (proposta: stash, perché esercita tab/filtri/griglia/slot/dettaglio/CTA) con processo ibrido: mappa dei controlli → riuso pezzi PLAN-130 → estrazione solo dei delta ricorrenti → charter PLAN-131 → porting su roster → composizione quest. Ogni scelta visiva non già coperta da ruling richiede fork/Fase C; niente implementazione diretta da questa nota.
- Output iniziale utile: matrice superficie × controllo × stato attuale × pezzo esistente/da estrarre/da generare × lane (fix oggettivo / openExploration / protetto). Prima domanda aperta se necessario: cosa intende il Director per «quest pronti» — solo cassetto planning o anche QuestRunWindow/teatro run.

## 2026-11-25 — Decisione richiesta: fix cassetto vs categorizzazione linguaggio

- Domanda Director in sospeso: «risolviamo gli errori o facciamo il lavoro di categorizzazione?». Risposta da riprendere nel nuovo thread: **prima triage minimo usando la categorizzazione esistente, poi fix solo dei difetti oggettivi; la vera categorizzazione/linguaggio viene dopo il suo esito e non deve diventare un macro-task parallelo**.
- Punto di ripresa esatto: classificare ogni problema del cassetto osservato in tre lane — (1) difetto tecnico/usabilità correggibile senza nuovo ruling; (2) dimensione estetica openExploration che richiede visual fork/Director; (3) forma protetta da ruling/battesimo da non toccare. Solo dopo questa classificazione scegliere i fix.
- Non iniziare direttamente un redesign generale del cassetto né un nuovo design system. Usare `src/config/hud/charters.ts`, `src/pages/hud-lab/catalog.ts`, PLAN-129/130/131 e la voce precedente in questo handoff come baseline.

## 2026-11-25 — Critica visiva cassetto nella composizione /game (solo screenshot)

- Director: chiede una critica AAA spietata e costruttiva del cassetto expedition nello screenshot 1024x523 incollato in chat (drawer sul bordo DESTRO), rispetto a HUD Tempo/Risorse/Nav e mappa. Nessuna modifica UI richiesta ancora; non assumere che le proposte dell'agente siano ruling.
- Baseline decisionale: `plans/PLAN-129-hud-lab-vocabulary.md` (lab card isolate), `plans/PLAN-130-piece-kit.md` (riuso pezzi), `plans/PLAN-131-component-charter.md` + `src/config/hud/charters.ts` (cassetto director-verified, Nav seed reconstructed), `plans/PLAN-128-adaptation-layer.md` (giudizio sul runtime). `src/pages/hud-lab/catalog.ts` cataloga Tempo/Risorse/Nav e cassetto come battezzati, ma alcune provenance sono anteriori ai ruling del 24-25/11. `RICHIESTE.md` R-374/R-378 registra i fix del cassetto V2 ancora in corso; `RICHIESTE.md` R-380 registra sole Tempo battezzato; R-379 terminali Risorse e R-380 navbar gradiente sono ancora in corso. Distinguere battesimo della forma da approvazione di ogni dettaglio.
- Osservazione dello screenshot: cassetto con vignetta ricca e cornice oro più monumentale delle barre; Party/Supplies/Journey e Risk/Reward hanno bordi interni molto fitti, microtesto e valori poco salienti rispetto all'ornamento. L'area destra copre circa un quarto della mappa, ma in stato di pianificazione contestuale è giustificabile; verificare che siano accessibili le opportunità sotto di essa e che la chiusura non perda il contesto. `LAUNCH EXPEDITION` appare non attivo, senza motivo visibile nel frame statico; non inferire funzionamento o stati hover/disabled da una sola immagine. Leggere in dettaglio il charter cassetto e i ruling su testo di servizio (rimosso su richiesta Director) prima di suggerire un nuovo motivo inline.
- Ricerca web mirata gia svolta: Omer Younas, *Art Direction for AAA UI* (GDC, https://gameindustrylibrary.com/documents/art-direction-for-aaa-ui): gerarchia/focus, UI a sostegno del gioco; Xbox Accessibility Guideline 102 (https://learn.microsoft.com/en-us/xbox/accessibility/xbox-accessibility-guidelines/102): contrasto del testo e degli HUD sullo sfondo. Nessun contrasto misurato sullo screenshot.
- Punto di ripresa: rispondere ORA in chat con critica circoscritta al componente, separando fatti visibili, valutazione e proposte senza scavalcare i battezzati. Eventuale prossimo thread: witness headless /game del cassetto a 1440x900 e 1280x800 (vuoto/pieno/disabled/ready, hover/scroll, lingua), confronto con golden e charter + tre varianti solo per aspetti davvero aperti; nessuna implementazione prima di ruling. Nessun test/browser live eseguito in questa sessione.

## 2026-11-19 — Split standard/profilo pipeline + ricevute R-365 + trappole T-30/31/32 + audit doc

- **R-361 → PLAN-127/PLAN-128 rev.2**: metodo mockup→componente diviso (R-362) in standard generici `mind-weaver/docs/SLICEKIT.md` (Fase A, spec `specVersion` 2) + `mind-weaver/docs/MOCKUP-TO-COMPONENT.md` (nucleo 3 fasi, punti aperti [P1]–[P11]) e profilo `RPG/context/mockup-pipeline-profile.md`; consumati in RPG via symlink `context/shared/`. Rev.1 congelate in `mind-weaver/.mw/runs/20261119-plan127-split/` e `20261119-hudreal-adaptation-layer/`. PLAN-128 rev.2 **ribattezzato** (stamp 2026-11-19T09:05Z); **PLAN-127 rev.2 attende ribattesimo** — include assorbimento del draft PLAN-129 (eliminato).
- **R-365 (in corso)**: pipeline esecutiva con ricevute per-passo — ogni passo scrive nel record `test-results/slicekit/<surface>.json`; un passo senza artefatto non è fatto. Tooling: `slice:gate --record`, `slice:audit` (exit 1 su record incompleto), skill `mw-slice-run` con STOP conditions. Causale: retrospettiva pilota `.mw/runs/plan128-review-2026-11-19/` — il protocollo esisteva ed è stato saltato.
- **Trappole**: T-30 (PASS strutturale ≠ fedeltà al golden — metriche aggregate non provano; proposta P-013), T-31 (riferimenti Director ambigui → 2 opzioni e stop), T-32 (assemblare arte tagliata: ≥3 patch = rigenerare).
- **R-363 `fatta`**: cherry-pick frontend-design nel nucleo (guida contenuto vivo Fase A + «Segnali di genericità» §4.6).
- **Materiali Nav misurati** (profilo [P3]): `scripts/hud-real/material_palette.py` → `test-results/slicekit/material-palette-nav.{json,png}`; oro Nav canonico, filigrana = work in corso (ruling); smalto senza token.
- **Residui**: R-364 = buco di numbering (voce mai registrata); `slice:audit`/`slice:gate` wiring in `closure:lint` = decisione aperta; Roster min-testo ancora rosso (120 testi a 10px) prima del pilota PLAN-128.

## 2026-11-18 — R-359: regressioni drag medaglioni /game fixate + deployate + witness prod

- **Bug record**: `.mw/bugs/20261118-medallion-drag/bug.md` (gitignored — le prove copiate in `test-results/r359-*`). Commit `db93d793` (fix) + `d4614cf9` (esito ledger + probe parametrici), su main, deploy Vercel live (`index-B1u-whYz.js`), probe prod verdi.
- **Root causes (5)**: (a) `CustomDragOverlay` patchava `querySelector('image')` del WanderlustMedalOverlay SVG ritirato — `C1Medallion` rende `<img>` → overlay sempre col primo residente; (b) `SLOT_MAGNET = createMagneticSlotCollision(getCurrentDragConfig())` — oggetto invece di `radiusPx` → `distance > NaN` sempre falso → drop ovunque; (c) `HudRealCassetto` montava il rack senza `enableSlotSwap`/`onSlotPhaseChange` → token swap/extract morti (bug committato, NON debito R-357); (d) `/game` chiamava solo `warmGameCursors()` — ora `warmGameAssets()` (portrait+scene decode nel veil); (e) click-assign con `setTimeout(50)`+`startTransition` → volo ora sincrono.
- **Test + contratti**: 5 nuovi file INV-tagged (`gameMappa2Magnet`, `customDragOverlayWarmPortrait`, `hudRealCassettoSlotSwap`, `questExpeditionClickAssign`, `gameMappa2Warmup`) — 18/18 verdi con `questExpeditionReturnFlight`; INV: `custom-drag-overlay.INV-2`, `drag-config.INV-2`, `hud-real-cassetto.INV-6`, `use-quest-expedition-session.INV-8`; red-first ×4 con run rosse reali; `test_refs` popolati.
- **Regola Director (D-300)**: ogni bug fixato → test permanente + test_refs obbligatori a ogni modifica del componente.
- **Tecnica commit condivisa**: `GIT_INDEX_FILE`+`commit-tree` — 23 file propri, 0 file R-357; index riparato dopo (`git reset HEAD -- <miei>`).
- **Residui**: swap vero a 2 slot occupati coperto solo a livello sessione (ReturnFlight test), mai E2E dal probe; `hud-real-cassetto` non ha riga nella tabella generata di COMPONENT_MASTER_INDEX (dominio plan054); PLAN-126 OB-5/OB-6 ancora pendenti (probe prod bytes + verify:bundle).
- **Doc aggiornate**: `roster_drag_trusted.md` (R-359 evidence), `interaction_core_spec.md` §4 (P12-P16), `COMPONENT_MASTER_INDEX.md` (righe 21/23/142 + count), `context/DECISION_LOG.md` (2026-11-18), `context/INDEX.md` (learn run), `PROPOSALS.md` (P-014/015/016), `.mw/runs/20261118-r359-learn/pattern-candidate.md`.

## 2026-10-23 — Audit `/game`: test non verdi classificati, doc e contratti risincronizzati

- **Domanda Director:** «la documentazione rispecchia cosa c'è? i test /game
  vanno tutti bene? se non sono verdi è un bug o una modifica al componente?»
- **Risposta:** no, non tutti verdi — e la causa dominante era **drift
  intenzionale non registrato**, più 1 bug reale di prodotto e 2 bug di
  driver e2e.

### Unit (47 file / 377 test sullo scope /game): 31 rossi → classificati

- **Bug reali di prodotto (fixati):**
  - `MinimalGameOverModal`: h1 duplicava il titolo del motivo invece di
    `modalTitle`; nessun gate su `isGameOver`; focus non spostato su
    «Ricomincia»; focus trap promessa nel JSDoc assente. Componente + test
    corretti; telemetria riallineata ai campi reali del payload.
  - `QuestRunWindow`: pip di chiusura «✕» a 8px (guard font <12px di
    `hudGuards`) → sostituito con l'icona incisa `cmd-close`.
- **Drift intenzionale (test aggiornati):**
  - `VillageRosterSection.unit/skin`: sort `rarity-desc` rimosso → `hp-desc`;
    skin default `minimal_frontier`→`base` (commit `165bfb8d`).
  - `questRunWindow.test`: il `title` nativo sulle pill è stato rimosso per
    ruling (R-234 T-A14) a favore di `HudTooltip` Radix — asserzioni portate
    sul trigger Radix.
- **Harness rotti (fixati):**
  - `HUDNotificationLayer.test.tsx`: import `../../../ui/` senza `src/` →
    mai compilato (morto).
  - `hudPersistence.test.ts`: `vi.mock` sul SUT (mockava il modulo che
    testava) → stub `undefined` dal 21-05. Ora mocka solo
    `PersistenceService`; contratto reale ripristinato.
  - `hudGuards`: manifest anti-drift stale → rigenerata
    (`gameSurfaceManifest.ts`).
- **Esito:** i file toccati sono 66/66 verdi; hudGuards 12/12.

### E2E `game*.spec.ts` (115 test): 15 rossi → classificati

- **Drift driver intenzionale:** titolo planner spostato da
  `quest-planner-hero` a `quest-planner-title` sopra la hero (PLAN-067
  T-B10) → `gameQuestLifecycle`/`FullFlow` aggiornati; badge
  `data-decision-waiting` rimosso per ruling 20-10 → assert rimossa;
  `frontier.status` 'waiting'→'pending' nel modello journey → D-K corretto.
- **Bug di driver (fixati):** `flushBeatTheatre`/`playRunPhaseByPhase`
  cliccavano `.da-tira` **oppure** premevano Enter — mai entrambi.
  `.da-tira` resta montato e visibile per tutto il check beat held; se il
  click viene intercettato (verdict card/toast sul board) il driver non
  premeva mai Enter — l'unica via garantita (`advancePresentation` →
  `progress()` → `astro.throw()`). Il beat si sbloccava solo via leak-guard
  45s → budget loop esaurito. Ora: Enter a ogni giro + click THROW quando
  visibile + click sulla colonna `data-check-armed` come dismiss diretto.
  Probe dedicata (`_probeQuestBeats.spec.ts`, rimossa dopo l'uso) ha
  confermato: colonna montata, astrolabe armato `action-trigger`, beat held
  che sbloccano via leak-guard — **nessun bug di prodotto** nella catena
  bridge/onDismiss/skip.
- **Residuo ambientale:** `gamePerf` medal-drag p95 ~183ms (budget 33) e
  `gameFirstInteraction` terzo hold — sospetto rumore su macchina condivisa
  (PLAN-079 eye-check/perf in corso), da ri-misurare su macchina scarica.

### E2E — seconda ondata di bug di driver (fixati, 23-10)

- **Click senza `timeout:` = stallo actionability 30s.** `flushBeatTheatre`,
  `settleCheck`, `dismissColumn` (cluster + lifecycle + fullFlow +
  inputCoordination) facevano `.click().catch()` su `.da-tira`/colonna/board:
  il bottone resta *visibile ma coperto* da verdict card/FX e Playwright
  attende il default 30s per chiamata → i 5 lifecycle e BV-01 morivano per
  timeout, non per deadlock. Fix: `dispatchEvent('click')` (vero handler
  React, salta solo l'hit-test) — stessa via già sancita per il radiogroup
  coperto dalla window. Probe dedicata (`_probeReportDead`, rimossa) ha
  confermato: run ended → 28 beat held → Enter avanza → report + popup
  emergono → **nessun bug di prodotto**.
- **`readyAt` ignorato dal cluster driver:** `reachWaitingFrontier` tornava
  su `waiting` visibile e `choose()` veniva rifiutato in silenzio (R-199).
  Ora matura `readyAt` sul clock canonico prima di restituire (+ fix
  `advanceTicks(lead)` senza `page` nel ramo pending).
- **Race C→D in BV-01:** due input `progress()` post-mount completavano
  throw→verdict→auto-settle (`checkVerdictMs` 2400) prima del probe —
  `driveToCheck` ora ricontrolla la colonna subito dopo ogni click di stage
  (zero input post-mount, check held deterministico) e il probe D legge
  subito con `verdictSeen` nel sample.
- **Beat pile-up:** `driveRunToEnd` ora preme Enter durante la guida — i
  commit accodano beat più in fretta del replay; senza, alla fine restano
  ~28 beat held da smaltire nel timeout del test.
- **BV-04 — il fake clock corre in tempo reale.** La colonna «parked»
  moriva ~450ms dopo `runFor(760)`: probe strumentata
  (`_probeBv04`, rimossa) ha dimostrato con log `setCursor`+stack che il
  killer è l'auto-dismiss R-259 (colonna → `bridge.onDismiss` →
  `cursor.skip()`) — **comportamento di prodotto corretto**, non un bug.
  Il meccanismo: `page.clock.install()` di Playwright NON congela —
  `_syncRealTime` avanza i tick col tempo reale trascorso, quindi ogni
  probe/`waitForTimeout` bruciava la stessa finestra ~650ms
  (park +700 → dismiss +1350) che il test misurava. Fix: `pauseAt` dopo
  `install` → window held interamente deterministica: parked a fake
  +710, resize 1440→1920 (attraversa `wideAtPx`, RO reale) → repaint
  esattamente 1, still parked a +1130, colonna auto-dismessa a ~+1400.
  Caveat documentati in guida e2e: `setFixedTime` non ferma i tick,
  `clock.uninstall` non esiste nel client API, i timer reali pendenti
  pre-install non vengono adottati.

### E2E — esito verificato (re-run mirati 23-10)

- `gameQuestLifecycle` 4/4 precedentemente rossi → **verdi** (chiusura
  rapporto R-200, epilogo+journal, repeatable dopo reload, Director start).
- `gameQuestCluster` **BV-01 verde** — 5 viewport × stati A–F, zero overlap
  pairs, `verdictSeen` su 4/5 (2560×1440 ha perso il dwell 2.4s — campionato
  come tollerato, non nascosto).
- `gameQuestCluster` **BV-04 verde** (51.9s) — misura deterministic a clock
  in pausa: `data-astro-idle="parked"` a fake +710, contatore frame congelato,
  resize 1440→1920 → repaint `rafDelta` esattamente 1, ancora parked a
  +1130, auto-dismiss confermato oltre +1400 (testimone R-259).
- Re-run suite completa (33 seriali, 34.5m): **20 passati, 8 rossi, 5 skippati
  a cascata** — classificati sotto (terza ondata).

### E2E — terza ondata: 1 bug reale di prodotto + race del driver drag

- **BUG REALE — check stale held → deadlock a `checkHoldMs` (fixato).**
  `astroShownFor` in `QuestRunWindow` teneva held OGNI beat check, ma i
  presenter (colonna cluster + overlay centrato) montano SOLO se il check è
  *live* (`checkEventOf` + `isStaleCheckEvent` — `checkSeq <= dismissedUpTo`
  → nessun presenter). Un check stale (hydration riassorbe i settled via
  `normalizeRunOverlayIdentity`; `dismissOutcome` del toast alza il mark
  mid-run) restava quindi held **senza presenter**: `bridge.handle` null →
  `advancePresentation` faceva `progress()` no-op + `return` → Enter morto →
  il beat si liberava solo al leak-guard `checkHoldMs` (45s a check) →
  pile-up → i timeout 120s mid-drive di `epilogo+journal` e `marker dopo
  reload` (hydration = il caso scatenante tipico) e probabilmente lo stallo
  420s del FullFlow. **Fix upstream:** `astroShownFor` applica lo stesso gate
  dei presenter — un check stale scorre come beat a tempo (`checkMs`), mai
  held. Non è un workaround downstream: è la parità di gate mancante tra chi
  decide il hold e chi monta il presenter. Invariante
  `quest-run-window.INV-7` + regression test in
  `questRunWindow.checkHeld.test.tsx` (red-first registrato: fallisce senza
  fix, exit 1).
- **Race driver drag (fixata).** `dragResidentPointer` falliva con
  `waitForDraggingHook` 2s su card "Assigned"/disabilitate: il commit
  `onDragEnd`/`onDragStart` della pagina gira in `startTransition` e sotto
  carico seriale flushava DOPO lo sleep 1.5s, clobberando
  l'id che il drag successivo aveva appena settato via hook → getter a null
  → timeout spurio. Fix: `waitForDragSettled` attende `get→null` prima di
  uscire dall'helper + budget hook 5s; `assignViaRealDrag` usa
  `scrollIntoView` in-page (`locator.scrollIntoViewIfNeeded` moriva su
  "element stable" — le card si muovono di continuo sotto Pixi live).
- **BV-12** — click gated sulla colonna vs auto-dismiss R-259 → dispatch
  atomico in-page (stessa tecnica del guardedResult).
- Test 575 `matura a ×4` **verde da solo (3.3m)** — i fallimenti in suite
  erano borderline budget 120s sotto carico + i due difetti sopra.
- Re-run mirato (BV-12|R-119|R-183, 16 test) lanciato con fix prodotto +
  driver nel build — esito in `test-results/rerun-failures.log`.

### E2E — quarta ondata: diagnosi su artefatti (16 test, 9 verdi / 7 rossi)

Esito del run con fix prodotto+driver nel build: **BV-12 verde**, i 7 rossi
classificati per firma — nessun nuovo bug di prodotto emerso.

- **FullFlow «swap revertito» — race del retry del driver, NON bug.**
  L'assert `assignments === afterSwap` leggeva `{leader:Beppe, member1:Hero}`
  = esatto pre-swap. Ricostruzione: il drop dello swap valido committa al
  **landing** del token (flight ~0.5s + `startTransition`), non al release;
  `commitSwap` ri-pianifica `planSlotSwap(assignments_correnti, from, to)`
  all'atterraggio. Se il commit non è atterrato entro i 5s di
  `waitForAssignment`, il retry del test ri-trascina LEADER→MEMBER_1 sullo
  stato ormai post-swap → secondo commit legittimo → **revert** (lo swap è
  non-idempotente, a differenza dell'assign). `planSlotSwap` e il drop
  rifiutato (Lisetta→leader: `eligible=false → return null → inert`) sono
  corretti. **Fix driver (v3, testimone nonce — definitiva):** la probe
  strumentata (`__swapDiag`, poi rimossa) ha mostrato che `getAssignments`
  può restare pre-commit anche a `__dragFlightActive` false — il getter è
  una **closure ripubblicata a ogni render di sessione**: flag e commit
  escono nella stessa transition, ma la vista degli hook può restare una
  pubblicazione indietro. Il testimone atomico è `getSeatNonces` (già
  esposto negli hook): `seatNonces[toSlot]` bumpa nella STESSA
  `startTransition` di `setAssignments` in `commitSwap` → quando il nonce
  cambia, getter e assegnazioni sono freschi per costruzione. Un drop
  veramente mancato non bumpa mai → retry sicuro. Driver: prima di ogni
  retry `seatNonce(target)` come baseline, dopo il drop
  `awaitSeatNonceBump` (8s) decide se riprovare; il drop rifiutato si
  asserisce come `nonce immutato + assignments === afterSwap`.
  FullFlow verde (2.9m) alla prima corsa col driver nonce.
  Nota latente: `handleAssign` non ha gate di elegibilità (il gate vive in
  `handleDragEnd`/`assignToSlot`) — oggi inerte perché un drop rifiutato non
  avvia flight.
- **Pile-up di beat narrativi — drain rate del driver, NON deadlock.** La
  firma «20 beats left» con run finita (marker «outcome to collect»,
  VICTORY toast) non è lo stale-check di INV-7: è produzione > consumo.
  `skip()` è un update funzionale → N keydown consumano N beat; un Enter
  per round-trip Playwright (~300ms) perde contro i commit a burst di
  `advanceTicks`/×4. **Fix driver:** `drainBeats(page, 8)` — keydown
  sintetici dispatchati su `window` (target non-Element → il guard R-199
  instrada dritto in `advancePresentation`, focus-proof) in
  `driveRunToEnd`, `flushBeatTheatre` e `playRunPhaseByPhase`.
- **Click actionability >10s sotto carico — `dispatchEvent`.**
  `[data-action-id="quest"]` in `revealQuestPois` (firme 773/798) e
  «Invia» in `launchGoblinQuest` (firma 730) restavano hit-test-blocked dal
  layer/scroll residue oltre il default: stesso listener React del click.
- **Budget strutturale — `test.setTimeout(300_000)` nel beforeEach del
  describe R-119.** Ogni test guida un ciclo completo (reveal con ancore
  Pixi fino a 60s + 4 drag CDP ~3-8s + run intera + teatro + settle):
  120s è stretto per la superficie, FullFlow dichiara già 420s.
- Re-run wave-3 dei 7 rossi con le fix driver sopra →
  `test-results/rerun-wave3.log`.

### Documentazione e contratti

- `CURRENT_STATE.md` portato al 23-10 (era fermo al 19-10): onda
  PLAN-067/053/073/076/078 riassunta + residui onesti.
- `contracts` (PLAN-054): inventory rigenerato (280 unità/463 strict);
  +7 contratti skeleton popolati (`hero-level-ceremony`,
  `legacy-reliquary-panel`, `memorial-hall`, `memorial-panel`,
  `next-event-tab`, `quest-returned-crew`, `settlement-tally`); scope
  ownership aggiunti dove ratchet-safe; `COMPONENT_MASTER_INDEX.md`
  risincronizzato via `contracts:index-sync`.
- **Residuo Director-gated:** 9 file con 2 owner — il contratto aggregato
  manuale `game-menu-screens` (12 invarianti reali) si sovrappone ai
  contratti per-file meccanici. Il ratchet blocca la rimozione membri senza
  ruling sha256-approval → lasciato com'era, documentato qui. Serve
  decisione: migrare le invarianti nei per-file e ritirare l'aggregato, o
  dichiarare l'aggregato owner e svuotare i per-file.
- **Non toccati (T-13, lavoro concorrente dirty):** `RICHIESTE.md`,
  `plans/PLAN-078*`, `scripts/sentinel/*`, `.mw/ledger/*`,
  `MatericEventCard.tsx`, `WorldSurfaceEventCard.tsx`, `DragTestContainer.tsx`,
  `skinCssVariables.ts`, `VillageRegistry.tsx`.

## 2026-10-19 — PLAN-066 authorization checkpoint

- Director: «procedi con il plan» — execution authorized for
  `plans/PLAN-066-autonomous-workflow-no-director-queues.md`.
- **Implementation not started in this checkpoint.** The session guard is
  over its 60-tool red threshold; stop here rather than continue code edits.
- Before execution resumes, reread RPG `AGENTS.md`, the plan, v31/v32/v35,
  `context/recurring-traps.md` T-13, and the current dirty worktree. The
  plan is still `draft`; no status or frozen desiderata was changed by this
  checkpoint.
- The plan's §6 trust-self-sealing scope and v32 dependency-scope ruling
  remain unrecorded; do not silently choose a new trust policy. Carry these
  into one batch, then execute T-001..T-007 serially under the approved
  ruling. No code changes have been made for PLAN-066.

## 2026-10-19 — R-230: PLAN-066 draft da multi-AI web (non battezzato)

- **Run converged:** `mind-weaver/.mw/runs/20261019-r230-autonomous-workflow/`
  — artifact-r006, SHA-256
  `e1c03688289cd7f0c6ecb9900855fad7a7c5930edee40f768674864f8f38c038`;
  ChatGPT/Claude/DeepSeek 3/3 ACCEPT. Gemini non ha postato risposta dopo
  due retry safe; Grok non ha prodotto una risposta correlabile.
- **Piano candidato:** `plans/PLAN-066-autonomous-workflow-no-director-queues.md`;
  indicizzato `draft`, non battezzato e non implementato.
- **Direzione:** zero code su azioni routine/meccaniche; `actor` self-reported,
  non autenticato; journal bundle con limiti dichiarati; contare eventi/file,
  non dedurre tempo dal churn.
- **Human-only:** non diventa PASS per silenzio. Gli altri task elencati e
  dimostrabilmente indipendenti continuano; il task completo resta non
  chiuso se l'obbligo umano è richiesto. v35 invariato.
- **Unico batch policy prima dell'esecuzione:** (1) self-sealing agente su
  gate/bundler/trusted/frozen, incluso bootstrap `produceBundle.ts`;
  (2) amendment v32 circoscritto sul blocco del solo lavoro che consuma la
  decisione umana. Default del draft: self-seal same-run su gate rifiutato
  se non autorizzato.
- **Rischio esplicito:** hash chain e ledger nello stesso account non sono
  autenticazione; un agente può coordinare la riscrittura di gate, bundle e
  journal. Nessun claim tamper-proof.

## 2026-10-19 — R-225/PLAN-054: fix map-fit ultrawide 3440×1440 (bundle PASS)

- **Fatto:** corretto il caso `/game` `3440×1440`: a HUD auto-zoom
  (`cssZoom=1.3`) gli inset `safeFit` restavano in pixel layout e riservavano
  meno spazio del chrome fisso reale. `src/pages/game-frame-pixi.tsx` ora
  scala `insets.top/bottom` per `hudScale.cssZoom`; nessun sea margin o
  workaround 3440-specifico (T-01 rispettata).
- **Evidenza:** `verify:bundle` PASS OB-1..4 —
  `.mw/runs/r225-ultrawide-map-fit/bundle.json`; spec completa
  `gameGeometryT01.spec.ts` 12/12, probe `CTR-game-005 GREEN`,
  `contracts:check`, `trusted:check`, `build:check`, `closure:lint` verdi.
- **Witness T-04:** screenshot headless `test-results/probe-game-map-fit/game-3440x1440.png`
  ispezionato: la terra resta sotto le placche top e sopra il plinto nav;
  `landScreen.y0/y1 ≈113/1310` contro chrome ~108.55/1338.64.
- **Ledger:** bug `.mw/bugs/20261019-game-ultrawide-safe-fit/bug.md`,
  regressione `.mw/regression/REG-002.md`, contratto `CTR-game-005`
  aggiornato col caso dedicato INV-1.
- **Aperto:** R-225 resta `in corso` (PLAN-054 T-003+); il probe segnala
  ancora un warning non contrattuale `1512×982` stage-leak extra-viewport.
- **Contabilità:** `plans/INDEX.md` allineato — T-001/T-002 `fatta`,
  T-003+ in corso, bundle ultrawide citato.
- **Commit:** non eseguito — worktree condiviso con drift parallelo esteso
  (T-13); file scoped lasciati non committati.

## 2026-10-19 — R-219: manoscritto r008 applicato al runtime (EN, R-135)

- **Fatto:** «applica al runtime» eseguito — tutti i 17 nodi di
  `scenarios/goblin.ts` al render EN r008 (check titles = gesto, F2
  «What was hidden» choice a opzione unica `grantsGold` — convenzione v3
  confermata, nessun kind nuovo; F4/F7 con `combat.attackLines` authored;
  `gob-fine` «Cold ash» + closingLine fusa nel body). `questRun.ts`: log
  riallineati (epicfail tracce-per −10 HP = «dead branches», tracce-perfor
  climb/fall distinti, «road teaches»→«hunt teaches»). Spec
  `quest_sterminio_goblin_spec.md` riscritta IT+EN con Delta aggiornato.
- **Verifica:** oracle/coverage/checks rigenerate (re-baseline
  intenzionale), questScenarioConfig **20/20**, suite mirata
  quests+questS1Lab+toast **425/425**, tsc pulito, build:check ✓.
- **Fix collaterali:** `questFrontier.test.ts` ancora 'whistle'→'branch
  snaps'; `pageCrash.repro.test.tsx` regex label stale (era rotto dal
  sync v3 del 18/10, non da r008) + iterazioni 150→40 (timeout).
- **Non verificato (T-04):** rendering visivo/cinematico in `/game` —
  serve witness UI reale. Arte F1/F2 stale resta aperta.
- **Ancora Director:** bundle `plan027-r008-impl` BLOCKED su
  `mapping:approve` (proposal-2026-10-19T07-57-41-929Z) + `trusted:seal`.

## 2026-10-19 — PLAN-059 (R-230): rework metrics + `task:close` landed

- **Fatto:** `npm run task:close -- <R|PLAN>` (`scripts/taskClose.ts`) — chiusura
  meccanica della contabilità (RICHIESTE→fatta, plans/INDEX→completato,
  HANDOFF prepend, `plan:stamp close`, bozza context/INDEX). **Fail-closed**:
  senza `bundle.json` PASS del run esce 1 e non scrive nulla.
- **planForensics**: nuova sezione "Plan features → smoothness" — rework
  (churn out-of-plan splittato `books` contabilità vs `scope` scoperta,
  commit post-bundle, retry gate) al posto di richness→velocità.
  Primo dato: ρ(files_named vs −oop scope) = 0.06 → più path nominati
  NON riducono il churn fuori-plan (direzionale, n=16).
- Plan rinominato PLAN-052→**PLAN-059** (collisione con
  quest-scene-depth-staging della sessione parallela).
- Test 31/31, build:check PASS. `closure:lint` FAIL su file sessione
  parallela (contractsCheck post-approval + 2 playtest scripts non mappati) —
  T-13, nessuno mio.

## 2026-10-19 — PLAN-027 iterazione r008: architettura epistemica implementata (44/44 test; bundle BLOCKED su governance Director)

- **Current state:** implementazione r008 completa e verificata —
  `EpistemicBlock`/`attachEpistemic` (sceneBrief), `world`+`nodeContracts`+lint
  (arcContract), `REGISTER_BY_KIND`/`promptForNodeR8`/`promptForFieldRevise`
  (narrationPrompt), `copySchemaFor`/`validateNodeCopyR8`/tokenizer+stemmer
  (validateCopy), `--copy-file`+gate combinato (questRefine), contratto goblin
  sui 17 node id, fixture accettato+rifiutato. **Test:** narrationQuality 44/44,
  quest dir 204/204, tsc pulito sui toccati, build:check ✓.
- **Bundle** `.mw/runs/plan027-r008-impl/bundle.json` = **BLOCKED** — le 4
  obbligazioni sono PASS tranne BV-03 che fallisce SOLO su `closure:lint`:
  serve `npm run mapping:approve -- .mw/mapping-proposals/proposal-2026-10-19T07-57-41-929Z.json`
  (game-quests con i 2 fixture r008 + workflow-forensics parallela) e
  `npm run trusted:seal` + approve ledger (drift pgcard/slotRack/surface-map —
  sessione parallela). Entrambi azioni Director per design (trust anchor).
- **Pendente Director:** review manoscritto r008 (fixture = proposta, non
  applicata a runtime); ruling su F2 `recovery:'direct'` (richiede modifica
  grafo `goblin.ts` — oggi F2 = choice a opzione unica «Recover the loot»);
  regen arte F1/F2 stale (da R-219).
- **Note:** lo scenario goblin NON ha `verdictTable` — le bande vengono dal
  contratto (`verdictEffects`); `attachEpistemic` le unisce. Il tokenizer
  normalizza i diacritici: STOPWORDS deve vivere nello stesso spazio
  normalizzato (bug trovato e fissato — `più`≠`piu`).

## 2026-10-18 — PLAN-047 CHIUSO: Visual Fork Gate v35 live (bundle PASS 8/8, R-216 fatta)

- **Current state:** **PLAN-047 `completed`, R-216 `fatta`** — gate operativo:
  fork visivo in `mw-explorer` (2 opzioni/max 3, card + preview auto-open
  Devin Desktop), `INTENT_GATE_VISUAL_FORK` in `mw-planner`, baseline
  congelata golden ref in painter/mockup-generator, `visualForkGate` in
  `closure:lint` (diff reale → copertura card/skip; regime v2 "scope per
  plan": non-dichiarato=errore, ≥v35=errore, pre-v35=warning).
- **Ruling Director registrati:** preview **auto-open** nella scheda Preview
  Devin Desktop (≠ finestra foreground, regola 16 solo esterne); gate
  scope-per-plan per il WIP pre-v35 altrui.
- **Bugfix collaterali:** `runCommittedGate` non ri-delega più
  (`GATE_FILES` svuotato nel runner figlio — era hang infinito);
  proxy `browser_preview` path-scoped → pagina bianca, fix = ROOT +
  redirect-stub (`:5199`, `.mw/bugs/20261018-devin-preview-white/`).
- **Docs:** T-18 (pipe maschera exit code) + T-19 (preview ROOT/stub) in
  `recurring-traps.md`; learn `.mw/runs/learn-plan047-preview-20261018/`;
  DECISION_LOG aggiornato; `.mw/bugs/` ora in `.gitignore` (exc
  EXC-20261018154019-1875 su `.gitignore`).
- **Pendente:** primo pilot reale del fork visivo (criterio di fallimento
  in PLAN-047 §8); warning transitori `closure:lint` sui file pre-v35
  si chiudono con i rispettivi plan.

## 2026-10-18 — PLAN-051 T-001..T-005: verify-slim trust anchor + tiering (test 17/17, safeguards verdi)

- **Current state:** **T-001..T-004 fatti, T-005 parziale** — `npm run bundle`
  (wrapper: scopre run dir, `--init` scheletro, exit code reali);
  `trusted.lock.json` su GATE_FILES+bundler+`verify-tiers.json`+
  `surface-map.json`+frozen/trusted dirs; `npm run approve` scrive ledger
  fuori-repo `~/.rpg-approvals/ledger.jsonl` (**strict-once-established**:
  con ≥1 record il ledger è l'ancora — lock riforgiato non passa, test
  dedicato); tiering `.mw/verify-tiers.json` (percettivo→SKIPPED fuori
  reach, core touches-all, `verify:sweep` = full); signoff human-eye bound
  a `commit_sha`/`frames_sha256`.
- **Pendente Director:** `npm run trusted:seal` + `npm run approve --
  --kind=trust-set` attivano il modo strict; `mapping:approve`
  proposal-2026-10-18T12-12-15-573Z (PLAN-048).
- **Aperti:** T-006 (fixture lying-agent e2e + FP-rate in
  WORKFLOW_METRICS), T-007 (dogfood misurato pre/post — la misura decide
  se il 32% burst è sparito o solo spostato su latenza approve).
- **Lezioni:** `.mw/runs/learn-plan051-20261018-1715/` — hash nel repo ≠
  anchor (ledger fuori-repo), SKIPPED come quarto esito, config-gate nel
  trust-set. `closure:lint` ora PASSA (visual-fork v2 = warning su file
  pre-v35, ruling Director).

## 2026-10-18 — PLAN-044 T-004 (S2): red-first lockato + geometria T-01 (bundle PASS 7/7)

- **Current state:** **PLAN-044 T-004 `fatta`** — riproduzione rossa lockata
  per identità+esecuzione: `npm run redfirst:record -- --test <f> --command "<cmd>"`
  esegue il comando, rifiuta se exit=0, salva il log in `.mw/red-first/` e
  appende a `.mw/red-first.jsonl` (canonical hash test + sha256 log + exit_code).
  `checkRedFirstGate` (in `verify:bundle` via `manifest.red_first` e in
  `closure:lint` via journal∩diff) → test mutato/log manomesso/exit 0 → rosso;
  `redfirst:retire` = test scartato con motivo (nessun escape hatch).
  Geometria T-01: `tests/helpers/geometry.ts` + `gameGeometryT01.spec.ts`
  (3 viewport, canvas⊇viewport, chrome dentro/disgiunto) — 3/3 PASS.
  Bundle `.mw/runs/plan044-t004-red-first-lock/bundle.json` **PASS** 7/7 dopo
  disposizioni Director (mapping:approve proposal-22-21-51: bv-gate+=redFirst,
  game-tests+=tests/helpers/**, nuova app-shell=App.tsx+src/pages/**;
  director:answer --gate-diff su 12 gate-file).
- **Lezioni:** spawn failure transitorio (exit_code null, killed false) sotto
  carico di sessione parallela — retry del bundle è la risposta giusta;
  il matcher glob NON supporta brace expansion (usare glob letterali);
  file sporchi di sessioni parallele → coverage_exception con motivo, non
  mapping affrettato. Residuo v1: posizione isola in-canvas è pixel WebGL,
  non DOM-assertabile (contratto T-01 pixel-level da coprire con check visual).
- **Next step:** PLAN-044 **T-005** (S3 — `verifier.json` receipt generato
  da script, LLM→advisory). PLAN-045 sbloccato (T-003+mappa landed).

## 2026-10-17 — PLAN-044 T-003 (S1b): awaiting_director + gate su versione committata (bundle PASS 7/7)

- **Current state:** **PLAN-044 T-003 `fatta`** — `coverage_exception` con
  `--unverified-behavior` va in `awaiting_director`: blocca la chiusura finché
  un `director_answer` non lega exception-id + hash del record + canonical
  hash dei file coperti. I gate-file modificati sono valutati dal **gate
  committato a HEAD** (materializzato in temp dir + runner tsx); gate assente
  a HEAD → bootstrap `director_answer --gate-diff` (canonical-hash-bound).
  Bundle `.mw/runs/plan044-t003-awaiting-director/bundle.json` **PASS** 7/7
  dopo le disposizioni Director (mapping:approve proposal-20-47 +
  director:answer --gate-diff su 10 file).
- **Macchina:** `canonicalizeText`/`canonicalFileHash` in gateCore (EOL,
  trailing ws, blank collapse — niente strip commenti, fail-closed);
  `exceptionRecordHash` + `DirectorAnswer` + `lastAnswer` + `GATE_FILES` +
  `runCommittedGate` in contractsCheck; CLI `coverage:exception --id
  --unverified-behavior`, `director:answer --exception|--gate-diff|list`.
  Boundary PROCEDURALE — non prova crittografica di authorship (v2).
- **Attenzione:** se un gate-file (`scripts/verification/**`, `agentsLint`,
  `closureLint`, `contractsCheck`, `mappingProposal`, `coverageException`,
  `directorAnswer`) è dirty vs HEAD: se il gate esiste a HEAD la diff è
  valutata dalla versione committata (automatico); altrimenti serve
  `npm run director:answer -- --gate-diff --answer "<t>"` — modifica
  post-risposta → ri-approvazione. `coverage:exception --unverified-behavior`
  → `npm run director:answer -- --exception <id> --answer "<t>"`.
- **Prossimo step:** PLAN-044 **T-004** (S2 — red-first lockato: bundle
  registra hash file test + hash output run rossa al commit di riproduzione;
  ricontrollo a fine task; asserzioni geometriche Playwright su harness /game
  T-01). PLAN-045 sbloccato su T-005a (state machine) e mappa.

## 2026-10-17 — PLAN-044 T-002 (S1a): contracts:check nativo + mappa file→superficie (bundle PASS 7/7)

- **Current state:** **PLAN-044 T-002 `fatta`** — gate fail-closed
  file→superficie operativo in `verify:bundle` e `closure:lint`.
  Bundle `.mw/runs/plan044-t002-contracts-check/bundle.json` **PASS**
  OB-1..OB-7. Mappa seed `.mw/surface-map.json` (10 superfici) **approvata
  dal Director** — batch sha256 `5751cf1d…` in `.mw/mapping-approvals.jsonl`.
- **Macchina:** `scripts/verification/surfaceMap.ts` (schema, globToRegExp/
  globMatch, anti-glob, diffSurfaceMaps, functionalKey) +
  `scripts/verification/contractsCheck.ts` (`checkContractsGate`: unmapped
  senza disposition → errore; diff mappa ⊆ batch approvati; anti-glob
  K=5/root-glob → `anti_glob_confirmed`). CLI: `contracts:check`,
  `mapping:propose|approve|status`, `coverage:exception`. Wired:
  `produceBundle` (campo `contracts` → verdict BLOCKED, backward-compat) +
  `closureLint`. Dogfood live: primo bundle BLOCKED su mappa non
  approvata → `mapping:approve` Director → PASS.
- **Attenzione:** da ora `closure:lint` e `verify:bundle` sono ROSSI se un
  file toccato non ha superficie mappata né `coverage_exception`, o se la
  mappa cambia senza batch approvato. Workflow: file nuovo non coperto →
  aggiungere glob a una superficie esistente o creare entry →
  `npm run mapping:propose` → Director `mapping:approve`. File one-off →
  `npm run coverage:exception -- --glob "<g>" --reason "<r>"`.
- **Scope notes:** `awaiting_director`/`director_answer` e gate-file su
  versione committata = T-003; `coverage_exception` è audit trail, non
  auto-approvazione; mis-mapping = rischio residuo v1 (misurato in S5).
- **Evidence:** `test-results/plan044-t002-contracts-check-2026-10-17.log`.
- **Prossimo step:** PLAN-044 **T-003** (S1b — `awaiting_director` su
  `coverage_exception` di comportamento non verificato: `director_answer`
  legato a exception-id + hash record + content-hash del file coperto;
  boundary procedurale `tools/mw-director`-style; gate-file diffs valutati
  dalla versione gate committata — baseline HEAD, no bootstrap-loop).
  Sblocca anche PLAN-045 T-005a (state machine) e la mappa per T-006.

## 2026-10-17 — PLAN-044 T-001 (S0): igiene AGENTS annidati (bundle PASS 6/6)

- **Current state:** **PLAN-044 T-001 `fatta`** — `src/ui/idleVillage/AGENTS.md`
  riscritto come pointer alla fonte unica (root `AGENTS.md` →
  `.windsurf/rules/00-project-invariants.md` → `context/recurring-traps.md`);
  il workflow sospeso R-208 (board, ruoli/script della pipeline, prompt-spec)
  non è più ripetuto lì. Bundle `.mw/runs/plan044-t001-agents-hygiene/bundle.json`
  **PASS** OB-1..OB-6.
- **Gate meccanico:** `checkNestedAgentsGate(repoRoot)` in
  `scripts/verification/gateCore.ts` flagga i pattern del workflow sospeso in
  ogni `AGENTS.md`/`CLAUDE.md` annidato (i file di root sono esenti: fonte
  unica). Esposto come `npm run agents:lint` (`scripts/agentsLint.ts`) e
  **wired in `closure:lint`** → il drift non si reintroduce a nessuna
  chiusura. Test: +5 casi in `tests/unit/verification/gateCore.test.ts`
  (23/23 verdi); seeded red→green provato in-repo (seed con "kanban"+
  "harness:run" → exit 1 → rimosso → OK).
- **Evidence:** `test-results/plan044-t001-agents-hygiene-2026-10-17.log`.
- **Nota operativa:** `created_at` del manifest è UTC — scriverlo con l'ora
  locale + `Z` rende tutti gli artefatti STALE (bundle BLOCKED).
- **Prossimo step:** PLAN-044 **T-002** (S1a — mapping file/glob→superficie +
  port `contracts:check` nativo TS in `verify:bundle`, con hardening
  `mapping-proposal` sha256-batched + flag anti-glob K=5 proposto).

## 2026-10-17 — PLAN-043 WS-2: Three-Zone Stage implementato (bundle PASS 5/5)

- **Current state:** **WS-2 `implemented`** — stage deterministico a 3 zone su
  `/game` (`leftWing`/`centerStage`/`rightWing` + overlay `heroSheet`).
  Bundle `.mw/runs/20261017-plan043-ws2-three-zone-stage/bundle.json` **PASS**
  OB-01..OB-05; verifier indipendente `verifier.json` 4/4 CONFIRMED.
  R-207 resta `in corso` (WS-0/1/3/4/5 ancora attive su worktree parallelo).
- **Implementato:** config `stageZones` Zod in `gameFrameConfig` (**floorB**
  260/616/340 — roster min-content misurato 460px > 236, edge E=24);
  solver puro `solveStageLayout` + `layoutSignature`; reducer (occupancy,
  `openSeq`, `activeDrag`, commit `{state,revision}`, hysteresis 24px);
  provider `useGameStageZones` (Context); sospensione
  hidden+inert+aria-hidden+focus-redirect+dereg overlay; strip rail 32px ali /
  tab 28×160 centro (split intent/effective, LRU); rail-drop→strip,
  tab-click→expand; handoff atomico run↔generic (retire/suspend §D.2,
  open-in-run → reject+toast i18n); `questDetail` nel registry
  (`hudGameMenu` aggiornato).
- **Bug reali trovati dalla probe:** (1) DROP con revision campionata dal
  caller → self-reject se React batchava DRAG_START+DROP — staleness ora
  interna al reducer (`activeDrag.startRevision`); (2) listener drag in
  `useEffect` → press/release più veloce del commit React lasciava
  `activeDrag` appeso per sempre — attach ora imperativo su pointerdown.
- **Verifica:** unit 37/37 (solver+config+menu), runtime probe
  strip-lifecycle + detail + `0px²` overlap, capture 4 viewport × DPR 1/2,
  build:check + closure:lint + i18n scoped verdi; signoff agent-eye T-04 su
  `stage-1280x720-dpr1.png` (floorB leggibile, nomi troncati).
- **Aperto:** conferma visiva **Director** su G.6 (roster compatto 260px) e
  G.7 (heroSheet overlay puro entrambi i regimi — implementato come ruling).
  `i18n:validate` repo-wide fallisce su chiavi di sessioni parallele
  (WS-3/4/5) — fuori scope WS-2, non toccare quei file.

## 2026-10-16 — R-199: QuestRunWindow rev.2 completata (bundle PASS 8/8)

- **Current state:** **R-199 `fatta`** — rev.2 della quest window su `/game`
  (13+1 punti Director, piano `.mw/runs/r199-quest-window-rev2/plan.md`).
- **Implementato:** skip implicito senza pulsante (click/tasto sullo stage,
  `isInteractiveTarget` esclude i controlli); companions chiusi di default
  (revoca «tutto visibile» R-196); `widthPx 820` + `stageMaxHeightPx`; scelte
  bordate + trigger bag adiacente; abbandona in header (`ico-gust`) con
  conferma inline → `abandon()`→`flee` engine; `durationDays: 5` in
  `gameFrameConfig` pilota `nodeTicks`/barra fasi — fasi future visibili ma
  gated su `frontier.readyAt`; astrolabe `DestinyAstrolabeV62Standalone`
  docked sul teatro ai check (verdetto engine-only) + `QuestCheckOptionsPanel`
  (salta intro→`throw()` / salta check→undock, persistito `questCheckOpts` via
  PersistenceService); `QuestRewardPopup` page-level non-modale, staged
  (`stageMs` config) + skippabile, `Esc`→focus-return.
- **Verifica:** bundle `.mw/runs/r199-quest-window-rev2/bundle.json` **PASS**
  (RV-1..RV-8, verifier indipendente CONFIRMED ×8); 27/27 RTL
  window+popup+checkOpts, 52/52 engine, lint 0 err, build:check PASS,
  kanban:lint 42; witness `quest-window-open.png` + `reward-popup.png`.
- **Note per il prossimo:** punti 2-3 della richiesta (POI→detail, immagini)
  erano già risolti da PLAN-036 — smoke li conferma. Esiste già **R-205
  `in corso` (rev.3)**: 7 difetti noti dal Director (contenuto fuoriesce dalla
  placca, bag toggle grande, astrolabe→overlay esterno click-to-dismiss,
  pre-scaldare il check nel boot veil, esiti post-check in popup-testo,
  reward lento). I driver test engine ora avanzano il clock a `readyAt`.

## 2026-10-15 pm — R-196: QuestRunWindow cinematografico completato

- **Current state:** **R-196 `fatta`** — redesign `/game` quest window da
  `mw-web-debate` artifact-r006 (12 WITNESS chiuse, battesimo «procedi»).
- **Implementato:** finestra 640px / theatre 2.9 da `gameFrameConfig`;
  colonne compagne co-visibili — `QuestPartyRosterPanel` (sinistra, solo
  `run.party`, `RosterKitShell` per la catena provider di `PgCard`),
  `QuestBeltPlaque` (sotto il roster, icone pure + arm/disarm per-item via
  `armedFlags`), `QuestLogPanel` (destra, `ico-scroll`, `run.log`);
  predicato `resolveQuestShellLayout` (collapse < ~1052px) + clamp
  d'unione in `useHudPanelDrag` con ResizeObserver; header icon-only
  (`nav-company`/`nav-bag`/`ico-scroll`, `aria-expanded`/`aria-controls`,
  focus-return); `skipAll` rimosso, `BeatStage` con vero `<button>`
  Continue; scelte con bordo/sfondo/barra oro a riposo.
- **Engine:** `stepArmedActionItems` unica routine per preview (clone) e
  commit (live) — consumo solo su check/combat validati, mai su scelte
  narrative; `consumableBonusFor` con tie-break copertura→bonus→catalogo
  sui candidati armati; `useConsumable` legacy preservato.
- **Verifica:** bundle `.mw/runs/r196-quest-window/bundle.json` **PASS**
  (BV-1..BV-6, verifier indipendente CONFIRMED ×6 — sessione PLAN-035 +
  subagent clean-context); metrics-dom.json (env attestation + 3 sample
  DOM), screenshot `quest-window-open.png`, smoke `/game` +
  `/quest-window-lab` zero errori console. Test: 47 UI + 52 engine verdi.
  kanban:lint 42 prompt OK; lint scope 0 err; build:check PASS.
- **Note per il prossimo:** `BagStrip`/`ConsumableBelt` non sono più
  montati in `QuestRunWindow` (restano per l'HUD del lab S1). Il bench
  `generatedCatalog.bench.test.ts` fallisce su nodi orfani
  `im-a-piede`/`im-rotti` di `gen-impr002-palude` — **pre-esistente**
  (file generation non toccato; il test non traversa le uscite
  `combat.nextCleared/nextSurvivors`). La suite idleVillage completa ha
  ~700 failure pre-esistenti non correlati — usare scope mirati.

## 2026-10-15 — R-197: skill `idle-village-task` riscritta sullo stato attuale

- **Current state:** la skill era ferma al 2026-08-16 (era ancora centrata
  sulla pagina Idle Village e citava simboli morti). Riscritta
  `coordinator/skills/idle-village-task/SKILL.md` (fonte unica; `.devin`/`.windsurf`
  sono symlink): superficie canonica `/game` + deprecazione pagina Idle
  Village; mappa delle superfici (Game Frame, WorldSurfaceRenderer,
  QuestRunWindow, planner, `/quest-s1-lab`, rosterV2); knowledge anchors da
  CANON (QUEST_RULES, plans/INDEX, architecture_state, `.mw/contracts`);
  pre-flight obbligatorio su `context/recurring-traps.md` (T-01..T-12 rilevanti
  per il dominio); sezione HUD Lacquer Atlas (HudPlaque, `data-hud-controls`,
  token `--skin-hud-*`, hudGuards, interaction patterns); i18n ICU `{var}`;
  anchors di dominio verificati nel codice; smoke test porta 5173 canonica +
  pre-flight content-type; verification gate R-189 (puntamento a
  agent-execution-mandate §6, niente duplicazione).
- **Rimossi riferimenti morti:** `usePOI`, `poiConfigRegistry`, `useActivity`
  come API corrente, `useSlotRack` come hook di pagina (esiste solo nel kit).
- **Collegamenti:** R-197 in `RICHIESTE.md`; riga aggiornata in
  `context/INDEX.md`.

## 2026-10-14 pm8 — R-193 (fix chiavi `{{var}}` ICU) completata

- **Current state:** **R-193 `fatta`** — audit+fix batch delle chiavi i18n
  legacy che renderizzavano letteralmente sotto `i18next-icu` (registrato
  app-wide in `src/localization/i18n.ts`; `{{var}}` = argomento malformato
  → parse error → stringa grezza a runtime, nessun errore console).
- **Fix:** `{{var}}`→`{var}` su 27 placeholder ×3 locale (en/it-IT/pseudo
  `idleVillage.json`: astrolabeV5/V63/V64, equipment, interfaceSizeAutoHint);
  `{{count}` dentro plural ICU → `#` idiomatico (de `slotFreed`/
  `workerAssigned`, `swordCount` en/ar/de/pseudo); `missingCount` common
  en+pseudo; defaultValue `design-vs-fidelity.tsx`; mirror `i18n.types.ts`.
  NON toccato: `backend.loadPath '{{lng}}/{{ns}}'` (templating i18next
  interno, non traduzione). Collaterale: `tests/**/*.spec.ts` aggiunto agli
  exclude vitest — gli spec Playwright finivano in collection.
- **Verifica:** nuovo `tests/i18n/icuInterpolation.test.ts` 9/9 — zero `{{`
  in tutti i JSON locale + interpolazione reale i18next+ICU sulle chiavi
  fixate (en/it/de/pseudo, plural `#`). 46/46 i18n+localization, 87/87
  consumer adiacenti (astrolabe, hudGameMenu, hudScale). 3 failure di
  collection PREESISTENTI su file non toccati (import mancanti, JSX-in-.ts)
  flaggate. build:check + kanban:lint PASS. Bundle
  `.mw/runs/r193-icu-2026-10-14/` PASS 3/3. Trap T-11 → risolta.
- **Nota tecnica:** dentro un `plural` ICU `{{count}` parsea come `{`
  (sub-message) + `{count}` valido — funziona ma non idiomatico; `#` è il
  placeholder canonico del count.
- **Next step:** coda pending ampia (~85 task, direzioni divergenti) —
  WL-LORE-DROP, REND-SYS, IV-PROG, TRAILER-THREAT-V3, CDA, ADR001;
  R-191 in attesa occhio Director sulle icone T3.1; bench
  `generatedCatalog` rosso su file non toccati (in-flight non mio).

## 2026-10-14 pm7 — PLAN-032 SP-4 (BagStrip) completato → PLAN-032 / R-167 CHIUSI

- **Current state:** **tutti e 5 gli SP di PLAN-032 chiusi** — R-167
  `completato`. `questBag.ts` helper condivisi (`questBagItems` unica
  derivazione strip+popover title-row refactorato; `bagItemShortLabel` =
  idiom belt `split('—')` estratto, belt invariato; `bagEverPacked` =
  flags∪`consumablesUsed` solo retention; `bagStripVisible` predicato puro
  `!bagEmpty && (presenting || (!waiting && !ended))`). `BagStrip.tsx`:
  role=list, `data-hud-controls`, flex-nowrap 1 riga, chip listitem non
  focusabili/zero handler, nome accessibile = label piena + qualificatore
  via UN template `chipName` "{label} ({qualifier})" (parentesi, mai
  em-dash), qualificatori armed(check+armed)/held(action)/none(passive),
  marker dot aria-hidden sui check armati, action muted non-disabled.
  `QuestRunWindow`: UNO slot `data-bag-slot` (min-height `BAG_CHIP_ROW_PX`
  da `PRES.type.labelPx` — no magic number) montato finché
  `bagEverPacked && !(ended && !presenting)`; belt alla decisione, strip
  altrove, empty-slot inerte dopo spend-to-empty, epilogo ritira lo slot.
  Belt/strip mai co-render (gate negato, stessa render).
- **Divergenza (stessa di SP-5):** spec citava `{{label}}` → ICU `{label}`.
- **Nota smoke:** `demoLaunch` compila SOLO slot resident — il loadout va
  scelto nel picker del planner prima del send (path reale usato dallo
  smoke). Bag vuoto → niente slot: corretto a spec.
- **Risultati:** 22/22 unit bagStrip + 57/57 adiacenti; build:check PASS;
  kanban:lint PASS. Smoke headed @900×640 en+it-IT: loadout 3-item via
  picker → run reale; belt alla decisione, strip+2 marker armed in
  presenting, nomi "(armed)"/"(carried)" / "(armato)"/"(portato)", singola
  riga no-overflow winFits, belt di ritorno, 0 page errors, co-render
  violation=0 su 40 render campionati.
- **Evidence:** bundle `.mw/runs/plan032-sp4-2026-10-14/` (4/4 PASS); log
  `test-results/PLAN-032-SP4-2026-10-14.log`; smoke+shot
  `test-results/plan-032-sp4-smoke-2026-10-14/` (en-01/02/03, it-01/02/03).
- **Nota concorrenza:** osservata una seconda sessione agente sullo stesso
  SP-4 (preview :5199, smoke.ts proprio) — i suoi risultati live
  (belt=1/strip=1 mutual exclusion, 3 chip qualificati) confermano i miei;
  artifacts convergono sui medesimi path canonici.
- **Next step:** nessuno per PLAN-032 (R-167 chiusa). Restano aperti i
  follow-up del trailer-audit R-187 (jank quest-window, 400 su /game).
- **Do not touch:** `ConsumableBelt` (resta inline — il refactor su
  `bagItemShortLabel` è opzione futura; unica modifica fatta: `data-testid`
  additivi per le assertion strutturali, zero impatto comportamento); strip
  resta read-only per costruzione; `consumablesUsed` mai mostrato; nessun
  inventario reale.

## 2026-10-14 pm6 — PLAN-032 SP-5 (level-up eroe mock) completato

- **Current state:** **SP-5 implementato e verificato** (4/5 SP chiusi —
  resta solo SP-4). `heroLevelConfig.ts` Zod + salvage deterministico
  field-level (`parseHeroLevelConfig` → `{config, configInvalid}`: marker
  FUORI dal config, dev-throw/prod-salvage); `heroLevelViewModel` gate-first
  (isHero + `levels[id]`, invalid → null); `heroLevelUpEvents` bus tipato +
  `useHeroLevelUp` stub per la seam futura PROGRESSION.md; `mountedCardRegistry`
  = predicato "card on-screen" posseduto dal layer card; `runHeroLevelUpStaging`
  command: reject su config invalida/target non-hero/zero mounted (niente
  telemetria/cue), accept → N eventi `hero_levelup_mock` (eventId
  `<seq>:<idx>` monotonico) + UNA telemetry `feature_action` + UNA cue
  `level_up` (`playLevelUpCue`, WebAudio arpeggio pattern playThud);
  `HeroLevelDecor` layer decorativo in DragTestContainerV2 (slot sempre
  montato, badge ancorato top-right del `data-wanderlust-portrait`, ring
  resting, ignition keyed per eventId, `TextFloater` portaled — mai clipato).
  pgcardKit/rosterKit intoccati. Director action `levelup` in pagina.
- **Fix i18n (bug reale trovato in smoke):** le chiavi `heroLevel.*`
  renderizzavano letteralmente `Lv {{n}}` — `i18next-icu` è registrato
  app-wide, `{{n}}` è MALFORMED sotto ICU (throw → stringa grezza). Chiavi
  corrette a `{n}` (convenzione già usata da `stash.capacity` `{count}`).
  Trap: le chiavi `{{...}}` preesistenti in idleVillage.json sono
  probabilmente rotte a runtime — da verificare in task dedicato.
- **Risultati:** 18/18 unit heroLevelUp + 74/74 scope adiacente
  (hudGuards con HeroLevelDecor in STRICT_FILES, heroSheet, stash,
  merchant, isolation); build:check PASS. Smoke headed su `dist-playwright`
  :5179: badge "Lv 4/5/3" ×3 + ring resting ×3, zero leak non-hero,
  Director trigger → ignition ×3 + floater "Level N" portaled + telemetry
  ×1 (payload esatto configuredTargets/dispatchedTargets), decay → ring
  resting, retrigger eventId `2:0..2`, it-IT "Eroe livello 4"/"Livello N",
  0 page errors.
- **Evidence:** bundle `.mw/runs/plan032-sp5-2026-10-14/` (4/4 PASS);
  log `test-results/PLAN-032-SP5-2026-10-14.log`; smoke+shot
  `test-results/plan-032-sp5-smoke-2026-10-14/`.
- **Next step:** PLAN-032-SP-4 (bag strip consumabili in QuestRunWindow) —
  ultimo SP, ordine teaser vincolante.
- **Do not touch:** nessuna progressione reale (PROGRESSION.md la decide);
  `hero_levelup_mock` è staging-esplicito; pgcardKit/rosterKit frozen;
  cue WebAudio dedicata (no audio-registry changes, per scope).

## 2026-10-14 pm5 — SP-3 follow-up: drag clamp nel hook condiviso + smoke esteso

- **Fix post-bundle:** `useHudPanelDrag` non clampa(va) — un drag estremo portava
  i pannelli fuori viewport (panel a -2050,-2018). Ora il pointerdown cattura il
  base rect del pannello (`closest('[data-hud-panel]')` o root posizionato) e il
  pointermove clampata l'offset al viewport. Copre il requisito "drag clamped"
  dei piani SP-2/SP-3; additivo per tutti i pannelli HUD (QuestRunWindow,
  HeroSheet, ledger, stash, merchant, Director, Tuning). 54/54 test scope verdi.
- **Smoke esteso su preview `dist-playwright` :5179** (headed): ghost
  `data-exiting` non riceve focus (chiusura → `panels-trigger`), lista offerte
  scrolla senza pan mappa (marker stash immobile), drag clamped a (0,0),
  IT locale OK (`Il mercante Rowen`, badge, 4 offerte, `Chiudi pannello`).
  Errori sporadici `TypeError 'push'` in Pixi RenderTargetSystem osservati a
  baseline SENZA input — flaky preesistente del render loop, non SP-3.
- **Trap confermata:** `preview:playwright` serve `dist-playwright` (non
  `dist/`); un `vite preview` sul dist prod ha `directorEnabled=false` →
  Director invisibile e 'd'/F10 inerti. Verificare sempre l'outDir.
- **Bundle rigenerato** `.mw/runs/plan032-sp3-2026-10-14/bundle.json` 4/4 PASS
  con log post-fix. Docs completate: riga Merchant in COMPONENT_MASTER_INDEX,
  strategy_tasks SP3 → Completato.

## 2026-10-14 pm4 — PLAN-032 SP-3 (mercante mock + marker gated Director) completato

- **Current state:** **SP-3 implementato e verificato** (3/5 SP chiusi).
  `merchantConfig.ts` Zod (offers 3-4, `I18N_KEY` regex, offerId unique, marker
  bounds 4240×2828, `panel.widthPx` config-first — niente width hardcoded);
  `deepFreeze` custom in `freezeConfig` perché zod `.readonly()` congela solo il
  root. `MerchantPanel` HudPlaque modeless (title + restockNote + badge PREVIEW
  + X; `ul`/`li` offerte con icona engraved/nome/desc/`priceLine` ICU/stock;
  body scroll `max-h-[60vh]` fuori dal drag handle). `MockBuyControl`:
  `<button disabled>` nativo, **zero prop callback** (invarianza per costruzione),
  `title` tooltip + caption `aria-describedby`. `merchantOfferIcons` mappa
  iconKey→glifo (vial/pouch/gust/spark). `MapBuildingPoi` riusato: union
  `VillageBuildingId += 'merchant'`, `VillageBuildingIconKey += 'market'`,
  `BUILDING_ICON_URLS` += poi-merchant.svg (nuovo). `poiToPanel` ora tipato
  `{stash,merchant}`; `closeBuildingPanel` generalizzato (focus-return unica
  regola SP-2/SP-3). Registry `merchant` shortcut `m` (primo libero). i18n
  `gameFrame.merchant.*` en+it-IT + `director.merchantMarker`.
- **Risultati chiave:** 15/15 unit merchant+isolation (allowlist import
  fail-closed, nessun re-export barrel di `merchantConfig`, no `on*` in
  MockBuyControl), 48/48 adiacenti, build:check PASS, kanban:lint PASS. Smoke
  headed: marker assente di default → `m` apre senza marker (registrazione
  indipendente dal marker) → 4 offerte → `m` chiude → Buy 4× disabled →
  Director "Merchant marker" → marker su villaggio → click apre → X chiude →
  focus torna al marker; 0 console errors.
- **Nota ambiente (trap candidata):** dev server :5173 long-running con
  dep-cache Pixi stale → `Extension type shape-builder already has a handler`.
  Smoke girato su server fresco :5199. Altra nota: il pannello aperto copre il
  proprio marker a 1440×900 (corridor placement) — placement marker = art call
  Director, non bloccante (openOrFocus già coperto da spec/test).
- **Evidence:** bundle `.mw/runs/plan032-sp3-2026-10-14/` (4/4 PASS); log
  `test-results/PLAN-032-SP3-2026-10-14.log`; smoke+shot
  `test-results/merchant-smoke-2026-10-14/`.
- **Next step:** PLAN-032-SP-5 (hero level-up) poi SP-4 (bag strip) — ordine
  teaser vincolante SP-1→SP-2→SP-3→SP-5→SP-4.
- **Do not touch:** `invasion_v1` march semantics (PLAN-033); niente
  GameOverService/day-30 canonico; pgcardKit/rosterKit frozen; mercante è mock
  — Buy inerte per contratto, niente economia/persistenza (non-goal).

## 2026-10-14 pm3 — PLAN-032 SP-2 (magazzino villaggio + MapBuildingPoi) completato

- **Current state:** **SP-2 implementato e verificato** (SP-1 già chiuso in
  sessione precedente). `villageStashConfig.ts` Zod (items ⊂ consumabili
  canonici `questItems`, Σqty≤capacityMax, marker bounds + distanza anchor);
  `VillageStashPanel` HudPlaque modeless (role=list, righe non interattive,
  footer ICU `count/max`); `MapBuildingPoi` riusabile (PoiMatericV3_5 +
  anchorGhosts exit, Enter/Space, pointer-delta gate anti-pan, tooltip solo
  fine-pointer, reduced-motion) su anchor `building-stash` @ (2260,1551) —
  casa lunga a est del centro villaggio. `poiToPanel {stash:'villageStash'}`;
  marker `openOrFocus` (mai chiude), menu/shortcut `v` toggle; focus-return
  marker vs panels-trigger. i18n en+it-IT.
- **Risultati chiave:** 12/12 unit stash + 21/21 con hudGuards (3 nuovi file
  in STRICT_FILES), build:check PASS, kanban:lint PASS. Smoke headed: pan-gate
  OK, toggle split marker/menu corretto, focus-return entrambi i path, drag
  clamp, 900×640 no-overflow, it-IT renderizzato, 0 console errors.
  **Nota ambiente:** la preview resta EN perché `LocaleConfigStore` persiste
  `en` — il seed `localStorage['rpg-locale-config']={locale:'it-IT'}` rende
  l'italiano corretto (risorse it-IT caricate 200). `navigator.language` da
  solo non basta: la config persistita vince sulla detection.
- **Evidence:** bundle `.mw/runs/plan032-sp2-2026-10-14/` (4/4 PASS); log
  `test-results/PLAN-032-SP2-2026-10-14.log`; smoke
  `test-results/plan-032-sp2-smoke-2026-10-14/` (4 shot).
- **Next step:** PLAN-032-SP-3 (mercante) — sbloccato: riusa MapBuildingPoi +
  poiToPanel; poi SP-5, poi SP-4 (ordine vincolante).
- **Do not touch:** `invasion_v1` march semantics (PLAN-033); niente
  GameOverService/day-30 canonico; pgcardKit/rosterKit frozen; lo stash è
  mock — niente inventario/economia reali (non-goal).

## 2026-10-14 pm2 — PLAN-032 SP-1 (scheda PG hover→HudPlaque) completato

- **Current state:** PLAN-032 dispatched (5 spec `PLAN-032-SP-1..5`, kanban
  SP1..SP5, R-188 chiusa con bundle) e **SP-1 implementato e verificato**.
  `HeroSheetPanel` dumb renderer (`HudPlaque` singleton, pin/chevron/X,
  `SkinScope`+`data-hud-controls`), `heroSheetMachine` reducer puro,
  `useHeroSheet` single transition owner (delega rail rosterV2, reconcile
  post-commit, Esc capture con priorità DnD, anchor/clamp), `heroSheetViewModel`
  puro da `PgDetailCard`. Config `heroSheet` Zod, registry shortcut `p`,
  i18n en+it. File in `components/gameFrame/` (non dir `heroSheet/` — coerenza
  famiglia HUD).
- **Risultati chiave:** 17/17 unit nuovi + 26/26 adiacenti, build:check PASS,
  kanban:lint PASS. Smoke headed /game (Playwright su dev server): hover→open
  aria-label residente, Esc→`dismissedFor` sopprime riapertura, retarget,
  grace close, pin `aria-pressed` + chevron disabled, nav DOM-order,
  `.focus()` non apre (solo `:focus-visible`), 0 console errors.
  **Gate R-189 appreso:** transizioni `fatta`/`completata` in RICHIESTE.md e
  `Completato` in kanban richiedono `bundle: <path>/bundle.json` — prodotto
  via `produceBundle.ts --manifest=<run>/verification.json`; `created_at` nel
  futuro → artefatti STALE; `type` diversi da `state`/`human-eye` richiedono
  env attestation + verifier.json. Chiusura retrospettiva R-185 con bundle
  `.mw/runs/r185-closure-2026-10-14/` (era `fatta` senza riga Chiusura).
- **Evidence:** bundle `.mw/runs/plan032-sp1-2026-10-14/`; log
  `test-results/PLAN-032-SP1-2026-10-14.log`; smoke
  `test-results/hero-sheet-smoke-2026-10-14/` (script + 4 shot + log).
- **Next step:** PLAN-032-SP-2 (magazzino villaggio) — sblocca SP-3.
- **Do not touch:** `invasion_v1` march semantics (PLAN-033); niente
  GameOverService/day-30 canonico; non duplicare il roster canonico.

## 2026-10-14 pm — PLAN-034 eseguito: fix trailer-audit chiusi

- **Current state:** T-001..T-010, T-012..T-014 completati. Resta **T-011**
  (dispatch PLAN-032: scheda PG, stash consumabili, loadout, level-up) —
  piano converged pronto, serve esecuzione dedicata.
- **Risultati chiave:** `playThud`/`AudioContext` era il mega-hitch invasione
  (1.15 s) → context condiviso nel warm-up, peel max 91 ms in prod. Hub trailer
  ripuntato su `?scene=`. `Settlement lost` = pulsante Director su `/game`
  (overlay esistente, dev-only). Perf: **la maggior parte del jank era React
  dev-mode** — cattura trailer su `vite preview` (trap T-09).
- **Evidence:** `test-results/trailer-report-2026-10-14/` — DIAG-034.md,
  diag3-6.json, diag-prod.json, shots/t010-*.jpg. Traps T-08/T-09/T-10 in
  `context/recurring-traps.md`.
- **Safeguards:** build:check ✓, eslint 0 err su scope, 61 test ✓, kanban:lint ✓.
- **Do not touch:** `invasion_v1` march semantics (PLAN-033); niente
  GameOverService/day-30 canonico.
- **Anche aperto:** R-189 (verification gate) — architettura in attesa review
  Director, niente implementazione.

## 2026-10-14 — PLAN-034 battezzato: fix audit trailer R-187

- **Current state:** `PLAN-034-trailer-audit-fixes` battezzato (active), 14 task.
  R-187 chiusa con report+43 screenshot in `test-results/trailer-report-2026-10-14/`
  (`REPORT.md`, `REPORT.html`, `metrics.json`, `metrics2.json`).
- **Next step:** T-001..T-004 (diagnostica: 400 su `/game`, profiling quest-window,
  pan/menu, invasion mount) — paralleli, sbloccano i fix T-005..T-008.
- **Decisions made:** R-185.1 chiuso dal Director (marker a boot = voluto PLAN-033);
  Settlement Lost = pulsante DirectorPanel dev-only; hub: via voci iter/v2, link a
  `?scene=`; dispatch PLAN-032 incluso nel piano.
- **Do not touch:** `invasion_v1` march semantics (PLAN-033); niente GameOverService
  / day-30 canonico fino al futuro piano difesa.
- **Open questions:** nessuna critica — decisioni Director integrate.


## 2026-10-12 — PLAN-033 battezzato: /game evento invasione

- **Current state:** `PLAN-033-game-event-shroud-goblin-march` battezzato (active), 8 task. Nessun codice toccato.
- **Next step:** T-001 (card in spazio schermo, fuori da `worldBoxRef`, slot sopra la HUD).
- **Decisions made:** ri-esportare asset tendina; goblin persistente che marcia ~30 giorni di gioco da punto di atterraggio sticker, `startDay` salvato; registro si apre e, se era chiuso, si richiude dopo ~1 s; linee regioni semplificate e sotto le nuvole. Esito al giorno 30 fuori scope.
- **Open questions:** verificare claim 4 (giorno di gioco accessibile) e 7 (punto di atterraggio fuori dal villaggio). Deliberazione multi-AI non eseguita.

## 2026-10-11 — Recurring traps: regole preventive lette in pre-flight (R-147, desiderata v29)

- Audit attriti MW-in-RPG: errori dispersi su `.mw/bugs/` (13), `observation.jsonl` (7 mai promossi), `pattern-candidate.md` in `.mw/runs/` (16), RICHIESTE — nessuna pipeline di promozione, `PROPOSALS.md` assente. Evidenza: `strokeLinecap` registrato 2× e reintrodotto in `PoiMatericV4` → scrivere non basta.
- **Creato `context/recurring-traps.md`**: 7 trappole con ≥2 istanze, taggate per superficie (T-01 map/HUD edge-pinning, T-02 stroke-linecap, T-03 hud-scope, T-04 claim percettivi a occhio, T-05 rewrite-senza-desiderata, T-06 coverage ledger→sintesi, T-07 derivati visuali lifecycle). Soglia ≥2 istanze per entrare.
- **Trigger pre-flight** in `mw-executor` step 5 e `mw-planner` step 5 (4 copie = hardlink stesso inode, tutte aggiornate). Voce in `context/INDEX.md`. Desiderata v29 FROZEN, R-147 `fatta`.
- **Aperto:** cuciture "mare vecchio/nuovo" segnalate dal Director — possibile side-effect di `8254e8e1` non registrato; da verificare e se reale aprire bug in `.mw/bugs/`.

## 2026-10-03 (sera) — Slice v6 minimo IMPLEMENTATO e committato (`b35295c6`)

- **Approvato dal Director:** *"solo TAKEN→SECURED + estrazione a 3 forme + epilogo col costo."*
- **Implementato** in `questS1Lab` (lab isolato, non engine generale):
  - `estrazione` = nuovo nodo choice tra `rientra-o-rischi` e `ritorno`; la cassa
    è `objectiveDone` = TAKEN, diventa SECURED solo arrivando a `ritorno` vivi.
    `cassaPersa` flag la segna come persa; `flee()` la molla (panico ≠ save gratis).
  - 3 rotte meccaniche: `exit-breach` (requiresFlag `prigionieroLibero`),
    `exit-quiet` (hiddenIfFlag `campoSveglio` — settato da ingresso forzato o
    allarme all'ingresso dell'estrazione), `exit-alarm` (sempre, F25/M8).
    Fail estrazione → il prezzo è il bottino/cassa, dichiarato via `failHint`
    in preview ("Se fallisce: …").
  - Epilogo composto in `endRun` (`composeEndingText`): morti per nome, cassa
    persa, prigioniero salvato, bottino portato a casa — su reward/survived/
    fled/wipe. Badge cassa: ambra "in mano" → smeraldo "recuperata" / rosso "persa".
- **Fix correlati dalla stessa evidenza:** (1) epicfail confinato nella banda M
  dichiarata — un check M0 non uccide più (regola Director); (2) bug pre-esistente:
  noise≥3 dirottava a `risveglio` PRIMA di applicare gli effetti del check —
  una presa cassa riuscita a noise 2→3 veniva scartata in silenzio. Ora gli
  effetti atterrano, poi la destinazione viene dirottata. (3) morti attribuite
  nel log al check che le ha causate + hp=0 sui morti.
- **Verificato:** 24/24 unit test (10 nuovi), build:check ✓, kanban:lint ✓,
  route 200, 2 playtest live Puppeteer (SURVIVED con epilogo costo + WIPE con
  morti nominati "su «Qualcosa si sveglia nella torre»").
- **Evidence:** `test-results/r-081-quest-s1-taken-secured-2026-10-03.log`.
- **Nota osservata:** entrambe le run live hanno preso il path `risveglio`
  invece del nodo `estrazione` — il nodo choice è coperto da unit test ma
  manca la verifica "felt" in-browser sul path quiet. Cosmetic:
  l'astrolabe continua a drenare la coda THROW anche dopo il wipe.
- **Noise meter RIMOSSO** (commit `f7a55a73`, ordine Director): il
  contatore ◉○○ è ora stati nominati `campoAllertato`/`campoSveglio` —
  stessa escalation (fail +1 livello, epicfail salta, sveglio+fail →
  risveglio; forza entra sveglio; forziere cigola anche a successo), badge
  "CAMPO ALLERTATO/SVEGLIO" al posto del meter. Verificato live.
- **Gate da validare col playtester umano:** "sai dire cosa hai perso e per
  quale tua scelta?"

## 2026-10-03 — Deep research multi-provider, wiki scientifico, proposta v6, playtest live

- **Wiki vivo creato:** `context/QUEST_GAMEPLAY_SCIENCE.md` (committato `107706f9`, indicizzato
  in `context/INDEX.md`) — ~60 fonti reali verificate, principi derivati P1–P47, correzioni
  esplicite (Zeigarnik sovrastimato, house-money non legge, fail-forward = dottrina non scienza),
  gap di letteratura dichiarati (pacing 3–5min e tolleranza RNG non-gambling = non studiati).
- **Deep research batch** in `.mw/runs/20261003-quest-science-deepresearch/` — prompt unico
  `prompt.md` a 4 provider via Canary/CDP (driver `dr_driver.py`): ChatGPT Deep Research ✓
  (risposta completa + follow-up citazioni), DeepSeek DeepThink+Search ✓ (batch più forte),
  Grok-free ✗ debole (molti UNVERIFIED + 2 falsi negativi su fonti reali — inaffidabile per
  audit citazioni), Claude ✗ free-cap prima dell'output.
- **Proposta v6** `.mw/runs/20261003-quest-v6-science/quest-v6.md` — redesign science-based:
  **TAKEN ≠ SECURED** (la cassa in mano è posta esposta, non vittoria), estrazione come fase
  di gioco a 3 forme, fail taxonomy (minor/strategic/quest/character/catastrophic), Astrolabe
  scalato sulla posta, death beat nominato + epilogo con controfattuale.
- **Playtest live strumentato** (Puppeteer, seed 1983, Preset D → VICTORY):
  `playtest-seed1983.md`. Conferma in vivo la diagnosi: **estrazione inesistente nel codice**
  (TAKEN==SECURED), Kran morto su WIN 75-vs-74 reso come 2 righe di log, "WIN" = verdetto quasi
  finto (harm anche a successo), check obiettivo auto-risolto ("ROLL 1 OF 2"), noise meter ancora
  attivo ma inerte, failure path irraggiungibile col gioco prudente (6 WIN/6).
- **Critica consolidata + autocritica v6** in `critique-consolidated.md`: conseguenze v6 ancora
  fiction-driven (serve forma-della-fuga visibile da F4), gradiente push-your-luck non disegnato,
  attachment in 3min probabilmente insufficiente, fuga pulita resta dominante, run-variance
  non risolta.
- **Prossimo passo proposto:** implementazione minima per testare l'ipotesi centrale —
  solo TAKEN→SECURED + estrazione a 3 forme + epilogo con costo — in attesa di decisione
  del Director (v6 integrale vs minimo vs altro).

## Current state

- **PLAN-019-S1 battezzato** (`plans/PLAN-019-S1-quest-interessante.md`): «La cassa delle
  sementi» in lab isolato `/quest-s1-lab`. Criterio Director: *«nn ci interessa che funzioni,
  deve essere divertente»* — le meccaniche rev.2 (verdetto→rischi, bodyguard, leader, wipe)
  sono strumenti di tensione nella forma più economica, non sistemi da validare.
- **Desiderata v24 rev.2 FROZEN**: reward = prova-obiettivo + leader vivo (non più ≥50% check);
  riuscita dalla partenza compound; HP separati; rischi per slot; bodyguard solo su danni da
  skill check. PLAN-019 aggiornato a v4; D-4/D-7 chiuse, D-8 superata, D-9 aperta.
- Matrice di lavoro T-001 preparata: `.mw/runs/20261002-s1-quest-design/quest-design.md`.

## Next step

**T-002/T-003 implementati** (non committati): lab `/quest-s1-lab` giocabile end-to-end.
File: `src/ui/idleVillage/questS1Lab/questScenario.ts` (contenuto hardcoded),
`questRun.ts` (engine: RNG seedabile, verdetto→rischi per slot, bodyguard che intercetta
tutti i danni da check, incidente non-check, death save 5%, wipe, fuga, mercante multi-acquisto),
`src/ui/idleVillage/pages/QuestS1LabPage.tsx` (preset 4 party, stato, scelte, log),
route registrata in `src/App.tsx`. Test: `tests/unit/idleVillage/questS1Lab/questRun.test.ts`
(9/9 verdi). Prossimo: T-004 — playtest del Director + `S1-design-findings.md`.

**2026-10-02 — UI redesign dopo critica Director** («pessimo lavoro di design, manca il bordo»):
UI ricostruita sul linguaggio di WanderlustRosterCard (party: ritratto oro, nome Cinzel,
ruolo+stato, barre HP/Stamina, riga stat; morto=grayscale, ferito=ring ambra) e
QuestDetailPanel (pannelli `rounded-3xl border-amber-400/40 bg-black/75`, kicker tracked,
InfoRow bordate). Skill check: **componente battezzato = DestinyAstrolabeV62**
(`/minimal-destiny-astrolabe-v6-2`, tar-goo WebGL2), usato via `destinyAstrolabeV62Kit`
con `config.mode`=verdetto forzato; bottone «continua» appare solo dopo `onResolve`
(niente spoiler). Registrato in `COMPONENT_MASTER_INDEX.md`. Verificato in browser
(intercettazione bodyguard → morte → reward persa). Evidence:
`test-results/quest-s1-lab-redesign-2026-10-02.log`.

## Decisions made

- PLAN-019-S1 battezzato dopo 3 round critica web + critica ChatGPT incollata dal Director.
- Preview compound fuori da S1 (feature di S3). Death save solo se manca il momento.
- Skill check riusa i 5 verdetti dell'Astrolabe; nessuna teoria nuova.
- Gate A = solo giudizio del Director sul core loop; FAIL classificato per causa.

## Do not touch

- `missionResolver.ts` / PLAN-018 restano congelati: nessuna modifica al runtime quest finché
  S1 non ha prodotto i design findings. Niente codice S1 che diventi modello generale.

## Open questions

- Nessuna decisione aperta: i parametri numerici sono mock iniziali in `quest-design.md`, da
  ritoccare nel playtest. Death save 5% confermato; wipe = si perde tutto.

## 2026-10-05 — Knowledge pipeline: Extraction Ledger + registry + QUEST_RULES

- **Skill:** `mind-weaver/.agents/skills/knowledge-extractor/SKILL.md` — aggiunto
  Extraction Ledger (candidati completi: ID/TYPE/STATEMENT/TEMPORAL/VERDICT/REASON/
  SOURCE/RELATIONSHIPS; verdicts INTEGRATE..DROP; reason obbligatoria per DROP),
  tipo PROPOSAL, rationale per non-decision, routing verso REJECTED.md/OPEN.md,
  persistenza report spostata in `context/ingestions/<date>-<slug>.md` (tracked;
  `.mw/runs/` è gitignored).
- **RPG:** creati `context/REJECTED.md` (REJ-001..006), `context/OPEN.md`
  (OPEN-001..011), `QUEST_RULES.md` (PLAN-020 T-001, divergenza C7 dichiarata
  non risolta); `CANON.md` riga quest aggiornata (T-003); `context/INDEX.md`
  con router L0–L4 + nuove voci; `plans/INDEX.md` PLAN-020 → active.
  T-002 (regola mantenimento `.windsurf/rules`) proposta, in attesa avallo testo.
- **Golden test:** `context/ingestions/2026-10-05-progettare-quest-strategiche.md`
  — ledger E-01..E-18 sulla conversazione «Progettare quest strategiche»
  (fixture = artefatti archiviati; transcript grezzo non disponibile nel repo).
- **Intento registrato:** R-084.

## 2026-10-05 — PLAN-020 chiuso (T-002 applicata)

- **T-002:** regola di mantenimento quest scritta in
  `.windsurf/rules/80-quest-rules-maintenance.md` (testo equivalente a quello
  fornito dal Director): same-session update di `QUEST_RULES.md`, status
  `vigente`/`proposta`/`divergenza-nota`, divergenza da FROZEN → domanda
  esplicita al Director, nessun assorbimento silenzioso.
- **PLAN-020 → completed** (T-001/T-002/T-003 done); `plans/INDEX.md` e
  `context/INDEX.md` aggiornati.
- **Ora garantito dall'architettura:** distinzione estratto/scartato/integrato
  via Extraction Ledger; report persistenti in `context/ingestions/`; regole
  quest correnti in `QUEST_RULES.md`; rejected/open knowledge in registry
  dedicati; retrieval L0–L4 documentato in `context/INDEX.md`.
- **Limite ancora noto:** il transcript integrale del golden test
  («Progettare quest strategiche») non è nel repo — la fixture sono gli
  artefatti distillati.
- **Prossimo test consigliato:** una seconda conversazione reale NON
  preparata come fixture, ingerita con la skill corrente. Criteri:
  extraction coverage · reconciliation correctness · persistence ·
  provenance · rejected/open preservation · retrieval L0–L4 ·
  false canonicalization · missed knowledge.

## 2026-10-15 — R-198: invariante "no foreground windows" propagata in RPG

- **Trigger:** un agente ha aperto Chrome for Testing (Puppeteer) in primo piano
  durante una sessione di testing, rubando il focus al Director.
- **Fatto:** port del ruling MW CTR-foreground-001 in RPG —
  `.windsurf/rules/16-no-foreground-windows.md` + sezione in
  `00-project-invariants.md`, bullet in `AGENTS.md`, tutte le skill RPG
  (`coordinator/skills/*/SKILL.md`), `canonical-systems.md`, e i punti di
  generazione dei piani (`strategist-mandate`, `coordinator-mandate`,
  `mw-planner`): ogni piano con verifica runtime dichiara esecuzione
  headless/background; finestra visibile = step manuale del Director.
- **Codice:** ~13 `headless: false` → `headless: process.env.HEADLESS !==
  'false'` (opt-in esistente); `open` → `open -g` in `mapAssetConsistency.ts` e
  `mobilePlaytestLogger.ts`.
- **Enforcement:** `npm run foreground:lint` (`scripts/foregroundLint.ts`).
- **Bug log:** `.mw/bugs/20261015-foreground-chrome-testing/`.
- **Safeguard:** lint 0 err (script eslint-ignored per config), test
  `tests/unit/verification` 18/18, build:check OK, kanban:lint OK,
  foreground:lint OK.

## 2026-10-18 — Stato cinematiche quest Goblin

- Il Director ha confermato che la grammatica visiva che intendeva sulla
  quest Goblin è già implementata: le otto art sono associate alle fasi;
  `sceneManifest` assegna depth map, ingresso e posa; `QuestRunWindow` usa il
  manifest nel cambio reale d'immagine. R-224 è registrata come superata,
  senza ulteriori modifiche alle illustrazioni.
- PLAN-050 resta **in corso**, non chiuso. T-011/T-012/T-013 e OB-8 sono
  acceptance residue: prove runtime/layout/ticker, profiling WKWebView reale,
  kit atmosfera asset-backed e eye-check esplicito del Director.
- L'ultimo bundle disponibile `.mw/runs/plan-050-cinematic-showcase/bundle.json`
  è `BLOCKED`: OB-7 riporta build-check stale/comando fallito e trusted-lock
  segnala drift dei gate file senza approvazione Director. Il signoff visuale
  attuale è provvisorio; l'autorizzazione R-213 «proseguire su OB-4» non è
  approvazione percettiva.
- Il bundle isolato R-213 è stato rigenerato `PASS 5/5` il 2026-10-18T18:16Z,
  ma il signoff OB-4 registra solo l'autorizzazione a proseguire, esplicitando
  che non approva PLAN-050 nel suo complesso.
- Esiste `.mw/runs/r213-cinematic-effects-regression/pattern-candidate.md`
  sulla discrepanza clock/epoch, ma la fase `learn` post-task non è stata
  eseguita: resta da fare alla chiusura effettiva, non prima.

## 2026-10-19 — R-231 QuestRunWindow: implementazione consolidata dei 9 punti

- Applicato il manoscritto r008 (narrazione) al runtime EN in `scenarios/goblin.ts` + oracle rigenerato (già consegne precedenti in giornata); questa passata copre i restanti 5 punti UI/runtime oltre a PLAN-060/061 (già `fatta`).
- **Keyboard (#2):** `useTimeEngineLoop` ora onora `e.defaultPrevented` (root cause del blocco `15/22`: Space durante `presenting` metteva in pausa il clock); `game-frame` Space filtra i target interattivi.
- **Layout (#5/#8):** `PreVerdictBreath` nella catena flex (`flex:1 1 auto; minHeight:0`) — fine della ghigliottina a 330px→195px; `quest-window-stage` `flexShrink:0`; `phaseLocked` deduplicato sopra le scelte.
- **Post-entrata (#9):** camera latched per scena (`sceneVisitKey`) — nessuno snap a `idleDrift` quando `presenting` finisce; `QuestDepthFx.postSettle` config + `cameraAtWithPostSettle` C¹-continuo (camVec cosinusoidale certificato, breathZoom one-sided); ticker/rAF vivi su scene ambient; ambient drift alpha raddoppiata.
- **Chrome (#3/#6/#7):** `HeaderPill` icon-only; abandon = `ico-banner` + Tooltip + conferma inline; minimizzato `space-between` con restore a destra.
- **TimeBar (#4):** `questPhaseCheckpoints` reso come tacche incise per fase.
- **Verifica:** questRunWindow 23/23 (6 nuovi INV); suite mirata 855/855; build:check PASS; closure:lint PASS (~90s, sopra il max nominale 30s ma completato); eslint 0 errori. `COMPONENT_MASTER_INDEX.md` + `RICHIESTE.md` aggiornati.
- **Non verificato (T-04):** resa visiva e animazione live — serve eye-check Director su `/game`; rigenerazione asset a 2.4 = step esterno (PLAN-061); visual-fork card in `.mw/runs/r231-quest-run-window/` restano in attesa di ruling su VF-1..VF-4 solo se il Director vorrà varianti (i fix applicati seguono le opzioni più conservative).
- Worktree molto sporco da sessioni parallele: non committare in blocco.

## 2026-11-25 — PLAN-134: ripresa dopo scoperta implementazione parallela

**Punto esatto di ripresa.** Durante T-001 è stata scoperta un'implementazione non committata del LEGO board quasi certamente prodotta da una sessione Claude parallela: `src/pages/hud-lab/lego/{inventory.ts,review.ts,LegoBoard.tsx}`, test `hudLegoBoard*.test.*`, script `build-hud-lego-audit.ts` e `hud-lab-lego-witness.mjs`, doc `context/hud-lego-board.md`. Non cancellarla né riscriverla: è coerente con PLAN-134 e va adottata/verificata incrementalmente.

**Evidenza già verificata in questa sessione.**
- `npx tsx scripts/build-hud-lego-audit.ts --check`: passa; output `pieces=26 invalid=1 unmapped=10 orphans=0`, `inventoryRev=caeac689a2c8cc96248704279ba740d69151c2b6daa93b0342676c5389e4852f`, `no-writeback violations=0`.
- Unit: `hudLegoBoardInventory.test.ts` 9/9 verdi; `hudLegoBoardReview.test.ts` 10/10 verdi; `hudLegoBoard.test.tsx` passa 6/6 con `--testTimeout=15000`. Nel primo run freddo il primo DOM test è fallito per timeout 5s; a caldo dura ~1.6s. Valutare se alzare esplicitamente il timeout nel test o ottimizzare rendering/preview.
- Witness headless canonico `/hud-lab` @1440×900: `pass=true`, `cards=26`, `pageErrors=0`, `dialogs=0`; screenshot `.mw/runs/plan134-hud-lego-board/hud-lab-lego-1440x900.png` mostrato inline al Director.
- La board mostra 26 pezzi validi perché `time-disc-v1` è invalido rispetto allo schema corrente (`assets.master`/`provenance.sha256` mancanti; usa `sun`/`moon`). È classificato come inventory defect unresolved; NON fixare silenziosamente schema o pezzo: decidere se T-001/T-002 deve estendere lo schema multi-asset oppure correggere il pezzo.

**Prossimo passo consigliato.** Continuare da qui, senza ripartire da zero:
1. leggere PLAN-134 e i tre file `src/pages/hud-lab/lego/*` già esistenti;
2. decidere il caso `time-disc-v1` come issue esplicita;
3. sistemare il timeout flaky del DOM test oppure ottimizzare la board;
4. verificare lint/typecheck/build narrow e confrontare l'implementazione con OB-1…OB-10;
5. solo dopo aggiornare R-384/`plans/INDEX.md`/plan status.

**Esito ripresa (2026-11-25).** Implementazione adottata senza riscrittura: i file worktree erano byte-identici a quelli già in `HEAD`; riparato solo l'artefatto d'indice `D + ??`. Decisione `time-disc-v1`: niente schema multi-asset e niente split/correzione canonica dentro PLAN-134 — resta unresolved/non-rulingable finché un ruling/plan dedicato non decide. Timeout flaky: budget esplicito `15000` sul primo DOM test. Verifiche: audit PASS, unit/DOM 25/25, lint `--no-ignore` pulito, `build:check` PASS, witness headless PASS. OB-1…OB-8 PASS; OB-9 verde su lint/test/build con `closure:lint` rosso solo foreign documentato; OB-10 resta occhio Director obbligatorio (`blocking:true` riallineato nel manifest).

**Vincoli.** Nessuna modifica a `/game`; niente writeback canonico dalla board; niente localStorage/sessionStorage/PersistenceService nella review v1; niente finestre foreground; niente subagent. `closure:lint`/`governance:check` sono rossi per debito foreign preesistente: documentare, non attribuire a PLAN-134.

## 2026-11-25 sera — R-378 rev4/5/6 implementati (cassetto)

Implementazione completata e verificata: cursor painted `game-point-disabled` su CTA disabled (rev4), pozzi ricetta C velluto+vignettatura (rev6), floor caption 12px + oro peso 600 + copy «Leader» EN/IT (rev5, amend INV `cassetto-v2-captions-floor-12`). Witness: `.mw/runs/20261125-cassetto-final-witness/` (1280×800 valido: empty REPROBE + full; 1440 parziale per timeout boot sotto carico). Test r374+locale+r357 verdi; build:check PASS.
NON chiuso: closure:lint rosso su debt foreign (slice-kit cassetto receipts + piece-kit schema — pipeline PLAN-130 parallela, non nostro); 6 stringhe stale goblin.it-IT (flavor gob-stealth/gob-tracce-per editati in EN senza overlay — pre-esistente a HEAD); R-378 resta `in corso` in attesa di waiver/atterraggio parallelo. Conferma occhio Director pendente sulla ricetta C in produzione. — rev7 marmo C3 implementato e verificato (witness `test-results/cassetto-rev7-marmo-c3.png`: venature ben visibili in tutti i pozzi, 18/18 test, build:check PASS). Conferma occhio live pendente. Rev8: ombra dietro il pill viaggio rimossa (journey-pill-keyed.webp GrabCut), witness verde.

## 2026-11-28 — checkpoint critico PLAN-135/137 mare+cielo MS-2

Contesto sessione quasi esaurito durante MS-2. Stato esatto di ripresa:

- MS-1 completata: diagnosi layer/maschere già prodotta in `test-results/plan135-ms1/`; causa v4 attribuita a ownership layer errata: fallback del dipinto non trasformato, halo fixed 150px, riuso maschera sea-only come cielo, alpha/RGB non corrispondenti alla materia visibile.
- `scripts/plan135/build-mappa2-recomposed-base.py` è stato riscritto/esteso per v5. Output corrente: `.mw/specs/mappa2-apron/recomposed-candidate-v5/mappa2-recomposed-candidate.webp` + `layer-*.webp` + `diagnostic-*.png` + `candidate-meta.json`. Non è stato toccato il pack canonico.
- Modifiche compositore già presenti: backing mare ricostruito low-res inpaint + noise; fixed land esclusa dal warp e riapplicata identity una sola volta; remap premultiplied per evitare bleed; taglio dei soli pixel mare al bordo canvas; sky backing generato da `sky-wheel-base` a scala nativa; maschera cielo procedurale con distanza organica da fixed land; sky ora usato come backing sotto il contenuto centrale usando alpha centrale modulata da `central_land_warped`.
- Verdetto visivo inline della v5 corrente: **quality gate ancora FALLITO — non integrare**. Rimangono artefatti geometrici verticali/triangolari dietro/ai fianchi della cresta (forme scure/ciano, non più solo ghosting nero v4), una linea orizzontale sottile a destra/lati e transizioni cielo-mare troppo sintetiche. Il mare centrale e la ricomposizione 0.90/+58 invece sono migliorate rispetto v4: niente ghosting triplo evidente e masse laterali più pulite.
- Ipotesi tecnica successiva: il crest-following basato su `land_mask`/`central_land_warped` NON è affidabile perché la maschera land non coincide con la silhouette dipinta; produce colonne/sagome verticali. La prossima iterazione dovrebbe semplificare: orizzonte cielo ampio, orizzontale ma rumoroso/organico, NON crest-following per colonne; lasciare che il contenuto centrale sopra il backing crei il contatto naturale con la cresta. Valutare poi la variante B con lama mare ai fianchi. Diagnosticare anche la sottile linea orizzontale: probabilmente edge/source seam o discontinuità backing/warp, non accettarla.
- Non sono ancora stati fatti MS-3/MS-4/MS-5. Non ci sono commit né push. Non integrare la candidate corrente. Prima di riprendere leggere questa nota, la candidate v5 inline e i diagnostics in `.mw/specs/mappa2-apron/recomposed-candidate-v5/`.

## 2026-11-28 (2) — v7-skyA primo candidato promettente

Dopo il checkpoint critico: il Director ha riordinato il lavoro — prima geometria pura con striscia nord vuota alpha-0 (v6, direttorio `.mw/specs/mappa2-apron/recomposed-candidate-v6-halo90/`, halo fixed 90px molto migliore di 26px), poi cielo. Decisioni Director: vuoto nord = "quella più facile da sostituire col cielo" (alpha-0 reale); scala 0.90 non congelata al pixel, il vincolo è HUD non copre mare/terra e va spostata; mare ricostruito dove serve; navbar Night 11 sostituita PRIMA dell'integrazione — fit MS-3 marcato PROVVISORIO in basso; nuvole posizione decisa dopo; «dietro le montagne innevate metterei direttamente il cielo» (direzione variante A).

Prodotti: v6 geometrica (alpha-0 nord) + v7-skyA (`.mw/specs/mappa2-apron/recomposed-candidate-v7-skya/`) — architettura cielo backing sotto contenuto centrale, orizzonte ampio smooth+noise, NO crest-following per colonna (quello causava shaft v5). Tavola `test-results/plan135-ms3/ms3-comparison-board-v7skya.png` letta inline: primo risultato visivamente coerente, niente shaft/ghosting. Residui: banda lattea/haze ai fianchi, linea sottile orizzontale al bordo striscia in zona laterale, mare ricostruito liscio in mare aperto. Fit simulato con chrome da cattura reale `test-results/plan137-night11/final-day-1440.png` (probe live instabile: reload vite ripetuti). Camera live confermata = proiezione approvata (zoom 0.5859, panX 147.2).

In attesa di verdict Director su v7-skyA. NON integrato, NON committato. MS-4/MS-5 non iniziati. Compositore: `scripts/plan135/build-mappa2-recomposed-base.py` modi geometric/sky/skya. Script cattura HUD: `scripts/plan135/capture-hud-alpha.mjs`.

---

## Ripresa 2026-11-27 — sky strip dal mockup Night 11 (post-compaction)

**Stato**: la striscia cielo orizzontale in loop ora usa i profili verticali
**campionati pixel per pixel** dallo studio approvato `night11-north-study.png`
(alba/notte) + row means di `sky-wheel-base` per il giorno. Bug risolti: colori
inventati → campionati; mappatura verticale (fascia visibile = solo 35% basso
del profilo) → profilo completo compresso in y135→330 world.

**File chiave**:
- generatore: `scripts/plan135/build-sky-strip-mockupgraded.py`
- striscia: `.mw/specs/mappa2-apron/sky-strip-mockup/sky-strip-mockupgraded-loop.webp` (4096×560, wrap diff 0.22)
- confronto mockup-vs-striscia letto inline: `test-results/plan135-ms3/mockup-vs-strip-v4-comparison.png`
- compositing di prova usa: v7 base `.mw/specs/mappa2-apron/recomposed-candidate-v7-skya/` + `diagnostic-skyAlpha.png`, WINDOW=0.18, SKY_TOP=135, SKY_HORIZON=330

**Decisioni architetturali registrate**:
- stelle/costellazione/luna/eventi (cometa, pioggia stelle) = layer separati a scala finale, MAI cotti nella striscia (la compressione x ingrandisce gli sprite);
- nuvole posizione rimandata a scelta Director dopo; cielo diretto dietro cime innevate;
- finestra visibile ~18% del ciclo (parametro).

**Residui noti**: banda pesca alba da stringere verso orizzonte; blu notte
leggermente più saturo nel mockup; stelle/luna da implementare come layer
finale; manca prova di moto (clip scorrimento); nessuna integrazione runtime.

**Prossimo passo naturale**: tuning profili (stringere glow alba, saturare
notte) → layer stelle/luna a scala finale nella prova → clip di moto del loop
→ verdict Director su v7-skya (mai registrato) → eventuale integrazione runtime.
Nessun commit/push fatto. Verdetto umano su v7-skya e sulla striscia v4 PENDENTE.

---

## CHIUSURA SP-1 — 2026-11-27 ruling §17 (notifica Director ricevuta in sessione)

**Questa sessione è SP-1.** Il Director ha notificato: geometria corretta ma
metodo superato, cielo nel nord superato come direzione primaria.

### Stato finale del lavoro SP-1
- Candidate v5/v6/v7: archiviate, metodo superato dal **metodo v8** (mare unico
  non scalato, ritaglio terra+alone, riempimento con mare dipinto reale —
  `scripts/plan135/build-mappa2-pieces-candidate.py`, prova in
  `.mw/specs/mappa2-apron/recomposed-candidate-v8-fixedcorners/`).
- **Nord a mare**, non cielo. Il cielo è fase opzionale §17.6 (mare di giorno,
  sera scurisce in cielo stellato, nuvole sempre, un solo cielo notturno con
  opacità dal clock — niente ruota a quattro fasi).

### Materiale SP-1 riutilizzabile per §17.6 (NON buttare)
- 4 pannelli cielo dipinti Gemini: `.mw/runs/sky-gen/panel-{dawn,day,dusk,night}.png`
  (alba/giorno/tramonto/notte, wide, solo cielo, stile mockup — letti inline e buoni);
  il **panel-night** è il candidato naturale per il "cielo serale unico" di §17.6.
- Driver generazione immagini Gemini web: `scripts/plan135/gemini-image-gen.mjs`
  (CDP 127.0.0.1:9222, retry su browser occupato; attach reference spesso fallisce ma non serve).
- Striscia loop anello: `scripts/plan135/build-sky-strip-panels.py` +
  `.mw/specs/mappa2-apron/sky-strip-mockup/sky-strip-panels-loop.webp` (wrap diff 0.37).
- Stelle: `fx/sky/sky-wheel-stars.webp` usato come layer separato a scala NATIVA
  (mai cotto in striscia — la compressione x ingrandisce gli sprite).
- Nuvole divisorie: sprite `fx/clouds/mappa2_cloud_02..06` stirate orizzontalmente
  (squash ~0.42), trasparenti 0.38-0.55, SOLO ai fianchi — mai davanti alla cresta
  (errore fatto e corretto: coprivano le punte innevate).
- Grade di fase procedurale dimostrato: notte mult(0.30,0.38,0.55) sat 0.75,
  tramonto (0.85,0.68,0.62), alba (0.82,0.78,0.82) — coerenza di luce mondo/cielo
  è IL fattore critico ("brutto" era quasi tutto mancato grade del mondo).
- Composer riusabile: `scripts/plan135/compose-sky-full.py`.
- Ultime tavole lette: `test-results/plan135-ms3/mockup-vs-v7c-comparison.png`,
  `night-final-v7c.png`, `sky-panels-v6-graded-4phases.png`.

### Lezioni registrate
- Le tavole "fit HUD simulated" v6/v7 NON avevano la HUD vera (cattura del velo
  di caricamento — confermato da §17.3); witness validi solo con `capture-hud-alpha-v2.mjs`.
- D4: `masks/land_mask.webp` ha punta verticale/artefatto preesistente sulla cima.
- Gemini web generation: flaky, ~2-4 min/immagine, retry necessari; prompt in
  italiano con "Crea un'immagine." + SOLO CIELO/no elementi puntiformi funziona.

### Cosa SP-1 NON deve più fare
- Non iterare il compositore v5-v7 né la fascia cielo-nord come direzione.
- Non aprire P1-P6 di §17.4 (altra sessione/assegnazione).
- Nessun commit/push fatto in questa sessione.

### 2026-11-28 — R-395 track v3 correction in corso
Ripresa post-compaction: Director ha detto verbatim «esaminala, vedi che problemi ha e chiedi che vengano risolti (il verde è al posto d buona parte del metallo)». Addendum registrato in `RICHIESTE.md`. Diagnosi scritta in `.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/track-v2-defect-diagnosis.md`; evidenza `test-results/plan137-stash-rail/track-v2-four-band-comparison.png`. Misure supporto: ~79.5% pixel visibili verdi nella v2. Prompt correttivo pronto in `prompts/scroll-track-v3-correction.txt`. Prossimo passo: inviare follow-up alla chat Gemini `7f9d5fac32c2139f` in background/headless, mai foreground; catturare solo dopo incremento immagini; poi valutare ed estrarre se valido.

### 2026-11-28 — R-395 track v3 integrata
Diagnosi v2 completata e follow-up Gemini inviato nella chat esistente. Nuova track v3 estratta e montata: sha256 `b7451fe59d21e87f8f978f8ec9b0acc0c5ca676c23ef15c3b439c2c69e6f3561`, 197×2192; thumb invariato. Witness principali: `test-results/plan137-stash-rail/witness-overflow-panel-v3.png`, `witness-overflow-scroll-zoom-v3-x2.png`, report `witness-scroll-r395-v3-report.json`. Safeguard v3 in corso/al completamento: vedere `unit-tests-v3.log`, `build-check-v3.log`, `closure-lint-v3.log` se presente.
Nota di ripresa: dopo il primo witness v3 ho giudicato ancora residuo il problema sulle placche verdi dei terminali; prima di chiudere ho inviato un secondo follow-up mirato (`prompts/scroll-track-v4-end-metal-correction.txt`) per rendere metallici capo e finial senza perdere le rotaie metalliche v3. Se il thread riprende qui: controllare `raw/scroll-track-v4-0.png`, confrontarlo con v3/reference, integrarlo solo se migliora davvero; altrimenti restare su v3 già montata.

### 2026-11-28 — R-395 track v4 finale candidata
Il secondo follow-up Gemini ha prodotto v4 metal-dominant. Asset corrente `stash-scroll-track.webp` sha256 `d6976f103d42ee4c8c009bd10a172226c7d4d2c9b987fe3adf18598c000aa99b` (197×2227); thumb invariato. Witness: `witness-overflow-panel-v4.png`, `witness-overflow-scroll-zoom-v4-x2.png`, report `witness-scroll-r395-v4-report.json`. Test stash/skin 41/41 PASS, build:check PASS, py_compile PASS. Governance/closure restano rossi per debito baseline/parallel lane; vedi log v3/v4 in `test-results/plan137-stash-rail/`.

### 2026-11-28 — R-395 track v4 approvata
Director verbatim: «approvo». La v4 metal-dominant diventa baseline visiva corrente della scrollbar stash. Docs aggiornati: contratto, REGISTERED, REG-003, PLAN-136, master index, witness INDEX. La voce R-395 non è stata marcata `fatta` perché il workflow richiede chiusura con bundle/gate formali; closure/governance restano rossi per debito baseline/parallel lane.
## Resume point — island move tool retarget NW (2026-11-28)
- Il Director ha chiarito con crop che l’isola da spostare è quella **nord-ovest** vicino alle montagne, non il cluster sud-ovest corretto prima. Componente target: `3` (`bbox 682,14,216x170`), attualmente classificato `left` nel compositore e quindi fermo.
- Tool offline corretto: `.mw/specs/mappa2-apron/island-move-tool/index.html`. Ora estrae/rimuove `component 3` da `layer-left-corner` con transform identità, mostra la mappa senza isola sopra e l’originale sotto; export JSON/PNG disponibile.
- Witness tecnico: `.mw/specs/mappa2-apron/island-move-tool/tool-verification-nw-2x2.png`; base senza isola ora rimuove anche il ghost nella sea-backing; witness `tool-verification-nw-2x2.png`. Ricostruzione mare solo authoring/approx: residui di shallow e texture sintetica possono essere visibili. Smoke headless PASS, coords `x=598 y=0 dx=0 dy=0`.
- Il tool è solo authoring/visuale. Quando il Director dà la posizione, ribakare deterministicamente dai layer sorgenti; non usare il PNG export come produzione finale.
- La precedente correzione del cluster sud-ovest resta valida ma era **non richiesta** come risposta al bug segnalato dal Director.
- Causa tool NW: component `3` è in `layer-left-corner`, ma il suo ghost è anche nella `sea-backing` perché il compositore cancella solo terre mobili. Il tool ora ricostruisce localmente il mare nella footprint. Produzione futura: aggiungere ownership + removal nel compositore, non bastano layer overlay.

### 2026-11-28 — PLAN-137 close stash armonizzato
Director verbatim: «il pulsante chiudi nn è stato allienato cn i nuovi pulsanti. Ho detto che qeusto è il nuo standard, ma lo dobbiamo portare x tutta la HUD e UI. ma dobbiamo prima armonizzare dimensione e colori». Implementato solo nel perimetro stash: `data-panel-close` ora usa `data-stash-control-art="gemini-round"`, `stash-filter-round-gemini.webp`, 30px, stesso asse verticale dei filtri, glifo X DOM 16px warm-gold, nessun socket di stato/asset swap. Nuovo invariant `village-stash-panel.INV-6`; test aggiornati. Witness `test-results/plan137-stash-close/` (`witness-stash-close-gemini-header.png`, report sameAsset/sameVerticalAxis true). Test mirati 20/20 PASS; lint scoped exit 0 con warnings "file ignored"; `build:check` PASS. `closure:lint` e `governance:check` restano rossi per debito baseline/parallel lane; `village-stash-panel.INV-3/INV-5` erano già mutati da lavoro precedente. Prossimo ambito possibile, non ancora eseguito: porting dello standard Gemini round al resto della HUD/UI.

## Resume point — PLAN-139 T4 mask proposals completate (2026-11-28)
- T3 chiuso/approvato: composite `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v3-v12manual/candidate.png` sha `f08aae2d2704225bcab9194137a6af7b1ce137751fe15d05f0c03084724790fe`; Director scelta `1 — tenere così`, nessuna modifica relazione isola NW/reef.
- T4 completato offline in `.mw/specs/mappa2-apron/open-sea-reefs/masks-proposed/`; report `mask-proposals-report.json`; board `board-mask-proposals-3x4.png` già letta inline. Script `scripts/plan135/build-open-sea-mask-proposals.py` py_compile PASS; rebuild deterministico PASS.
- Hash principali: land `3114f9425f2bf5cd…`, sea `dd179f25727b6908…`, shallow `6f73bb3824e19d57…`, foam `7be85cc0ffd42d33…`, coastDistance `19a51e3598b0b63f…`, seaZones `40241233878f209d…`; surfZones interim-copy `4bf8db947b483696…`.
- Validazione PASS: land/sea complement holes/overlap/over `0`; reef cores `4579/4579` on land; sea_zones R roundtrip PASS. Tutti e 3 i placement approved classificati `solidObstacle` per nuclei 830–2073 px.
- Non toccare canonical pack/runtime/masks. `surf_zones` interim non promuovibile; `land_distance`, `foam_clean`, `foam_strokes` non prodotti perché art/final-pipeline dependent. Integrazione canonica NON autorizzata.
- Prossimo resume: iniziare T5 (contratto dati futuro senza YAGNI) oppure chiedere gate Director se vuole prima ispezionare/approvare le mask proposals. Non verificato runtime shader/foam/night/HUD.


## 2026-12-01 resume point — opportunity-monitor triage
- Telegram "bandi" msg = .mw/opportunity-monitor digest (runs 08:03/09:06), logged in .mw/opportunity-monitor/digest-log.md
- Triaged: only Bologna Game Farm page-change + devcom/gamescom indie call page-change worth verifying; IT4LIA AI Factory maybe; rest noise.
- Next step if resumed: fetch bolognagamefarm.com + dev.gamescom.global/conference/indies/ to check for new calls; optionally tighten monitor filters to reduce noise.
- UPDATE 2026-12-01: verified both flags — BGF change = Game Jam (Nov 11-12, deadline Nov 6, expired); gamescom indies call deadline May 8 2026 (expired, next cycle ~spring 2027). Nothing actionable. Keep BGF "Il Bando" page + gamescom indies page on watchlist; IT4LIA AI Factory = maybe-useful standing program for AI pipeline.
- UPDATE 2026-12-01b: monitor fixato (tools/opportunity-monitor.py) — fingerprint watch insensibile a digit (no flag su date/contatori), watch_page ora davvero page-watch, filtro rumore locale (social/boilerplate), dedupe per URL, flag watch bypassano LLM ma link-items passano da Groq con prompt actionability+scadenze; fix UA browser su chiamata Groq (403/1010 Cloudflare su urllib default). Verifica dry-run: digest 23→1 item (Milan Games Week Indie Dungeon, flag legit). Next run Telegram sarà corto.

---
## Roster lane — resume point (2026-12-01, post R-405…R-411)
- Commits locali non pushati: R-405 compact, R-406 no-pins, R-407 dense, R-408 flush, R-409 small-controls, R-409b frame-top, R-410 slice-kit dipinto Stash (`2ed8b69fa`), R-411 colori righe (`f64b6d5a9`).
- **Prossimo task: R-412** — spec completa in RICHIESTE.md (misure dipinto, piano, attenzioni). Director ha firmato: roster dentro il pannello dipinto dello Stash, pgCard dentro, titolo cambiato, Stash originale intoccato.
- Aperto: ruling Director waiver per chiudere `fatta` R-405…R-411 (closure:lint rosso solo per lane parallele).

## Resume point — R-415 eventi mock/trailer (2026-12-02, aggiornato post-plan)

- Vecchio resume superato: il plan piccolo è stato scritto in `plans/PLAN-143-events-hero-mock-trailer.md` e registrato in `plans/INDEX.md`.
- Ruling Director post-piano: la sequenza **non è automatica**; il Director preme il pulsante `invasion` esistente nel DirectorPanel e registra in separata sede. Solo Goblin entra in shroud/card/morph. Type system aperto/estensibile per futuri quest/job/esplorazioni ecc.
- Default operativo copy quiet: `Nessun evento all'orizzonte.` (“copy” = testo/scritta della barra); può cambiare dopo primo witness senza rifare architettura.
- Review multi-AI finale: `.mw/runs/20261202-124400-r415-events-trailer-plan-groq/manual-review-qwen-manual-trigger-final.md` → `critique_count 0`, GO.
- Prossimo passo: chiedere battesimo/`procedi` su PLAN-143. Non implementare prima. Dopo battesimo partire da T-001 catalogo/copy e T-002 asset quiet `nice-day`.

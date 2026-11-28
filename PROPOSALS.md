# PROPOSALS

Candidati a regola. **Non sono canone**: li promuove solo il Director (`CANON.md` / `AGENTS.md` non si toccano da qui).
Soglia: pattern visto in almeno due contesti distinti o in due sessioni diverse.

## P-001 — Un claim di successo ha bisogno di un testimone che possa vedere, e di un blocco di chiusura (2026-10-14)

**Stato:** proposta, in attesa del Director.
**Pattern:** `.mw/runs/20261014-094734-invasion-verification/pattern-candidate.md` §1.
**Istanze (3 contesti):** R-056 mare 2026-09 · R-177 2026-10-08 · invasione `/game` 2026-10-13/14 (`.mw/bugs/20261014-verification-false-pass/bug.md`).
**Già coperto in parte da:** `context/recurring-traps.md` T-04 (claim percettivi: occhio nel browser reale, non solo metrica).

**Cosa si propone di aggiungere a T-04 (3ª istanza):**
1. Il testimone deve *poter* vedere ciò che si afferma. Browser pane `hidden` non lo è per animazioni; Playwright headless con frame sampling e contact sheet sì.
2. Dove il testimone non esiste, l'unico stato ammesso è `NON VERIFICATO`; un controllo che non ha girato è `NON ESEGUITO` (es. `tsc` fermo su errori di sintassi altrui).
3. Blocco di chiusura obbligatorio per modifiche a scene/animazioni: `Richiesto / Verificato con / NON verificato / Anomalie osservate`.
4. Un'anomalia osservata ha un esito, non una nota.

**Applicato 2026-10-14 (Director: «procedi, tocca entrambi»):** pointer al pre-flight delle trappole, valido anche senza invocare skill, in `AGENTS.md` (Workflow) e `CLAUDE.md`. Il testo delle clausole 1-4 in T-04 **non** è stato modificato: resta in attesa.

**Gap che il pointer affronta (1 istanza):** il pre-flight non scatta se non si invoca `mw-executor` — vedi pattern 2 e decisioni 1-2 del piano `.mw/plans/verification-false-pass-prevention.md`.

## P-002 — Sessioni parallele sullo stesso worktree: lo stato condiviso rompe le tue prove, non il tuo codice (2026-10-16)

**Stato:** **applicata** (Director «procedi» 2026-10-16) — operativa come T-13 in `context/recurring-traps.md` (letta in pre-flight via indice per superficie) + clausola esplicita in `AGENTS.md` §Workflow (sospetto-collisione su failure, mai commit scoped su worktree condiviso).
**Pattern:** `.mw/runs/learn-r199-20261016-092815/pattern-candidate.md` §A.
**Istanze (5+ contesti, una settimana):** verifier.json estraneo nella run dir di R-196 (hash stantii → BLOCKED) · kanban rosso su righe/bundle a metà scrittura di PLAN-035, R-198, R-202 · `safeguards.log` FORGED dopo il bundling · dev server killato mid-probe (`ERR_CONNECTION_REFUSED`) · HMR full-reload da edit paralleli → `Execution context destroyed` e hook test transienti in Playwright · `build:check` timeout sotto carico altrui.

**Cosa si propone (nuova trappola T-13 in `context/recurring-traps.md`):**
1. Su fallimento di safeguard/probe, prima `ls -la` su run dir e righe coinvolte: mtime recenti + autore diverso = collisione da riprovare, non bug da fixare.
2. Mai "aggiustare" righe/bundle/log di sessioni altrui (scrittura che collide con lavoro a metà); hash drift → `produceBundle --no-exec` invece di riesecuzione.
3. Probe riprovabili: flusso wrappato in retry+reload, resume su stato persistito (`getRun()` esiste → salta il launch), selettori-unione per superfici alternative, guard `?.` su `window.__idleVillageTestHooks` durante HMR.
4. Nessun commit scoped su worktree condiviso — le modifiche delle altre sessioni verrebbero catturate.

**Perché ora:** il ritorno del multi-agente (R-204: harness wave parallele, coordinator, agenti esterni) rende la coesistenza sistemica, non eccezione — la regola preventiva serve in pre-flight, non a posteriori.

## P-003 — Driver E2E contro un contratto mobile: testid/affordance/timing cambiano a ogni piano, e i driver mentono in silenzio (2026-10-16)

**Stato:** approvata dal Director (2026-10-16) → promossa a trappola T-14 in `context/recurring-traps.md`.
**Pattern:** `.mw/runs/learn-r200-20261016-114500/pattern-candidate.md` §2 + `.mw/runs/learn-r199-20261016-092815/pattern-candidate.md` (engine-semantics-vs-test-driver-clock).
**Istanze (3 contesti distinti, stessa famiglia):** R-199 — il gate `readyAt` su `submitCommand` ha rotto 5 file di test: i driver passavano tick stantii → comandi rifiutati in silenzio, run mai terminate · PLAN-040 T-003 — l'astrolabe è migrato da `quest-check-astrolabe` (docked) a `quest-check-overlay` in `#game-modal-root`: il selettore del driver non matchava più nulla, il check beat restava in hold 45s (`checkHoldMs`) invece di fallire chiaro · PLAN-040 chiusura — `generatedCatalog.bench`: il predicato `reachableFrom` seguiva 2 archi su 4 dell'engine (mancavano `node.next` e `combat.nextCleared`/`nextSurvivors`) → 22 falsi orfani deterministici; stessa famiglia lato unit-test: la prova statica resta indietro quando il contratto del grafo cresce.

**Cosa si propone (trappola T-14 in `context/recurring-traps.md`):**
1. Prima di fidarsi di un driver dopo un atterraggio parallelo, grep dei selettori/hook usati vs `src/` — un match zero è contratto cambiato, non bug di prodotto.
2. Scrivere i driver su affordance **semantiche e version-tolleranti** (`.da-tira`, `aria-label`, `data-drop-state`, hook `getRun`) con fallback, non su testid posizionali di una singola rev.
3. Un driver che fallisce deve produrre un errore diagnostico entro secondi, non attendere il timeout della guardia (45s di `checkHoldMs` mascherano un selettore morto): asserire "il controllo atteso esiste" prima di usarlo in loop.
4. Quando un contratto UI cambia, aggiornare nella stessa sessione **guida + selettori tabella + fallimenti noti** (`e2e_game_quest_lifecycle_guide.md`): la doc stale è il punto in cui il churn diventa invisibile.

**Perché ora:** con più piani in volo (R-199, PLAN-040, R-202) le affordance migrano di DOM-layer a ogni rev; senza disciplina i test E2E producono falsi verdi/falsi stalli più veloci di quanto si possa diagnosticare.

## P-004 — `page.evaluate(fn)` sotto tsx/esbuild: la closure non esiste nel browser (2026-10-16)

**Stato:** approvata dal Director (2026-10-16) → promossa a trappola T-15 in `context/recurring-traps.md`.
**Pattern:** `.mw/runs/learn-plan040-20261016-145000/pattern-candidate.md` §1.
**Istanze (2 contesti distinti):** `scripts/quest-theatre-playtest.ts` — nota inline già presente ("tsx compiles inner functions with helpers that don't exist in the browser") · `scripts/verification/attestEnv.ts` — helper R-189 con `page.evaluate(async () => {...})`: sotto tsx produceva `env: null` + `samples: []` silenziosi → INVALID_ENV su 5 obbligazioni del bundle PLAN-040.

**Cosa si propone (trappola T-15 in `context/recurring-traps.md`):**
1. `page.evaluate` riceve solo **sorgenti stringa** (`page.evaluate(SRC)`), mai closure, in qualsiasi script che possa girare sotto tsx/esbuild (`keepNames` wrappa le funzioni con `__name`, assente nel contesto pagina).
2. Un attestato fallito deve fallire rumoroso (`env: null` → errore esplicito del probe), non propagarsi come dato nullo fino al gate.
3. Fix già applicato a `attestEnv.ts` (DOM_PROBE_SRC/PROBE_INJECT_SRC/PROBE_REMOVE_SRC) — serve la regola per gli script futuri.

## P-005 — `vite preview` serve una build statica: il bundle stantio mente come un bug nel codice (2026-10-17)

**Stato:** proposta — 2 contesti distinti in una settimana.
**Pattern:** `.mw/runs/20261017-learn-ws0ws1-slot-drag-evidence/pattern-candidate.md` §"stale-preview-bundle".
**Istanze (2 contesti distinti):** (1) WS-0+WS-1 — `[swapdbg]` log emessi dal bundle :5179 ma rimossi dal sorgente: la suite falliva su un path già riscritto, diagnosi su codice fantasma finché `dist-playwright` non è stata ribuildata (dpr2 capture verde subito dopo). (2) WS-2 probe-port-collision — server preview su porta condivisa, pkill di un probe parallelo uccide il server della `verify:bundle` (exit_code=null su OB-03); cfr. observation.jsonl.

**Cosa si propone (trappola candidata, es. T-16):**
1. Prima di diagnosticare un failure su `vite preview`: `curl -s localhost:<port>/game | grep -o 'src/main.tsx\|assets/index-[A-Za-z0-9_-]*\.js'` — `src/main.tsx` = dev vivo, `assets/index-*.js` = build (confronta mtime con l'ultimo edit sorgente).
2. `preview:playwright` va ribuildato dopo OGNI edit sorgente toccato dalla prova; mai diagnosticare su un bundle la cui età non hai verificato.
3. Probe/spec usa una porta dedicata e dichiarata (`CAPTURE_BASE_URL`), mai la porta del bundle/verify condivisa.


## P-006 — La root servita deve essere l'artefatto, non la `index.html` di vite (2026-10-20)

**Stato:** proposta — 2 contesti distinti (stessa famiglia di P-005: «la superficie nel browser non è ciò che credi», meccanismo diverso).
**Istanze:** (1) `learn-plan047-preview` — `browser_preview` path-scoped: il proxy serve la `index.html` per gli asset → pagina bianca; fix usato: registrazione sulla ROOT + redirect-stub. (2) 2026-10-20 — `python3 -m http.server` sulla root del repo: serve la `index.html` di vite (moduli TSX irrisolvibili) → pagina bianca nella sidebar; fix usato: `--directory .mw/review/<round>/` + symlink per gli asset fuori albero. Entrambe: l'URL che l'utente apre deve risolvere **l'artefatto**, non la entry dell'app.

**Cosa si propone (trappola candidata):**
1. Prima di consegnare un URL al Director (preview, statico, lab): `curl -s <url>/` deve mostrare il markup dell'artefatto — se risponde `<script type="module" src="/src/main.tsx">` è la entry vite → pagina bianca garantita.
2. Server statici per artefatti: sempre `--directory <dir-dell-artefatto>` + symlink per asset esterni (http.server li segue); mai la root del repo.
3. Test dell'artefatto attraverso lo **stesso layer dell'utente** (DOM montato via proxy/screenshot headless), non solo `200` upstream.
4. Corollario (istanza odierna): «la pagina si aggiorna di continuo» su worktree condiviso = vite HMR che segue le scritture di sessioni parallele — verificare `find src -newermt` prima di diagnosticare; per test Director servire snapshot congelato (build + preview su porta dedicata) o la review page statica.

## P-007 — La metrica percettiva presa sull'ambiente sbagliato mente: preview ≠ dev server (2026-10-21)

**Stato:** **promossa → T-22** (`context/recurring-traps.md`, 2026-10-21, ruling Director «procedi»). 3+ contesti distinti nella stessa famiglia («il layer di verifica non è il layer dell'utente»): P-005 (bundle stantio, stato sbagliato), learn-20261020-2115 A (HMR churn, superficie in movimento), R-238 (ambiente sbagliato, timing non trasferibile).
**Pattern:** `.mw/runs/learn-20261021-1404/pattern-candidate.md` §A.
**Istanza:** R-238 Bug A — suite E2E su `vite preview` (build minificata) misurava pointerdown→medaglione 376-431 ms e passava; sul dev server :5173 usato dal Director lo stesso gesto costava 510-732 ms (`jsxDEV` ~5.5 s self-time, `startTransition` a bassa priorità, re-render pagina). Il test era verde sull'ambiente sbagliato e misurava un marker DOM anziché il paint percepito.

**Cosa si propone (estensione della famiglia P-005):**
1. Per bug di **latenza/percezione** la misura va presa sul runtime che esibisce il sintomo (dev server se il Director lavora lì); il preview build resta il runner della suite, ma la diagnosi e il signoff si fanno sul runtime dell'utente.
2. Misura l'elemento che l'utente vede, non il marker DOM più precoce disponibile — o fai coincidere i due (stesso `data-debug-*` sul nodo realmente visibile).
3. «Il test è verde ma il sintomo resta» non è un falso positivo da archiviare: è la discrepanza che indica il divario di layer — investiga dove i due ambienti divergono (instrumentation, scheduling, build).
4. Corollario tecnico (pattern B della stessa run): quando il commit React è il collo di bottiglia della latenza percepita, il feedback può comparire via DOM diretto sul subtree warm-mounted e cedere al vero render in `useLayoutEffect` pre-paint — handoff seamless, nessun re-render per la comparsa.

## P-008 — `localhost` risolve su due famiglie IP: un dev server bound su una sola produce «Failed to fetch» latched (2026-10-23)

**Stato:** proposta — 2 istanze nello stesso giorno (R-276 mattina e sera), stessa firma utente.
**Pattern:** `.mw/runs/learn-20261023-dynamic-import-latch/pattern-candidate.md`.
**Fix già applicato (config, non regola):** `server.host: '127.0.0.1'` in `vite.config.ts`.

**Cosa si propone (trappola candidata, famiglia T-17):**
1. Su `Failed to fetch dynamically imported module: …?t=<n>`: decodificare `t` (epoch-ms → `date -r`) e incrociare con le mtime dei file salvati in quel minuto — il modulo nominato è il top-level dell'`import()`, non il colpevole.
2. Verificare il bind, non solo la risposta: `curl -4` e `curl -6` su `localhost` — una famiglia refused mentre il browser può averla in cache = asimmetria da fixare sul `server.host`, non sul codice.
3. «Persistente nella tab» ≠ «persistente sul server»: l'`ErrorBoundary` latcha il transiente; il test di verità è un **contesto browser fresco**, non il reload ragionato.
4. Mitigazione opzionale da valutare: auto-reload una-tantum in `ErrorBoundary` sulla classe «dynamically imported module»/ChunkLoadError — nessuna modifica fatta, serve ruling Director.

**Nota operativa appresa:** `nvm use` può dichiarare successo lasciando `node` alla versione cache-hashed della shell — `hash -r` prima di riavviare processi pinati.


## P-009 — REF-CLEAN: la style-reference va ispezionata per firme/difetti prima dell'attach (2026-10-25)

Seconda occorrenza (prima: 2026-10-24 sessione goblin — già in
`observation.jsonl`). La kill-list del prompt non copre difetti presenti
nella reference: firma dipinta, watermark, bordo. Proposta: preflight
meccanico sulle ref — crop/scan dei 4 corner per testo/firme, e veto su ref
"sporche" nel pipeline di generazione. Oggi: regola manuale in
`scene_prompt_form.md` + trappola T-27. Un checker d'angolo (OCR-lite o
contrasto-localizzato) lo renderebbe automatico.

## P-010 — Gate di qualità visiva pre-ruling: l'agente filtra, il Director decide (2026-10-30)

**Stato:** proposta — n-esima occorrenza segnalata dal Director («questo errore è successo troppe volte»), istanza odierna: visual-fork peak-clouds giro 1 rigettato (`nessuno`) perché le 3 opzioni erano sub-soglia (B coperta amorfa, C invisibile, A adesivi in fila).
**Pattern:** il visual-fork gate (v35) prescrive *cosa* sottoporre ma non un *pavimento di qualità*: l'agente ha usato il Director come filtro di qualità invece che come decisore tra candidati validi.

**Cosa si propone:**
1. **Self-witness prima del ruling**: nessun candidato visivo viene presentato senza che l'agente l'abbia renderizzato e *guardato* (screenshot letto, non solo generato) — estende T-04 dal claim alla fase di proposta.
2. **Autocritica obbligatoria a voce**: ogni opzione arriva al Director con la critica più forte già scritta dall'agente; se l'autocritica dice "scarso", si itera prima di presentare — il ruling non è il filtro qualità.
3. **Asse di variazione onesto al giro 2**: se il rigetto può dipendere da un asse non variato (materia, scala, palette), il giro 2 dichiara l'asse e lo varia — non ri-proporre la stessa materia riarrangiata.
4. Sede naturale della regola: estendere il gate v35 / `visual-fork-card.md` con un campo `self_critique` per opzione, o una trappola dedicata in `context/recurring-traps.md`. La promozione resta del Director.

## P-011 — Trappola "omitted-image blind claim" (proposta per recurring-traps)

**Motivo:** in R-309 le chiamate `read` su screenshot hanno ripetutamente
restituito «Images omitted (exceeded trailing-image cap)» — l'immagine non è
mai entrata nel contesto — e l'agente ha comunque dichiarato «completo»/
«accettabile» su stati mai visti. Falsi positivi visuali beccati dal Director
(muro non chiuso, torri parziali) → fiducia erosa. Variante strutturale di T-04:
il "witness" deve vedere l'immagine NEL SUO CONTESTO, non solo averla generata.

**Proposta di regola (T-14?):**
- Se il tool omette l'immagine, il claim visivo è INVALIDO: dichiarare
  «non ho potuto vedere lo screenshot» e ridurre il payload (meno tile,
  crop, una immagine alla volta) finché non renderizza.
- Ogni claim su scena/UI/anima/asset cita il file screenshot effettivamente
  visto; se l'output dice "omitted", il claim non esiste.
- Divergenza file-vs-render (browser cache webp stesso URL) va sciolta prima
  di qualsiasi discussione visiva con l'utente.

Fonte: `.mw/runs/r309-village-plates/pattern-candidate.md`

## P-013 — PASS strutturale ≠ fedeltà al golden: metriche verdi su un risultato visivamente diverso (2026-11-19)

**Candidata a trappola T-30** (registrata in `context/recurring-traps.md`); proposta citata in `context/DECISION_LOG.md` 2026-11-19.

**Pattern.** La verifica meccanica della conversione mockup→componente può dare tutti i gate verdi (PASS strutturale, Δ metriche nei bound) mentre il rendering è visivamente diverso dal golden approvato — colori riportati in modo errato, materiali appiattiti, ornamenti mancanti. Le metriche aggregate **non sono una prova di fedeltà**: un gate verde prova solo le asserzioni che misura, non "è uguale al golden".

**Contromisura.** Ogni claim di fedeltà al golden richiede confronto visivo per-regione su ritagli a pari composizione + testimone che guarda davvero l'artefatto (T-04); mai "i numeri sono a posto" come chiusura. Le metriche per-materiale (mediana + inviluppo di contrasto) segnalano, non bocciano. Fonte: `.mw/runs/20261119-learn-golden-fidelity/pattern-candidate.md` (learn R-361/PLAN-127).

## P-014 — Selettore imperativo orfano: il patch DOM punta al markup del predecessore (2026-11-18)

**Stato:** proposta — 2 istanze nella stessa superficie (warm node introdotto per R-238 come workaround, poi orfano del sostituto C1Medallion in R-359).
**Pattern:** `.mw/runs/20261118-r359-learn/pattern-candidate.md` §"stale-imperative-selector".
**Istanze:** (1) `CustomDragOverlay` patchava `querySelector('image')` — elemento SVG del `WanderlustMedalOverlay` ritirato — mentre `C1Medallion` renderizza `<img>` HTML: il flip del warm node non girava mai → overlay sempre col portrait di `residentsById[0]` (Spaccaculi). (2) Stessa classe: il warm node stesso era nato come patch imperativa (R-238) — ogni patch-by-selector verso markup altrui eredita il rischio.

**Cosa si propone (trappola candidata):**
1. Quando un componente viene sostituito da un altro con markup diverso, grep dei selettori imperativi che puntano al suo subtree (`querySelector('image'|'img'|'.classe-figlia')`) e aggiornamento obbligatorio.
2. Test di regressione che monta il componente reale e asserisce l'effetto del patch — il selettore nullo non deve passare in silenzio (INV `custom-drag-overlay.INV-2` come modello).

## P-015 — Il probe che viola la tolleranza d'input misura il vincolo, non la feature (2026-11-18)

**Stato:** proposta — 2 istanze nella stessa sessione.
**Pattern:** `.mw/runs/20261118-r359-learn/pattern-candidate.md` §"probe-input-tolerance false-negative".
**Istanze:** (1) Probe estrazione: `move -250px` prima del release durante press-and-hold con `EXTRACTION_HOLD_MOVE_TOLERANCE_PX=7` → sequenza cancellata → `flights:0` diagnosticato come "volo assente" (bug fantasma, un ciclo di diagnosi sprecato). (2) Click-assign: misure di latenza con timing noise pre-fix lette come regressioni.

**Cosa si propone (trappola candidata):**
1. Prima di scrivere un probe su una feature gestuale, leggere i vincoli d'input del componente (hold ms, tolerance px, debounce) e codificarli nel probe come assert espliciti.
2. Un `flights:0`/`null` del probe è un dato del probe, non del sistema: rieseguire col vincolo rispettato prima di dichiarare il bug (T-04 complementare: il witness deve guardare la feature, non il suo stesso artefatto).

## P-016 — Commit su worktree condiviso: index temporaneo + commit-tree, mai `git commit` nudo (2026-11-18)

**Stato:** proposta — tecnica usata in R-359 (commit `db93d793`/`d4614cf9`: 23 file propri, 0 file R-357, index altrui intatto).
**Pattern:** `.mw/runs/20261118-r359-learn/pattern-candidate.md` §"shared-worktree temp-index commit".
**Istanze:** sessioni parallele R-357/R-359 sullo stesso worktree: index con 107 file staged di R-357 + file entangled (mie righe + loro nello stesso file).

**Cosa si propone (complemento operativo di T-13):**
1. `GIT_INDEX_FILE=/tmp/x git read-tree HEAD` → `git add` dei file puliti → per i file entangled blob "HEAD + mie righe" via `hash-object -w` + `update-index --cacheinfo` → `write-tree`/`commit-tree`/`update-ref`.
2. Dopo il commit riparare le entry stantie dell'index reale sui propri path (`git reset HEAD -- <paths>`) — `git checkout HEAD --` durante cerimonie (red-first) sporca index+worktree.
3. `commit-tree` non esegue i git hooks: registrarlo nel ledger (governance:check saltato consapevolmente).

## P-017 — `all:unset` su bottone skin-scope lascia vivo il `::before` (streak su antenato posizionato) (2026-11-21)

**Stato:** proposta — fix in `HudRealVictoryReward.tsx` + `skinScope.css` (INV:hudreal-victory-reward.INV-7).
**Pattern:** `.mw/runs/20261121-victory-fix/pattern-candidate.md`.
**Istanze:** R-244 (`[data-belt-rows]`), R-357 victory report (`[data-victory-report]`) — 2 contesti distinti, stessa trappola.

**Cosa si propone (trappola candidata):**
1. `all: 'unset'` inline NON neutralizza gli pseudo-elementi: le regole su `::before/::after` sopravvivono sempre allo strip.
2. `all:unset` riporta anche `position` a `static` → il `::before` assoluto del materiale base si ancora all'antenato posizionato più vicino (zona scroll `position:absolute`) e dipinge una fascia fuori dal bottone — un "rettangolo strano" visibile solo in runtime.
3. Sotto `.skin-scope`, interattivi che non devono portare struck-bronze vanno esentati via attributo di scope (convenzione `[data-belt-rows]`/`[data-victory-report]`), mai affidandosi a `all:unset`.

## P-018 — Decorazione prima della geometria: «incremento» che manca il mandato spaziale centrale (2026-11-27)

**Stato:** proposta/pattern-candidate — istanza PLAN-137/R-392, collegata alle istanze storiche T-04/T-05/T-30 di falsa chiusura visiva.
**Pattern:** `.mw/runs/learn-plan137-reframe-sky/pattern-candidate.md` §`geometry-before-atmosphere`.

**Istanza.** Il Director aveva chiesto di unire reframe mappa e cielo («diminuire a 0,9 il continente, e sopra invece di aggiungere mare aggiungiamo il cielo»). L'esecuzione ha prima implementato cielo/stelle/scia nella maschera mare esistente e solo dopo ha iniziato T16-A/B + compositore offline. Il primo confronto col mockup approvato non era stato prodotto; quando creato, la candidate v4 è risultata respinta per cuciture, transizioni sintetiche, isole sospese, ghosting e assenza di fit `/game` con HUD.

**Cosa si propone (trappola candidata o estensione T-04/T-05):**
1. Se il mandato è geometrico/strutturale, nessun effetto decorativo conta come avanzamento del mandato finché geometria, ownership layer e remap coordinate non sono almeno congelati.
2. Il primo witness visivo di una candidate strutturale deve essere il confronto con baseline/mockup approvato a pari scala; una candidate isolata è incompleta per definizione.
3. «Primo incremento» deve elencare i mandati espliciti scoperti nella stessa risposta in cui si dichiara completato.
4. Quando due piani canonici si intersecano, scrivere una sezione/contratto ponte con owner e acceptance prima di implementare; non improvvisare il confine.

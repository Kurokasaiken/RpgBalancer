---
id: PLAN-135
title: /game — vista di partenza libera dalla HUD con una cornice di mare/coste dipinta (apron)
status: draft
request: R-387
date: 2026-11-25
surfaces: [/game, PixiWorldMap, mappa2 asset pack]
traps: [T-01, T-04, T-13, T-25, T-26, T-27, T-28, T-32, T-33, T-34]
contracts: [pixi-world-map (INV-10 Mode B-amend, INV-11 Mode B-amend, INV-12 Mode B-add)]
---

# PLAN-135 — Vista di partenza libera dalla HUD: apron dipinto attorno a mappa2

> **CORREZIONE MASTER — Director ruling 2026-12-03 (vincolante, pregiudica ogni riga del piano che cita la sorgente):**
> il master canonico di riferimento è **`layers/base_flat.nocanopy.hi.webp`** (5504×3072) — «la mappa che
> adesso c'è in /game, che non ha quel quadrato bianco». **`base_flat.nocanopy.hiraw.webp` NON è il master**:
> contiene artefatti di generative-fill cotti (il quadrato lattiginoso nella laguna SE hi x3800–5100
> y1800–2900, alberi subacquei, mare sovra-brillante). Le caustiche sono effetti overlay del gioco, non
> vanno cotte nel base («D è il peggiore, non ci deve essere quel biancore» — il fix donor-texture iter4 è
> morto, mai reintegrarlo). Ogni uso di hiraw come piatto/riferimento va considerato nullo: le tile/strisce
> generate condizionate al bordo hiraw vanno rigenerate con piatto hi. Nessuna cura tonale a posteriori
> (ruling Director: «non ha alcun senso») — si rigenera dalla sorgente giusta, punto. Nota layering /game:
> il layer `sea` (`Mare*.webp`) è disegnato SOPRA `base_flat`, ecco perché il quadrato non si vede in gioco.

## 1. Il problema, misurato

A riposo la barra risorse/giorno copre la cima delle montagne e la cascata. Il dipinto mappa2 è 2752×1536
(~16:9): a cover fit riempie lo schermo e la terra arriva a y = 44 dal bordo alto. Per tenere la terra
dentro l'area libera (sotto le barre in alto, sopra la nav) lo zoom deve scendere e lo schermo mostra
**oltre il bordo del dipinto**. Quanto, misurato con `placeGameHud` reale + bbox del continente
(x 656–2343, y 44–1269), gap 8 px:

| finestra | zoom fit | serve sopra | serve ai lati | serve sotto |
|---|---|---|---|---|
| 1280×720 | 0.427 | 179 | 247 | 0 |
| 1366×768 | 0.466 | 160 | 214 | 0 |
| 1440×900 | 0.574 | 122 | 3 | 0 |
| 1536×864 | 0.544 | 131 | 159 | 0 |
| 1920×1080 | 0.721 | 88 | 80 | 0 |
| 1920×1200 | 0.819 | 72 | 0 | 0 |
| 2000×1024 (finestra Director) | 0.675 | 97 | 229 | 0 |
| 2560×1440 | 0.970 | 81 | 67 | 0 |
| 2560×1080 / 3440×1440 (21:9) | 0.72 / 0.97 | 88 / 81 | 524 / 521 | 0 |

(px di mondo 2752; script di misura: T1.) Le barre Eventi in alto a destra (R-386, in corso) non sono
ancora nel calcolo: T1 le include leggendo gli ingombri da tutto il chrome fisso.

Conclusione: **serve dipinto vero oltre il bordo** — ~200 px sopra e 250–560 px ai lati, niente sotto.
Nessuna regolazione di camera lo evita (sul 16:9 non c'è margine di pan), e il mare generato dal
motore non può continuare coste e scogliere che il dipinto taglia.

## 2. Perché il tentativo del 2026-11-25 è fallito (rivertito)

1. **Problema mai quantificato.** Ho cambiato camera e asset senza misurare quanto dipinto serviva a
   ogni finestra: la tabella sopra mancava. Il fallimento ai lati (ultrawide, finestra del Director)
   era prevedibile dal primo giorno.
2. **Un solo testimone.** Verificato quasi sempre a 1920×1080 di giorno; il Director usa ~2000×1024.
   Il contratto del fit (`game_map_fit_contract.md`) elenca già i viewport target 1280–3440 — ignorato (T-04).
3. **Contro una trappola nota.** T-01: «MAI risolvere allargando la decorazione: sposta la soglia e
   aggiunge cuciture». È esattamente ciò che ho fatto (margine di mare + striscia + plate generato).
4. **Rattoppo a catena (T-32 regola 5).** >10 patch sulla cucitura del mare senza convergenza, invece di
   fermarmi alla terza e cambiare approccio.
5. **Layer non attribuito prima del fix (T-33).** Gli archi sopra la montagna li ho prima attribuiti al
   dipinto, poi alle mie strisce: erano il velo deep-sea che `seaMargin > 0` accende *dentro* il canvas
   (420 px, sfoca il dipinto). Il marrone nella baia erano i fogli `fx/game-grade-*` fissi nel mondo.
6. **Accoppiamenti nascosti scoperti uno alla volta.** Il dipinto è replicato in ~15 asset per posto
   (base hi/2752/tasselli, Mare, maschere costa/schiuma/zone, chiome+manifest, grade, mountain
   shade/clarity, notte, bioluminescenza, regioni). Spostare terra richiede di spostarli tutti.
7. **Prototipi non rappresentativi.** Le prove in Python (senza grade, notte, effetti, HUD) sono state
   approvate e poi tradite dal motore.
8. **Fuori richiesta.** Il Director ha chiesto la parte in alto a destra; ho toccato mare, chiome, maschere,
   tasselli in serie senza ri-chiedere.

Questo piano evita tutti e otto: misura prima (§1), matrice di testimoni fissata prima del codice (T7),
nessuna terra spostata (gli angoli restano dove sono, come chiesto), dipinto vero invece di mare
generato, un solo pezzo d'arte nuovo con gate del Director.

## 3. La soluzione: apron dipinto, canvas intatto

Raccordo nord (R-392): [PLAN-137](../../../../plans/PLAN-137-hud-night-11.md) richiede una prova del cielo stellato separato dalle nuvole dietro la cresta. Riusa questo fit e questa cornice; non autorizza spostamento di terra o sostituzione del dipinto originale.

- Il canvas 2752×1536 e **tutti** i suoi asset restano byte-identici: POI, maschere, regioni, tasselli,
  grade, notte. Nessuna coordinata cambia.
- Si aggiunge un **apron**: una cornice dipinta *attorno* al canvas (coordinate negative / oltre 2752),
  ottenuta per outpainting del dipinto approvato. L'outpainting conserva i pixel originali, quindi al
  bordo la continuità è per costruzione: scogliere e isole tagliate vengono completate, il mare continua.
- Il motore disegna l'apron sotto il canvas e lo tratta come «mare dipinto»: grade e notte estesi per
  clamp del bordo dei fogli (stessa luce del canvas), velo deep-sea **mai** dentro il canvas.
- La camera: fit sulla terra dentro l'area libera (ingombri letti dal chrome fisso reale), pan limitato
  all'apron, **il fit è il massimo zoom-out** (ruling Director), MAPPA → fit.

`visual-fork: skipped — rappresentazione unica: continuazione del dipinto approvato (look 2026-11-10); la
scelta estetica è il gate del Director sull'immagine generata (T3) — PLAN-135 §3`.

## 4. Decisioni aperte (Director, prima di T2)

- **D1 — Finestre da coprire.** (a) fino a 16:9/16:10 + finestra del Director → apron sopra 200, lati 260,
  sotto 0; (b) anche ultrawide 21:9 → lati 560 (≈ +40 % di dipinto ai lati).
  **Decisa 2026-11-26 (Director: «Sì, anche 21:9») → (b): apron sopra 200, lati 560, sotto 0 (px di mondo 2752; ×2 nella sorgente hi).**
- **D2 — Chi genera l'apron.** Il dipinto è 5504×3072 (sorgente hi): Gemini via web esce a 1024×572, troppo
  basso per una cornice che si vede a riposo. Ruling 2026-10-27: gli asset li genera il Director. Proposta:
  il Director con uno strumento a piena risoluzione (es. espansione generativa); io preparo canvas
  espanso, maschera e prompt. In alternativa Gemini a strisce, con rischio di stili diversi tra strisce.
  **Decisa 2026-11-26 (Director: «Gemini a strisce») → coda `scripts/gen-mappa2-sprite.mjs`, strategia in T2.**
- **D3 — Schiuma animata sulle coste dell'apron.** Le coste del canvas hanno schiuma animata, quelle
  dell'apron no (solo dipinta). Proposta: accettare per ora; human-eye in T7 decide.

## 5. Task

**T1 — Misura riproducibile e funzione pura del fit** (codice; nessun cambio visivo)
- `src/ui/idleVillage/pixiSpike/restingFit.ts`: funzione pura `restingFit({ viewport, chromeRects,
  landBounds, apron })` → `{ zoom, panX, panY, apronNeeded }`. `landBounds` calcolato una volta dal
  dipinto (componente di terra principale di `Mare.v2.webp`) e salvato in config, non scritto a mano.
- Gli ingombri del chrome fisso si leggono dai rect reali di `[data-hudslot]` (time, resources, nav,
  eventi R-386 quando c'è), non da un elenco di barre.
- Test unit `tests/unit/idleVillage/restingFit.test.ts`: tabella §1 come fixture; per ogni viewport
  target, terra ∩ chrome = ∅ e rettangolo visibile ⊆ canvas + apron (rosso finché l'apron è 0 su D1).
- Uscita: `apron.json` con le misure sopra/lati per la scelta D1.

**T2 — Pacchetto per l'outpainting** (dipende da D1, D2)
- Da `layers/base_flat.hi.webp` (5504×3072, con alberi): canvas espanso con i bordi D1 ×2, maschera dei
  bordi trasparenti, riferimento della costa vicina. Prompt registrato (T-26 registro stile verbatim, T-27
  riferimento pulito, T-28 semantica): completare scogliere e isole tagliate, mare che continua i toni del
  dipinto, l'ultimo ~30 % verso l'esterno solo acqua aperta, niente terra nuova notevole, niente testo.
- Strisce Gemini (D2): l'uscita è 1024×572, quindi si lavora a 1× (2752) e l'apron avrà la risoluzione del
  canvas 1× (a riposo lo zoom è 0.43–0.97: sufficiente; zoom alto sull'apron = sfocato, vedi §7).
  Ritagli 1024×572 che contengono il dipinto e il vuoto da riempire: sopra ~5 ritagli (372 px di dipinto +
  200 vuoti, sovrapposti di 256 px), ogni lato ~4 ritagli (464 di dipinto + 560 vuoti), angoli compresi:
  ~13 chiamate + rifacimenti. Ordine: prima gli angoli, poi i tratti tra loro, ogni ritaglio porta anche la
  parte già generata del vicino (ancora di stile, una immagine per giro).
- Gemini ridipinge tutto il ritaglio: si tiene SOLO la parte vuota, unita al canvas originale con una
  sfumatura di 24 px sul bordo; le sovrapposizioni tra strisce si fondono con sfumatura lunga.
- Precondizione T-34 (una finestra Canary aperta, anche ridotta a icona) dichiarata al Director prima di
  lanciare; conteggio delle immagini nuove (T-25); mai finestre in primo piano.

**T3 — Gate dell'immagine** (automatico + Director)
- Script di verifica per striscia e per il risultato unito: dimensioni esatte; continuità al bordo del
  canvas (differenza di tono sulle righe di giunzione ≤ soglia misurata dentro il dipinto); giunture tra
  strisce senza salto di tono; anello esterno = acqua (maschera colore). FAIL → nuova generazione, non
  ritocco (T-32).
- human-eye: il Director approva l'apron su un montaggio a riposo alle viewport D1. Baseline registrata
  (path + sha256) in `.mw/specs/mappa2-apron/`.

**T4 — Asset dell'apron** (script, `scripts/build-mappa2-apron.py`)
- Dall'immagine approvata: 4 strisce (sopra, sinistra, destra, sotto se serve) a 1× e la maschera
  terra/mare dell'apron. Niente rettangolo pieno (budget GPU: il canvas resta il grosso). Dimensioni e
  posizione in `manifest.json` (`apron` = rect in coordinate di mondo).
- Le strisce includono una fascia di sovrapposizione col canvas solo per il controllo di continuità
  (T7), non disegnata.

**T5 — Motore** (`PixiWorldMap.tsx`, superficie contrattata)
- Disegna le strisce dell'apron sotto il canvas; sea pattern e schiuma limitati dalla maschera dell'apron
  (oggi fuori dal canvas lo shader considera tutto mare).
- Grade del giorno e piani notte estesi sull'apron per clamp del bordo dei fogli (stessa luce del canvas,
  la notte scurisce anche la cornice).
- Velo deep-sea **mai** dentro il canvas; oltre l'apron il deep-sea resta irraggiungibile (pan limitato).
- Margini asimmetrici (sopra/lati ≠ sotto) per non toccare il fogliame di primo piano in basso.

**T6 — Camera su /game** (`game-mappa2.tsx`)
- Fit = `restingFit` (T1) con i rect del chrome; massimo zoom-out = fit; pan limitato all'apron; MAPPA →
  fit. I pannelli flottanti non entrano nel calcolo (contratto del fit §3).
- Mobile (`isMobileFitViewport`, telefono/landscape miniatura) invariato: fuori scopo.

**T7 — Testimoni** (headless, nessuna finestra in primo piano; porta 5197, Node 22)
- Matrice fissata prima del codice: le 11 finestre §1, 21:9 incluso (D1 = b) × giorno/notte × riposo,
  + zoom 2× sui quattro angoli e sul bordo alto.
- Metriche pre-registrate: (a) terra ∩ chrome a riposo = 0 px (dai rect DOM + proiezione del bbox);
  (b) nessun pixel oltre canvas+apron sullo schermo; (c) cucitura: differenza media di luminanza tra le
  4 righe del canvas e le 4 dell'apron al bordo ≤ soglia misurata sulle righe interne del dipinto;
  (d) canvas a riposo pixel-identico al canvas attuale nelle zone non coperte dall'apron (nessun asset del
  canvas cambiato: `git diff --stat public/assets/world/mappa2` = solo file nuovi).
- human-eye: montaggio affiancato prima/dopo per finestra, consegnato al Director.

## 6. Contratto di chiusura

`.mw/runs/plan135-game-map-apron/verification.json` → `npm run verify:bundle` → `bundle.json`, citato dalla
voce `fatta` di R-387.

| id | tipo | blocca | verifica |
|---|---|---|---|
| OB-1 | state | sì | `npm run test -- tests/unit/idleVillage/restingFit.test.ts` verde (fixture §1, red-first registrato prima di T6) |
| OB-2 | state | sì | `npx playwright test -c playwright.dev-server.config.ts tests/e2e/idleVillage/gameMappa2.spec.ts -g camera` verde con INV-10 emendato (fit = massimo zoom-out, terra fuori dal chrome) e INV-11 (MAPPA → fit) |
| OB-3 | state | sì | INV-12 nuovo: «il canvas non è mai velato; l'apron segue grade e notte» con test `// INV:pixi-world-map.INV-12` in `mappa2ApprovedLook.test.ts` |
| OB-4 | evidence | sì | metriche T7 (a)(b)(c)(d) PASS a ogni finestra della matrice, giorno e notte; NOT_COMPARABLE ≠ PASS |
| OB-5 | human-eye | sì | approvazione Director dell'apron (T3) e del montaggio finale (T7) |
| OB-6 | state | sì | `npx tsc --noEmit -p .` + `npm run test -- tests/unit/idleVillage/mappa2ApprovedLook.test.ts` verdi |

Living contracts: INV-10 e INV-11 di `pixi-world-map` → **Mode B-amend** con `redfirst:retire` e
`source_ref: R-387` (R-331 superato dal ruling 2026-11-25); INV-12 → **Mode B-add** con
`npm run sync:bug -- --component pixi-world-map --source-ref R-387` + `redfirst:record`.
Trappole riapplicate a chiusura: T-01 (nessun mare generato a riposo: il fit vive sull'apron dipinto),
T-04 (testimoni T7), T-13 (worktree condiviso: commit solo dei file di questo piano), T-32/T-33.

## 7. Fuori scopo (YAGNI)

Spostare o ridisegnare terra del canvas; cambiare posizione/dimensione della HUD; apron ad alta
risoluzione nei tasselli per lo zoom (si valuta dopo T7 se a zoom alto sull'apron il Director vede sfocato);
mobile.

## 8. Emendamenti della fase di clarification (2026-11-26, artifact r001)

Questa sezione è normativa e prevale su qualunque frase precedente in conflitto.

1. **Gate bottom/side prima della generazione.** T1 emette prima un feasibility report per viewport:
   bottom-required world-px e side-required world-px calcolati dai rect live del chrome fisso. T2 è
   hard-gated su `bottom-required = 0` e `side-required ≤ 560` per **ogni** viewport approvato, 21:9
   incluso. Qualunque eccezione è stop globale e ritorno al Director; non esiste procedere su un subset.
2. **Eventi R-386.** “Presente” significa nodo visibile `[data-hudslot="events"]` con rect non nullo a
   `/game` a riposo nel branch sotto test. Se assente, T1 registra coverage gap; OB-4 non può passare
   finché il rect non esiste ed è misurato, oppure il Director waived esplicitamente quella copertura.
3. **Fit runtime.** `restingFit` è ricalcolato live su mount/resize e al cambiamento dei rect osservati
   degli HUD slot. `apron.json` congela il worst-case chrome envelope per viewport/slot; se chrome futuro
   fa superare il fabbisogno oltre l'apron, il test contrattuale fallisce e il piano si riapre.
4. **Clamp camera.** L'invariante è `visible frame ⊆ canvas ∪ apron` a ogni zoom/pan: clamp del frame,
   non del centro. L'orlo dell'apron non deve mai essere visibile come confine verso vuoto/deep-sea.
   Nessun mare procedurale è fallback visivo oltre l'apron. 21:9 è il target certificato più largo;
   finestre più larghe sono fuori certificazione, ma non possono mostrare vuoto: la camera zooma oltre il
   fit HUD-free piuttosto che rivelare fuori-apron.
5. **BBox terra.** Il vincolo hard del fit è la componente continente principale. Isole ed elementi di
   angolo/foreground non sono hard-constraints del fit, ma restano testimoni human-eye in T7; se il
   risultato visivo li nasconde in modo inaccettabile, T7 fallisce e torna al Director.
6. **Metrica cuciture pre-registrata.** Prima di T2 l'artefatto esecutivo deve congelare: maschera di
   campionamento (path+sha256), formula percentile, larghezza/orientamento strip, coordinate dei join e
   soglia. Baseline: delta di luminanza media assoluta tra strip adiacenti da 4 px dentro il dipinto
   originale vicino alle transizioni costa/mare; join canvas/apron e strip/strip devono restare entro la
   soglia del 95° percentile congelato.
7. **Banda esterna acqua.** Il 30% esterno della profondità dell'apron è acqua aperta stretta. Le
   continuazioni di scogliere/isole tagliate possono stare solo nel 70% interno e devono arrivare a
   presenza visibile zero prima del confine della banda esterna. Controllo automatico pre-gate con
   maschera acqua/terra e connected components a costanti congelate + approvazione human-eye finale.
8. **Nessuna terra indipendente nuova.** Pre-gate automatico: qualunque componente terra/oggetto
   nell'apron che non interseca la zona di continuazione adiacente al canvas e ha area ≥64 world-px²
   oppure lato massimo bbox ≥8 world-px è hard-fail; componenti minori sono flaggati per review umana.
   Le costanti esatte vanno congelate prima di T2.
9. **T3 hard gate e granularità.** Il Director approva il composito finale, con difetti annotati per
   striscia/giunzione. Un rifiuto rigenera il più piccolo insieme di strisce/giunzioni implicato, non
   automaticamente tutto l'apron; il contatore T-32 è per striscia/giunzione. T4+ non parte finché T3
   human-eye è registrato in `.mw/specs/mappa2-apron/` con path+sha256.
10. **Canary/T-34.** L'automazione può usare/lanciare Canary solo in background o hidden (`open -g -j`),
    mai foreground/focus. Una finestra hidden/minimized è ammessa solo perché T-34 richiede window count
    non zero per creazione tab fail-closed. Il Director interviene manualmente solo per login/bootstrap.
11. **Riferimento stile.** Non esiste un prompt generativo originale preservato e recuperabile per il
    look 2026-11-10. Fonte autorevole: dipinto approvato + `src/ui/idleVillage/config/mappa2ApprovedLook.ts`.
    T2 deve scrivere il prompt di outpainting verbatim, registrarlo con path+sha256 prima della
    generazione e usare il dipinto/bordi originali come riferimento visivo pulito.
12. **Zoom/risoluzione apron.** L'apron 1× è limite accettato. I testimoni 2× di T7 sono human-eye per
    cuciture/artefatti, non metrica quantitativa di sharpness. Tile apron hi-res sono follow-up separato.

## 9. Emendamenti del round 1 di dibattito (artifact r002)

Questa sezione prevale su §8 e su ogni frase precedente in conflitto.

1. **T1.5 — Feasibility freeze obbligatorio.** Dopo T1 e prima di qualunque chiamata generativa si produce
   `.mw/specs/mappa2-apron/feasibility.json` (git-tracked, sha256 registrato) contenente: rect live degli
   HUD slot per viewport, fabbisogno top/left/right/bottom, slack rispetto a top=200/side=560/bottom=0,
   `frameClampMinZoom`, slack del frame dentro l'apron, event-bar rect o assenza esplicita, costanti e
   script sha delle metriche sotto. Nessuna generazione parte senza questo file.
2. **Events bar come gate di spesa.** Se `[data-hudslot="events"]` non è presente come rect visibile non
   nullo dopo due animation frame a riposo, la feasibility è `INCOMPLETE_EVENTS`; perfino la pilot strip è
   bloccata salvo waiver esplicito del Director. Se presente, qualunque fabbisogno `top>200`, `side>560`
   o `bottom≠0` è stop globale. Headroom sotto 24 world-px non blocca da solo ma deve essere riportato al
   Director come rischio prima della spesa.
3. **Fit/clamp math.** Sia `zLand` lo zoom massimo che tiene la terra principale fuori dal chrome e
   `zFrame=max(viewportW/3872, viewportH/1736)` il minimo che tiene il frame dentro l'apron. Il fit è
   `zRest=max(zLand,zFrame)` e lo stato è `LAND_CLEAR` se `zLand>=zFrame`, altrimenti
   `LAND_CLIPPED_BY_CLAMP`. OB-4 fallisce su qualunque `LAND_CLIPPED_BY_CLAMP`; slack per viewport va in
   `feasibility.json`. Resize/DPR: prima re-clamp zoom, poi pan; se la camera era a riposo, snap al nuovo fit.
4. **Pilot strip package.** Prima del batch completo: 3 strisce pilota, un angolo difficile con costa che
   attraversa il bordo più le due strisce adiacenti top/side, così si testano canvas join, strip-strip join
   orizzontale e verticale. Si eseguono estrazione, compositing, metriche e montaggio runtime reale. Il
   Director approva o rifiuta la pilot prima delle chiamate restanti. Fallimento = cambio strategia, non
   batch speso “a speranza”.
5. **Crop plan deterministico.** T2 genera `crop-plan.json` tramite script: rect di ogni crop, source
   region, kept region, overlap, ordine, output size attesa, join ids, retry budget. Il numero `~13` non è
   un requisito; contano solo il piano calcolato e il suo sha. Ogni chiamata usa come autorità il dipinto
   originale + prompt registrato + approved look; le strisce vicine sono solo riferimento locale secondario.
6. **Compositing solo outward.** Le strisce apron non scrivono alcun pixel dentro `[0,2752]×[0,1536]`.
   L'overlap col canvas è solo reference/controllo. Ordine di compositing deterministico, una maschera di
   feather per join, nessuna doppia sfumatura dentro il canvas. La sfumatura di 24 px è solo lato apron.
7. **Color transfer controllato.** Per ogni striscia, mean/std sRGB della parte generata sono corretti
   usando solo la regione painted overlap come reference; parametri registrati per striscia. Il gate valuta
   le statistiche post-transfer sia sui join canvas/apron sia sulla varianza cross-strip.
8. **Seam metric set.** Il singolo delta di luminanza non basta. `feasibility.json` congela: maschera di
   campionamento costa/mare (path+sha), banda in px, lattice deterministico (stride), strip 4 px, orientamento
   per join, coordinate join, script sha e valori soglia. Metriche minime: (a) photometric mean absolute
   sRGB per-channel + luminance; (b) low-frequency delta dopo blur 32 px; (c) structural gradient continuity
   Sobel attraverso il join. Baseline = distribuzione di coppie equivalenti dentro il dipinto originale su
   lattice deterministico; soglie percentile congelate prima della generazione. Human-eye resta obbligatorio.
9. **Classifier acqua/terra.** La banda esterna e il test “nuova terra” usano lo stesso classificatore
   congelato: palette acqua di riferimento dal dipinto (swatch path+sha), regola di distanza in spazio colore
   nominato, maschera land/sea derivata, morphological opening con kernel esplicito, scale factor esplicito.
   Componenti borderline vanno a review umana; foam/highlights non devono diventare hard-fail per rumore.
10. **Render identity oltre byte identity.** Prima di T4 si cattura baseline canvas-only alla matrice target.
    T7 verifica sia `git diff` asset-level sia screenshot render-level del canvas region a riposo, stessa
    viewport/time-of-day, tolleranza zero salvo eccezione visiva esplicitamente approvata dal Director.
    L'apron deve avere pass grade/notte separati senza alterare i pass del canvas.
11. **Void test operazionale.** Unit test: containment del frame in world coordinates con rounding
    conservatore (`floor` sul minimo, `ceil` sul massimo). Witness e2e con sentinel color fuori apron:
    zero pixel sentinel visibili ai bordi schermo in tutta la matrice.
12. **Review manifest.** T3 produce `review_manifest.json`: pannelli esatti viewport × day/night × view,
    dimensioni, ordine, filename+sha256, id per strip/join annotabile. L'approvazione del Director è firma
    testuale registrata sopra `sha256(review_manifest.json)`; senza quella firma T4 non parte.
13. **Chrome envelope runtime.** In dev/test, rect live che superano l'envelope congelato sono errore;
    in produzione clamp-and-warn, mai void silenzioso. T7 include perturbazione controllata dei rect +10%
    e richiede PASS oppure failure esplicita.
14. **Scope della garanzia terra.** La garanzia meccanica è solo “componente continente principale ∩ chrome
    = 0”. Isole/elementi di foreground restano accettazione visiva Director. Se il Director vuole “nessuna
    terra di nessun tipo sotto HUD”, serve una land mask completa e una nuova decisione: questo piano non lo
    assume implicitamente.

## 10. Emendamenti del round 2 di dibattito (artifact r003)

Questa sezione prevale su §8–§9 e su ogni frase precedente in conflitto.

1. **Scale lock dei crop.** `crop-plan.json` deve fissare per ogni crop `world_to_crop_scale_x = 1.0`,
   `world_to_crop_scale_y = 1.0`, transformation matrix, rect sorgente/kept/output e join ids. Output size
   diversa da input size, rescaling non uniforme o necessità di resample implicito = FAIL automatico della
   pilot/striscia. Nessuna striscia viene “adattata” scalando silenziosamente.
2. **Pilot kill criteria pre-registrati.** Prima della prima chiamata, `feasibility.json` congela: output
   size attesa, scale lock, soglia di repaint della painted reference, classificatore acqua/terra, metriche
   seam per classe di join, retry budget. Automatic FAIL se: dimensioni errate, scale ratio ≠1, painted
   reference oltre soglia, outer-water fail, nuova terra hard-fail, seam oltre soglia. Massimo 2 rigenerazioni
   per striscia e 1 ciclo pilot; oltre si ferma tutto e si torna al Director con fallback esplicito allo
   strumento full-res (già alternativa D2), non con patching infinito.
3. **Baseline seam per classe di join.** Le distribuzioni interne di riferimento sono separate per
   `coast-crossing`, `open-water` e `corner`; ogni join id in `crop-plan.json` dichiara la sua classe. Non si
   applica un P95 pooled a geometrie diverse. Gli script della pilot devono essere esattamente quelli finali,
   senza eccezioni pilot-only.
4. **Color transfer in CIELAB.** Il transfer usa CIELAB D65, delta Euclideano `ΔE*ab`, parametri mean/std
   calcolati solo su overlap classificato come acqua aperta dalla maschera congelata. Se l'overlap non ha
   acqua sufficiente, il transfer è `NOT_APPLICABLE`: niente correzione globale fasulla; valgono metriche di
   join + human-eye. Parametri e campioni validi registrati per striscia.
5. **Classifier acqua/terra concreto.** Spazio colore: CIELAB D65. Distanza: `ΔE*ab`. Palette acqua:
   coordinate swatch, dimensione campione, raggio per swatch e file path+sha dentro `feasibility.json`.
   La maschera land/sea derivata subisce morphological opening con kernel quadrato 3×3; scala apron 1× =
   1 px immagine per 1 world-px. Dopo opening: componente indipendente con area ≥64 world-px² oppure bbox
   max side ≥8 world-px = hard-fail; componenti minori = flag human review. Kernel, area e span sono frozen.
6. **Coordinate bande esterne.** Apron world rect: `x∈[-560,3312]`, `y∈[-200,1536]`. Banda esterna strict
   open-water: top `y∈[-200,-140)`; left `x∈[-560,-392)`; right `x∈[3144,3312]`. Continuazioni ammesse solo
   dentro top `y∈[-140,0]`, left `x∈[-392,0]`, right `x∈[2752,3144)` e devono arrivare a zero prima della
   banda esterna. Nei corner vale l'unione dei vincoli delle due bande; il crop-plan registra come vengono
   campionati.
7. **Frame rect e rounding.** Il frame clamp usa il rect apron dal manifest, non costanti hard-coded;
   `feasibility.json` registra anche il rect atteso sopra e un unit test lo confronta. `zFrame` usa le
   dimensioni viewport in CSS px, non device px; DPR viene registrato ma non entra nella formula. Unit test:
   containment con floor(min)/ceil(max). Render test: sentinel color fuori apron e conteggio framebuffer
   reale = 0 pixel sentinel ai bordi, quindi rounding diverso di Pixi non può passare silenziosamente.
   `LAND_CLIPPED_BY_CLAMP` è hard failure diagnostico della resting-view acceptance.
8. **Events waiver.** Il batch completo resta bloccato senza events rect misurato. Solo la pilot può essere
   autorizzata con waiver Director che registra un assumed worst-case events rect (banda top-right massima
   attesa) e dichiara che la validity della pilot è condizionata al fatto che il rect reale stia dentro
   quell'envelope. Nel branch corrente il nodo `[data-hudslot="events"]` esiste già: il percorso normale è
   misurazione, non waiver. Misura in CSS px, browser zoom 100%, viewport della matrice, rect stabile/nonzero
   per due animation frame, DPR registrato.
9. **Primo paint e stato “a riposo”.** Fino a rect chrome stabili/nonzero per due frame, la camera usa il
   worst-case chrome envelope congelato, mai cover-fit non protetto; poi `restingFit` live prende il controllo.
   “A riposo” è uno state flag impostato a mount/MAPPA quando zoom/pan coincidono con `restingFit`, cancellato
   a qualunque pan/zoom utente. Resize/DPR snap-to-fit solo se il flag è true.
10. **Ordering contrattuale.** INV-12 (`mappa2ApprovedLook.test.ts`) è scritto prima di T5, quindi T5 è
    test-driven. INV-10/11 amend/retire, `redfirst` e cambio camera T6 stanno nello stesso commit. OB-1
    red-first resta registrato prima di T6. Il baseline render canvas-only della matrice è catturato in T1.5,
    prima di qualunque generazione, non dopo la pilot.
11. **Deep-sea veil.** `feasibility.json` registra la costante/uniform veil usata dal test; unit test in
    `mappa2ApprovedLook.test.ts` asserisce maschera/intensità zero per frammenti dentro il canvas. L'apron ha
    pass grade/notte separati.
12. **Review manifest.** `review_manifest.json` è git-tracked prima della richiesta di approvazione e contiene
    pannelli, dimensioni, ordine, filename+sha e strip/join ids. La firma Director sopra il suo sha è l'unica
    approvazione valida. Il montaggio include anche witness human-eye esplicito “nessuna terra visibile di
    qualunque categoria sotto chrome fisso a riposo”; la garanzia meccanica resta continent-only.

## 11. Emendamento di convergence — ownership dei corner (artifact r004)

Questa sezione prevale su §8–§10 in caso di conflitto.

1. **Corner ownership mask.** `crop-plan.json` deve definire per ogni pixel di output dell'apron una
   ownership mask mutuamente esclusiva: esattamente una sorgente/striscia proprietaria e una sola operazione
   di compositing per pixel. Nei corner dove top e side si overlappono, la priorità è deterministica e
   registrata per join/strip id; nessun pixel può ricevere due feather o due vincoli contraddittori.
   Copertura incompleta oppure overlap di ownership = FAIL automatico di crop-plan/pilot prima della spesa
   ulteriore. Il montaggio T3 include una ownership/debug view dei corner così il Director può ispezionare
   la zona senza inferenze.

## 12. Emendamento output nativo Gemini — 1376×768 (decisione Director 2026-11-26)

Questa sezione prevale su D2/T2 e su ogni frase precedente in conflitto.

1. **Assunzione 1024×572 falsificata.** La prima probe pilot ha prodotto un download originale “massima risoluzione” di `1376×768` anche con input/prompt `1024×572`. Quell'immagine è automaticamente invalida per dimensioni/scale-lock e resta solo evidenza della probe, non una striscia produzione.
2. **Nuovo formato frozen.** Il crop-plan deterministico usa output/input nativi `1376×768`, quindi `world_to_crop_scale_x = world_to_crop_scale_y = 1.0` resta invariante. Output size diversa, rescaling o crop implicito restano FAIL automatici; è ancora vietato “adattare” una striscia scalandola.
3. **Geometria emendata.** Il piano ricalcolato copre l'apron con 4 crop top e 3 crop per lato (10 totali), con overlap maggiori di 256 px e ownership mutuamente esclusiva invariata. La pilot diventa `top-04` (corner top-right difficile), `top-03` e `right-01`.
4. **Formato file.** Il download Gemini può essere JPEG anche quando il runner usa un prefisso `.png`; la validazione avviene sui pixel decodificati. Artefatti di compressione sono valutati dalle metriche congelate e dal gate human-eye, non ignorati.
5. **Budget.** Il retry budget pre-registrato si applica ai crop della geometria emendata. La probe 1024×572 è registrata come costo/evidenza che ha falsificato l'assunzione, non come rigenerazione qualità di un crop ancora esistente.


## 13. Esito pilot `top-04` — hard stop qualità (2026-11-26)

Questa sezione registra l'esito vincolante della prima pilot della geometria emendata 1376×768.

1. **Retry budget esaurito.** `top-04` attempt1 e attempt2 sono falliti sul gate frozen della painted reference. L'attempt3 non ha prodotto output/chat ed è stato classificato dal Director come harness failure; la singola recovery autorizzata ha prodotto attempt4. Nessun'altra rigenerazione è consentita senza una nuova decisione esplicita del Director.
2. **Esito attempt4.** Output nativo JPEG 1376×768, scale lock 1:1, chat `https://gemini.google.com/app/7bfd7fef22cea5fe`. La validazione ha un solo hard error: `painted reference p95DeltaE 22.5323 > 18`. Canvas seam, strict outer-water e independent-land passano; non ci sono review flags.
3. **Stop operativo.** La striscia non è ingested, il composite non viene costruito e `top-03`/`right-01` non vengono generate. È vietato continuare con patching infinito, nuovi retry impliciti o rilassamento retroattivo delle soglie.
4. **Decisione richiesta.** Il prossimo passo è una scelta Director: fallback esplicito allo strumento full-res (D2) oppure nuovo emendamento della strategia/gate, motivato e registrato prima di qualunque ulteriore spesa.

## 14. Emendamento Director — un retry post-budget multi-reference (2026-11-26)

Questa sezione registra l'autorizzazione esplicita successiva all'hard stop di §13.

1. **Scope stretto.** Il Director autorizza **un solo** retry Gemini aggiuntivo per `top-04`, oltre il retry budget esaurito. Non è una riapertura generale del batch, non autorizza `top-03`/`right-01` e non modifica le soglie frozen di validazione.
2. **Cambio di strategia.** Il retry usa un prompt multi-reference: la plate input trasparente è la maschera di ownership pixel-exact; l'output attempt4 corretto è solo donor di contenuto/stile per i pixel trasparenti. Lo scopo è testare se il vincolo multi-immagine riduce il repaint dentro la painted reference, non ripetere lo stesso prompt già fallito.
3. **Gate invariato.** L'eventuale attempt5 deve essere validato con gli stessi criteri frozen. Se fallisce, la striscia resta non ingested e la decisione torna al Director senza altri retry impliciti.
4. **Esito attempt5.** Chat `https://gemini.google.com/app/42b67bf1c8366d3f`; il download nativo non è scattato, ma il capture canvas è full-size `1376×768`, opaco, quindi la validazione sui pixel decodificati resta eseguibile. Color transfer applicato su 251368 campioni. Validazione frozen: un solo hard error, `painted reference p95DeltaE 22.6463 > 18`; seam canvas, strict outer-water e independent-land PASS, nessun review flag. Il risultato è leggermente peggiore di attempt4 sul repaint (`p95 22.6463` contro `22.5323`, mean `7.4930` contro `6.8869`): il multi-reference non risolve il repaint sistemico. Striscia non ingested; nessun altro retry è autorizzato.
5. **Osservazione di coerenza.** Il piano originale prevedeva già che Gemini ridipingesse il ritaglio e che il compositing tenesse solo la parte vuota. Poiché attempt4/attempt5 passano seam, low-frequency, outer-water e independent-land, il repaint high-frequency dentro la reference appare il solo blocco residuo: una futura modifica del gate deve essere esplicita e motivata, non retroattiva.

## 15. Correzione Director — ricomposizione dei corner, non estensione laterale (2026-11-26)

Questa sezione prevale su ogni frase precedente in conflitto, incluse le parti di crop/outpainting che trattano le masse tagliate ai bordi come geografia da continuare.

1. **Modello corretto.** Gli elementi decorativi esistenti ai bordi/corner devono essere **selezionati, separati e traslati** verso gli angoli/bordi della composizione allargata. Lo spazio che lasciano dentro il dipinto originale viene riempito con mare. Il continente centrale non viene ridisegnato né rimpicciolito dentro il canvas: risulta più piccolo perché il campo visivo finale contiene più mare.
2. **Divieto semantico.** È vietato aggiungere nuova terra, continuare un corner in una costa laterale, trasformare elementi tagliati in masse geografiche estese o usare l'apron per “completare” quei pezzi come se fossero territorio. Attempt4/attempt5 non sono ingeribili anche quando seam/outer-water passano, perché espandono semanticamente un corner in territorio laterale.
3. **Comportamento runtime.** Dopo la ricomposizione gli elementi corner/bordo fanno parte della mappa e **seguono pan/zoom della mappa**. Non sono overlay HUD o elementi screen-fixed della viewport.
4. **Selezione Director obbligatoria, ma non ritaglio preciso.** I pezzi da spostare non vengono decisi dall'agente né dedotti automaticamente: il Director li indica con il tool di selezione poligonale e drag target. I poligoni sono però **identificatori semantici grossolani** delle parti di terra/corner — il Director ha chiarito che non gli interessa ritagliarli correttamente/pixel-perfect in questa fase, solo far capire a quali parti si riferisce. La spec JSON risultante è input congelato per capire cosa spostare; il ritaglio/estrazione preciso sarà responsabilità della pipeline successiva, non del gesto manuale nel composer. Finché quella spec non esiste, niente generazione/compositing produzione.
5. **Stato del lavoro precedente.** Le misure T1/T1.5 di camera/HUD/apron restano utili come vincoli geometrici. Il crop-plan Gemini e la pilot strip-based restano invece fermi: erano costruiti sul modello sbagliato di outpainting/continuazione delle forme tagliate. Nessun ulteriore retry Gemini è autorizzato su quella traiettoria.
6. **Prossima revisione necessaria.** T2+ deve essere riscritto attorno a una pipeline di ricomposizione: spec corner/bordo approvata dal Director, estrazione pulita dei pezzi, riempimento mare dei vuoti, posizionamento target, verifica visuale human-eye e solo dopo integrazione runtime. Le metriche seam/repaint dovranno essere riprogettate per questo modello; non basta emendare la soglia `p95DeltaE` della pilot precedente.
7. **Scala visiva nel composer.** Il corner composer può registrare per ogni pezzo una scala uniforme target (`mappa2-corner-composer/v2`, trasformazione “scala attorno al centroide sorgente, poi traslazione”). Questa scala serve al Director per valutare il fitting della composizione ed è marcata nella spec come `planning-footprint-only`: non è un'autorizzazione a ridimensionare automaticamente gli asset reali in produzione, che restano alla scala originale salvo ruling esplicito.
8. **Pivot decisivo Director — continente rimpicciolito, masse laterali ferme (2026-11-26).** Il Director ha risposto **B** alla domanda sul contenuto delle selezioni e ha chiarito testualmente: *“in produzione sarà il continente a rimpicciolire, nn il resto ad ingrandirsi Mare + continente si rimpiccioliscono, le masse d terra laterali rimangono della stessa misura e posizione. Dove c'è spazio generiamo mare”*. Questo punto prevale sui punti 1/7 dove parlano di traslare/scalare le fasce come blocco e su ogni interpretazione “apron = spostare i pezzi”. Modello congelato per la prossima riscrittura T2+: i poligoni sono solo indicazioni semantiche delle zone; il contenuto concettuale è **solo terra/corner**; in produzione mare+continente centrale vengono rimpiccioliti, le masse laterali restano invariate per dimensione e posizione, e lo spazio esposto viene riempito con mare generato. Il JSON ricostruito `.mw/specs/mappa2-apron/corner-composer/director-2026-11-26.json` è evidenza delle zone indicate, non una trasformazione produzione: `scale=1.15` resta planning-footprint-only e non va applicato. Prima di implementare resta da confermare se il rettangolo/canvas finale resta `2752×1536` oppure se esiste comunque un canvas/output più grande in cui posizionare il continente rimpicciolito.

## 16. Piano esecutivo sostitutivo — same-canvas `0.90 bottom-match` (handoff 2026-11-26)

**Nota 2026-11-27:** la geometria di §16.1 resta valida; la deroga nord (cielo) e il metodo di composizione di §16.3/§16.6 (candidate v2–v7) sono superati da §17. Questa sezione prevale su §15 e su tutta la traiettoria apron/outpaint precedente. È il resume point operativo per la prossima sessione: non riaprire il dibattito geometrico già chiuso, salvo nuovo ruling Director.

### 16.1 Visual ruling congelato

Il Director ha confermato **«stesso canvas»** e poi **«corretto»** sulla variante `0.90 bottom-match` con HUD. La geometria approvata è:

- canvas/output finale: **invariato `2752×1536`**;
- centro mare+continente: scala uniforme **`0.90`** attorno al centro del canvas, poi traslazione verticale verso il basso di circa **`+58px` world** (≈`34px` schermo a 1440×900);
- riferimento verticale: l'isolotto basso stimato attorno a `(1320,1350)` world deve mantenere il gap originale dalla HUD inferiore, circa `24px` viewport nel mockup;
- masse laterali terra/corner: **stessa dimensione e stessa posizione**, niente scala `1.15` e niente spostamento come blocco;
- mare dentro i poligoni Director: non è un pezzo trasportato; i poligoni sono solo indicazioni semantiche delle zone laterali;
- spazio esposto marino: mare pulito senza ghosting; **deroga nord R-392:** il vuoto oltre la cresta serve al cielo, non ad altro mare. Una sottile lama di mare/orizzonte ai lati dietro le nuvole resta alternativa da confrontare, non un riempimento già deciso.

Baseline visual-fork congelata:

- viewport approvata `.mw/specs/mappa2-apron/visual-fork/approved-bottommatch-viewport.png`, sha256 `9210f70c6b0eb85f13acaa0e9698025335fa7aa477b02e3b92db0f2588060da1`;
- board HUD `.mw/specs/mappa2-apron/visual-fork/approved-bottommatch-hud-board.png`, sha256 `08fdedfbef9cc85dbbd57598b6c283f5400397e6d4f326b6167a2980944576ee`;
- dettaglio gap `.mw/specs/mappa2-apron/visual-fork/approved-bottom-gap-detail.png`, sha256 `19cd7c0ed65ef4a19ab851cbfff9540a72768b5b2fab24c238e7989fb92a6a73`.

Caveat della baseline: è un mockup procedurale. La geometria è approvata; la qualità di mare/cuciture **non** è approvata. L'ombra tipo montagne innevate in alto è ghosting da inpainting/blur e va eliminata in produzione.

### 16.2 Verità architetturale da non saltare

La mappa in `/game` non è una singola immagine piatta: il runtime usa il pack `public/assets/world/mappa2/base/` con layer, canopy cut-out, maschere mare/surf, tiles, grade, effetti, coordinate POI/villaggi/invasion e config derivate. Non basta sostituire `composite.webp` né scalare una texture nel renderer: bisogna produrre una nuova versione coerente dell'asset pack e rimappare le coordinate gameplay collegate.

### 16.3 Task esecutivi proposti

1. **T16-A — Freeze macchina della geometria.** Creare `.mw/specs/mappa2-apron/final-composition-spec.json` con: dimensioni canvas, scala centro `0.90`, centro di scaling, shift `+58`, poligoni semantici Director, reference point isolotto basso, classificazione provvisoria `central|fixed|transition` e baseline sha256 sopra. Test permanente sul parsing/invarianti della spec. **Stato 2026-11-26:** spec minima creata e validata come JSON round-trip (2 pezzi semantici); mancano ancora classificazione `transition` raffinata e test permanente.
2. **T16-B — Inventory asset/coordinate.** Produrre una matrice asset-by-asset e coordinate-by-coordinate: `regenerate`, `transform-central`, `fixed-identity`, `manual-review`. Coprire almeno layer base/nocanopy/hi/v2, `Foreground.webp`, canopy, sea/surf masks, `sea_zones`, tiles, grade, sea pattern/foam, region ids/territories, POI demo/reali, villages, invasion land/path, spawn/journey e qualunque config normalizzata. Nessuna integrazione prima che questa matrice esista.
3. **T16-C — Compositore offline base.** Implementare `scripts/plan135/build-mappa2-recomposed-base.py` (o nome equivalente) che legge la spec, usa gli asset sorgenti produzione, separa le masse laterali tramite maschere authored/raffinate — non i soli poligoni grossolani — ricompone il centro scalato+shifted, preserva i fixed pixel e riempie il vuoto secondo la ownership della zona: mare pulito nello spazio marino, cielo nel nord esposto oltre la cresta secondo R-392. Output in una directory candidata versionata, non overwrite diretto del pack canonico.
4. **T16-D — Mare+cielo quality gate.** Prima strategia mare: ricostruzione procedurale/patch/inpaint controllato dai pixel mare esistenti, vincolata a non trascinare terra. Prima strategia cielo: uso dei layer cielo/nuvole/cresta esistenti o di un cielo dipinto coerente, mai mare ricolorato che faccia sembrare le isole sospese. Il primo artefatto obbligatorio è il confronto a pari scala con la baseline approvata; se la review human-eye mostra ghosting, cuciture rette/orizzontali, transizioni sintetiche, isole sospese o mare troppo artificiale, STOP e decisione Director su correzione procedurale/generazione assistita mirata. Nessuna generazione AI implicita.
5. **T16-E — Rigenerazione derivati.** Rigenerare o trasformare coerentemente tutti i derivati marcati `regenerate`/`transform-central` in T16-B: maschere, canopy, tiles, sea zones, grade, territory/region data e asset hi/standard necessari. Il criterio preferito è derivare dal base ricomposto, non patchare a mano ogni derivato.
6. **T16-F — Coordinate gameplay remap.** Implementare una funzione di mapping documentata: punti `central` → scala `0.90` + shift `+58`; punti `fixed` → identità; punti `transition` → classificazione manuale registrata. Applicarla a POI, villages, invasion, spawn/path e config world-normalized. Test permanenti devono fallire senza remap.
7. **T16-G — Integrazione candidata.** Collegare il pack candidato al manifest/runtime in modo config-first e reversibile. Non rompere `/mappa2-lab` e route esistenti; se serve una modalità side-by-side, resta dev-only e headless.
8. **T16-H — Verifica runtime.** Probe headless/background su `/game` canonical `localhost:5173`, inclusa cattura 1440×900 con HUD, giorno/notte se applicabile, e confronto con la baseline approvata. Verificare esplicitamente: niente contatto terra/HUD per i tre componenti superiori e la nav inferiore centrale; gap isolotto/HUD circa `24px` viewport con tolleranza da registrare; niente ghost montagne; niente duplicazioni delle masse laterali.

### 16.4 Contratto di chiusura proposto

Obbligazioni blocking minime da tradurre in `verification.json` quando il task viene eseguito:

- test permanente `final-composition-spec` + test transform/remap (`npm run test -- <scope>`) verdi;
- script compositore deterministico: stesso input → stesso sha256 output entro tolleranza nulla o documentata;
- validazione asset: dimensioni `2752×1536`, manifest/schema validi, nessun asset canonico sovrascritto senza backup/versionamento;
- regression test permanente per il mapping coordinate central/fixed;
- witness headless `/game` 1440×900 con HUD che dimostra il bottom-gap e l'assenza di contatto terra/HUD nei componenti target;
- human-eye Director su side-by-side baseline approvata vs implementazione, stessa viewport;
- `npm run lint -- <scope>`, `npm run build:check`, `npm run closure:lint`, `npm run governance:check` come da invarianti, oppure debito preesistente esplicitamente registrato.

### 16.5 Open decision da non decidere silenziosamente

- metodo finale del mare: procedurale/patch controllato oppure generazione assistita mirata solo-mare;
- perimetro esatto dei fixed asset nelle zone di transizione, specie dove terra laterale e continente si toccano;
- comportamento dei POI/marker durante pan/zoom dopo il remap: dimensione world-attached, screen-sized o ibrida, secondo contratto esistente;
- destino di nuvole, sea-life, canopy e `Foreground` bottom strip: fixed, central, rigenerati o ricomposti caso per caso nella matrice T16-B.

**Resume point immediato:** iniziare da T16-A/T16-B, non dal compositing. Non usare più il crop-plan strip/Gemini di §§12-15 come traiettoria produzione.

**Raccordo esecutivo R-392 (nord):** in T16-B classificare separatamente cielo, profilo della cresta, acqua e nuvole di contorno; T16-C/D applicano il sea fill solo alla maschera marina. T16-H verifica anche cime libere dal chrome e continuità ai lati del cielo. Geometria e remap di §16 invariati. Ruota diurna, moto delle nuvole e opzioni A/B: spostati in §18 (2026-11-27); direzione corrente §17.6.

### 16.6 Micro-slice congiunta mare+cielo — handoff 2026-11-27

Decisione operativa: **nessun nuovo piano**. Il lavoro mare+cielo resta dentro questa sezione di PLAN-135, con il comportamento cielo/clock governato da PLAN-137/R-392. La separazione degli owner è:

- **PLAN-135 possiede** geometria `0.90/+58`, composizione offline, masse laterali, mare pulito, asset pack/derivati e remap coordinate;
- **PLAN-137 possiede** comportamento temporale del cielo, ruota giorno/notte, nuvole lente, scia sole/luna e witness HUD;
- **nessuno dei due** autorizza una seconda camera, un secondo apron o una candidate integrata prima del quality gate visivo.

Stato reale da cui ripartire:

- T16-A/B esistono in prima forma: `.mw/specs/mappa2-apron/final-composition-spec.json`, `src/ui/idleVillage/pixiSpike/finalCompositionTransform.ts`, test `tests/unit/idleVillage/finalCompositionTransform.test.ts` 7/7, inventario `.mw/specs/mappa2-apron/final-composition-inventory.json`;
- compositore offline esistente: `scripts/plan135/build-mappa2-recomposed-base.py`;
- candidate v4: `.mw/specs/mappa2-apron/recomposed-candidate-v4/mappa2-recomposed-candidate.webp`;
- confronto obbligatorio creato solo dopo richiesta Director: `test-results/plan137-night11/plan135-candidate-vs-approved-board.png`;
- esito della v4: **respinta** per cuciture rette/orizzontali, transizioni sintetiche, rischio isole sospese nel cielo, ghosting/sagoma triangolare e assenza di fit `/game` con HUD.

Prossima slice esecutiva, in ordine:

1. **MS-1 — diagnosi layer/maschere.** Non iterare alla cieca sulla v4: leggere compositore, spec e inventario; produrre una mappa delle zone `central/fixed/transition/sky/sea` e delle maschere realmente usate. Separare esplicitamente base mare/terra, backing statico del cielo, futura ruota dinamica, cresta e nuvole: il cielo animato di PLAN-137 non deve essere cotto nel layer sbagliato. Il difetto va attribuito al layer corretto prima di correggerlo.
2. **MS-2 — candidate v5 offline.** Correggere il compositore: masse laterali preservate, centro `0.90/+58`, cielo solo nel nord esposto, mare pulito dove il mare resta, nessun mare ricolorato come cielo, nessuna linea di cucitura retta. Output nuovo in `.mw/specs/mappa2-apron/recomposed-candidate-v5/`, mai overwrite del pack canonico. L'output non è solo il composito dimostrativo: deve produrre/registrare anche maschere e layer separati necessari al runtime, così la ruota cielo dinamica può vivere dietro cresta/nuvole senza essere cotta nel mare o nella terra.
3. **MS-3 — comparison gate prima di qualunque integrazione.** Produrre e leggere inline una tavola quadrata con: baseline geometrica approvata, candidate v5, diff/annotazioni, fit `/game` con HUD o crop equivalente. Se non è possibile fare fit runtime prima dell'integrazione, dichiarare che il fit è simulato. Il confronto dell'orizzonte deve rispettare il gate già registrato in PLAN-137: variante A cielo diretto contro la cresta e variante B sottile lama di mare solo ai fianchi dietro le nuvole; non decidere silenziosamente una delle due.
4. **MS-4 — derivati/remap solo dopo gate verde.** Rigenerare derivati marcati e applicare il mapping coordinate central/fixed/transition; test permanenti devono fallire senza remap.
5. **MS-5 — integrazione reversibile + witness runtime.** Collegamento config-first/reversibile, poi probe headless `/game` 1440×900 giorno/notte e confronto con baseline. Non mostrare una candidate isolata come prova finale.

Blocco duro: se MS-3 non passa a occhio, fermarsi e presentare il problema; non integrare, non “migliorare” con effetti decorativi e non spostare il lavoro su Voce/nav/stash.

## 17. Ruling Director 2026-11-27 — 0.90 solo continente, angoli fermi, nord a mare (metodo v8); cielo dopo

Questa sezione prevale sulla deroga nord di §16.1/§16.6 («il vuoto oltre la cresta serve al cielo»), sul metodo di composizione di §16.3 T16-C/D e §16.6 MS-2 (candidate v2–v7), e sulla «Correzione geometrica esplicita» di R-392 per la sola parte «sopra invece di aggiungere mare aggiungiamo il cielo». **La geometria di §16.1 resta valida** (continente 0.90 +58, masse laterali stessa dimensione e posizione). Da oggi PLAN-135 è l'unico proprietario di tutto ciò che sta **dentro la mappa**, cielo compreso; PLAN-137 resta solo HUD (§18 raccoglie il materiale spostato).

### 17.1 Parole del Director (verbatim, 2026-11-27)

- «in basso, a destra e a sinistra vorrei lasciare gli tessi elementi come "bordi", quindi quelli e il "continente" andrebbero scalati separatamente allo stesso modo [...] questo lascerebbe qualche buco d mare tra le 3 terre che andrebbe rimepito correttamente, e sopra mettiamo qualche nuvola e se riusciamo cielo.» → prova v8 «a pezzi» (angoli scalati).
- «aggiungi nuvole e cielo stellato del mockup» → prova cielo/nuvole a 0.90 e 0.82 (§17.6).
- «0,9 e dietro le montagne mettiamo il cielo e nn il mare, se volessi lasciare solo la sera invece?»
- «quindi direi: intanto lo facciamo cm il plan precedente e poi in caso proviamo ad aggiungere nuvole e cielo»
- «quello ha senso se facciamo il cielo sopra, senza cielo la versione precedente era meglio» (riferito agli angoli scalati).

**Esito:** geometria **§16.1** (solo il continente 0.90 +58; angoli fermi, coerente con R-387 «gli elementi ai 4 angoli devono essere mantenuti dove sono»), costruita con il **metodo v8** (§17.2); nord a **mare**. Angoli scalati, nuvole e cielo serale appartengono alla fase opzionale §17.6. Scala 0.82 scartata (continente ≈67% della superficie attuale).

### 17.2 Geometria e metodo

`visual-fork: skipped — geometria approvata dal Director (§16.1 «corretto», confermata 2026-11-27 «la versione precedente era meglio»), nessuna scelta estetica dell'agente; baseline prova v8 angoli fermi candidate.png sha256 62264178b1738f4a95a4b47d684dfc8f03d7bea27da3621539302df13f88fecb, da riconfermare al gate P2 — puntatore: .mw/specs/mappa2-apron/recomposed-candidate-v8-fixedcorners/candidate-meta.json`

Canvas invariato `2752×1536`. Trasformazioni (`p' = a + (p − a)·s + d`):

| pezzo | contenuto | trasformazione |
|---|---|---|
| continente | componenti terra non assegnate agli angoli | `s = 0.90` attorno a `(1376, 768)`, `d = (0, +58)` |
| angolo sinistro | componenti terra >50% dentro il poligono Director `piece-1` + `Foreground.webp` sinistro | identità |
| angolo destro | componenti terra >50% dentro `piece-2` + `Foreground.webp` destro | identità |

Metodo v8 (`scripts/plan135/build-mappa2-pieces-candidate.py --corner-scale 1.0`), che sostituisce il compositore delle candidate v2–v7:
- **Mare = un unico fondo NON scalato.** Si ritagliano solo terra + alone di acqua bassa (44 px, sfumatura 22 px); il fondo viene ripulito di terra + alone originali (+22 px) e riempito con campo colore a bassa risoluzione + dettaglio preso dal mare dipinto reale a offset deterministici (niente tile, niente rumore sintetico).
- Il continente sfuma sui quattro lati del sorgente (120 px) per non produrre tagli dritti; gli angoli fermi non sfumano.
- Ordine di disegno: fondo mare → continente → angoli → `Foreground`.
- POI e coordinate world seguono la trasformazione del pezzo di appartenenza (P4).

### 17.3 Evidenza (offline, mappa simulata; camera e HUD reali)

- Prova angoli fermi: `.mw/specs/mappa2-apron/recomposed-candidate-v8-fixedcorners/`; tavole `test-results/plan135-pieces/board-cielo-fixedcorners-2000.png` e `-1440.png` (attuale a sinistra, prova a destra). Letto inline: cime libere dalla barra risorse a 2000×1024 e 1440×900; angoli identici a oggi; canali di mare fra continente e angoli senza cuciture rette, isole sospese o motivi ripetuti.
- Prova angoli scalati (riferimento per §17.6): `.mw/specs/mappa2-apron/recomposed-candidate-v8-pieces/`, tavole `board-pezzi-*.png`.
- Strumenti: cattura HUD `scripts/plan135/capture-hud-alpha-v2.mjs` (headless; aspetta fine boot e titolo, nasconde canvas e POI); tavola `scripts/plan135/build-pieces-board.py`. Limite: il fondo HUD è tolto per colore, bagliori ai bordi approssimati.
- **Scoperta sui testimoni:** `scripts/plan135/capture-hud-alpha.mjs` (v1) fotografava il **velo di caricamento**; le tavole «fit HUD simulated» v6/v7 in `test-results/plan135-ms3/` non avevano la HUD vera.
- **Difetti residui** (P1):
  - **D2** ombre sott'acqua dipinte vicino alle coste del continente restano al vecchio posto quando la costa si sposta: allargare la ripulitura del fondo alle forme scure sommerse.
  - **D3** mare riempito un po' più uniforme e meno turchese dell'originale.
  - **D4** `masks/land_mask.webp` ha un tratto dritto con punta verticale sulla cima del continente (preesistente; produce un triangolo turchese se un layer usa la maschera come protezione). Verificare i consumatori runtime prima di correggerla.
- **Non verificato:** 21:9, 1280×720, 1672×941; grade/notte/POI/chiome reali; navbar finale (SP-6).

### 17.4 Task

Ogni passo richiede lo stato garantito dal precedente. Tutto headless/background; nessuna finestra in primo piano.

1. **P1 — Candidate v9 offline.** Correggere D2/D3, decidere D4. Output in `.mw/specs/mappa2-apron/recomposed-candidate-v9/`, mai overwrite del pack canonico. Esporre **fondo mare e pezzi terra come layer separati**, così §17.6 potrà inserire il cielo senza rifare la geometria.
2. **P2 — Gate occhio (STOP se fallisce).** Tavola stessa camera/HUD reali a 2000×1024, 1440×900, 1280×720, 1672×941 e 21:9, con la **navbar finale** (`.mw/specs/hud-real/navbar-footprint.json` v2, SP-6). Pre-registrare regioni e condizioni: cime libere dai tre componenti alti; gap isolotto basso/navbar ≈24 px viewport (tolleranza da registrare); nessuna cucitura retta, ombra fantasma o isola sospesa. `NOT_COMPARABLE` non passa. Ruling Director.
3. **P3 — Derivati.** Aggiornare `final-composition-inventory.json` (T16-B) con l'appartenenza per componente (continente / angolo fermo / fondo mare). Rigenerare **per script** ogni derivato con la stessa regola: layer base/hi/v2/nocanopy, chiome+manifest, `Mare*`, maschere terra/mare/costa/schiuma/`sea_zones`, tasselli, fogli grade, mountain shade/clarity, notte, bioluminescenza, `region_ids`/`biome_ids`. Mai ritocchi a mano per derivato (§2.6).
4. **P4 — Remap coordinate.** `src/ui/idleVillage/pixiSpike/finalCompositionTransform.ts` già fa central→0.90+58 / fixed→identità: sostituire la classificazione `transition` manuale con l'appartenenza per componente di P3 e applicarla a POI, villaggi, invasione, spawn/path, `points.json`, `regions.json`, ancore meteo/land-life/sea-life e config world-normalized. Test permanenti che falliscono senza remap.
5. **P5 — Integrazione reversibile.** Nuova versione del pack + switch config-first; `/mappa2-lab` e route esistenti intatte. **Stato 2026-11-28: fatto (R-399).** Builder `scripts/plan135/build-recomposed-pack.py` → pack `world/mappa2/rc/` (maschere rigenerate, 13 dataset coordinata rimappati, arte via symlink) + layer `base/layers/rc_*` (canonici intoccati) + `manifest.rc.json`; switch `MAPPA2_RECOMPOSED` in `mappa2ApprovedLook.ts`. Deferred: tile hi-res streaming (off), sway canopy (cotto nel base), sky-wheel disabilitata. Witness `witness/R399-rc-live.png` + board `board-rc-vs-reference.png`. **REVERTED 2026-11-30 (Director ruling):** *«nn t ho mai chiesto d rigenerarla … pieno d errori, pezzi mangiati dalla mappa … devi trovare la versione corretta»* — `MAPPA2_RECOMPOSED = false`, /game tornato al pack canonico (unico corretto: le tre versioni git di `base_flat` sono lo stesso dipinto). Artifacts rc/ dormienti in attesa di cleanup.
6. **P6 — Witness runtime.** `/game` headless sulle viewport di P2, giorno e notte, pan/zoom/fit; confronto con la tavola approvata in P2; human-eye Director side-by-side.

### 17.5 Contratto di chiusura (R-387, parte mappa)

- `state` blocking: `npm run test -- tests/unit/idleVillage/finalCompositionTransform.test.ts` esteso all'appartenenza per componente (red-first: fallisce con la classificazione `transition` attuale) + test remap POI/coordinate (R-247).
- `state` blocking: compositore deterministico (stesso input → stesso sha256) e validazione asset (dimensioni, manifest, nessun canonico sovrascritto).
- Contratto `pixi-world-map`: INV-10/INV-11 Mode B-amend e INV-12 Mode B-add come da front matter, con `R-387` + questo ruling a BASE.
- `human-eye` blocking: tavola P2 e witness P6, letti inline, stessa viewport.
- Trappole ereditate: T-01, T-04, T-13, T-25..T-28, T-32..T-34; `expected_checks` di `.mw/surface-map.json` per `PixiWorldMap`.
- `npm run lint -- <scope>`, `npm run build:check`, `npm run closure:lint`, `npm run governance:check`, `verify:bundle` (debito preesistente registrato, non aggirato).

### 17.6 Fase successiva opzionale — nuvole e cielo serale (non battezzata)

Si apre solo dopo P6 e su richiesta del Director. Idea registrata: **di giorno il nord resta mare; la sera il mare lontano si scurisce e diventa cielo stellato; di notte stelle dietro le cime.** Di notte mare lontano e cielo non si distinguono, quindi non contraddice la vista dall'alto; basta un solo cielo notturno con opacità dal clock esistente (`continuousDayFraction`), niente ruota a quattro fasi. Le nuvole restano tutto il giorno.

**Se si fa il cielo, gli angoli si scalano** («quello ha senso se facciamo il cielo sopra»): angoli 0.90 verso il proprio spigolo basso (prova v8 «a pezzi», `--corner-scale` = scala) per liberare spazio in alto. Difetto noto di quella variante: **D1** scogliera in alto a destra tagliata dal bordo del dipinto, che scendendo sfuma come un fantasma → la coprirebbero le nuvole.

Prove già fatte (offline): `scripts/plan135/build-mappa2-sky-clouds-layer.py` (sprite `fx/clouds/mappa2_cloud_01..13`, stelle `fx/sky/sky-wheel-stars.webp`; RGBA separati `sky-layer*.png`, `clouds-layer*.png`); tavole `test-results/plan135-pieces/board-cielo-*.png`. Esito: a 0.90 la fascia di cielo è sottile e in parte dietro le barre (effetto discreto); a 0.82 si legge come il mockup ma la mappa rimpicciolisce troppo. Orizzonte basso al centro (cime contro il cielo) leggibile; orizzonte alto al centro produce un alone ovale da evitare.

Vincoli: stack fondo-mare → cielo (α × fase notte) → terra → nuvole; pausa/reload tornano allo stesso istante; reduced-motion = posa stabile; nessun pixel di cielo su terra; principio di reattività §18 invariato.

### 17.7 Decisioni aperte

- **D4** correzione di `land_mask.webp` e consumatori interessati.
- **D-proto** cosa fare del prototipo già in `/game` dalla notte del 2026-11-27 (cielo nella vecchia maschera mare + stelle, `fx/sky/sea-glint.webp`, board SP-0e/SP-0f): spegnerlo subito via config o lasciarlo fino a P5. Non deciso dall'agente.
- **SP-1** (candidate v5→v7): stessa geometria di §17 ma metodo superato e cielo nel nord non più richiesto; la sessione va informata (riga board non toccata da questa sincronizzazione).

## 18. Appendice — materiale mappa/cielo spostato da PLAN-137 (2026-11-27)
Spostato verbatim da `plans/PLAN-137-hud-night-11.md` su richiesta del Director («sposta»), link riallineati. **§17 prevale su tutto ciò che segue.** In particolare: il cielo nel nord liberato è superato da §17 (nord a mare); la ruota a quattro fasi resta materiale di riferimento, la direzione registrata è il cielo serale opzionale di §17.6. Principio di reattività, scarti e faro restano decisioni Director valide.

### 18.1 — Sequenza esecutiva di PLAN-137, passi 6 e 6bis

6. **Orizzonte nord, separato dalla HUD.** Usare la ricomposizione approvata in PLAN-135 §16, non il vecchio outpainting. Il vuoto nord diventa cielo dietro la cresta; nessuna seconda trasformazione di terra, POI o camera. Nuvole di contorno quasi ferme. Per il disegno del cielo in movimento, le alternative di raccordo e i gate, vedi la revisione sotto.
6bis. **Scia sole/luna sul mare — aggiunta esplicita Director.** Dopo la prova del cielo, studiare una scia luminosa sulle zone mare legata al clock: oro/pesca spezzato ad alba e tramonto, argento controllato di notte. Non è una simulazione fisica né un riflesso speculare completo: una maschera/gradiente animato sopra l'acqua, tagliato fuori da terra, schiuma, rotte e oggetti navali. Deve seguire il pan/zoom come mondo, non schermo; intensità e posizione derivano dalla fase, senza introdurre una seconda fonte oraria. Prima prova in lab con tre stati (alba, tramonto, notte) e verifica con nuvole/rotte attive; reduced-motion = posa stabile. I cammei POI non entrano come nuovo lavoro perché il Director li segnala già esistenti; le tracce eventi restano collegate ai piani esistenti, non duplicate qui.

### 18.2 — Revisione nord

#### Revisione nord: la mappa come orologio

**Deciso:** cielo al posto del riempimento marino a nord; cime libere dalla HUD; nuvole laterali ancorate con moto piccolo e lento. **Da provare, non battezzato:** ruota figurativa, eventuale lama di mare e fenomeni celesti. **Non richiesto:** cambiare la durata della giornata, illuminare i pannelli della HUD, aggiungere eventi di gameplay o aprire notifiche.

1. **Geometria prima dell'arte.** Con T16-A/B del PLAN-135 identificare la maschera `cielo` separata da `mare`, `terra`, `nuvole` e `HUD`. Canvas 2752×1536, continente ×0.90/+58 world px, masse laterali ferme, gap dell'isolotto invariato. Niente schiuma, shader del mare o ombre marine proiettati sulle stelle. Testare il taglio con le barre montate, non solo sul dipinto libero.
2. **Gate orizzonte (`selected: null`).** A: cielo direttamente contro la cresta, nuvole discontinue solo alle spalle. Più nitido; rischia una montagna ritagliata. B: stessa geometria, una lama lontana di mare visibile **solo ai fianchi**, in parte nascosta dalle nuvole. Dà distanza; una linea continua fa sembrare la mappa un diorama tagliato a metà. [Studio preliminare 2×2](../../../../.mw/specs/mappa2-apron/visual-fork/night11-north-study.png), A/B alla stessa scala in alba/notte: maschera di studio, non un golden. Prima della produzione: prova sul fit con HUD a 1440×900, 2000×1024 e 21:9. Nessuna opzione scelta dall'agente.
3. **Una ruota dipinta, non quattro fondali.** Un solo giro contiene alba, giorno, tramonto, notte. Mostrare una porzione dell'arco dietro la cresta: ruota il cielo, mai nuvole di contorno, mare, montagne o HUD. Dipingere il raccordo 360°/0° come parte della stessa pennellata. Angolo = funzione monotona del progresso assoluto del clock esistente; archi e pendenze configurabili per fase, tangenti raccordate senza scatti. Le accelerazioni cambiano il ritmo apparente del cielo, non quello della simulazione. `ambientForPhase` resta la fonte di luce/calore; `nightShownAt` mantiene il giorno stabile alle velocità alte previste. Pausa, cambio velocità, tab inattiva, load e riapertura ritornano allo stesso istante senza rincorsa. La ruota è un principio pittorico: all'utente non devono apparire né mozzo né bordo del disco.
4. **Luce e moto.** All'alba una lama pesca sulla faccia alta della neve, poi sul bordo superiore di un banco; al tramonto più rame sulle cime e ombre viola fredde nella valle; di notte neve blu leggibile, senza filtro blu sul testo o sulle risorse. Niente pulsazione globale. Per le nuvole laterali partire in lab da 2–4 px di escursione complessiva a 1440×900 in 25–45 s (ipotesi da tarare), sagoma grande stabile, lembi sfalsati. Nessun attraversamento della mappa o del picco. Queste non sono la tempesta di vetta né le ombre nuvolose già presenti. Reduced motion: pose stabili per fase, niente deriva, scie o bagliori rapidi.
5. **Lessico astronomico, per gradi.** Ordinario: una costellazione riconoscibile anche senza linee, un pianeta non scintillante, nebulosità blu confinata a poche stelle. Occasionale: congiunzione sopra una sella; raro: luna blu di lore oppure luna piena ramata in eclissi. Una falce non diventa rossa per simulare un'eclissi lunare: il quadrante Time resta un simbolo di notte, non un secondo astro sulla mappa. **Cometa multi-notte — idea aggiunta dal Director:** una striscia chiara quasi impercettibile appare per più notti, cresce, passa vicino alla costellazione e poi sparisce; il ricordo nasce dal cambiamento progressivo, non da un flash. Deve restare dentro il cielo/ruota, mai sopra cresta, nuvole, mare o HUD. **Pioggia di stelle cadenti — idea aggiunta dal Director:** brevi scie rare e divergenti, non una grandinata di particelle; più credibile come ricorrenza nello stesso periodo dell'anno di gioco. Il progetto non mostra oggi un calendario/stagioni canonico abbastanza forte da governarla: fino ad allora resta candidata lab/seed o dipendente da una futura nozione di anno, non una feature di produzione già impegnata. Scegliere un solo evento pilota dopo la prova del giorno ordinario; valutare cadenza, esclusione reciproca e calendario persistente/seed prima di estendere `AmbientDirector`. Niente tiro casuale a ogni frame, ricompensa implicita, pop-up o nuova valuta.
6. **Prova che il moto funziona.** Test permanente: stesso istante → stesso angolo e stesso evento dopo reload; monotonia e continuità ai quattro confini e al wrap; pausa immobile; high-speed/reduced-motion; maschera cielo fuori dal mare. Per cometa/pioggia di stelle: traiettoria e fase derivate da seed/calendario, mai casuali frame-per-frame; nessun pixel fuori dalla maschera cielo; reduced-motion le sostituisce con pose statiche o le disattiva. Clip headless WebGL a velocità reale per le nuvole + giro completo accelerato per leggere le fasi, senza ricavarne giudizi sulla velocità normale. Misurare spostamento dei lembi, frame time e texture rispetto alla baseline; confrontare gioco con/senza montaggio, nessuna intersezione cresta/chrome. Se si nota prima la rotazione che il cambio della luce, o il cielo compete con un allarme risorse, la prova non passa.

**Ricerca per art direction, non texture da importare.** [Rare/SIGGRAPH, *The Technical Art of Sea of Thieves*](https://dl.acm.org/doi/10.1145/3214745.3214820): forme delle nuvole controllabili dagli artisti senza impegnarsi in una simulazione costosa. [Sucker Punch, VFX di *Ghost of Tsushima*](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/): più materiali concordi sulla direzione del vento rendono credibile il mondo; non serve più densità di particelle. [NASA, Merope](https://science.nasa.gov/missions/hubble/reflecting-merope/): prendere il ritmo dei filamenti, non trasporre una fotografia spaziale nel fondale. [NASA, eclissi](https://science.nasa.gov/moon/eclipses/) e [Blue Moon](https://science.nasa.gov/science-research/planetary-science/27jul_bluemoon/): distinguere il rame di un'eclissi dal blu fantastico del nostro mondo.

### 18.3 — Critica della tavola — voci mappa

- «Night 11» sopra una pianura gialla e nuvole bianche: la scritta dice notte ma il paesaggio dice mezzogiorno. Prima prova: nascondere il quadrante e chiedere di distinguere alba e tramonto dalla direzione della luce sulla neve, non solo dal colore del cielo.
- Tre candidati non celesti: **meridiana di neve** (il primo sole percorre due creste, non tutto il continente); **il ponte racconta il ritorno** (due lumi varcano il ponte solo quando rientra davvero una spedizione, non traffico casuale); **la notte del borgo** (al tramonto si accendono prima le finestre sulla strada, poi quelle della piazza; l'osteria resta l'ultima luce sull'acqua). Tutti leggibili anche senza interazione, nessun segnale importante affidato alla sola animazione. Valutare un candidato alla volta. Non rivendere come novità arcobaleno della cascata, lucciole, fauna o rotte navali: già coperti da PLAN-089/092/101/103.

### 18.4 — Censimento idee 2026-11-26 — parte mappa

#### Censimento idee 2026-11-26 — audit implementato / previsto / nuovo

Verifica su codice e indice piani (titoli/config, non audit di rendering completo).

**Già implementato — non aggiungere:**
- Percorso spedizione su /game: overlay continuo con linea percorsa, glint, marker del gruppo (`questJourneyRouteConfig.ts`). L'idea "fila di lumi" sarebbe un upgrade estetico di questo, non una feature nuova.
- Hover territorio: la regione si illumina con bordo inchiostro e nome dopo 1 s (`PixiWorldMap.tsx`). L'idea "pozza di luce calda al passaggio sui POI" è una variazione di stile di qualcosa che esiste.
- Fumo vulcano, cenere/braci con fase, meteo regionale, fauna, stormi, navi, cascata, suono di zona (PLAN-089…101).

**Già previsto in altri piani — non duplicare:**
- Fulmine delle corone temporalesche: già in PLAN-105 («fulmine da base della corona»).
- Faro: valutato e rimandato in PLAN-089 («Faro: non per ora»). Il fascio notturno del faro richiede una ri-decisione esplicita del Director, non entra di default.
- Finestre del borgo che si accendono al tramonto: già candidata in questo piano («la notte del borgo»).

**Principio Director (2026-11-26):** «la mappa deve essere reattiva a cosa succede al giocatore, nn casualmente» — cambiamenti della mappa ammessi solo se legati a quest, eventi, scoperte o stato reale del gioco. Unica eccezione strutturale: il ciclo alba/giorno/tramonto/notte del cielo, che è il clock di gioco già approvato (la ruota), non decorazione ambientale. Alba e tramonto nel cielo sono quindi già previsti: sono le fasi della ruota stessa.

**Scartati dal Director (2026-11-26):** respiro lento del vulcano; fumo dei camini del villaggio; raggi di luce all'alba dalle creste; POI ignoto come medaglione velato; cronaca miniata; cascata/linea di neve reattive al meteo. Motivo: cambiamenti ambientali o casuali, non reattivi. Possono rientrare solo se riproposti legati a eventi reali del gioco (es. il vulcano che si intensifica durante una minaccia attiva da quella regione).

**Candidati confermati (mappa; i candidati HUD 1, 2, 7, 11 restano in PLAN-137):**
3. **Lanterna a poppa delle navi di notte** (produzione, upgrade PLAN-101): un punto luce caldo sulle navi delle rotte esistenti dopo il tramonto.
4. **Vento come unica variabile di config** (produzione): fumo vulcanico, lembi di nuvola, drappo di Voce, neve ventosa leggono la stessa direzione/intensità da config.
5. **Sfocatura diorama cotta nell'arte dell'apron** (produzione, costo zero runtime): nuvole e quinte degli angoli leggermente sfocate nel dipinto, mai sfocatura in tempo reale.
6. **Aurora boreale rara nel cielo nord** (lab): due texture a bande in scorrimento lento dentro la maschera cielo; in esclusione con gli altri eventi celesti e preferibilmente agganciata a calendario/evento, mai tiro casuale.
8. **Stelle riflesse nel lago** (lab): pochi punti fermi della costellazione sul lago della cascata di notte; dispositivo che rende scopribile l'eclissi (il riflesso si spegne prima che si noti la luna).
9. **Nebbia mattutina nelle valli** (lab, estensione PLAN-098): banco basso sul fiume all'alba che si dissolve in 30–60 s; candidata più debole per il principio di reattività — valutare in lab se legarla a condizioni di gioco reali o scartarla.
10. **Faro sulla costa** (lab→produzione, ri-decisione Director 2026-11-26 «Potremmo aggiungere un faro in effetti» — supera il rinvio PLAN-089 «non per ora»): di notte un fascio lento spazza il mare e tocca le navi delle rotte esistenti. Dipendenza: serve un edificio/torre faro sulla costa — verificare se nella mappa esiste già una struttura adatta o se va dipinta come scenario addition prima del fascio.

Regole di famiglia: un solo evento celeste raro per notte (aurora, cometa, pioggia di stelle, eclissi in esclusione reciproca); gli upgrade entrano uno alla volta, mai in batch; ogni candidato deve dichiarare a quale stato di gioco è agganciato prima di entrare in produzione.

### 18.5 — Villaggio

#### Villaggio: prima la lettura, poi la luce

Decisione registrata come riferimento, non ancora direzione di produzione: anche proporzioni e disegno delle case di Night 11 sono preferibili; la luce probabilmente contribuisce ma non spiega tutto. Il primo confronto era errato (cascata invece del borgo). Studio corretto 2×2 sul plate reale `cottages-none-none-none.webp` contro il crop di Night 11: [colore e valori](../../../../.mw/specs/mappa2-apron/visual-fork/night11-village-read.png). La differenza non è solo luce: le case attuali sono tre casette isolate quasi identiche; nel riferimento i volumi si aggregano in cortili, i tetti hanno pendenze e luci diverse, sentieri e radure chiudono la composizione. Però il riferimento è anche più denso: non copiare densità o disposizione senza la matrice dello stage.

1. **Gate di lettura (`selected: null`) — gerarchia, non architettura.** A: mantenere posizioni/orientamenti del borgo e correggere valori, tetti, direzionalità. B: rifare le forme volume/tetto/annesso ripensando la gerarchia delle masse. Ogni variante: di giorno e al tramonto, alla distanza di lettura normale di /game; confronto anche in bianco e nero. Non sono scelte layout riqualificanti perché la matrice T16-B governa posizioni e coordinate.
2. **Misura delle forme, non una copia.** Estrarre in un crop hi della produzione: quante case, rapporto fronte/tetto, angoli dei tetti, direzioni delle ombre, quanto terreno tra case e strade. Registrare per ogni edificio volume principale, annessi, orientamento del tetto, faccia illuminata e contatto col suolo (nella stessa matrice). Fare una prova speculare in Night 11, senza copiarne una casa specifica.
3. **Ipotesi di luce da verificare.** L'illuminazione del progetto sembra più piatta perché il sole non bacia i tetti come una faccia dominante, l'ombra delle case non chiude verso il suolo, chiome e case non condividono una stessa direzione. Verificare separatamente: illuminazione diretta, contatto col terreno, unità fra edifici/vegetazione. Il campo in bianco e nero rivela se bastava la luce o serve forma.
4. **Vincoli.** Le famiglie `village_stage_0..N` e il pilot T-012 restano la direzione evolutiva; questo gate vale sullo stage esistente prima di aggiungere stadi. Nessuna trasformazione arbitraria di edifici o POI: tutto passa dalla matrice T16-B e dal remap di PLAN-135. Lavoro headless, budget e profilo materiale invariati.
5. **Esito.** Red-first su borgo luce/valori nel file owner appropriato (`tests/unit/idleVillage/mappa2ApprovedLook.test.ts` oppure `timeOfDay.test.ts` se resta una proprietà del clock) e human-eye sulla tavola 2×2 decisiva. Il gate non produce produzione prima del ruling.

### 18.6 — Battesimo operativo 2026-11-27, punti 5 e 6 (storico)

5. **Cielo nord.** Prima produzione: cielo dipinto dentro la maschera mare nord, dietro cresta e nuvole, con base giorno oscurata dal sistema notte esistente e stelle che emergono solo di notte. Il moto è una rotazione/scorrimento lento deterministica dal clock, non camera né secondo orizzonte. La scia sole/luna sul mare entra solo come velo controllato clock-driven se non compromette layer/performance; altrimenti resta fuori dal bundle.
6. **Incremento 1, non riduzione del mandato.** La sostituzione pittorica integrale di Voce/nav/trio, il rifacimento S1–S9 dello stash e il gate villaggio non sono chiusi nel primo incremento e restano lavoro obbligatorio successivo. In più il Director ha corretto esplicitamente la traiettoria: il lavoro sul cielo va **unito** al reframe della mappa di PLAN-135 §16 — centro mare+continente a scala `0.90` con shift `+58px` world — e lo spazio liberato a nord non va riempito con mare sintetico ma con **cielo**. Il cielo dentro la maschera mare esistente realizzato nella notte 2026-11-27 è quindi solo un prototipo parziale: non soddisfa il mandato finché non esiste la ricomposizione/coordinate remap di PLAN-135 e il nord esposto diventa cielo.

### 18.7 — Confronto candidate e handoff mare+cielo (storico, superato da §17)

#### Confronto candidate reframe/cielo contro mockup approvato (2026-11-27)

Prima tavola di confronto, richiesta dal Director perché mancava: `test-results/plan137-night11/plan135-candidate-vs-approved-board.png`. La cella A è il mockup approvato PLAN-135 `0.90 bottom-match` (ancora con mare a nord, quindi riferimento geometrico, non direzione finale del cielo); la cella B è la candidate offline v4; la cella C la differenza amplificata; la cella D il fit HUD approvato. Esito: candidate **respinta al quality gate visivo** — cuciture orizzontali/rette, transizioni sintetiche, isole che rischiano di leggersi sospese nel cielo, sagoma triangolare/ghosting e nessuna verifica nel fit `/game` con HUD. La candidate resta offline e non va integrata in produzione in questo stato.

#### Handoff congiunto mare+cielo — nessun nuovo piano (2026-11-27)

La direzione corretta è eseguire una micro-slice dentro PLAN-135 §16.6, non aprire un terzo piano. Per questo piano restano proprietà di PLAN-137 solo: ruota giorno/notte, cielo reattivo/clock-driven, moto lento delle nuvole, scia sole/luna, integrazione percettiva con HUD e witness giorno/notte. Geometria, asset pack, composizione offline, mare pulito e coordinate restano proprietà di PLAN-135.

Il lavoro già presente in `/game` — cielo nella vecchia maschera mare, stelle, scia mare e clock — è prototipo/incremento parziale. Non va rimosso automaticamente, ma non conta come completamento del mandato `0.90/+58 + cielo nord` finché la candidate ricomposta non passa il quality gate e il remap coordinate non è integrato.

Ordine obbligatorio per la prossima sessione:

1. diagnosticare layer/maschere prima di modificare il compositore, separando base, backing cielo, futura ruota dinamica, cresta e nuvole;
2. costruire candidate v5 offline, non distruttiva, con layer/maschere runtime utilizzabili e non solo un composito dimostrativo;
3. confrontarla a pari scala con baseline approvata e fit HUD prima di integrare, includendo il gate A/B già previsto: cielo diretto contro cresta oppure lama di mare solo ai fianchi dietro le nuvole;
4. solo dopo gate verde rigenerare derivati, rimappare coordinate e integrare in modo reversibile;
5. chiudere con witness `/game` headless 1440×900 giorno/notte letti inline.

È vietato ripetere l'errore appreso in P-018: niente decorazioni/effetti nuovi prima della geometria, niente candidate isolata senza confronto, niente claim visivo senza immagine effettivamente letta.

## 8. Ripresa 2026-12-01 — decisioni Director (strada del "dipinto intero")

Dopo l'abbandono della ricomposizione/buchi (PLAN-140/141, 24 riempimenti automatici
bocciati), il Director sceglie l'apron come strada definitiva, con modifiche al piano
originale:

- **Dipinto intero prima delle strisce**: niente pilota a striscia singola. Prima si
  genera UN dipinto completo (canvas + margini in una sola generazione Gemini) come
  test di composizione; solo quando un dipinto piace si fa l'upgrade pezzo pezzo in
  alta risoluzione. Ogni generazione, anche bocciata, va conservata come riferimento.
- **Terra nuova VOLUTA nei margini**: si ribalta la regola «niente terra nuova
  notevole» del T2 originale. I margini est/ovest devono contenere terre parziali
  (scogliere, isole, reef) TAGLIATE dal bordo esterno — il mondo continua oltre il
  frame. Niente POI (villaggi, torri, rovine, navi, mostri): solo natura.
- **Nord quasi vuoto**: il margine alto resta prevalentemente mare aperto, al massimo
  isolotti lontani vicino agli angoli.
- **Bordo basso fermo**: niente margine sotto, il dipinto resta a filo.
- Canvas canonico byte-identico: nessun pixel esistente modificato o spostato.
- Pacchetto generazione: `.mw/runs/plan135/apron-dipinto-intero/` (canvas 3872×1736
  RGBA con margini trasparenti, versione gemini-size 1408px, prompt in PROMPT.md).

## Pianta compositiva approvata (Director, sessione amalgam 2025)

Bozzetto di riferimento: `.mw/runs/plan135/apron-dipinto-intero/amalgam-v8.png`
(visual IMPERFETTO — fantasmi di cucitura, ripetizioni — vale solo come indicazione
"cosa va dove", NON come sorgente pixel). Derivato da compositing manuale di
gpt-v1 + gpt-v2. Decisioni zona per zona:

- **Nord**: mare aperto quasi vuoto — fascia sacra per il cielo notturno PLAN-137.
  Unica eccezione: arcipelaghetto di atolli bassi nel quadrante NE, posizione
  medio-bassa (NON in alto — il Director ha segnalato "un'isola che va troppo a
  nord" nella v8: gli atolli devono stare bassi, lontano dalla fascia cielo).
- **Ovest**: grande massa giungla-scogliere con cascate (da v1) + giungla d'angolo
  a sud. Le cascate della massa ovest sono accettate dal Director come unica
  eccezione alla regola "niente attrattori focali".
- **Est**: NESSUN muro di scogliere (troppo simile all'ovest) — arcipelago rado
  di isole verdi anellate di spiagge, sparse, tagliate dal bordo destro.
  (Director: segnalato "un pezzo di roccia che non capisco" nella v8 — evitare
  forme rocciose ambigue, preferire isole chiaramente verdi/spiagge.)
- **Sud-est**: reef e atolli variati (da v1).
- **Sud**: intoccato, flush col dipinto canonico.
- Ovunque: niente POI, niente vulcani/castelli/torri/manufatti, niente cascate
  aggiuntive oltre la massa ovest.

Procedura di costruzione (strisce): ogni striscia = pacchetto (anchor canonico +
ritaglio bozzetto + prompt) → generazione esterna del Director → compositing solo
della parte nuova con controllo continuità pixel → approvazione a occhio.
Ordine: N (solo mare, caso semplice) → W1/W2 → E1/E2. Il centro canonico resta
byte-identico sempre.

## UPDATE — Pianta definitiva v9 approvata (Director) + regola di piazzamento corretta

SUPERSEDES le indicazioni di piazzamento della sezione precedente. Bozzetto
definitivo approvato: `.mw/runs/plan135/apron-dipinto-intero/amalgam-v9.png`
(versione con righe di visibilità: `amalgam-v9-visibilita.png`; rosso = limite
visibilità 16:9 a riposo, verde = bordo canonico; entrambe ±10%, il fit esatto
dipende da T1).

**Regola di piazzamento corretta (Director)**: la parte bella (isole verdi,
atolli, reef) si ADDENSA CONTRO IL BORDO CANONICO — dentro la fascia
verde-rosso, visibile a riposo — come continuazione naturale dell'arcipelago
del dipinto. Verso il bordo esterno del frame il mare si svuota: restano solo
le grandi scogliere tagliate e acqua aperta. Il criterio "tagliate dal bordo
esterno" resta valido SOLO per le grandi scogliere, non per le isole piccole.

Restano fermi: nord quasi vuoto (solo atolli NE in posizione BASSA), niente POI,
niente vulcani/castelli/manufatti, niente cascate oltre la massa ovest, sud
intoccato, centro canonico byte-identico.

## Contratto strisce (task verificabili)

Geometria: canvas esteso 3872×1736 (1x), canonico 2752×1536 a x=560..3312,
y=200..1736. Margini: 560px lati, 200px nord, 0 sud.

- **T2-N-pkg**: pacchetto striscia N — PNG striscia con ancora canonica (~35%),
  ritaglio amalgam-v9 corrispondente, prompt specifico in
  `.mw/runs/plan135/strips/N/`. Acceptance: i 3 file esistono.
  **Stato 2026-12-01: pacchetto preparato** — `N-input-3872x308.png` (banda
  bianca 200px + ancora canonica 108px = 35.06% del totale, pixel anchor copiati
  lossless da `base_flat.nocanopy.v2.webp`, sha256 `2eeb57f5…da09`),
  `N-reference-amalgam-v9-1875x149.png` (sha256 `9de579c7…c1`), `PROMPT-N.md`
  (sha256 `9fcbaf24…16`); verifica script locale: dimensioni attese, bande
  bianche pure, anchor pixel-exact.
- **T2-N-comp**: dopo generazione Director — compositing parte nuova, controllo
  continuità pixel al bordo (max delta colore lungo la cucitura), color-match,
  prima/dopo per il Director. Acceptance: nessuna cucitura visibile a occhio +
  delta metrico sotto soglia concordata.
  **Stato 2026-12-01: generazione N eseguita ma NON ingested.** Run agente via
  Gemini/CDP background (chat `https://gemini.google.com/app/8e529a18904b39d8`),
  output `.mw/runs/plan135/strips/N/gen-N-0.png` sha256 `530b66cd…64f9`.
  Hard fail dimensionale: `2928×232` contro input/prompt `3872×308`. Compositi
  upscalati/shifted prodotti solo come diagnostica (`N-composite-*.png`,
  report `N-generation-report.json`): la cucitura resta molto sopra baseline
  canonica (water seam scalar ~18.7 contro ~1.16 interno canonico dopo
  color-match+shift) e mostra disallineamento/repaint strutturale dell'ancora.
  Nessun pixel canonico modificato; nessuna striscia produzione accettata.
  Retry autorizzato dal Director nella stessa chat: output `gen-N-retry1-0.png`
  sha256 `3da01d52…1c1a`, ancora `2928×232` e con un oggetto vietato tipo
  ancora/simbolo nel margine est, più banding orizzontale nella fascia alta;
  respinto senza compositing. Il retry same-chat non è una strada utile.
  Director sceglie poi la strada tile native Gemini: pacchetto `strips/N/tiles/`
  costruito da `crop-plan.json` (`top-01..top-04`, input trasparenti `1376×768`,
  anchor da `base_flat.nocanopy.v2.webp`, prompt custom; manifest
  `N-tile-manifest.json`). Tutte e 4 le tile sono state generate in background
  con dimensione esatta `1376×768` e tab Canary puliti.
  **Esito validazione+stitching diagnostico 2026-12-01: batch tile N respinto,
  nessuna tile ingested.** `top-01` passa le metriche frozen ma ha ombre
  sommerse rettangolari/bloccate nella riserva di mare aperto; `top-02` ha
  mismatch colore/struttura tale che anche dopo color alignment controllato il
  bordo canonico resta una transizione brusca; `top-03` è l'unica candidate
  tecnica pulita (non ingested, solo riferimento); `top-04` fallisce repaint
  anchor (mean ΔE 9.20, p95 39.70), seam canvas, banding viola/orizzontale e
  contenuto (rocce/atolli fuori regola). Composito v2 kept-only + feather mare
  128px prodotto solo come evidenza: centro canonico byte-identico PASS, ma
  zoom seam mostra salto tonale/strutturale; T-04 prevale sulle metriche verdi.
  Report: `.mw/runs/plan135/strips/N/tiles/stitched-v2/N-tile-stitch-validation-report.json`;
  board: `stitched-v2/N-before-after-stacked-board.png`,
  `N-horizontal-seam-stacked-zoom.png`, `N-vertical-joins-and-risk-grid.png`.
  Prossimo passo: rigenerazione di **tutte e 4 le tile** — ruling Director
  2026-12-01: rigenerare anche `top-03` — usando `top-03` solo come riferimento
  palette/densità, non come tile accettata. Prompt package già preparato in
  `.mw/runs/plan135/strips/N/tiles/regen/` (4 prompt + README + index sha256);
  raccomandazione: chat Gemini fresche, non repair iterativo degli output
  respinti. Nessuna generazione avviata nel thread a budget basso. Resume
  operativo/handoff: `.mw/runs/plan135/strips/N/tiles/RESUME.md`.
  **Update rigenerazione 2026-12-02:** batch rigenerato e stitch diagnostico
  `regen/stitched-v1` prodotto. `top-01..03` PASS frozen/seam; `top-04` ha
  richiesto correzione strutturale north-only perché il crop d'angolo aveva
  trasparenza a L, poi variante esplicita plate-locked. Risultato metrico:
  canonical center byte-identico PASS, anchor repaint PASS, seam orizzontali e
  join verticali PASS. Stato però **candidate diagnostico non approvato/non
  ingested**: warning human-eye su `top-04` (transizione verticale attorno a
  world x=2752, mare outer piatto, atolli assenti) e il postprocess plate-lock
  richiede accettazione Director. Un anchored repair successivo è stato
  respinto a occhio perché espandeva foresta/scogliere nella fascia nord e
  aggiungeva rocce indipendenti; anche un retry v3 da chat fresca è stato
  respinto perché introduceva grandi masse cliff/foresta nella fascia nord e
  falliva la strict outer-water band. In seguito una variante corner-aware v4
  su input originale a trasparenza L è diventata il miglior candidate
  diagnostico: frozen/seam PASS dopo plate-lock esplicito, taglio verticale
  artificiale rimosso, ma con warning Director-eye su incursione foresta/
  scogliere (terra connessa fino circa a y=90 nella fascia nord 0..199) e
  dipendenza della futura strip E dalla grande struttura shallow/atolloide.
  Una successiva variante v5 più restrittiva elimina l'anello shallow/atolloide
  e passa frozen/seam/canonical-byte con plate-lock esplicito; resta candidate
  diagnostico non ingested perché la terra connessa sale comunque a circa
  y=109-130 e il contesto est generato crea una grande obbligazione di
  continuità foresta/scogliere per la futura strip E. Una variante v6
  sea-dominant, generata in modalità visibile/interattiva su richiesta
  esplicita Director, è il miglior candidate corrente: frozen/seam/canonical-byte
  PASS, nessun anello atolloide, mare aperto dominante a destra. Resta non
  ingested e subordinato a Director eye perché la chioma connessa entra comunque
  nella parte bassa della fascia nord. Correzione geometrica successiva: il
  contesto est sotto y=200 non è usato dalla strip N e non crea obbligazione
  automatica per la futura strip E; è solo reference opzionale. Dopo
  spiegazione il Director ha detto «procedi»: v6 è registrata come candidate
  tecnica corrente della strip N per continuare la pipeline, restituendo però
  non ingested in produzione e soggetta a occhio finale sul montaggio.
  **Update W strip 2026-12-02:** `left-01..03` generati in catena con overlap
  references. Frozen validation raw+plate-lock PASS per tutte e tre; stitched
  diagnostico W metrico PASS (canonical center byte-identico, seam verticali,
  join orizzontali, corner N/W). Human-eye però WARN/non accettato: resta una
  linea verticale tonale/texture al bordo canonico. Un seam-repair mirato di
  `left-01` passa i gate ma migliora solo marginalmente; evidenza che il
  problema nasce dal ripristino byte-identico del plate rispetto al plate
  internamente ridipinto da Gemini. Una fresh regen `left-01` è stata respinta
  a occhio perché perdeva continuità strutturale nella roccia senza migliorare
  abbastanza il mare. Test diagnostico successivo: inverse-repaint/low-frequency
  sul solo apron non basta (migliora metriche ma non texture/geometria); la
  variante concreta **edge-weld 2+24** — copia specchiata del bordo canonico
  solo nell'apron, hold 2px + fade coseno 24px — produce il miglior candidate W
  corrente: validazioni frozen PASS sulle tre tile, canonical center
  byte-identico PASS, seam verticali canvas PASS, e a occhio agente la linea
  verticale x=560 non è più una discontinuità netta nelle tre fasce esaminate.
  Resta **non approvato Director e non ingested**. Diagnosi successiva dei
  bordi orizzontali: i join tile/tile `left-01/02` e `left-02/03` non mostrano
  una hard seam compositing nel mare aperto (profili outer-sea quasi piatti);
  le variazioni middle/near sono contenuto costiero/reef. Il **corner N/W è
  invece una hard seam strutturale**: step ~23 luminanza nel mare esterno
  esattamente alla ownership boundary expanded y=200, perché la strip N è
  incollata sopra e la strip W sotto senza crossfade corner; la divergenza
  cromatica/texture fra generazioni indipendenti diventa quindi riga netta.
  Questo difetto non è causato dal boundary-weld verticale e richiede una
  strategia corner separata prima di qualunque ingestione. Test successivo
  (probe `corner_weld_probe.py`, diagnostico non ingested): **mirror-weld del
  bordo inferiore N dentro il top della strip W, hold 2px + fade coseno 64px**
  riduce lo step al boundary da ~23 a ~0.02 luminanza (outer sea), canonical
  center byte-identico PASS, e a occhio agente la riga netta sparisce senza
  artefatti mirror leggibili — resta solo un gradiente tonale che legge come
  profondità naturale. La variante corta 2+24 lascia invece una banda morbida
  avvertibile. Candidate corner: mirror2+64. **Director APPROVED 2026-12-02**
  la variante finale con armonizzazione tonale: pipeline W formalizzata in
  `stitch_side_tiles.py` con post-steps deterministici documentati —
  tonal-harmonize s070 attenuato (mare apron eredita toni canonici di confine
  per riga, bassa-frequenza masked-sea, fade a zero entro riga 700) +
  corner-weld mirror2+64. Output ufficiale
  `.mw/runs/plan135/strips/side/stitched-left-boundaryweld-final-v1/`:
  tutti i gate PASS, corner photoLum 0.0048, canonical byte-identico,
  anchor ΔE 0. Resta non ingested finché la pipeline ASM non è approvata.
  Evidenza:
  `.mw/runs/plan135/strips/side/stitched-left-boundaryweld-v1/join-corner-diagnostics/north-west-corner-visual-profile.png`,
  report `.mw/runs/plan135/strips/side/stitched-left-boundaryweld-v1/join-corner-diagnostics/join-corner-diagnostics-report.json`.
  Evidenza boundary-weld verticale:
  `.mw/runs/plan135/strips/side/stitched-left-boundaryweld-v1/LEFT-original-vs-boundaryweld-stacked-comparison.png`,
  report stesso percorso `LEFT-tile-stitch-validation-report.json`.
  Correzione tooling: il validatore pilota ora usa `base_flat.nocanopy.v2.webp`,
  lo stesso riferimento degli input tile/runtime canonico; soglie frozen
  invariate. Revalidazione nocanopy: tutte le top tile PASS. Nessuna
  ingestione. Report:
  `.mw/runs/plan135/strips/N/tiles/regen/stitched-v1/N-tile-stitch-validation-report.json`.
- **T2-W1/W2, T2-E1/E2**: stesso ciclo (pkg → comp) per ovest ed est. W = massa
  giungla-cascate v1-style; E = arcipelago isole verdi anellate addensate contro
  il bordo canonico, svuotamento verso il frame.
- **T2-ASM**: assemblaggio canvas esteso completo 1x + upgrade hi-res 2x striscia
  per striscia. Acceptance: centro canonico byte-identico (hash check sulla
  regione centrale).
- **T1**: `restingFit` pure function (fit camera che garantisce HUD clearance —
  prerequisito per il montaggio).
- **T3**: montaggio runtime layer apron dietro al canonico + witness in-game
  headless `/game` entrambe le viewport (16:9 e 21:9 simulato) + occhio Director.

Ordine esecuzione: N → W1 → W2 → E1 → E2 → ASM. Ogni striscia è indipendente:
una rigenerazione non invalida le altre.

## Note operative finali (chiusura fase bozzetti)

**Geometria di mappatura**: gpt-v1/v2 e amalgam-v9 sono 1875×839 = canvas esteso
(3872×1736) scalato ×0.4842. Coordinate chiave in scala bozzetto: bordo canonico
x=271..1604, visibilità-riposo 16:9 circa x=150..1724 (assunzione 250px di
margine visibile per lato; ±10% finché T1 non fissa il fit esatto).

**Natura dei bozzetti**: GPT/Gemini ridipingono SEMPRE tutto, non possono
preservare pixel — quindi v1/v2/v9 non sono MAI sorgente asset: i loro pixel non
si riusano nel prodotto finale. Valgono solo come indicazione compositiva
(cosa-dove). Il centro canonico resta byte-identico perché è ancorato a
land_mask, POI, foam-mask, regioni, biomi, tasselli hi-res — una mappa "quasi
uguale" disallinea tutto il gameplay.

**Tecnica di compositing dimostrata** (usata per gli amalgam, riusabile nel
compositing strisce): graft con maschera feathered (~40-50px) + color-match
adattivo calcolato sull'anello di cucitura (ring mask 5%-70%) canale per canale.
Funziona bene su mare (texture stocastica); attenzione ai "fantasmi" quando si
coprono elementi solidi (scogli): la copertura deve essere opaca (mask=1) sopra
l'elemento da nascondere, il feather deve cadere tutto su acqua aperta.

**Donatori utili dentro gpt-v1** (coordinate bozzetto): arcipelago isole verdi
anellate x300-500 y150-410; atollo piccolo x375-465 y290-380; massa giungla-
cascate ovest x0-271 y240-640; reef SE x1560-1875 y430-600. In gpt-v1 evitare:
vulcano x1500-1700 y60-160, castello x1680+ y360+ — POI vietati.

**Task parcheggiato — fix laguna**: il quadrato chiaro nella laguna SE del
canonico (seam da generative-fill cotto in hiraw) è task SEPARATO da questo
piano. Metodo dimostrato funzionante: texture donatrice caustiche (esiste in
`.mw/runs/plan135/apron-dipinto-intero/`, prompt riferimento in conversazione)
+ cucitura procedurale; iter4 `fix-lagoon-after4.png` quasi buono — restano da
eliminare simmetria a farfalla del tiling, alone giallo residuo, mezzo punto di
luminosità. Note in `fix-laguna-notes.md`. Da riprendere in thread dedicato.

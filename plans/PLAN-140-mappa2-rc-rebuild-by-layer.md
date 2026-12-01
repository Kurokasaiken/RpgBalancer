---
title: "PLAN-140: mappa2 con le cime libere dalla HUD — ricostruzione strato per strato sopra il dipinto ricomposto"
status: active
created: 2026-11-30
revised: 2026-11-30 (r006 — review Claude Code su r005, verificata contro codice e misure; r005 = dibattito multi-AI web, run 20261130-1149-plan140-debate)
baptism: 2026-11-30 / Director «battezza e procedi» / spec-sha256 dc85ec3b913ce56538c174e630ebac0fe9ea476b44da7f2800f080d8c5811eaa
supersedes: PLAN-135 §17.4 P3–P6 (metodo dei derivati); geometria PLAN-135 §16.1/§17 e R-399 «s=0.91 dy+75» invariata
---

# PLAN-140 — mappa2 con le cime libere dalla HUD: ricostruzione strato per strato

> **BATTEZZATO** — Director 2026-11-30 *«battezza e procedi»*, spec-sha256 `dc85ec3b…1eaa` (r006).
> r006 (review 2026-11-30, Director «Sì, correggili»): il puntatore di generazione per gruppo di r004/r005
> è sostituito da **una radice unica degli asset rc** + pila nuova servita solo in dev + **un solo switch a F5**
> (§4 D1, §5.F0–F1, §7.4). Motivi verificati nel codice: il renderer non risolve tutti gli asset via manifest
> (dipinto `MAPPA2_RC_LAND`, piastre luce `MAPPA2_GAME_GRADE` con replace `/base/fx/→/rc/fx/`, piastre notte
> `TOD.plates`, regioni `MAPPA2_RC_REGIONS_BASE`, file a nome fisso), lo schema ha un solo `packRoot`, /game
> carica `rc/manifest.json` (non `base/manifest.rc.json`, copia identica), e la regola «prefisso del DAG»
> lasciava figli vecchi sopra genitori nuovi. Altre correzioni r006: G1 solo continente × barra risorse,
> catture ripetibili (orologio fermo + seed + rumore di fondo misurato), staging fuori da `public/`, chiome,
> G8 per pezzo di appartenenza, D2 senza 21:9, chiusura anche R-400.

## 0. Richiesta (verbatim, 2026-11-30)

*«dobbiamo avere la mappa ma senza che la montagna sia coperta dalla HUD delle risorse.
Abbiamo un modo d ricrearla migliore o dobbiamo correggere questa?
M serve un plan, nn voglio che la correggi tu. E il plan deve prevedre anche test x capire se è risolto e in caso continuare ad iterare fino a raggiungere la soluzione»*

## 1. Goal

`/game` mostra mappa2 con il continente ricomposto (geometria già approvata: continente `s=0.91`, `dy=+75`,
angoli fermi — R-399) in modo che **nessuna cima sia coperta dalla barra risorse** e che la mappa sia, strato
per strato, **pulita come la canonica** (`?look=v1`): stessi effetti, stesse animazioni, nessun difetto nuovo.
«Risolto» è definito dai test di §6 + lo stato degli strati di §7.8, non da un giudizio a parole.

## 2. Diagnosi (misurata il 2026-11-30, prima di scrivere il plan)

Evidenza: `.mw/runs/20261130-rc-audit/` — `board-rc-vs-canonical.jpg` (runtime, stessa camera),
`art-rc-vs-canon.jpg` e `art-top-crop.jpg` (solo dipinto, niente motore).

1. **Il dipinto ricomposto è sano.** `rc_base_flat.v2.webp` letto da solo: continente rimpicciolito, lago sopra
   la cascata integro, cascata intera, coralli presenti, mare senza blocchi né linee. Unico appunto: il mare
   liberato è più piatto/meno turchese della canonica (già noto come D3 in PLAN-135 §17.3).
2. **I difetti nascono negli strati che il motore mette sopra.** A runtime compaiono: blocchi di mare
   rettangolari e tagli verticali della terra, linee scure curve («stella») e archi scuri, puntini/rumore, schiuma
   bianca satura, sagoma grigia sulle cime con il lago «mangiato» e la cascata spezzata in due, chiazze sfocate di
   nubi sul mare, vuoto nero in alto al centro, coralli sbriciolati. Nessuno di questi è nel dipinto.
   Esempio verificato: in `rc/manifest.json → pack.waterfall` (copia identica: `base/manifest.rc.json`), `lakePolygon` e `impactPoint` sono **identici al
   canonico** (geografia vecchia) mentre `flowRect`, `lakeRect`, `paintedFlowRect` sono stati spostati — lago e
   cascata animati vengono disegnati metà sul punto nuovo e metà sul vecchio (causa probabile della cascata
   spezzata e del lago «mangiato»; attribuzione completa in F2, T-33).
3. **Il builder attuale rifà tutto in un colpo e controlla solo alla fine.**
   `scripts/plan135/build-recomposed-pack.py` deforma ~15 famiglie di asset (maschere, piastre di luce, notte,
   schiuma, onde, coordinate) e riempie il mare con un riempimento sintetico; la verifica è uno screenshot
   finale letto a occhio. Tre «ondate» di correzioni (R-399) non sono arrivate a convergenza: è il caso esatto
   di **T-32 regola 5** (dopo 3 rattoppi si rigenera) e **T-33** (attribuire lo strato prima di correggere).

## 3. Decisione: né rigenerare il dipinto, né rattoppare il pack — ricostruire gli strati

Risposta alla domanda «ricrearla migliore o correggere questa?»:

- **Il dipinto si tiene** (punto 2.1): rigenerarlo vuol dire rifare il lavoro migliore che abbiamo.
- **I derivati del pack `rc/` si buttano e si ricostruiscono uno alla volta**, ciascuno con il suo test che deve
  passare prima di accendere il successivo. Uno strato che non passa in 3 tentativi si **spegne** o si
  **rifà con un altro metodo** — decide il Director (T-32).
- **Regola di costruzione dei derivati**, in ordine di preferenza:
  1. *Derivare* dal dipinto ricomposto o dalle maschere rc già validate (es. distanza dalla costa, zone di surf).
     I **campi continui** (distanza dalla costa, canali di `sea_zones`) si **ricalcolano** sempre dalle maschere
     binarie rc validate: non si ricampionano mai (né nearest né bilineare).
  2. *Trasformare con la stessa trasformazione del pezzo* (continente → `s,dy`; angoli → identità), **senza**
     riempimenti sintetici. Dove il pezzo trasformato lascia un buco, il valore viene dalla stessa piastra
     campionata nel mare rc vicino — con **specifica per classe**:
     maschere binarie → campionamento nearest/soglia (mai bilineare, niente feathering universale: il feathering è
     esso stesso un riempimento sintetico e crea aloni nelle maschere);
     piastre RGBA → ricampionamento con alpha premoltiplicato;
     manifest/coordinate → punti e poligoni trasformati, mai campionati da pixel.
     Quando F2 registra che il file canonico è prodotto da uno script generatore, **si rilancia quel
     generatore sul dipinto rc** prima di qualunque campionamento.
  3. Se nessuno dei due è pulito, lo strato resta spento e si apre una decisione Director.

Alternative scartate:
- *Correggere il pack attuale*: 3 ondate senza convergenza (T-32); i difetti sono sparsi su tutti gli strati.
- *Rigenerare il dipinto con Gemini*: PLAN-135 §13–14 ha già fallito il gate di fedeltà (p95 ΔE 22.5 > 18)
  e il dipinto attuale è già buono.
- *Spostare la camera senza toccare la mappa*: misurato in PLAN-135 §1, a 16:9 non c'è margine.

`visual-fork: skipped — nessuna nuova scelta estetica: geometria approvata (R-399 «s=0.91 dy+75», PLAN-135 §16.1/§17),
ogni strato deve riprodurre il proprio aspetto canonico; baseline = /game?look=v1 stessa camera — puntatore:
.mw/runs/20261130-rc-audit/board-rc-vs-canonical.jpg`

## 4. Decisioni del Director

Prese prima del battesimo (non più opzioni — il testo le applica):

- **D1 — Cosa vede /game mentre si lavora: la ricomposta resta live** (decisione Director 2026-11-30).
  Politica (r006): /game mostra **la ricomposta attuale (rc-attempt1) intera e invariata fino a F5**; la pila
  nuova vive in una radice separata, visibile solo in dev (`?rcRoot=staging`, §5.F1), e a F5 si passa a lei
  **tutta insieme con un solo switch**. Così /game non mostra mai buchi né miscugli di strati vecchi e nuovi.
  Perché non a gruppi: le maschere (F4.1) sono antenate di quasi tutti gli altri gruppi; promuovere solo le
  maschere lascerebbe live schiuma, luci e cascata costruite sulle maschere vecchie — esattamente lo stato
  misto che produce i difetti di §2. Promozioni parziali su /game solo con ruling Director, e solo di un
  gruppo insieme a **tutti** i suoi discendenti già validati.
- **D2 — Finestre che devono avere le cime libere: quelle di PLAN-135 D1 escluso 21:9** (decisione
  Director 2026-11-30; **21:9 tolto** il 2026-11-30, Director: *«Togli 21:9 dal plan»*). Elenco: 2048×1024,
  2000×1024, 1920×1080, 1920×1200, 2560×1440, 1440×900, 1536×864, 1366×768, 1280×720. Misura di fattibilità
  sulla maschera terra rc (`.mw/runs/20261130-rc-audit/g1-all.json`): tutte libere; a 2048×1024 margine ~3 px
  oltre gli 8 richiesti. 21:9 (2560×1080, 3440×1440) resta coperto di 78–105 px ed è fuori dal contratto.
- **D3 — Mare liberato più piatto della canonica (punto 2.1).** Da decidere al gate F3 guardando la tavola:
  accettare, oppure ritoccare solo il colore del mare liberato.
- **D4 — Tasselli hi-res (oggi spenti sotto rc).** Decidere **prima di F4.9**: rigenerati dal dipinto rc hi-res
  oppure APPROVED_DISABLED. Arrivare a F4.9 senza ruling firmato è **esso stesso uno stop** (§7.7).
  Proposta: **rigenerarli** — ruling 2026-11-10 «voglio che i player possano zoomare» (look v2 hi-res default
  su /game); spenti, a zoom > 1 il dipinto rc si vede ingrandito e morbido.
- **D5 — Chiome (canopy).** La canonica ha 40 strati di chiome con oscillazione; il pack rc ha
  `canopyLayers: []` (chiome cotte nel dipinto, oscillazione persa). Decidere al battesimo: ricostruirle (F4.1b)
  oppure APPROVED_DISABLED. Proposta: ricostruirle (goal §1 «stesse animazioni»).
- **Lista opzionale APPROVED_DISABLED**: al battesimo il Director firma la lista degli strati che possono
  essere spenti senza ruling (default proposto: solo meteo regionale; hi-res e chiome seguono D4/D5). Uno strato **non** in lista
  spento = FAIL di chiusura. **La stessa firma copre la lista eccezioni di G8** (§6.G8) — nessuna eccezione
  scritta dall'agente giudicato.

## 5. Fasi

Ogni fase richiede lo stato garantito dalla precedente. Tutte le catture sono **headless/background**
(`scripts/lib/probe-launch.mjs`, `--use-angle=metal`), nessuna finestra in primo piano; GPU e profilo colore
della macchina di misura si annotano nel report (le soglie tarate su una macchina non valgono su un'altra).
Lo sblocco del pressure gate con `MW_PW_FORCE=1` è ammesso solo se la CPU reale è bassa e va annotato nel run.

### F0 — Congelare punto di partenza
- Applicare D1: la pila nuova nasce in `.mw/runs/plan140/staging/` (**fuori da `public/`**: tutto ciò che sta
  in `public/` è servito da Vite e finisce nel pacchetto Tauri — T-29). Il dev server la espone solo in dev
  tramite l'alias di F1.
- **Hash-lock**: registrare gli sha256 di `rc_base_flat.v2.webp`, `rc_base_flat.nocanopy.v2.webp`,
  `rc_Mare.v2.webp` e `Foreground` come **dipinto di riferimento** (non si toccano più salvo D3).
  **Congelare e hashare anche `rc/manifest.json` e i parametri della trasformazione** (`MAPPA2_RC_TRANSFORM`
  s/dy/centro, regola di appartenenza dei pezzi `move()` del builder, split del poligono cascata): sono input
  dei builder deterministici (§7.1), senza hash il determinismo non è dimostrabile. Controllare mtime/autore
  prima di toccare `rc/` (T-13: la sessione di R-399 può avere file in volo) e dereferenziare eventuali symlink
  prima di copiare file in staging (trappola `save_webp` attraverso symlink).
- **rc-attempt1 = lo stato attuale, congelato in git**: registrare lo sha del commit che contiene l'attuale
  `public/assets/world/mappa2/rc/` + `base/layers/rc_*`. Resta servito live su /game fino a F5 (D1), serve
  come riferimento rosso per la taratura, e il rollback dopo F5 è il ritorno a quel commit. Nessuna copia
  `rc-attempt1/` dentro `public/`.
- **Manifest unico:** `base/manifest.rc.json` e `rc/manifest.json` sono copie identiche; /game legge solo
  `rc/manifest.json` (`MAPPA2_RC_MANIFEST_PATH`). Si tiene quello, l'altro si elimina (o il builder smette di
  scriverlo) — due fonti dello stesso dato divergono al primo build.

### F1 — Banco di prova (prima di ricostruire qualsiasi cosa)
- **Radice unica degli asset rc (prerequisito di tutto il resto).** Oggi sotto rc il renderer prende i file da
  quattro posti diversi: manifest (`packRoot`), `MAPPA2_RC_LAND` (`base/layers/rc_*`), URL di config riscritti
  con replace di stringa (`MAPPA2_GAME_GRADE` `/base/fx/→/rc/fx/`, `TOD.plates`), `MAPPA2_RC_REGIONS_BASE`,
  più file a nome fisso letti relativi al pack (`secondary-water.json`, `fx/sea_pattern_tile.half.png`,
  `atmosphere-marks.json`). Si introduce **una sola radice** (`MAPPA2_RC_ROOT` in `mappa2ApprovedLook.ts`) da cui
  si risolvono **tutti** questi percorsi quando rc è attivo, e un seam dev `?rcRoot=staging` che la punta
  all'alias dev-only della pila nuova (`.mw/runs/plan140/staging/` servita dal dev server, mai inclusa nella
  build). Test: con la radice puntata su una cartella vuota, **nessuna** richiesta di rete rc va fuori da quella
  radice (ogni URL rc caricato inizia con la radice) — fallisce sul codice di oggi (red-first).
- Seam dev `?layers=<lista>` in `game-mappa2.tsx`/`PixiWorldMap.tsx` (solo dev, come `?light=`): accende solo gli
  strati elencati, uguale per canonica e rc. **Test di produzione blocking**: in build di produzione il seam
  è Auto-Neutral (nessun effetto) — non una nota, un gate.
- Script `scripts/plan140/ab-capture.mjs`: cattura rc e canonica **con la stessa camera e gli stessi strati**
  alle finestre di D2, vista a riposo + **6 inquadrature a zoom 1.6** (griglia 3×2 che copre tutta la mappa:
  servono a vedere i difetti da vicino ovunque, non sono ripetizioni) + **un'inquadratura per zona a zoom
  massimo (3×)** su cime/cascata, coste del continente e banda liberata (dove si vede il dipinto senza tasselli
  hi-res), **≥4 frame a 1,5 s** per le animazioni, giorno e notte (`?tod=`).
- **Catture ripetibili (prerequisito delle soglie):** onde, schiuma, nubi e vita si muovono, quindi due catture
  non sono mai identiche da sole. Regole: orologio della pagina installato **dopo** il boot e poi fermato
  (installarlo prima rompe Pixi — harness `/game`), casualità con seed fissato dove il codice lo prevede
  (`SEA_MARKS_SEED`) e seed dev-only da aggiungere dove manca, stessa camera via `__worldCamCtl.set`. Poi un
  **test di ripetibilità**: due catture della canonica nelle stesse condizioni → si misura il **rumore di fondo
  P99 per zona** (mare laterale, banda liberata, continente, cime). Ogni confronto «identico» di §6 usa quel
  numero come soglia; se il rumore di fondo non è stabile tra due esecuzioni, F1 non è chiusa. **Contratto di cattura doppio (r003, W-07/N1):**
  (a) **catture raw a parametri identici, nessuna riallineatura** — usate da G1, G2 e G11 (le cime devono
      stare fuori dalla HUD nella finestra reale: riallineare mascherebbe proprio la ricomposizione);
  (b) **confronto in mask-space**: per G3–G7 le bande/maschere della canonica sono **mappate analiticamente
      attraverso la trasformazione R-399** (`s,dy` applicato alla maschera, non riallineatura
      dell'immagine) e poi confrontate coi pixel rc. «Mai riallineare» vale solo per (a): la mappa delle
      bande è un calcolo geometrico deterministico, non una registrazione di catture.
- Script `scripts/plan140/defect-check.py`: i rivelatori di §6, output `report.json` con PASS/FAIL per test,
  per finestra, per strato, e **stato presenza** per strato (§7.8).
- **Taratura obbligatoria (red-first):** i rivelatori devono
  (a) dare **PASS sulla canonica** a tutte le finestre di D2 (nessun falso allarme) e
  (b) dare **FAIL sull'attuale rc-attempt1** su ognuno dei difetti visti il 2026-11-30 (blocchi, linee scure,
  puntini, schiuma satura, lago/cascata, vuoto nero, coralli).
  Se un difetto noto non viene preso, il rivelatore si corregge **prima** di andare avanti.
- **Set sintetico contro l'overfit:** tarare su due immagini fisse adatta il rivelatore al campione.
  Generare **mutazioni sintetiche della canonica** con maschere di verità + un **green set** (seconda camera,
  notte, altre finestre); tenere **fuori** una porzione di entrambi i set come held-out.
  **Le 6 classi di mutazione (r003, N5) con specifica per classe**: per ognuna bounding box, intensità
  relativa al mare locale, dentro/fuori la banda liberata, e criterio di accettazione esplicito —
  (1) blocchi rettangolari, (2) archi/linee scure, (3) rumore/puntini, (4) schiuma satura, (5) vuoto nero,
  (6) costa spostata, **più (7) strato rimosso e (8) strato appiattito** — le due mutazioni che rendono il
  test di presenza calibrabile (W-02). Senza (7)-(8) il lower-bound non è red-first.
- **Prodotti congelati della taratura (r003):** soglie su train + held-out; **rumore di fondo P99 per zona**
  (test di ripetibilità); **P99 dell'energia statica
  canonica per banda** (serve a G7, §6); **l'ordine lessicografico «candidato migliore»** (presenza PASS →
  residuo G5 OLD_ONLY → statico G7 → conteggio PASS); **la lista eccezioni G8 firmata/cappata** (§4);
  la metrica primaria di ogni strato (serve alla regola 2-flat, §7.7). Congelate **prima** che qualunque
  rebuild tocchi la staging (vietato allargarle dopo un FAIL — PLAN-135 §13.3).
- **Via «bug del rivelatore»:** se in F4 un FAIL è causato dal rivelatore e non dallo strato, si logga come
  detector-bug, si rilancia l'intero set rosso/verde e **non conta come tentativo** dello strato (è separato
  dal divieto di muovere i paletti).

### F2 — Inventario strati e attribuzione
- Tabella in `.mw/runs/plan140/layers.md`: per ogni strato del motore → file, chi lo legge nel codice, se è
  legato alla geografia, regola di costruzione (§3: deriva / trasforma / spento), **generatore originale del
  file canonico se esiste**, dipendenze a monte (DAG di §5.F4), **zona e metrica primaria di presenza**
  (serve a G11 e alla regola 2-flat di §7.7).
- Per ogni difetto della tavola del 2026-11-30, accendere gli strati uno alla volta su rc-attempt1 e scrivere
  quale strato lo produce (T-33). **Righe esplicite obbligatorie per coralli e vuoto nero in alto al centro**
  (attribuzione iniziale: coralli → vita/sea-marks/maschere, vuoto → maschere/piastre luce — da confermare,
  non dare per scontato). Serve per non ripetere gli stessi errori nella ricostruzione.

### F3 — Gate dipinto (STOP se non passa; blocca F4 fino al ruling)
- Solo `base + Mare + Foreground` rc contro canonica. Test G1 (cime libere), G2 (vuoti), G3 (blocchi), G4 (rumore).
  G1 qui è il test d'ingresso: la geometria è congelata, quindi se G1 fallisce a una finestra di D2 nessuno
  strato di F4 può rimediare → stop e ruling Director (camera, geometria o D2), non iterazione.
  Misura preliminare 2026-11-30 (`.mw/runs/20261130-rc-audit/g1-all.json`): passa a tutte le 9 finestre di D2.
- Tavola affiancata alla finestra del Director → **occhio del Director** + decisione D3. Se il Director non è
  disponibile F3 resta aperta: F4 non parte su «riveduto», parte su ruling scritto.
- **Stato F3 (post-ruling «procedi» sul metodo v9): FAIL per ruling Director
  «pessimo» sul candidato v9-method/R400.** PLAN-139 aveva fissato
  il backing mare v9 (non le varianti offsetdetail/offsetmid). L'attuale builder del pack
  `build-recomposed-pack.py` lo scartava con `diffuse_fill`; i repaint A2-A4 su quel fill sono
  respinti dall'occhio. Candidate offline in `.mw/runs/plan140/v9-method-r400/`: lo stesso
  `build-mappa2-pieces-candidate.py` di v9 con parametri sea .75/.35/donor-margin 70 e geometria
  0.91/+75; replay sulla vecchia geometria coincide col v9 originale (backing p99 delta=1).
  Montaggio isolato `scripts/plan140/build-v9-painted.py` non usa il fill del pack, preserva i
  coralli e non tocca `public/`. Witness headless in `shots/v9-method-painted/`: 10 PASS/3 FAIL
  sul painted-only a 2048x1024 (G3-night borderline, G6 senza schiuma in isolamento, G8
  manifest F4), **ma zoom freedN mostra ancora un bordo rettangolare**. La tavola
  `f3-v9-sea-history-stacked.png` documenta la texture ripristinata; la cattura
  `max-freedN-day-f0.png` e `f3-v9-seam-source-stacked.png` documentano il difetto residuo.
  Non promuovere a `/game` né iniziare F4: l'occhio ha respinto l'intero risultato,
  non solo il bordo. Attribuire il difetto per strato prima di un altro intervento;
  la somiglianza numerica col v9 non annulla il ruling. Il limite T-32 resta valido.
- **Nuovo ruling Director «fa una ricerca, controlla la docimentazione e fa il mare d nuovo».**
  Ricerca: §17.2 PLAN-135 prescrive mare dipinto continuo e terra ricomposta
  separatamente; la reference G2 di PLAN-139 vale per direzione reef/scogli,
  NON e' una plate mare approvata per produzione. Repro headless in
  `.mw/runs/plan140/shots/weather-isolation/`: il meteo regionale montato
  fuori da `?layers=` disegna nubi sulle vecchie cime; dopo averlo spento
  permane un grande rettangolo. Spegnendo anche il Mesh deep-sea
  (`x=-5200,y=-3400`) il rettangolo scompare. Il gate "painted-only"
  precedente comprendeva quindi due strati derivati non isolati: i suoi
  conteggi non possono valere come approvazione del dipinto.
  Due prove offline di sea plate continua (`sea-remake-g2/`, reference G2
  a 2x; `sea-remake-warp/`, warp del mare originale) sono state scartate
  dall'auto-ispezione: G2 inserisce scogli/isolette non autorizzati e perde
  nitidezza; il warp crea streak e deformazioni grandi. Restano solo evidenze
  in `.mw/runs/plan140/`, senza promozione/staging.
- **2026-12-01 — plate mare-only GENERATA via Gemini web** (ruling «adesso puoi
  usare gemini»): `generated-sea/sea-v3-0.png` 1376×768, mare puro coerente col
  ritaglio canonico allegato. Composito isolato `sea-remake-gen-v3/` (plate
  sotto pezzi R400 + coral-preserve; niente fill v9/A4). Runtime staging:
  rest pulito; a max-freedN restano i difetti dei LAYER DERIVATI gia'
  attribuiti (velo deep-sea, storm crowns canonici, crack coastFoam) — sono
  item F4, non del dipinto. **F3 in attesa di ruling occhio sul dipinto**;
  nessuna promozione.
- **Ruling Director successivo: «Runtime zoom nord: xè è cos' brutto? c'è
  tutta la sagoma d 1 altro colore? xè il mare è venuto così malre rispetto
  ale versioni precedenti?» → «procedi».** La plate generata su tutta
  l'acqua e' respinta; rientro F3 preservando ogni pixel di mare originale
  ancora valido. Repro rosso: nel candidato mare-only globale 248592/294588
  pixel di mare stabile differiscono >10 livelli dal canonico (MAE RGB
  7.5/29.0/26.8). Il mask `diagnostic-removal` copre 841398 pixel
  visibili, dei quali ~644111 erano mare canonico: non vanno tutti
  ridipinti. Nuova prova isolata `sea-preserved-v1/` (builder
  `.mw/runs/plan140/build-preserved-sea.py`): originale non scalato fuori
  dai 44px di costa vecchia + acqua di costa dal pezzo continente R400 +
  pittura nuova solo negli ex-pixel terra/costa lasciati esposti. 363243
  pixel di mare originale dentro la removal conservati; 263075 pixel
  stabili protetti conservati **byte-exact** nel PNG. Tavola offline
  `f3-preserved-north-offline-stacked.png` mostra old rc, v3 globale,
  candidato v1 alla stessa area. Staging punta a v1 solo per prova;
  `/game` live NON modificato. **F3 resta FAIL/in attesa di runtime
  headless a pari camera e nuovo ruling occhio.** Il probe runtime
  `probe-sea-compare.mjs rc solo` e' stato ucciso con exit 247 sotto load
  103, senza catture: non fingere che offline == runtime. Riprendere
  quando la macchina scende sotto soglia e confrontare rc solo,
  staging solo (meteo e deepSea rimossi) e staging full.
- **2026-12-01 — gate runtime F3: candidato preservato ancora FAIL.**
  `probe-sea-compare.mjs` ora aspetta che `GameBootScreen` sia smontato:
  le prime catture "riuscite" erano in realta' il loading screen, quindi
  invalidate. Nuove catture headless a camera nord/zoom 3 uguali in
  `shots/sea-compare/rc-solo/` e `staging-solo/` mostrano che la
  sagoma/rettangolo cromatico rimane anche con deepSea nascosto e meteo
  spento; nel candidato v1 la discontinuita' e' ancora evidente.
  Tavola `f3-preserved-runtime-solo-stacked.png`: **non attribuire
  l'intera sagoma al solo shader deepSea**, ne' dichiarare il dipinto
  approvato. Il run `staging full` e' fallito una volta per assunzione
  troppo stretta (2 Mesh candidati invece di 1; probe corretto), poi
  exit 247 senza log; manca il confronto full. Staging resta prova
  reversibile, live invariato. Prima di F4 attribuire la sagoma visibile
  in solo a sorgente/strato esatto, quindi iterare F3 con nuovo witness.
  Pixel probe sul composito offline v1 conferma che la grande regione
  ciano e' gia' nel dipinto (`rc_base_flat` e `rc_Mare`, uguali entro
  1-2 livelli): ai world pixel (1300,110) RGB=(8,94,115), (1450,110)
  RGB=(5,136,149), entrambi coperti dal repaint blend ~255/255.
  Il color-match globale della plate nuova non raccorda cromaticamente
  questo ampio bacino; lo shader non ne e' il proprietario. La banda
  debole del riferimento rc e' un problema separato.
- **Preview live su richiesta Director (2026-12-01):** `/mapV2` e' una route
  solo dev della stessa scena `/game`, ma risolve tutti gli asset rc sotto
  `/rc-staging` (ora `sea-preserved-v1` full-canvas). Nessuno switch F5:
  `/game` resta sul pack live. Probe headless con attesa fine boot:
  `shots/sea-compare/mapV2-full/{rest-day,freedN-day}.png`, 263 richieste
  staging. Vista intera accessibile con pan/zoom; allo zoom nord gli
  strati derivati stale producono ancora un'ampia banda nera e l'acqua
  dipinta una sagoma ciano. Si espone per il giudizio del Director, NON
  come approvazione F3. Documentation Impact: REQUIRED (route di review)
  coperto da questo addendum, R-400 e `RESUME.md`.

### F4 — Ricostruzione strato per strato (il ciclo di §7 per ognuno)
**DAG dichiarato con provenance a hash:** ogni strato registra in `.mw/runs/plan140/layers.md` gli sha256 dei
suoi input (dipinto, maschere a monte, manifest). Se un padre cambia dopo che i figli sono passati, **i figli
si ricostruiscono** (non solo si ri-testano).
Ordine (ognuno poggia sui precedenti — esecuzione **sequenziale**: il parallelismo moltiplica le ambiguità
di rollback per un agente solo):
1. Maschere terra/mare/acqua bassa/acqua interna/distanza costa (derivate dal dipinto rc). **Gate dedicato:
   IoU maschera-vs-dipinto** prima di aprire il punto 2 — le maschere sono la base di 8 gruppi e un errore
   qui si propaga in tutto il DAG.
   1b. Chiome (canopy) secondo D5: ritagli dal dipinto rc con la stessa regola di appartenenza dei pezzi
   (continente → trasformati, angoli → identità), manifest `canopyLayers` ripopolato, oscillazione attiva.
   Se D5 = APPROVED_DISABLED, si salta.
2. Schiuma, `surf_zones`, `sea_zones`, onde e sea-marks (derivati dalle maschere del punto 1).
3. Piastre di luce `game-grade-*`, `mountain-shade/clarity`, `sea-sapphire-*`.
4. Cascata e lago: maschere, rettangoli e poligoni nel manifest, fotogrammi dipinti.
5. Nubi, nubi orografiche sulle cime, meteo regionale.
6. Vita: sea-life, land-life, fauna, ambient-director, villaggio/bastioni/vulcano — **inclusi i coralli**
   (riga F2 dedicata).
7. Notte: piastre `night/*`, `night-lights`, bioluminescenza.
8. Regioni/biomi (`region_ids`, `biome_ids`, `regions.json`) e coordinate di gioco (POI, villaggio, journey,
   invasione) via `rcTransformPoint`.
9. Tasselli hi-res (oggi spenti sotto rc): rigenerati dal dipinto rc hi, oppure APPROVED_DISABLED per D4.

### F5 — Prova finale
- Tutti gli strati accesi **sulla radice staging** (`?rcRoot=staging`), tutte le finestre di D2, giorno e
  notte, pan/zoom/fit, hide-HUD.
- Tutti i test di §6 PASS + test permanenti verdi + tavola finale → **occhio del Director** alla sua finestra.
  Se G10 boccia, si rientra con attribuzione T-33 (§7.9), non a caso.
- Solo dopo, **switch unico** (D1): la pila validata viene scritta nella radice servita di `MAPPA2_RC_ROOT` in
  **un solo commit** (sha registrato; rollback = ritorno al commit rc-attempt1 di F0), poi si ripete la cattura
  di F5 **senza** `?rcRoot=` per provare che /game mostra esattamente la pila validata (sha degli asset caricati
  = sha della staging validata). Infine chiusura R-399 e R-400 e pulizia di `.mw/runs/plan140/staging/`.

## 6. Test — come si capisce se è risolto

Tutti automatici, sulle catture di F1, **confrontati con la canonica con gli stessi strati** secondo il
contratto doppio di §5.F1: G1/G2/G11 su catture raw a parametri identici; G3–G7 su bande/maschere
**mappate in mask-space attraverso la trasformazione R-399** (mai riallineatura di immagini).
Le **zone di identità** (mare laterale e angoli fermi, dove rc e canonica devono coincidere) si confrontano
pixel per pixel con soglia = **rumore di fondo P99 di quella zona** misurato dal test di ripetibilità (§5.F1)
— non «≈ 0», che con le animazioni non è ottenibile; la **banda liberata** (vecchia terra − nuova terra) deve contenere solo
segnale compatibile col mare. Una banda che esce dal quadro sotto trasformazione dà `NOT_COMPARABLE`, che
**non** vale PASS e **blocca la chiusura** finché non è risolta.
Ogni strato ha un **test di presenza** (G11): un livello vuoto, piatto o spento NON passa — è la contromossa
alla falsa convergenza (i test unilateri «rc ≤ canonica × k» passano banalmente a strato assente).
Le tolleranze qui sotto sono iniziali; F1 le fissa dopo la taratura (train + held-out) e da lì sono **congelate**.

| id | Cosa controlla | Come | Passa se |
|---|---|---|---|
| **G1** | Cime libere dalla HUD (lo scopo) | **terra del continente centrale** (canale alpha di `land_mask` rc, solo il pezzo continente — gli angoli fermi stanno sotto le barre laterali per scelta, ruling «quelli laterali nn sn importanti») + ombra dipinta delle montagne, proiettata con la camera di riposo vs il rettangolo reale della **barra risorse** (`[data-hudslot="resources"]`). Nubi e nubi orografiche **escluse**: si muovono e devono poter passare sotto la barra. Script di riferimento: `.mw/runs/20261130-rc-audit/g1-feasibility.mjs` + `g1-calc.py` | 0 pixel di continente sotto la barra risorse + margine ≥ 8 px, a **ogni** finestra di D2 |
| **G2** | Vuoti / buchi neri | regioni connesse con luminanza < soglia **per tod** (di notte la canonica stessa ha bui: soglia notturna più bassa) dentro l'area mappa | nessuna regione > 200 px² |
| **G3** | Blocchi e tagli dritti | segmenti rettilinei > 40 px **+ rilevatore di discontinuità asse-allineata** (i blocchi tonali non sono linee) sulle bande mare/costa mappate, esclusi la griglia di seam dei tasselli e i rettangoli HUD | numero rc ≤ canonica + 10 % sulle bande corrispondenti |
| **G4** | Puntini / rumore nel mare | energia ad alta frequenza (P95) e conteggio puntini chiari isolati per Mpx dentro la maschera mare mappata | rc ≤ canonica × 1,10 |
| **G5** | Fantasmi della vecchia geografia | **maschere esplicite OLD_ONLY / NEW_ONLY / SHARED**: per ogni strato geography-bound, energia di segnale nello strato dentro OLD_ONLY e copertura in NEW_ONLY | **residuo OLD_ONLY ≤ P95 della distribuzione di quella metrica sulla maschera mare canonica** (finestra tarata in F1 — «classe mare» è questa, non una parola); copertura in NEW_ONLY ≥ canonica-mappata × 0,9 |
| **G6** | Schiuma satura | area bianca satura nel mare per unità di costa **nuova**, e distanza dalla costa nuova | rc ≤ canonica × 1,2 (normalizzato per lunghezza costa) e ≥ 95 % entro la fascia di costa nuova |
| **G7** | Animazioni vive (schiuma, onde, cascata, nubi) | **≥4 frame** (F1): energia di movimento nelle bande mappate + **controllo negativo statico** + moto confinato nella bbox attesa; cascata: flusso connesso sorgente→impatto | rc ≥ canonica × 0,8 per banda mappata; **energia statica rc ≤ P99 statico canonico per banda ×1,0** (soglia congelata in F1 — «~0» è quel numero, non un avverbio); cascata connessa |
| **G8** | Elementi al posto giusto (lago, cascata, POI, villaggio, vita) | **non circolare**: la classe attesa di un punto è quella del punto originale canonico **portata attraverso la trasformazione del pezzo a cui appartiene** (continente → `s,dy`; angoli → identità; regola di appartenenza congelata in F0). Attenzione: oggi `rcWorldPoint` in `game-mappa2.tsx` applica la trasformazione del continente a **tutti** i POI, anche a quelli sugli angoli — G8 deve usare l'appartenenza, non `rcTransformPoint` così com'è; la classe misurata si legge **campionando le maschere/raster rc ricostruiti** (regole di soglia calibrate in F1 sulla canonica con held-out — niente classificatore addestrato); lago e cascata: sovrapposizione con l'acqua dipinta | **100 %** dei punti game-logic su classe corretta — eccezioni **solo dalla lista firmata dal Director al battesimo e cappata/congelata in F1**; le polyline journey non toccano mai mare; lago e cascata sovrapposti ≥ 0,8 all'acqua dipinta |
| **G9** | Nascondi HUD | e2e: dopo il toggle nessun marker/POI nel DOM e nessuno sprite di ancora nella scena | 0 (già coperto da test permanente: resta come regressione) |
| **G10** | Occhio del Director | tavola affiancata rc/canonica, stessa camera, alla sua finestra | ruling «ok» (human-eye, obbligatorio a F3 e F5; checkpoint intermedi a richiesta, non gate) |
| **G11** | **Presenza dello strato (anti falsa convergenza)** | per ogni strato richiesto: energia/segnale della sua zona primaria (dichiarata in F2) vs lower bound | ≥ canonica-mappata × 0,8 nella zona dello strato (bound iniziale, tarato in F1 con le mutazioni «strato rimosso/appiattito»); uno strato assente o flat **non passa** e conta FAIL se non è APPROVED_DISABLED |

Regola di lettura: `NOT_COMPARABLE` non vale PASS e blocca la chiusura. Le metriche segnalano, l'occhio
decide (T-30, T-04): G10 non si salta mai e non è automatizzabile.

## 7. Ciclo di iterazione — come si continua fino alla soluzione

Per ogni strato di F4:

1. **Costruisci** lo strato con la regola di §3 (script deterministico in `scripts/plan140/`, stesso input →
   stesso sha256 — input include manifest e parametri trasformazione, hashati in F0).
2. **Cattura** con `?layers=` = strati già validati + questo (F1).
3. **Testa** con `defect-check.py` — **subset economico per strato** (i test rilevanti allo strato + G1/G2/G5
   + G11 presenza); la **suite intera** corre ai confini di gruppo e a F5 (costo quadratico evitato).
   Registra in `.mw/runs/plan140/iterations.jsonl`: strato, tentativo, metriche, esito.
4. Se **tutto PASS** → **lo strato è validato nella staging** (niente promozione su /game, D1):
   (a) record in `iterations.jsonl`: sha di ogni file dello strato + sha della cattura che l'ha validato;
   (b) **commit** dei file dello strato nella staging versionata (o del loro sha in `layers.md` se la staging
       resta fuori da git per peso) — il commit è l'archivio immutabile e il punto di rollback dello strato;
   (c) i file di uno strato validato non si modificano più: se un padre cambia, lo strato si **ricostruisce**
       (provenance a hash, §5.F4) e passa di nuovo dal ciclo.
   L'unico passaggio su /game è lo switch di F5, tutto insieme. Motivo (r006): con un solo utente su un server
   locale e il gioco distribuito come pacchetto Tauri (asset fissati alla build), la promozione live per gruppi
   di r004/r005 — puntatore di generazione nel manifest, rename atomica, snapshot del renderer, header di
   cache — risolveva un problema che qui non c'è, e presupponeva un renderer che risolve tutto via manifest,
   cosa falsa (§5.F1, radice unica).
5. Se **FAIL** → **root-cause gate:** prima di contare il tentativo, riesegui il test contro lo strato
   immediatamente a monte nel DAG: se il segnale viene dal padre (es. residuo fantasma G5 su una maschera),
   il tentativo **non conta** e il lavoro torna allo strato padre. Altrimenti: attribuisci il difetto (T-33)
   → correggi **solo** la costruzione di quello strato → torna al punto 1.
6. **Distinzione errore builder vs fallimento ricostruzione:** un crash o un output malformato dello
   script di build si logga come *build error* e **non conta** come tentativo; contano solo i FAIL di metrica
   su cattura valida. I detector-bug seguono §5.F1 e non contano nemmeno loro.
7. **Stop e domanda al Director** — precedenza esplicita:
   - prima regola: **la metrica primaria dello strato (dichiarata in F2) non migliora per 2 tentativi di
     fila** (stallo precoce — «non migliora» è definito su UNA metrica, non su un vettore ambiguo);
   - seconda regola: **3 tentativi di ricostruzione sullo stesso strato senza PASS** (T-32);
   - terza regola: una correzione fa fallire uno strato già validato;
   - quarta regola: **arrivare a F4.9 senza ruling D4 firmato** (N4).
   La prima condizione che scatta ferma il ciclo. Al Director si porta: la tavola, la metrica, **l'archivio
   del candidato migliore** — selezionato con l'**ordine lessicografico congelato in F1** (presenza PASS →
   residuo G5 → statico G7 → conteggio PASS), conservato come **evidenza nel pacchetto di escalation,
   mai promosso** (T-32 esiste per non ereditare mezze soluzioni a valle) — e due scelte semplici
   (spegnere lo strato — solo se in lista APPROVED_DISABLED o con ruling — / rifarlo con un altro metodo).
   Dopo il ruling il ciclo riparte da quello strato.
8. **Stato degli strati:** ogni strato è `PASS`, `APPROVED_DISABLED` (spento per decisione scritta su
   lista firmata al battesimo) o `FAIL`/`IN_PROGRESS`. Il report di chiusura dichiara **strati-on / totale**;
   `APPROVED_DISABLED` non vale `PASS` e non è suono di «pulito».
9. **Re-entry da bocciatura G10:** se l'occhio del Director boccia a F3 o F5, il Director marca la
   regione difettosa sulla tavola; si rientra attribuendo per toggle di strato (T-33) — quel giro conta come
   un tentativo dello strato colpevole.
10. A ogni confine di gruppo F4 si rilancia **l'intera suite sugli strati precedenti** (niente regressioni
    silenziose — incluse le interazioni schiuma×maschera e luce×notte che nessun test per-strato isola).

Il plan è chiuso solo quando tutti gli strati sono `PASS` o `APPROVED_DISABLED` (lista firmata), il report
dichiara strati-on/totale, e G10 a F5 è «ok».

## 8. Contratto di chiusura

Obbligazioni per `.mw/runs/plan140/verification.json` → `verify:bundle` → voci `fatta` di **R-399** (bug list
del 2026-11-30) e **R-400** (questa richiesta) con `bundle:`.

- `state` blocking — taratura: `defect-check.py` PASS sulla canonica (tutte le finestre D2) e FAIL su
  `rc-attempt1` + mutazioni sintetiche per ogni difetto noto, incluse «strato rimosso» e «strato appiattito»
  (red-first, train + held-out, 8 classi di mutazione con accettazione per classe).
- `state` blocking — `report.json` finale: **G1–G11 PASS** a ogni finestra di D2, giorno e notte; **stato
  strati-on/totale dichiarato; nessun NOT_COMPARABLE aperto**.
- `state` blocking (R-247) — **radice unica**: test che con `MAPPA2_RC_ROOT` puntata su una cartella di prova
  ogni URL rc caricato da /game inizia con quella radice (dipinto, piastre luce e notte, regioni, file a nome
  fisso compresi); fallisce sul codice di oggi.
- `state` blocking — **switch di F5 = pila validata**: dopo il commit unico, la cattura di /game senza
  `?rcRoot=` carica asset con sha identici a quelli registrati in `iterations.jsonl` per gli strati validati
  (sha **registrati** alla validazione, non ricalcolati), nessun riferimento ad asset assenti, rollback
  provato (ritorno al commit rc-attempt1 → /game torna allo stato di F0).
- `state` blocking — **staging fuori dal pacchetto**: la build di produzione non contiene file di
  `.mw/runs/plan140/staging/` né l'alias dev; `public/assets/world/mappa2/` non contiene copie `rc-attempt1`,
  `rc-staging` o `gen-*`; un solo manifest rc (`rc/manifest.json`).
- `state` blocking — **ripetibilità catture**: due catture della canonica nelle stesse condizioni restano entro
  il rumore di fondo P99 congelato in F1, a ogni finestra di D2.
- `state` blocking — seam `?layers=` e `?rcRoot=` inerti in build di produzione (Auto-Neutral): test dedicato, non nota.
- `state` blocking (R-247) — test permanente `tests/unit/idleVillage/mappa2RcLayers.test.ts`: il manifest rc non
  contiene coordinate canoniche per gli elementi del continente (lago, cascata, nubi, POI); fallisce con l'attuale
  `rc/manifest.json` (`lakePolygon` e `impactPoint` canonici).
- `state` blocking (R-247) — test permanente sulle coordinate per pezzo: un POI sugli angoli fermi resta in
  identità, uno sul continente segue `s,dy`; fallisce con l'attuale `rcWorldPoint` se un POI di
  `MAPPA2_POI_POS` cade sugli angoli (da verificare in F2; se nessuno ci cade, il test resta come guardia).
- `state` blocking (R-247) — test permanente G1 sulle 9 finestre di D2 (terra del continente × barra risorse).
- `state` blocking (R-247) — e2e hide-HUD (G9) in `tests/e2e/` su /game.
- `state` blocking — `npm run test -- tests/unit/idleVillage/finalCompositionTransform.test.ts` verde.
- `state` blocking — builder deterministici (doppia esecuzione, sha256 identici — manifest e parametri
  trasformazione tra gli input hashati); nessun file canonico in
  `public/assets/world/mappa2/base/` modificato (diff vuoto sui canonici; trappola nota: `save_webp` attraverso symlink).
- `human-eye` blocking — G10 a F3 e F5, tavola `.mw/runs/plan140/final-board.png` alla finestra del Director;
  re-entry per bocciatura come da §7.9.
- `state` — `npm run build:check`, `npm run closure:lint`, `npm run governance:check` verdi o debito preesistente registrato.

Living contracts: tocca `PixiWorldMap.tsx` e `game-mappa2.tsx` (componente `/game`). Intento: **Mode A** per i
bug del Director 2026-11-30 (`npm run sync:bug -- --component <id> --source-ref R-399` + `redfirst:record` +
`// INV:` nei test sopra).

## 9. Trappole da riapplicare

T-01 (non allargare il mare per coprire), T-04 (testimone che vede), T-13 (altre sessioni sul worktree: la
sessione che ha prodotto R-399 può avere file in volo — hash-lock di F0 prima di toccare `rc/`),
T-22 (misurare sul runtime che mostra il sintomo, non su prototipi Python), T-30 (l'aggregato non assolve),
T-32 (3 rattoppi → rifare; vale anche per «tenere il candidato mezzo riuscito»: si archivia come evidenza,
non si promuove), T-33 (attribuire lo strato prima del fix — root-cause gate a monte nel DAG). Memorie: il
pannello preview congela le animazioni (usare headless), i filtri SVG nel world box lavorano in px di mondo.
**Trappole r002/r003: le metriche unilaterali passano a strato spento — G11 presenza sempre; un rivelatore
starato sul solo campione noto è un finto oracolo — train + held-out + mutazioni di rimozione; «~0» e
«≈ classe mare» non sono soglie — ogni bound è un numero congelato in F1.**
**Trappole r006: un meccanismo di attivazione va verificato contro il codice che carica gli asset (qui:
quattro vie di caricamento, non una); due copie dello stesso manifest divergono; ciò che sta in `public/`
è servito e impacchettato; un test che include ciò che si muove per natura (nubi) non può mai passare;
«identico» tra due catture animate vale solo entro il rumore di fondo misurato.**

## 10. Fuori scopo

Cielo/nuvole serali (PLAN-135 §17.6), scogli del mare aperto (PLAN-139 — dipende da questo plan per la base),
ridisegno HUD, nuove animazioni.

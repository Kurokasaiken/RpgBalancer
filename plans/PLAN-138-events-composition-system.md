---
id: PLAN-138
status: in_progress
request: R-393
date: 2026-11-27
baptized: 2026-11-28 (Director «procedi»)
documentation_impact: REQUIRED
revision: r021 (2026-11-30: body battezzato v2 + sagoma approvata dal golden corretto; Gemini dipinge solo la scena; montaggio calibrato) — r020 respinta, r019 base storica
---

# PLAN-138 — Composition System: da dipinto a elemento HUD con strabordo 3D (pilota Events/Horizon)

> **r021 (2026-11-30): VALE QUESTA.** Leggere prima la §R21; §0 (r020) è respinta e
> le parti di r019 che parlano di guscio Tempo, Mode B baked o ospiti sono superate
> dove la contraddicono.

## R21. Revisione r021 — pipeline del dipinto Eventi con body battezzato e sagoma

**Ruling Director (2026-11-30).** Il body della barra è il nuovo componente battezzato
(`.mw/specs/hud-real/refs/body-golden/body-v2.png`, sha256 `be3eb73a…`, REGISTERED.md
§«Bar body v2»; per Eventi si usa girato, gemma a sinistra, punta col fregio tolta).
Il golden reference originale montava una cornice sbagliata: è stato rimontato sul body
vero e il Director ha approvato il risultato, **golden corretto**
(`.mw/specs/hud-eventi/sagoma/golden-corretto.png`), dopo quattro giri di correzioni a vista
(proporzioni del body, striscia verde, taglio netto, pezzo mancante in alto a sinistra,
sbuffi mangiati, resti della cornice vecchia). Richiesta verbatim per questa revisione:
*«m devi dare tutta la pipeline x fare creare una immagine in quel modo, darle gli
elemtni giusti, dare le info corrette, gli esempi corretti, ecc a gemini. prendere questo
e lavorarlo correttamente (cm abbiamo fatto adesso), mettere l'alfa dove dovrebbe,
calibrare dove deve estare esattamente»*.

**La pipeline (sostituisce D1, gli stadi 2–5 della bozza hero e la guida del 28/11):**

1. **Base fissa (fatta).** `scripts/hud-real/build-eventi-sagoma.py` produce in
   `.mw/specs/hud-eventi/sagoma/`: `body-montato.png` (body nativo, non stirato, posato
   «pannello su pannello» sui fili d'oro del golden, scala 1.1458, posa (319,246),
   1001×188), `sagoma-alpha.png` (quanto si vede il dipinto in ogni pixel: entrata al
   38% del body con rampa di 60 px, scena sul filo d'oro basso, rocce sulla fine del body),
   `golden-corretto.png`, `consegna-alpha.png` (la silhouette che il pittore deve
   consegnare) e gli allegati per Gemini in `gemini/` (`01-forma.png`,
   `02-esempio-consegna.png`, `03-risultato-montato.png`). Geometria in `sagoma.json`,
   anche in frazioni del body.
2. **Scheda** dalla fiction dell'evento (`.mw/specs/composition-system/hero-schede-eventi.md`),
   approvata dal Director.
3. **Prompt** da `sagoma/gemini/prompts/base.txt`; deve dare PASS a
   `scripts/check-scene-prompt.py --profile eventi-sagoma`. Gemini riceve forma, esempio di
   consegna, risultato montato (+ sorgente/stile del tema) e dipinge **solo la scena** su
   magenta dentro la forma grigia. Guida completa:
   `.mw/specs/composition-system/hero-prompt-guide.md`. Il Director genera (ruling
   2026-10-27).
4. **Montaggio** `scripts/hud-real/mount-eventi-painting.py <risposta> <cartella>`:
   scontorno magenta, **calibrazione automatica** (scala + spostamento che fanno
   coincidere la silhouette consegnata con `consegna-alpha.png`; correzioni a mano
   `--scala/--dx/--dy`), sagoma applicata sul body, silhouette del dipinto fuori dal body
   entro l'involucro approvato, fine del body sempre coperta, buchi nella fascia riempiti.
   Riferimento tecnico: `.mw/specs/hud-eventi/painter-mount-guide.md`.
5. **Gate**: controllo a occhio con zoom contro il golden corretto (punti in guida §6–7);
   poi witness su `/game` a misura reale (T-04) prima di qualunque montaggio in produzione.
6. **Produzione** (non fatta): chiave config per evento in `eventsBarConfig`, livelli
   `body-montato` + `<evento>-livello` + gemma per famiglia; resta il confine R-386 (la
   seam è la config) e il contratto `game-top-chrome`.

**Cosa resta valido delle revisioni precedenti:** le 14 regole estetiche dal golden
(`hero-pipeline-draft.md`; le regole 6–8 sulla cornice ora le garantisce il body + la
sagoma), le schede-scena, il divieto di testo dipinto, la gemma come livello separato
per famiglia, i budget di sporgenza e i confini del §7. **Superati:** guscio Tempo slim
specchiato, `build-hero-layers.py` / `build-hero-bar.py` e i template `half/` per la
barra (restano come storico), D6–D8 ospiti.

**Stato verifiche (2026-11-30, storico):** body + livello = golden corretto (scarto ≤1/255);
striscia verde 0 px; montaggio provato su copie trasformate dell'esempio (calibrazione
entro ~5 px agli estremi, filo d'oro basso del body visibile, evidenza
`.mw/specs/hud-eventi/sagoma/prova-montaggio.png`) e sul golden originale.
**Primo dipinto vero (2026-11-30, invasione goblin):** generato via Gemini web
(`scripts/gen-mappa2-sprite.mjs`, chat `…/app/2c889a6e7d1070f0`, 4 allegati in
ordine guida; l'API `gen-eventi-painting.py` è pronta ma la quota free-tier era
esausta, retry ~12 h). Gate `check-scene-art --profile hero-bar` PASS, controllo a
occhio §6 PASS, montaggio calibrato (scala 0.664, dx 544, dy 106, IoU 0.767, buchi
riempiti 5638 px) e witness su `/game` a misura reale — evidenza
`.mw/runs/plan138-invasion-20261130/`. Nota: `paintBBox` [684,124,1579,489] — la
massa scende a y489 (golden 463; dentro l'involucro +28), un crop di produzione a
y458 la taglierebbe di ~31 px: da decidere al montaggio in produzione.
**Non ancora:** giudizio Director, montaggio in produzione (step 6).

**Aggiornamento 2026-12-01 — montato in /game.** Documento canonico: `.mw/specs/hud-eventi/EVENTS-HERO-BAR.md`
(cosa usiamo, canone e battezzato, come si crea un'immagine, come si monta). Regole decise dal Director dopo questa
sezione: body **senza velo**; la «D scura» è un **velo nero con alfa** a forma di D (non l'alfa del dipinto) sul fronte
letto dal golden; alfa del dipinto con lo stesso fronte; la parte alta si vede attraverso la maschera di fumo del golden;
Gemini ha **libertà** su cosa e come dipingere (prompt `base.txt` riscritto, profilo `eventi-sagoma`). Le rampe
orizzontali descritte sopra sono **superate** (restano come `--pannello rampa`). Componente: `HudRealEventsBar` +
`EVENTS_BAR_CONFIG.heroBar` (tre livelli + testo vivo); Castle Siege montato (`public/assets/ui/hud-real/events/hero/`),
inizialmente visibile con il seam DEV `?eventsPreview=castle-siege`. Verifiche: 7 test nuovi + 29 `r339TopChrome` verdi, witness
headless 1440×900 DPR 1 e 2 e 2000×1024, `errors: []`, slot 419.5×68.35 invariato (`test-results/plan138-hero-mount/`).
R-414 (2026-12-03): il Director ha chiesto il montaggio su `/game`; la riga Castle Siege diventa showcase config-first
montato di default anche fuori DEV, con `?eventsPreview=0` opt-out diagnostico e INV-15 permanentato.
**Aperto:** fumo tagliato in alto dallo schermo; evento di gioco reale che emetta la famiglia hero; gemma per famiglia; prova con un dipinto
Gemini nato dal prompt a libertà.

> **r020 (2026-11-28): la modalità produttiva diventa «ospiti della cornice».**
> Leggere prima la §0; dove r019 e r020 divergono vale r020.

> **BATTEZZATO dal Director 2026-11-28 («procedi» dopo esito dibattito).**
> Basato su R-393. Revisione r019 CONVERGENTE del
> dibattito multi-AI web `20261127-plan138-composition` (chatgpt, claude,
> gemini, grok, deepseek — 5/5 ACCEPT; run dir
> `mind-weaver/.mw/runs/20261127-plan138-composition/`, artifact sha256
> `b5db5c18f5e0d6b71a5b3545857b21d41dae8ac9a373414d12e074990debfb30`).
> Cambiamenti vs r000: inversione ordine (board prima del builder generico),
> T0 spike come strumentazione (non gate), **Mode B come UNICA modalità
> produttiva del plan**, strabordo verticale con budget per-edge interamente
> misurabili (proiezione per-candidato raster→CSS), OB misurabili, T6 tagliato
> a successore, D5 = gate P≥2 strong + Q≥1 con report-and-stop,
> baseline-failures congelata a T0, `emptyHorizon` chiave config mutuamente
> esclusiva con `emptyBattle`, control-pick eleggibile con rationale.

## 0. Revisione r020 — svolta Director 2026-11-28: «ospiti della cornice»

> **Stato r020: RESPINTA nel D1 dal Director (2026-11-28): la cornice deve
> sparire nell'immagine come nella golden reference, non tre strati con
> ospiti. Vedi R-393 addendum. Da riscrivere dopo le risposte alle domande.**
> **Stato precedente: scritta su richiesta Director («prima aggiorna il plan»),
> da approvare.** Finché il Director non la approva, nessun prompt viene
> inviato e nessun asset viene prodotto con le regole r020.

**Perché.** La board v2 di T4 (ritagli dello stesso dipinto che escono
sopra/sotto la cornice) è stata giudicata insoddisfacente dal Director:
*«nn sn per niente soddisfatto da come sta andando questo plan. ho bisogno
d + supporto: elemnenti 3d che escono ecc.»*. Diagnosi registrata: un
ritaglio di un dipinto piatto esce con la stessa scala, nitidezza e luce
del dipinto, quindi si legge come «rettangolo incollato» e non come
qualcosa che viene verso chi guarda. È lo stesso errore strutturale già
descritto da PLAN-087 («crop + feather = qualità da sticker»).

**Ruling Director (verbatim, 2026-11-28)**, sulle quattro domande poste in
chat:
*«1a, 2a, 3 da valutare, ma abbiamo già un plan x mostrare le quest in un
certo modo, e creare le immagini x fare parallasse, quindi quel tipo "d
cose" dovrebbero essere già coperte, magari dobbiamo fare qualche minimo
cambiamento alla regola d generazione, ma animazioni carine già c sn
(bruma che si muove, ecc). 4 un set abbastanza ampio dovrebbe bastare, ma
si deve allineare correttamente all'immagine d base (uniformare colori,
ecc)»*.
Lettura delle risposte:
- **1a** — il «3D» è un elemento che sta **davanti** alla cornice e la tocca
  (afferra, si appoggia, pende, attraversa), non un dipinto che continua.
- **2a** — si possono usare **immagini nuove generate apposta**: l'agente
  scrive i prompt, il Director genera (GPT/Gemini), come da ruling
  2026-10-27 «gli asset li genera il Director».
- **3** — il movimento è da valutare dopo, e solo con i mezzi che esistono
  già (bruma, ambient e parallasse di PLAN-046/050). Nessun motore nuovo.
- **4** — **un set riusabile abbastanza ampio**, organizzato per tema, e ogni
  ospite va **armonizzato nei colori** al dipinto su cui viene montato.

**Cosa resta valido di r019.** T0 (budget misurati: `headroomTop`,
`B_max`, `F_min`; `frameRectPx`; baseline-failures congelata), T1
(inventario dei 36 dipinti, utile per scegliere i dipinti base), D2
(strabordo verticale entro budget, INV-15a: `insets.top` non cambia mai),
D5, il confine con R-386 (questo plan non diventa proprietario del
componente), la chiave config `emptyHorizon` mutuamente esclusiva con
`emptyBattle`, il pin sha di `bar-battle-empty.webp`, le lezioni visive
della board v1/v2 (dipinto nella vignetta destra, pannello ornato e zona
testo a sinistra intatti, niente rettangoli).

**Cosa cambia.**
1. **D1** — la modalità produttiva diventa **Mode G «ospiti della
   cornice»**: cornice pulita + dipinto base nella vignetta + 1–2 ospiti
   generati a parte e montati come livelli sopra la cornice. Lo strabordo
   pittorico baked (Mode B come in r019) esce dal plan; Mode A per
   estrazione resta fuori.
2. **Regola di generazione** — una nuova lastra «ospite della cornice»
   come addendum di PLAN-087 (vedi D6), non una regola parallela.
3. **D3/T4** — la board confronta ospiti sullo stesso dipinto, più un
   controllo che porta lo stesso ospite su un secondo dipinto (prova
   l'armonizzazione). Il predicato di diversità su bande crop di r019 è
   superato.
4. **T2/T3/T5** — schema, builder e montaggio seguono gli ospiti:
   registro ospiti, script di armonizzazione, livelli DOM misurati con il
   loro rect reale (non più la proiezione raster→CSS dei candidati baked).
5. **Contratto di chiusura** riscritto sulle stesse famiglie di
   obbligazioni (schema/builder, witness, pick, spec, baseline, docs).

**Cosa viene superato senza essere cancellato.** `scripts/plan138/bake-v2-3d.py`
e le board `test-results/plan138-t4-board/` e `plan138-t4-board-v2/`
restano come evidenza dell'approccio respinto; non entrano in produzione.

## 1. Richiesta e baseline vincolanti

Director (verbatim): *«dobbiamo creare un plan che da una immagine nostra arriviamo a fare
l'evento in quel modo. possibilmente ogni immagine dovrebbe avere qualcosa di "3d" che esca
da sopra e/o da sotto, che "strabordi".»*

Tre livelli separati: **UI Frame**, **Painting**, **Composition**. «Coerenza nei materiali,
non uniformità nelle silhouette». Boundary invariato: R-386 possiede il componente Eventi
(`in corso`); questo plan produce **asset pipeline + spec + config consumata dal
componente esistente** — non diventa un secondo proprietario del componente.

Baseline: desiderata FROZEN v8 (Golden UI), v35 (visual-fork gate: pick Director su board,
mai scelta silenziosa), bibbia `art_direction_plan.md` v0.15 (verde laccato + oro, niente
testo baked, i18n/config-first), contratto `game-top-chrome` INV-1/8/9/10/11/12/14,
traps T-04/T-30/T-32/33/T-35/36.

## 2. Stato dell'arte (grounding verificato 2026-11-27)

- `scene-library/`: ~36 dipinti 3168×1344 JPEG opachi, `CATALOG.md` tabellare.
  **Nessun alpha, nessun layer, nessun campo "strabordo-capable"** — quella
  classificazione NON esiste: è output di T1 (annotazione nuova, non edit di
  `composition_archetypes.md` v1).
- `pieces.json` v1: 29 pezzi (frame/ornament/button-plate/band/ground/icon) —
  **nessun elemento pittorico illustrato**. `pieceSchema.ts`/`regionsFileSchema`/
  `charterSchema.ts` = dialetto Zod da riusare (mai schema parallelo).
- `build-events-battle-empty.py` (97 righe): ricetta deterministica crop/inpaint/
  alpha-feather/sha su UN mockup registrato → un raster RGBA baked
  (`58b0ada8…`). Precedente Mode B, NON generalizzata: resta golden regression
  intoccata; il nuovo builder riusa solo gli helper (alpha/feather/provenance).
- Events oggi (ledger): DOM/CSS puro in `GameTopChrome`, slot `data-hudslot="events"`
  419.5×68.35 design px × `eventsFit`; nessun `overflow:hidden` negli antenati;
  pannello aperto si estende SOTTO la barra (precedente downward); sopra c'è solo
  `topChrome.marginPx` di headroom; INV-1 pubblica l'occupancy in `insets.top`;
  nascosto ≤900px; testo vivo i18n singola riga ellipsis.
- Rendering scale: il riferimento 1534×250 monta a 0.27× — uno strabordo di pochi
  design-px è invisibile; serve floor di visibilità.

## 3. Decisioni di design (r001)

- **D0 — T0 spike con kill-switch (timebox 1 sessione).** Ruolo di T0 (r005):
  NON è un gate della produzione — Mode B non usa estrazione, quindi il plan
  procede identico qualunque sia l'esito. T0 esiste perché produce a costo
  basso il dato che nessun altro task produce: la fattibilità DI QUEL CASO
  per un'eventuale Mode A layered del successore, più la baseline-failures
  congelata che serve a T7. Se lo spike fallisce, `GO-B-only` registrato è
  un esito completo, non un blocco. Prima di qualunque
  builder: snapshot baseline congelato (T0 step 1, vedi T7), poi su 1 dipinto
  estrarre 1 elemento con alpha da maschera cv2 e comporlo SOPRA il guscio Events
  a scala reale. Due esiti indipendenti: `EXTRACTION_PASS` (maschera tecnica,
  alpha senza artefatti/alone a DPR 1 e 2) e `COMPOSITION_PASS` (elemento
  leggibile e integrato nel guscio a scala reale). `GO-A` richiede ENTRAMBI;
  `GO-B-only` se fallisce anche uno solo. GO-A dimostra fattibilità DI QUEL CASO,
  non generalizzabilità. `B_max` e `F_min` NON dipendono dall'esito dello
  spike — formula fissata (r007): misurati sul witness headless del
  guscio /game a viewport ≥900px, in design px (css px ÷ `eventsFit`):
  `B_max = nextChromeTopCss − shellFrameBottomCss`, interamente in
  CSS px (r013): `shellFrameBottomCss = imgRectCss.top +
  shellFrameRectPx.bottom × k` con `k = imgRectCss.height ÷
  rasterHeightPx` — unico fattore raster→css, derivato dall'elemento
  `<img>` realmente renderizzato (il suo rect è dove raster y=0 mappa);
  `imgRectCss` e `nextChromeTopCss` via `getBoundingClientRect` sul
  witness, nessuna coordinata design nel calcolo. Il valore registrato
  a T0 è il CSS px; la conversione a design px per lo spec avviene con
  `÷eventsFit` (verificato come `barCssWidth ÷ barWidthDomPx`).
  Correzione di fatto (r013): `shellFrameRectPx` NON è dichiarato nella
  ricetta battle-empty — T0 lo AUTORA misurando la silhouette del frame
  nell'asset `58b0ada8…` e lo committa in
  `.mw/specs/composition-system/shell-frame-rect.json` prima di
  misurare `B_max`. Per-candidate (r013): `silhouetteKind` varia tra
  candidati per D3, quindi il bound si verifica PER CANDIDATO come
  `candidateFrameBottomCss + overflowBottomCss ≤ nextChromeTopCss`
  (stessa proiezione sul witness del candidato) — `B_max` della shell
  resta il valore di riferimento registrato a T0; `nextChromeTopCss` =
  bordo superiore del primo chrome/hit-area sotto la barra — viewport
  se nessuno; lo strabordo bottom può per INV-15a(ii) sporgere SOTTO
  l'occupancy pubblicata, quindi l'unico bound è il prossimo chrome);
  `F_min = 4` design px a `eventsFit=1` (costante del plan, il Director può
  alzarla al pick — mai abbassarla sotto 1). Guardia (r011/r014): se
  `B_max < F_min` nessuno strabordo bottom è ammissibile in quel contesto —
  i candidati devono usare strabordo top-only (requisito verticale D2
  ancora soddisfatto) e il fatto va registrato in `board-pick.json` e
  nello spec: mai un fallimento silenzioso. Se ANCHE
  `headroomTopCss < F_min` nessuno strabordo verticale è possibile nel
  contesto: il pilota è infeasible → **report al Director e stop**
  (oppure waiver Director loggato in R-393, il canale già previsto da
  OB-4b). `GO-A|GO-B-only` non altera
  i budget e T1 li raffina dall'inventario.
  Output obbligatorio: `{B_max, F_min, GO-A|GO-B-only}`.
- **D1 — Mode G «ospiti della cornice» = unica modalità produttiva (r020,
  sostituisce il D1 r003).** La barra Eventi vuota si compone di tre
  livelli:
  1. **Guscio pulito**: la cornice ornata senza scena dipinta dentro.
     Il guscio attuale `bar-battle-empty.webp` (`58b0ada8…`) contiene
     l'assedio dipinto e resta intatto come golden/fallback; il guscio
     pulito è un asset nuovo, rigenerato dal Director (edit ancorato nella
     stessa chat, niente patch o inpaint).
  2. **Dipinto base** nella vignetta destra (lezione board v1: pannello
     ornato e zona testo a sinistra intatti), scelto dall'inventario T1.
  3. **1–2 ospiti**: elementi generati a parte con la lastra «ospite della
     cornice» (D6), montati come `<img>` sopra la cornice,
     `pointer-events:none`, con un'ancora dichiarata (D7).
  Perché livelli e non un unico raster: lo stesso ospite si riusa su
  dipinti diversi (punto 4 del ruling), e un livello separato potrà
  ricevere il movimento esistente se il Director lo approva (punto 3).
  L'armonizzazione per coppia ospite × dipinto avviene al build (D8),
  quindi a runtime il livello è già nei colori giusti.
- **D2 — Strabordo verticale canonico con budget.** *(r020: i budget
  restano; in Mode G si misurano sul rect reale di ogni ospite, vedi T5 —
  la proiezione raster per-candidato qui sotto vale per l'evidenza r019.)* Per il pilota Horizon/Events
  ogni candidato deve avere ≥1 strabordo top O bottom in design px, con budget
  per-edge dichiarati nello spec: `overflowTopPx ≤ headroomTopPx`
  (INV-15a: interamente dentro l'occupancy già pubblicata — `insets.top`
  non cambia MAI per ospitare uno strabordo; formula r014:
  `headroomTopCss = shellFrameTopCss − occupancyTopCss`, stessa
  proiezione CSS di B_max sul witness T0 — `occupancyTopCss` = bordo
  superiore del rect pubblicato da INV-1 via `insets`),
  `overflowBottomPx ≤ B_max` fissato a T0 — verificato PER CANDIDATO come
  `candidateFrameBottomCss + overflowBottomCss ≤ nextChromeTopCss` E
  `overflowTopCss ≤ candFrameTopCss − occupancyTopCss` (r013/r015/r016:
  verifica simmetrica su entrambi i lati per ogni candidato con
  proiezione per-candidato `k_c = imgRectCss.height ÷
  candRasterHeightPx`, non solo sulla shell di riferimento),
  floor visibile `≥ F_min` (fissato a T0).
  Laterale (left/right) ammesso come complementare se il pick lo vuole — il
  riferimento stesso straborda in alto a destra — ma mai sostitutivo del
  requisito verticale del Director («da sopra e/o da sotto»). Budget top:
  lo strabordo superiore deve stare INTERAMENTE dentro l'occupancy già
  pubblicata (`insets.top` non cambia mai, in nessuno stato — INV-15a);
  budget bottom: può sporgere sotto l'occupancy con `pointer-events:none`
  senza entrare nel calcolo INV-1 (`withinOccupancy:false` ammesso solo per
  edge=bottom). Mai coprire live-text well, medaglione/glifi, controlli.
  Decorativo ⇒ `pointer-events:none` asserito da probe.
  Eccezione documentata per dipinto senza elementi adatti: registrata
  nell'inventario (non è un fallimento silenzioso).
- **D3 — Board degli ospiti (r020, sostituisce il D3 r002).** Board 2×2
  sullo **stesso dipinto pilota** (`incalzare-v2.png`, scelto dal
  Director) e sullo stesso guscio pulito: tre celle con ospiti diversi
  (un ospite per cella, ancore diverse) + una cella di **controllo** con
  l'ospite più promettente del pilota su un **secondo dipinto** di tema
  compatibile scelto dall'inventario T1. Il controllo dimostra che
  l'armonizzazione D8 funziona davvero su un'altra immagine. Ogni cella
  è catturata su `/game` headless a grandezza reale, con accanto uno zoom
  ×2 della zona dell'ospite: si giudica alla misura vera, non sul raster
  ingrandito. Le tre celle devono differire per ospite **e** ancora; è
  vietato differire solo per posizione lungo lo stesso binario. →
  pick Director (v35). Dopo il pick si può comporre una cella con due
  ospiti, solo se il Director la chiede.
- **D4 — (tagliato)** l'esplorazione compatto↔espanso passa a un plan successore:
  nessun OB la copre e il Director decide dopo il pick compatto.
- **D5 — Inventario su bande, rubrica pinata.** T1 valuta finestre-crop 6:1
  candidate per dipinto (l'archetipo v1 è proprietà del quadro intero, non della
  banda). `horizonScore ∈ {none,weak,strong}`: strong = edgeContent.top (top 15%
  banda) O edgeContent.bottom (bottom 25%) + **bakeability** — continuità
  pittorica sufficiente a estendere la finestra oltre la silhouette in un
  unico raster, SENZA estrazione (r004: la rubrica misura solo ciò che
  serve al Mode B). `usableAsExtractable` resta registrato come metadato
  separato a T1 — informa solo la candidatura futura a Mode A, MAI il
  gate della board: `GO-B-only` non può quindi bloccare D5 (r004).
  Gate della board (r003): serve un dipinto P con
  ≥2 bande strong a `bandRef` distinti (da cui ≥3 composizioni per D3) E
  un dipinto Q≠P con ≥1 banda strong per il controllo. Se manca →
  **report al Director e stop** — niente generazione silenziosa (v35);
  la generazione resta decisione Director via `scene_prompt_form.md`.
- **D6 — Lastra «ospite della cornice» (r020, addendum PLAN-087).**
  Estende la convenzione «due lastre» con un terzo tipo. Rispetto al
  pezzo mobile normale il prompt dichiara in più:
  (a) **ancora e posa** rispetto al binario (`grip` afferra, `perch` si
  appoggia sopra, `hang` pende sotto, `cross` attraversa, `grow` cresce
  dal binario), con la porzione che tocca l'oro descritta;
  (b) **luce della cornice**: tutti gli ospiti hanno la direzione della
  luce misurata sui riflessi dell'oro del guscio pulito (misura fatta a
  T4a, non presunta), non quella del dipinto. È questo che tiene coerente
  il set su dipinti diversi;
  (c) **sagoma forte e leggibile a misura reale**: la barra monta a
  419.5×68.35 design px, quindi un ospite sul binario è alto poche decine
  di px. Il prompt chiede sagoma chiara, pochi dettagli interni, valori
  separati dal fondo;
  (d) **fondo piatto magenta per il ritaglio** (precedente R-395:
  `scripts/hud-real/build-stash-scroll-components.py`, key deterministico
  senza repaint);
  (e) **riferimenti allegati**: guscio pulito + dipinto base + ospiti già
  approvati dello stesso tema (regola scene-author: mai solo testo).
  Una chat Gemini per tema; ogni correzione è un edit ancorato nella sua
  chat. I prompt passano `scripts/check-scene-prompt.py` dove applicabile;
  i criteri specifici dell'ospite (ancora, luce, sagoma, magenta) vengono
  verificati dalla lettura scritta prima dell'invio.
- **D7 — Ancore della cornice (r020).** Sul guscio pulito l'agente autora
  le **prese** in coordinate raster, committate in
  `.mw/specs/composition-system/frame-sockets.json`: `rail-top` e
  `rail-bottom` come segmenti lungo i binari oro (solo nel tratto della
  vignetta destra), `end-right` sulla terminazione destra. La gemma a
  sinistra, il pozzo del testo vivo e i controlli non sono prese. Ogni
  ospite dichiara `socket`, `anchorKind` e la sua `contactLine` (i pixel
  dove tocca l'oro, per l'ombra di contatto). La posizione nel config è
  `socket + offset lungo il segmento`.
- **D8 — Armonizzazione colori (r020, punto 4 del ruling).** Script
  deterministico per coppia ospite × dipinto:
  (1) trasferimento parziale di colore in Lab verso la zona del dipinto
  dietro/accanto all'ospite, con forza parametrica calibrata sul pilota e
  un limite di spostamento perché l'ospite non perda la sua identità;
  (2) bordo di luce caldo dall'oro, sul lato della luce misurata in D6b;
  (3) ombra di contatto sul binario lungo la `contactLine`.
  Misura: ΔE fra palette dell'ospite e palette locale del dipinto, prima
  e dopo, scritto nel report. Come in PLAN-128 il ΔE **segnala ma non
  boccia**: decide il Director a occhio sulla board a grandezza reale.
- **D9 — Movimento (r020, punto 3: da valutare).** Nel pilota gli ospiti
  sono fermi. Dopo il pick, e solo su richiesta Director, si può provare
  sugli ospiti il movimento che esiste già (ambient/bruma/parallasse di
  PLAN-046/050) con `prefers-reduced-motion` rispettato. Nessun motore di
  animazione nuovo in questo plan.
- **Sei famiglie = vocabolario provvisorio.** `composition_system.md` marca:
  "Horizon: validata (pilota Events/empty)" / le altre cinque "ipotesi non
  validate, legate a piloti futuri". Niente mapping famiglie→componenti come
  governance.

## 4. Task (ordine r001: board prima del builder generico)

### T0 — Spike estrazione + baseline congelata (kill-switch, 1 sessione)
Step 1 (prima di ogni altro task): eseguire `closure:lint`/lint scoped/test
scoped/`build:check` al commit base e committare
`.mw/specs/composition-system/known-baseline-failures.json` con
`{command, file, errorHash, baseSha}` — CONGELATO: aggiunte vietate,
rimozioni ammesse. Step 2 (strumentazione per il successore, non gate — r005): su 1 dipinto
scene-library, estrarre 1 elemento
con alpha da maschera cv2 (poligono/regione), composto SOPRA il guscio
Events a scala reale (419.5×54/68.35 design px). **Accetta:**
EXTRACTION_PASS (nessun alone a DPR 1 e 2 — T-33) E COMPOSITION_PASS
(leggibile/integrato a scala reale) ⇒ GO-A, altrimenti GO-B-only;
output `{B_max, F_min, GO}` registrato in `.mw/specs/composition-system/`;
tempo loggato.

### T1 — Inventario bande candidate
Per ogni dipinto: ≥2 finestre crop 6:1 candidate con `edgeTop`, `edgeBottom`,
`candidateRegion`, `maskability` (separabile / con intervento / no),
`textWellCompatibility`, `evidenceRef` (porzione visiva), `horizonScore`,
`usableAsExtractable`. Vincolo finestra minima `W_min` px sorgente:
il downscale verso 419.5 design px non deve essere peggiore del
riferimento (1534→419.5 ≈ 0.27×); una finestra 6:1 a larghezza piena
(3168) scende a ~0.13× e rende lo strabordo illeggibile.
Output `materials-inventory.json` + contact sheet 2×2.
**Accetta:** rubrica D5 applicata a tutte le bande; report citabile;
`composition_archetypes.md` v1 NON modificato.

### T2 — Registro ospiti + spec di composizione (dialetto piece-kit, r020)
Due oggetti, entrambi nel dialetto Zod esistente (`pieceSchema.ts` /
`charterSchema.ts`), mai uno schema parallelo:
- **registro ospiti**: per ogni ospite `id`, `theme`, `anchorKind`,
  `socketKinds[]` ammessi, `contactLine`, `assets.master` (alpha),
  `provenance` {`promptRef`, chat Gemini, sha256 del raw e del keyed}.
  Dove vive (categoria nuova `guest` in `pieces.json` oppure file gemello
  validato dallo stesso schema) si decide leggendo `pieceSchema.ts` e il
  gate piece-kit di `closure:lint` (PLAN-130 OB-2): si sceglie l'opzione
  che non rompe quel gate, con motivazione scritta.
- **`<surface>.composition.json`**: guscio, dipinto base + crop della
  vignetta, `frameRectPx`, `strabordo[]` con
  `source: {kind:"guest", guestId}` (il kind `piece` resta;
  `paintingCutout` è superato da r020), `socket`, `offsetPx`, `edge`,
  `zOrder`, `shadow`, `withinOccupancy`, `pointerEvents:"none"`,
  `liveTextWell`, stati.
**Accetta:** schema validato + fixture reale prodotta dal builder del
pilota; `frame-sockets.json` valido contro lo stesso dialetto.

### T3 — `build-frame-guest.py` (r020)
Builder deterministico: lastra magenta → alpha (helper di
`build-stash-scroll-components.py`, nessun repaint) → armonizzazione D8
per il dipinto indicato → ombra di contatto → webp + report (ΔE
prima/dopo, alphaBBox, sha256). `--check` idempotente.
`build-events-battle-empty.py` e il suo asset non vengono toccati.
**Accetta:** `sha256(bar-battle-empty.webp) === 58b0ada8…` invariato;
`--check` verde su due esecuzioni; report ΔE presente per ogni coppia;
`r339TopChrome` 29/29 verdi invariati.

### T4 — Pilota ospiti e pick (r020, sostituisce il T4 r019)
- **T4a — Guscio pulito, prese e luce.** L'agente scrive il prompt di edit
  del guscio (togliere la scena d'assedio interna, tenere cornice, gemma,
  pannello ornato, scudo/pennellata a destra solo se il Director li vuole
  tenere), il Director genera. Sul guscio approvato l'agente autora
  `frame-sockets.json` e misura la direzione della luce sui riflessi
  dell'oro. **Accetta:** guscio approvato dal Director; prese e luce
  committate con l'immagine annotata come evidenza.
- **T4b — Prova di leggibilità prima del set.** Prima di generare più
  ospiti, un primo ospite (la mano goblin sul binario alto) viene
  generato, ritagliato, armonizzato e montato su `/game` a grandezza
  reale. Se non si legge a misura vera, si corregge la regola D6c prima
  di proseguire. **Accetta:** witness a grandezza reale + zoom ×2 e
  verdetto Director «si legge / non si legge».
- **T4c — Pilota a 4 ospiti (tema bosco/goblin, dalla fiction di
  `incalzare-v2`).** Mano goblin che afferra il binario alto (`grip`,
  `rail-top`); lancia che attraversa la cornice (`cross`); corvo
  appollaiato (`perch`, `rail-top`); radici e funghi che crescono dal
  binario basso (`grow`, `rail-bottom`). Un prompt per ospite nella chat
  del tema, il Director genera, l'agente fa la lettura scritta contro D6
  prima di presentare (regola scene-author: niente candidati con difetti
  noti). Gli elementi vengono dalla fiction e dal dipinto: niente
  creature inventate.
- **T4d — Board e pick.** Board D3 → pick Director. Output
  `board-pick.json` (dialetto piece-kit): `{planId, dateISO,
  boardRef:{path,sha256}, cells[4]:{id, role: candidate|control,
  paintingRef, guestIds[], sockets[], compositionRef}, winner:{id,
  rationale}, losers[3]:{id, scarto}, mode: const "G"}`.
  **Accetta:** schema valido; i 3 candidati condividono `paintingRef` e
  differiscono per ospite e ancora; il controllo ha `paintingRef`
  diverso; ogni cella rispetta il gate di budget (T5) prima di essere
  mostrata; sha della board = file su disco.

### T5 — Montaggio del pick (seam R-386 dichiarata, r020)
Nuova chiave `eventsBarConfig.emptyHorizon` {Zod strict: `enabled`
(default false), `widthPx`, `heightPx`, `panelDockTopPx`, `text{}`,
`assets.shell`, `vignette{paintingRef, crop}`, `guests[]{guestId,
asset, socket, offsetPx, zOrder}`}. `emptyBattle` e il suo asset restano
intatti come fallback/golden; il componente monta esattamente una delle
due (mutua esclusione asserita da test). R-386 resta proprietario del
componente: la seam è la chiave config.
**Budget misurato sul rect reale di ogni ospite** (`getBoundingClientRect`
dell'`<img>` su `/game` headless), non più con la proiezione raster:
- sopra: `guestRect.top ≥ occupancyTopCss` (INV-15a, `insets.top`
  invariato);
- sotto: `guestRect.bottom ≤ nextChromeTopCss`;
- nessuna intersezione con il pozzo del testo vivo, il medaglione/glifi
  e i controlli;
- parte fuori dalla cornice `≥ F_min` su almeno un lato verticale (D2).
Contratto `game-top-chrome` **INV-15** (bozza, r020): (a) `insets.top`
identico negli stati empty e selected-event; gli ospiti non entrano nel
calcolo INV-1; (b) gli ospiti sono livelli separati: a pannello aperto il
pannello li copre per z-order dichiarato (asserito da test), nessun
ospite resta sopra il pannello; (c) `pointer-events:none`, hit-area
invariata; (d) visibilità segue `minFitScale` (nascosto ≤900px).
Test: `r339TopChrome` 29/29 invariati + nuovo `r339TopChrome.strabordo`
RED-first poi GREEN; `insets.top(empty+emptyHorizon) === insets.top(selected)`.
Witness headless `/game` chiuso e aperto a DPR 1 e 2 (T-04).
**Accetta:** probe `errors: []`; tutti i vincoli di budget veri per ogni
ospite, chiuso e aperto, DPR 1 e 2; `pointer-events:none` asserito.

### T5b — Set per tema (r020, punto 4 del ruling)
Dopo il pick e il montaggio del pilota, il set si allarga per tema con la
stessa regola D6 e lo stesso builder. L'elenco dei temi viene dagli
eventi che esistono nel gioco ed è confermato dal Director prima di
generare; per tema si punta a 4–6 ospiti con ancore diverse. Ogni ospite
nuovo passa T3 e il gate di budget T5 su almeno due dipinti del suo tema.
**Accetta:** registro ospiti aggiornato; board per tema con pick
Director; nessun ospite montato senza report ΔE.

### T5c — Movimento (opzionale, solo su richiesta Director, D9)
Prova del movimento esistente (ambient/bruma/parallasse PLAN-046/050) su
uno o due ospiti del pick, con `prefers-reduced-motion`. **Accetta:**
cattura pilotata (`Animation.currentTime` o equivalente: il preview pane
congela le animazioni) e verdetto Director; altrimenti il task resta non
eseguito, e non è un fallimento del plan.

### T6 — Vocabolario `composition_system.md`
Doc in `src/docs/docs/art-direction/`: tre livelli, regola strabordo+budget,
ospiti della cornice (prese, luce della cornice, armonizzazione, set per
tema — r020),
status per famiglia ("Horizon: validata" / altre "non validate"), legame con
archetypes v1 (intra-dipinto) e SLICEKIT (a valle). Linkato da INDEX/context.
**Accetta:** grep `composition_system` da `context/INDEX.md` e
`plans/INDEX.md` ≥1 hit; nessuna contraddizione.

### T7 — BV + salvaguardie + chiusura
VERIFICA `known-baseline-failures.json` (congelato a T0: debito
closure:lint ledger/piece-kit; timeout contracts:check/i18n:validate
full-run) — failure non presente nel file congelato = failure del plan
(blocca); entry allowlist che torna verde viene rimossa nella stessa PR.
Timeout pinned: closure:lint 30s,
lint scoped 120s, build:check 180s, test scoped 300s.
`verification.json` per obbligazioni; R-393 aggiornata con sha di
`board-pick.json`; `plans/INDEX.md` riga PLAN-138.

## 5. Living contracts e superfici

- `game-top-chrome.md` — INV-15 (bozza r020) + INV-14 già presente.
- `plans/PLAN-087-two-plate-generation.md` — addendum «lastra ospite della
  cornice» (D6), unica fonte della regola di generazione.
- `.mw/specs/composition-system/` — `frame-sockets.json`, registro ospiti,
  report ΔE, `board-pick.json`; `.mw/specs/hud-eventi/` refs+NOTES.
- `composition_archetypes.md` v1 — NON toccata.
- `RICHIESTE.md` R-393 — ruling r020 ed esito con sha board-pick.

## 6. Contratto di chiusura (r020)

| ID | Obbligazione (misurabile) |
|---|---|
| OB-1 | Registro ospiti + `composition.json` + `frame-sockets.json` validati nel dialetto piece-kit; `build-frame-guest.py --check` verde; `r339TopChrome.strabordo` RED→GREEN; r339 esistente 29/29 invariati; sha battle-empty `58b0ada8…` invariato |
| OB-2 | Witness headless `/game` chiuso+aperto a DPR 1 e 2, `errors: []`; per ogni ospite montato: `rect.top ≥ occupancyTopCss`, `rect.bottom ≤ nextChromeTopCss`, nessuna intersezione con testo vivo/medaglione/controlli, parte fuori cornice `≥ F_min` su ≥1 lato verticale; a pannello aperto nessun ospite sopra il pannello |
| OB-3 | `board-pick.json` valido (`mode:"G"`): 3 candidati sullo stesso `paintingRef` diversi per ospite e ancora, controllo su `paintingRef` diverso, winner + rationale, losers[3] con scarto, sha board = disco, data ISO; R-393 addendum con lo sha |
| OB-4a | Ogni ospite montato ha nel registro: `anchorKind`, `socket`, `contactLine`, `shadow`, `pointerEvents:"none"`, provenance completa (prompt, chat, sha raw e keyed) |
| OB-4b | Report ΔE prima/dopo per ogni coppia ospite × dipinto montata; verdetto Director di leggibilità a grandezza reale registrato (T4b) e pick registrato (T4d) |
| OB-5 | `known-baseline-failures.json` congelato al commit base (T0 step 1); failure non presente nel file = failure del plan e blocca; timeout T7 rispettati |
| OB-6 | `composition_system.md` esiste + link INDEX/context (grep-verificabile); addendum D6 presente in PLAN-087; R-393 aggiornata con sha board-pick; famiglie non pilotate marcate "non validate" |

## 7. Rischi e confini

- Fuori scope: implementazioni Roster/Stash/Quest/Personaggio (vocabolario
  soltanto, marcato non validato); meccanica Events; stato espanso
  (successore); nuovo linguaggio visivo; testo baked; generazione di
  immagini senza un prompt approvato.
- **Effetto presepe**: troppi ospiti o ospiti troppo grandi coprono la
  lettura dell'evento. Massimo 2 per barra; il pick decide la misura.
- **Leggibilità a misura reale**: è il rischio principale e viene provato
  in T4b prima di spendere generazioni sul set.
- **Deriva del set**: ospiti generati in chat diverse divergono nello
  stile. Mitigazione D6e: una chat per tema, ospiti approvati allegati.
- T-04: nessun claim visivo senza witness; T-32: dopo ~3 patch si
  rigenera; T-33: attribuire il layer prima di fixare.

## Behavioral Verification

- [ ] BV dopo T5 su `/game`: baseline, probe a pannello chiuso, probe a
      pannello aperto, DPR 1 e 2, board pick — `BV PASS`/`BV BLOCKED`
      registrato.

## Documentation & Knowledge Update

- [ ] `composition_system.md` + link INDEX/context (OB-6)
- [ ] Addendum D6 in `PLAN-087` (OB-6)
- [ ] `.mw/specs/composition-system/` + addendum `hud-eventi/NOTES.md`
- [ ] `plans/INDEX.md` riga PLAN-138; `RICHIESTE.md` R-393 esito+sha
- [ ] Contratto `game-top-chrome` INV-15; `known-baseline-failures.json`

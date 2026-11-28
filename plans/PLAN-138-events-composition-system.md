---
id: PLAN-138
status: in_progress
request: R-393
date: 2026-11-27
baptized: 2026-11-28 (Director «procedi»)
documentation_impact: REQUIRED
revision: r019 (debate 20261127-plan138-composition, post acceptance-17 objections)
---

# PLAN-138 — Composition System: da dipinto a elemento HUD con strabordo 3D (pilota Events/Horizon)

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
- **D1 — Mode B = unica modalità produttiva di questo plan (r003).** I candidati
  della board sono SEMPRE raster baked. Nota semantica (r003): uno strabordo
  BAKED non richiede l'estrazione pulita dell'elemento — è contenuto dipinto
  composto nello stesso raster (la finestra di crop si estende oltre la
  silhouette del frame e l'elemento attraversa il bordo dentro il quadro
  stesso, come nel riferimento battle-empty). `paintingCutout` nello spec è
  quindi opzionale in Mode B: serve solo se il candidato vuole un elemento
  ritagliato e rimontato; i candidati possono realizzare lo strabordo anche
  per sola estensione pittorica. Perciò `GO-B-only` NON blocca la produzione:
  esclude solo la variante layered futura. `board-pick.json` fissa
  `mode: const "B"` (enum [A,B] riservato al successore). Mode A layered NON
  è implementata qui: l'esito T0 resta registrato in
  `.mw/specs/composition-system/` e autorizza solo un task successivo deciso
  dal Director — anche in caso di GO-A.
- **D2 — Strabordo verticale canonico con budget.** Per il pilota Horizon/Events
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
- **D3 — Board 2×2 con variabile controllata (r002).** Tre CANDIDATI davvero
  diversi sullo STESSO dipinto (isola la variabile compositiva — bande crop
  diverse dentro lo stesso quadro contano come composizioni diverse) + UNA
  cella di CONTROLLO sul SECONDO dipinto (oggetto separato: dimostra che il
  linguaggio non dipende da una sola illustrazione). Il controllo è una
  composizione completa a tutti gli effetti (r004): porta gli STESSI
  campi dei candidati — `bandRef`, `silhouetteKind`, `edgeSet`,
  `fadeMask.kind`, `overflowPx`, `frameRectPx`, `compositionRef` — e
  deve soddisfare D2 (≥1 strabordo verticale entro budget), così un
  eventuale control-pick è verificabile contro D2 e contro gli OB
  esattamente come un candidato. Resta fuori dal confronto a variabile
  controllata (il predicato D3 pairwise si applica solo ai 3 candidati)
  MA è eleggibile dal Director come "control-pick" se la sua direzione
  risulta superiore — in quel caso il rationale è obbligatorio (r003,
  mediazione dell'obiezione su diversità pittorica). Predicato di diversità (r002): ogni coppia di candidati
  differisce in ≥2 di {`bandRef` (finestra crop diversa, IoU < 0.5),
  `edge set`, `silhouetteKind` (profilo frame: rettangolare / a coda /
  a scarto), `fadeMask.kind`}, di cui ALMENO 1 deve essere `bandRef` o
  `silhouetteKind`. `zOrder` escluso dal predicato (in Mode B non ci sono
  layer). Vietato differire solo in overflowPx. → pick Director (v35).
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

### T2 — `composition.json` (dialetto piece-kit, non schema parallelo)
Schema `<surface>.composition.json` in estensione del dialetto
`pieceSchema.ts`/`charterSchema.ts`: painting ref+crop (`bandRef`),
`frameRectPx` {x,y,w,h} (silhouette del manufatto in coordinate raster —
riferimento di misura per OB-2/OB-4b), frame pieces,
`strabordo[]` = { `source`: `{kind:"piece",pieceId}` |
`{kind:"paintingCutout",paintingRef,maskRef,featherPx}`, `edge`∈{top,bottom,
left,right}, `overflowPx`>0, `zOrder`, `shadow`, `withinOccupancy`:bool,
`pointerEvents` default `"none"` }, `fadeMask`, `liveTextWell`, stati.
**Accetta:** schema validato + fixture compilata (l'esempio reale è output
del builder del pick, non un esempio che invecchia in T2).

### T3 — `build-composition.py` (winner-first, battle-empty intoccata)
Builder deterministico spec→asset **solo Mode B baked** (r002: nessun ramo
A in produzione; T0 informa il successore): alpha feather, provenance sha,
report, manifest. La funzione `overflowMeasured(edge)` che confronta
alpha-bbox e `frameRectPx` è la STESSA usata dal probe di OB-2/OB-4b. Riutilizza gli helper della ricetta battle-empty ma NON la
tocca. **Accetta:** `sha256(bar-battle-empty.webp) === 58b0ada8…` invariato
(regression pin); `--check` idempotente; fixture del modo/i coperti;
`r339TopChrome` 29/29 verdi invariati.

### T4 — Board e pick PRIMA della generalizzazione
Le tre composizioni del D3 sono costruite con script cv2 per-composizione
(ricetta battle-empty riusata) — non dal builder generico. Board 2×2 →
**pick Director** (v35). Output `board-pick.json` validato su
`board-pick.schema.json` (nuovo, dialetto piece-kit): `{planId, roundId,
dateISO, boardRef:{path,sha256}, candidates[3]:{id,paintingRef,bandRef,
silhouetteKind,edgeSet,fadeMaskKind,overflowPx,frameRectPx,compositionRef,
cellQuadrant}, control:{id,role:"control",paintingRef,bandRef,silhouetteKind,
edgeSet,fadeMaskKind,overflowPx,frameRectPx,compositionRef,cellQuadrant},
winner:{id,rationale}, losers[3]:{id,scarto},
mode: const "B"}` (r004: control con type completo; losers = TUTTE le
celle non vincenti — 3 in ogni caso: se vince un candidato i losers sono
2 candidati + controllo, se vince il controllo i losers sono i 3
candidati). **Accetta:** schema valido; i 3 candidates hanno lo
STESSO paintingRef e predicato D3 verificato (IoU<0.5 su bandRef);
`control.paintingRef ≠ candidates[].paintingRef`; control soddisfa D2;
gate di budget pre-board (r015/r016): per OGNI candidato e per il
controllo la proiezione è esplicita e per-candidato — ogni raster porta
il proprio `candFrameRectPx` (silhouette del frame nel suo raster,
authored dal builder nella cella) e `rasterHeightPx`; montando nello
stesso slot `<img>` della shell alla stessa dimensione renderizzata —
vincolo di produzione (r017/r018): lo slot di riferimento è quello del
guscio ESISTENTE `emptyBattle` (`widthPx:heightPx` già dichiarati nella
config `eventsBarConfig` — NON `emptyHorizon`, che nasce solo a T5 e
riusa la stessa geometria). I raster dei candidati sono SEMPRE prodotti
per riempire quello slot full-bleed (mount come asset della barra,
nessun object-fit/crop/letterbox — l'<img> stira il raster al suo rect,
scarto di aspect limitato all'arrotondamento a raster px interi,
verificato: `|candRasterW/candRasterH − slotW/slotH| ≤ 1/candRasterH`);
il raster contiene SOLO la barra, nessun canvas circostante, quindi
`alphaBBox` = bbox dei pixel opachi del raster barra:
`alphaBBox.top/bottom` segnano gli estremi dello strabordo (o del frame
se nessuno strabordo su quel lato) e confrontati con `candFrameRectPx`
danno l'overflow per edge. `imgRectCss` è il rect renderizzato, che
per costruzione coincide col rect del raster — `k_c` è esatto:
`k_c = imgRectCss.height ÷ candRasterHeightPx`,
`candFrameTopCss = imgRectCss.top + candFrameRectPx.top × k_c`,
`candFrameBottomCss = imgRectCss.top + candFrameRectPx.bottom × k_c`,
`overflowTopCss = max(0, candFrameRectPx.top − alphaBBox.top) × k_c`,
`overflowBottomCss = max(0, alphaBBox.bottom − candFrameRectPx.bottom) × k_c`
(r019 — convenzione di segno esplicita: coordinate raster con y che cresce
verso il basso; strabordo top presente ⟹ `alphaBBox.top <
candFrameRectPx.top` ⟹ overflow POSITIVO; assente ⟹ differenza 0)
(alphaBBox = la stessa funzione del probe OB-4b sul raster committato).
Vincoli: `candFrameBottomCss + overflowBottomCss ≤ nextChromeTopCss` E
`overflowTopCss ≤ candFrameTopCss − occupancyTopCss` — un candidato che
fallisce il gate è ESCLUSO prima che la board sia mostrata; se restano
<3 candidati → report al Director e stop;
winner ∈ candidates OPPURE winner = control con rationale "control-pick"
obbligatorio; losers = 4 celle − winner; sha board = disco.

### T5 — Montaggio del pick (seam R-386 dichiarata)
Il vincente entra come NUOVA chiave config `eventsBarConfig.emptyHorizon`
{Zod strict: enabled (default false), widthPx, heightPx, panelDockTopPx,
text{}, overflow{top,bottom}, assets.bar} — `emptyBattle` e il suo asset
`58b0ada8…` restano intatti come fallback/golden. Il componente monta
ESATTAMENTE una tra `emptyBattle` e `emptyHorizon` (mutua esclusione
asserita da test). R-386 resta proprietario del componente; seam = la
chiave config consumata dal componente esistente; il ritiro di
`emptyBattle` è piano successore, fuori scope. Se il budget strabordo
sta interamente dentro l'occupancy pubblicata non serve alcuna modifica
al calcolo `insets.top`; se non ci sta, è violazione di INV-15a — non si
modifica INV-1 per ospitarlo. Contratto `game-top-chrome` aggiornato
con **INV-15** (bozza): (a) `insets.top` è IDENTICO negli stati empty e selected-event: lo
strabordo è (i) interamente dentro l'occupancy già pubblicata, oppure
(ii) sporge SOTTO di essa con pointer-events:none senza modificare
`insets.top` — vietato includerlo nel calcolo INV-1; (b) a pannello aperto
la regione di strabordo — contenuto dipinto dentro l'asset della barra in
Mode B, non un layer separato — è occlusa dal panel per normale stacking
DOM; non esiste un layer da nascondere e nulla viene conteggiato
nell'occupancy (INV-11);
(c) `pointer-events:none`, hit-area invariata; (d) visibilità segue
`minFitScale` (nascosto ≤900px).
Test: `r339TopChrome` 29/29 invariati + NUOVO `r339TopChrome.strabordo`
scritto RED-first (witness pre-fix committato) poi GREEN.
Witness headless /game chiuso+aperto a DPR 1 e 2 (T-04).
Test aggiuntivo: `insets.top(empty+emptyHorizon) === insets.top(selected)`.
**Accetta:** probe `errors: []`; `overflowMeasured(edge) ≥ overflowPx`
dichiarato E `≥ F_min`, calcolato dal raster committato con la funzione del
builder poi riportato in px scalati (`× eventsFit`) nel probe headless sul
rect DOM dell'`img`, closed E open, DPR 1 e 2; `pointer-events:none`
asserito.

### T6 — Vocabolario `composition_system.md`
Doc in `src/docs/docs/art-direction/`: tre livelli, regola strabordo+budget,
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

- `game-top-chrome.md` — INV-15 (nuovo) + INV-14 già presente.
- `.mw/specs/composition-system/` nuovo; `.mw/specs/hud-eventi/` refs+NOTES.
- `composition_archetypes.md` v1 — NON toccata.
- `RICHIESTE.md` R-393 — esito con sha board-pick.

## 6. Contratto di chiusura (r001)

| ID | Obligazione (misurabile) |
|---|---|
| OB-1 | Schema `composition.json` (dialetto piece-kit) validato; builder `--check` verde; `r339TopChrome.strabordo` RED→GREEN; r339 esistente 29/29 invariati; sha battle-empty `58b0ada8…` invariato |
| OB-2 | Witness headless /game chiuso+aperto a DPR 1 e 2, `errors: []`, alpha-bbox vs silhouette in px scalati ≥ `overflowPx` dichiarato per edge, occupancy INV-1 rispettata |
| OB-3 | `board-pick.json` valido: esattamente 3 candidates sullo stesso paintingRef con predicato D3 verificato, control su paintingRef diverso con type completo e D2 soddisfatto, winner ∈ candidates OPPURE = control con rationale "control-pick", losers[3] = tutte le celle non vincenti con scarto, `mode:"B"`, board sha = disco, data ISO; R-393 addendum con lo sha |
| OB-4a | Ogni `strabordo[]` nello spec: edge, overflowPx>0, zOrder, shadow, withinOccupancy, pointerEvents="none" |
| OB-4b | `overflowMeasured(edge) ≥ overflowPx` dichiarato E `≥ F_min` da alpha-bbox vs `frameRectPx` (stessa funzione builder/probe), in px scalati per `eventsFit`, DPR 1+2; su closed: elementi interamente visibili (no clip viewport); su open: consentita occlusione del panel per INV-15b — verificato che la parte occlusa sta sotto il panel, nessun clip viewport sul resto; ≥1 strabordo verticale nel pick OPPURE waiver Director loggato in R-393 |
| OB-5 | `known-baseline-failures.json` congelato al commit base (T0 step 1); failure non presente nel file = failure del plan e blocca; timeout T7 rispettati |
| OB-6 | `composition_system.md` esiste + link INDEX/context (grep-verificabile); R-393 aggiornata con sha board-pick; famiglie non pilotate marcate "non validate" |

## 7. Rischi e confini

- Fuori scope: implementazioni Roster/Stash/Quest/Personaggio (vocabolario
  soltanto, marcato non validato); meccanica Events; espanso (successore);
  nuovo linguaggio visivo; testo baked; orizzontale come requisito del pilota;
  generazione silenziosa di dipinti.
- GO-B-only ≠ fallimento: il pilota esce comunque in Mode B con la ricetta
  matura; Mode A torna solo su task autorizzato.
- T-04: nessun claim visivo senza witness; T-32: dopo ~3 patch si rigenera;
  T-33: attribuire il layer prima di fixare.
- Estrazione da raster opaco può produrre alone (T0 lo misura prima del
  commit di spesa).

## Behavioral Verification

- [ ] BV dopo T5 su /game: baseline, closed-state probe, open-panel probe,
      DPR 1 e 2, board pick — `BV PASS`/`BV BLOCKED` registrato.

## Documentation & Knowledge Update

- [ ] `composition_system.md` + link INDEX/context (OB-6)
- [ ] `.mw/specs/composition-system/` + addendum `hud-eventi/NOTES.md`
- [ ] `plans/INDEX.md` riga PLAN-138; `RICHIESTE.md` R-393 esito+sha
- [ ] Contratto `game-top-chrome` INV-15; `known-baseline-failures.json`

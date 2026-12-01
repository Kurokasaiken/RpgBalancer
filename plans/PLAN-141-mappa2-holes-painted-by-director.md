---
title: "PLAN-141: mappa2 ricomposta — il Director dipinge i buchi del mare, tutto il resto resta com'era"
status: draft
created: 2026-12-01
baptism: —
relates: sostituisce i «paint attempt» di PLAN-140 F3; all'uscita PLAN-140 riprende da F3-runtime/F4
---

# PLAN-141 — I buchi del mare li dipinge il Director

> **DA BATTEZZARE — non battezzato.** Nessun task è autorizzato da questo draft.

## 0. Richiesta (verbatim, 2026-12-01)

*«il mare ci sta creando un mucchio di problemi e nn so come procedere»* → proposta «smettere di generarlo con
algoritmi e farlo dipingere» → *«fammi un plan x questa operazione. il mare deve essere uguale a prima cn i buchi,
pensiamo solo ai buchi»*

## 1. Goal

Nella mappa ricomposta (continente `s=0.91`, `dy=+75`, angoli fermi — R-399/R-400) **ogni pixel di mare è
identico a /game di prima**, tranne i **buchi**: le zone dove prima c'era il continente (o la sua costa) e ora,
dopo lo spostamento, si vede il mare sotto. Quei buchi li dipinge il Director a mano con uno strumento di
riempimento generativo. Lo script prepara, controlla e impacchetta; **non tocca mai un pixel dipinto**.

## 2. Fatti misurati (2026-12-01, prima del plan)

1. **24 riempimenti automatici bocciati** in 5 giorni (tavola `.mw/runs/plan140/candidates-contact-sheet.png`
   v2→v12 + PLAN-140 A2–A4, v9-method, G2, warp, Gemini v3, preserved-v1). Causa comune: il buco cade dove il
   dipinto passa dal turchese della costa al blu profondo — lì il mare va *deciso*, non calcolato (T-32 superata).
2. **I buchi** (maschera `sea-preserved-v1/diag/repaint-ownership.png` = vecchia terra + 44 px di vecchia costa,
   meno ciò che i pezzi nuovi coprono): **498 384 px = 11,8 %** della mappa 2752×1536, in **8 zone** ≥ 2000 px:

   | zona | area px | riquadro (world px) | cos'è |
   |---|---|---|---|
   | Z1 | 388 299 | x612–2388, y0–1425 | anello attorno al continente (tocca il bordo alto) |
   | Z2 | 69 120 | x1974–2316, y629–1376 | canale est |
   | Z3 | 13 053 | x1237–1409, y1282–1434 | anello attorno all'isolotto sud |
   | Z4 | 9 549 | x2046–2205, y0–128 | bordo alto, nord-est |
   | Z5 | 4 737 | x997–1090, y1258–1360 | sud-ovest |
   | Z6 | 4 057 | x712–813, y1483–1536 | bordo basso (sotto il Foreground sinistro) |
   | Z7 | 3 962 | x1949–2027, y1160–1231 | sud-est |
   | Z8 | 3 318 | x1417–1491, y1069–1127 | sud |

   Tavola: `.mw/runs/20261130-rc-audit/holes-overlay.jpg` (magenta = buco). Il vecchio alone turchese rimasto
   **fuori** dalla maschera e scoperto è solo 2 433 px (giallo nella tavola): la maschera attuale lo copre quasi tutto.
3. **«Uguale a prima» vuol dire v2.** /game canonico usa `base_flat.nocanopy.v2.webp` + `Mare.v2.webp`
   (`MAPPA2_V2_LAND`); l'ultimo builder (`build-preserved-sea.py`) prendeva come «originale» la **v1**
   (`base_flat.nocanopy.webp` + `Mare.webp`). Sul mare v1 e v2 differiscono: Δ medio 14,2 livelli, P95 67 —
   anche un buco perfetto sarebbe sembrato «diverso». Questo plan usa **solo la v2**.
4. **`Mare.v2.webp` canonico è RGBA** (alpha binario: 50,5 % mare, 49,5 % vuoto); `rc_Mare.v2.webp` è stato
   scritto **RGB senza alpha**. L'uscita (F6) deve rispettare il formato canonico.
5. Gli strati del motore sopra il mare (velo deep-sea, meteo sulle vecchie cime, schiuma) hanno inquinato i
   giudizi di PLAN-140 F3. Qui il mare si giudica **come immagine ferma** prima di qualsiasi runtime.

## 3. Regole (vincolanti)

- **Fuori dai buchi: zero pixel cambiati** rispetto al pacchetto (= mare v2 canonico + pezzi R400). Controllo
  esatto, non statistico.
- **Dentro i buchi: solo mare.** Niente isole, scogli, coralli, navi o schiuma nuovi (PLAN-139 è fuori scopo).
  Il colore segue quello del mare intorno: turchese vicino al continente, blu profondo verso l'esterno, come
  attorno alle altre coste del dipinto.
- **Lo script non ritocca mai il dipinto del Director**: niente color-match automatico, niente sfumature
  aggiunte, niente «aggiustamenti» (la sagoma ciano di preserved-v1 era proprio un color-match automatico).
  Se un test fallisce si torna dal Director con il ritaglio, non si corregge.
- Tutto fuori da `public/` (T-29) e fuori dal pack canonico `base/` (mai modificato).
- Catture e controlli headless; nessuna finestra in primo piano.

## 4. Decisioni del Director (prima del battesimo)

- **R1 — Risoluzione: 5504×3072 (decisione Director 2026-12-01).** Conseguenza verificata: **non esiste una v2
  a 5504×3072.** Le sorgenti hi disponibili (`base_flat.hi.webp`, `base_flat.nocanopy.hi.webp`) derivano dalla
  **v1** (Δ medio 1,8 dalla v1, 11,7 dalla v2 sui canali RGB): usarle violerebbe la regola «solo v2» (§2.3).
  Quindi a 5504×3072 il mare **fuori dai buchi è la v2 ingrandita 2× (Lanczos), senza dettaglio nuovo**. È
  esattamente ciò che /game mostra già oggi a zoom > 1 (tasselli hi-res spenti sotto rc), quindi nessuna
  regressione visiva, ma **il guadagno di nitidezza è solo nei buchi**: il resto della mappa non diventa più
  nitido. Il Director lo sa e lo accetta; se in futuro serve il mare nitido a zoom, è un lavoro separato
  (ridipingere/ricostruire la v2 a piena risoluzione) e non è in questo plan.
- **R2 — Strumento.** Scelta del Director (es. Photoshop «Riempimento generativo»). Nota pratica da verificare
  sulla prima zona: questi strumenti generano a risoluzione limitata per selezione — selezioni piccole (≲ 1000 px
  di lato alla risoluzione di lavoro) restano nitide, selezioni grandi si ammorbidiscono.
- **R3 — Maschera.** Confermare sulla tavola `holes-overlay.jpg` che il magenta è esattamente «dove va dipinto
  mare». Se il Director vuole allargare un tratto (per esempio dove vede ancora un'ombra della costa vecchia),
  lo segna e la maschera si aggiorna **prima** di dipingere.

## 5. Fasi

Ogni fase richiede lo stato garantito dalla precedente.

### F0 — Congelare gli ingressi (script)
- Hash sha256 in `.mw/runs/plan141/freeze.json`: `base_flat.v2.webp`, `base_flat.nocanopy.v2.webp`,
  `Mare.v2.webp` (+ `.hi` se R1=2), pezzi R400 (`.mw/specs/mappa2-apron/r400-cand-s0.91c/layer-*.png`,
  `candidate-meta.json`), maschera buchi.
- Controllare mtime/autore prima di leggere `rc/` o `r400-*` (T-13: altre sessioni sul worktree).

### F1 — Pacchetto per il Director (script `scripts/plan141/build-paint-package.py`)
Cartella `.mw/runs/plan141/package/`:
- `dipingi-qui.png` — la mappa ricomposta a **5504×3072** (R1): mare **v2 canonico ingrandito 2× (Lanczos)**
  ovunque fuori dai buchi, pezzi R400 ingranditi allo stesso modo, i **buchi trasparenti** (alpha 0), sRGB,
  senza profili colore. Il controllo di F1 confronta con la v2 ingrandita allo stesso modo, non con la v2 a 2752.
- `buchi.png` — maschera bianco/nero dei buchi; `zone.png` + `zone.json` — le 8 zone numerate con riquadro.
- `riferimenti/` — per ogni zona: ritaglio del **mare canonico v2 attorno alla stessa costa prima dello
  spostamento** e ritaglio del mare vicino alla costa nuova (cosa deve sembrare).
- `LEGGIMI.md` in parole semplici: cosa dipingere, le regole di §3, l'ordine consigliato, come salvare
  (PNG stesse dimensioni, niente ritaglio, niente ridimensionamento, nessuna modifica fuori dai buchi;
  facoltativo: una zona per file, `zona-Z3.png`).
- **Controllo del pacchetto stesso:** fuori dai buchi `dipingi-qui.png` = canonico v2 (mare) e = pezzi R400
  (terra), 0 pixel diversi. Se fallisce, il pacchetto non si consegna.

### F2 — Banco di prova tarato (script, PRIMA che il Director dipinga)
`scripts/plan141/check-holes.py` → `report.json` con PASS/FAIL **per zona e per tratto di bordo**.
Taratura obbligatoria, congelata prima di ricevere il dipinto (vietato allargare le soglie dopo un FAIL):
- **Controllo positivo (deve passare):** le stesse forme dei buchi spostate in zone di mare canonico intatto e
  «riempite» con il mare canonico originale → tutti PASS. Serve anche a misurare il rumore naturale del
  dipinto (le soglie si leggono da qui).
- **Controlli negativi (devono fallire):** i riempimenti già bocciati — liscio (harmonic), quilt A4, Gemini v3,
  preserved-v1, v9-method — ognuno deve far fallire almeno il test che corrisponde al suo difetto noto
  (piatto → T5, macchie → T5/T7, ciano → T6, bordo → T4).

### F3 — Prova su una zona piccola (Director + script)
- Il Director dipinge **solo Z3** (172×152, anello attorno all'isolotto sud) e la consegna.
- Script: test di §6 + tavola. Scopo: verificare insieme strumento, nitidezza (R2), formato di salvataggio e test
  **prima** del lavoro grande. Se qualcosa non torna, si sistema il metodo qui, non su Z1.

### F4 — Pittura delle altre zone (Director), ordine consigliato
Z8, Z7, Z5, Z4, Z6 (piccole) → Z2 (canale est) → Z1 (anello) a tratti: nord, est, sud, ovest. Il Director può
consegnare una zona alla volta: ogni consegna passa da F5.

### F5 — Controllo di ogni consegna (script) e ciclo
1. `check-holes.py` sulla consegna → `report.json` + **tavola della zona**: il dipinto, lo stesso tratto
   prima dello spostamento, e il mare vicino, al 100 % e al 200 %.
2. Tutto PASS → la zona è **chiusa** (sha registrato in `iterations.jsonl`) e non si riapre più, salvo ruling.
3. FAIL → si porta al Director: zona, test, **ritaglio con il punto segnato**, e una frase su cosa non va
   (es. «bordo nord più chiaro del mare accanto»). Il Director ridipinge **solo quel tratto**. Si torna a 1.
4. **Stop e confronto** (non si continua a ridipingere alla cieca) se:
   - la stessa zona fallisce **3 volte sullo stesso test** → si decide insieme: la maschera è sbagliata lì
     (R3), il test è sbagliato (si rifà la taratura su tutto il set, e il giro non conta), o serve un altro
     strumento;
   - il Director vede un difetto che i test non vedono → il test si corregge (nuovo controllo negativo con quel
     caso) prima di proseguire;
   - un test passa ma il Director boccia → vince l'occhio (T-04, T-30).

### F6 — Gate occhio sulla mappa intera (Director)
- Tutte le zone chiuse. Tavola dell'intera mappa ferma: canonica v2 accanto alla ricomposta dipinta, stessa
  scala, più 6 ingrandimenti sulle zone. Nessuno strato del motore (immagine ferma).
- Ruling «ok» del Director. Senza «ok» non si passa a F7.

### F7 — Uscita verso PLAN-140 (script `scripts/plan141/export-layers.py`)
- Dal dipinto approvato si producono, **senza alterarlo**, gli strati nel formato canonico:
  `rc_base_flat.v2.webp`, `rc_base_flat.nocanopy.v2.webp`, `rc_Mare.v2.webp` **RGBA con alpha = maschera
  mare nuova** (come `Mare.v2.webp`), `rc_Foreground.webp` invariato. Più le versioni hi a 5504×3072 (R1):
  `rc_base_flat.hi.webp` e `rc_base_flat.nocanopy.hi.webp` (dalla stessa `dipingi-qui` approvata, **non** dalle
  hi v1), `rc_Mare.hi.webp` RGBA. I tasselli hi-res di PLAN-140 D4 si rigenerano da queste hi, e il loro guadagno
  visivo è limitato ai buchi (vedi R1).
- Scritti nella staging di PLAN-140 (`.mw/runs/plan140/staging/`), hash registrati come **nuovo dipinto di
  riferimento** (sostituisce il freeze di PLAN-140 F0 per questi file).
- Verifica di uscita: decodificando gli strati esportati, fuori dai buchi = canonico v2 entro la tolleranza
  della sola compressione WEBP (misurata sul canonico stesso: ricompressione del canonico → stessa tolleranza).
- Poi PLAN-140 riprende da F3-runtime (cattura painted-only con velo deep-sea e meteo spenti, dichiarato) e F4.

## 6. Test — come si capisce se un buco è dipinto bene

Tutti per **zona** e per **tratto di bordo di 64 px** (un tratto cattivo basta a fallire: l'aggregato non assolve,
T-30). Soglie lette dal controllo positivo di F2 e congelate.

| id | Cosa controlla | Come | Passa se |
|---|---|---|---|
| **T1** | Fuori dai buchi è uguale a prima | confronto esatto consegna vs `dipingi-qui.png` sui pixel non-buco | **0 pixel diversi** |
| **T2** | Buchi pieni | alpha della consegna dentro i buchi | tutto 255, nessun pixel trasparente o semitrasparente |
| **T3** | Solo mare, niente terra inventata | classificatore mare/terra a soglie di colore tarato sul canonico (verità = `land_mask`), con held-out | ≤ 0,5 % pixel «non mare» per zona e nessuna macchia non-mare > 30 px² |
| **T4** | Bordo invisibile | salto di colore/luminanza attraverso il bordo del buco (fascia ±12 px) | P95 del salto ≤ P95 del controllo positivo × 1,2, in **ogni** tratto |
| **T5** | Pennellata come il mare vicino | energia di dettaglio fine e medio nel buco, confrontata col mare canonico **alla stessa distanza dalla costa** | dentro P5–P95 del canonico (né liscio né a macchie) |
| **T6** | Colore come il mare vicino | colore medio (Lab) per fascia di distanza dalla costa nuova vs canonico alla stessa distanza dalla costa vecchia | ΔE ≤ soglia del controllo positivo (prende la «sagoma ciano») |
| **T7** | Niente pezzi ripetuti | ricerca di toppe identiche (patch 32 px) nel buco e nel resto della mappa | nessuna corrispondenza > 0,95 (prende copia-incolla e quilt) |
| **T8** | Niente ombra della costa vecchia | energia dei bordi lungo la vecchia linea di costa dentro il buco | ≤ controllo positivo (nel canonico lì non c'era costa) |
| **T9** | Occhio del Director | tavola per zona (F5) e mappa intera (F6) | «ok» — obbligatorio, non sostituibile dai numeri |

`NOT_COMPARABLE` (es. zona troppo piccola per una fascia di distanza) non vale PASS: la zona va a T9 con nota.

## 7. Contratto di chiusura

`.mw/runs/plan141/verification.json` → `verify:bundle` → voce `fatta` di **R-402** (questa richiesta).
- `state` blocking — taratura F2: controllo positivo tutto PASS, ogni controllo negativo FAIL sul suo test.
- `state` blocking — pacchetto F1: fuori dai buchi 0 pixel diversi dal canonico v2 + pezzi R400.
- `state` blocking — tutte le zone chiuse con T1–T8 PASS (report per zona e per tratto).
- `human-eye` blocking — T9 per ogni zona e F6 sulla mappa intera.
- `state` blocking — export F7: formati come il canonico (`rc_Mare.v2` RGBA), fuori dai buchi = canonico entro
  la sola tolleranza WEBP misurata, hash registrati.
- `state` blocking (R-247) — controllo permanente `scripts/plan141/check-sea-identity.py` (lanciato da test):
  gli strati rc fuori dalla maschera buchi restano uguali al canonico v2. Fallisce sugli strati rc attuali
  (costruiti dalla v1 e con riempimenti automatici). Protegge da builder futuri che sovrascrivono il mare.
- `state` — nessuna modifica in `public/assets/world/mappa2/base/`; nulla di questo plan dentro `public/`.

## 8. Trappole

T-04 (l'occhio decide), T-13 (sessioni parallele), T-29 (niente in `public/`), T-30 (per zona e per tratto,
non medie), T-32 (niente più riempimenti automatici: qui dipinge il Director), T-33 (se a runtime ricompare
un difetto, si attribuisce lo strato del motore prima di toccare il dipinto). Memorie: «asset li genera il
Director» (27/10), «Golden reference = l'esempio» (i riferimenti sono ritagli del canonico, mai composti miei).

## 9. Fuori scopo

Strati del motore (PLAN-140 F4), scogli/reef nuovi (PLAN-139), cielo (PLAN-135 §17.6), qualsiasi modifica
alla terra o alla geometria.

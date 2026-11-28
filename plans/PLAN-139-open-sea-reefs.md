---
title: "PLAN-139: Open Sea Reefs — traduzione produzione della reference G2"
status: active
created: 2026-11-28
baptism: 2026-11-28 / Director «procedi» / spec-sha256 4f64e583db0715452e53b8660cd62b9cc0649a51507f84564188f716ae8fb61d
---

# PLAN-139 — Open Sea Reefs: traduzione produzione della reference G2

## Spec

> **DA BATTEZZARE — non battezzato.** Nessun task è autorizzato da questo draft.
> Input vincolanti: desiderata v39 FROZEN, ruling `R-394-open-sea-g2-2026-11-27`,
> PLAN-135 §17/§18, PLAN-101 come vincolo futuro rotte. Il piano traduce la reference
> G2 in geografia dipinta reale, mantenendo separati arte, metadati, maschere e
> interattività futura.

## 1. Goal

Produrre una costellazione rada di scogli/reef dipinti nel mare aperto della candidate
PLAN-135, coerente con la reference G2 ma ricostruita in modo production-quality.
Gli elementi devono leggere come geografia naturale della mappa, non come icone, POI o
oggetti incollati. Il piano prepara anche i dati necessari a maschere, rotte future e
possibili luoghi latenti, senza attivare gameplay.

## 2. Non scope

- Nessun faro nel primo batch: G4 non è stata scelta.
- Nessuna nave cotta o dinamica; navi/rotte restano PLAN-101.
- Nessun nuovo POI, marker, medaglione, tooltip, hit-area, quest o stato gameplay.
- Nessuna modifica diretta a pack canonico, runtime `/game`, maschere canoniche o
  `ambient-director.json` prima dei gate espliciti.
- Nessuna correzione D4 di `land_mask.webp` in questo piano: resta debito PLAN-135.
- Nessuna fase cielo/nord.

## 3. Baseline e vincoli ereditati

- Reference approvata: `.mw/specs/mappa2-apron/refs/ref-open-sea-g2-reef.png`
  sha256 `f5cbb1f1b82e1f3decb9b4fd9147103b00ae8f6a1ead1a31a593f2963f2cc69e`.
- Reference valida come **direction di placement/forme**, non fonte pixel: Gemini non è
  pixel-preserving e il continente può variare.
- Candidate base: `.mw/specs/mappa2-apron/recomposed-candidate-v9/candidate.png`
  sha256 `6e5c1767f79016195eb394a4a0e1a17e9e9cb02e4d70370ddf4e1261a5da697d`.
- v39: mare rado/gerarchico; reef decorativi distinti da al massimo 1–2 luoghi latenti;
  nessun affordance finché quest/evento/stato reale non attiva un luogo.
- PLAN-135: candidate v9 ancora offline; gate occhio P2 e integrazione reversibile P5
  restano autorità sulla promozione del nuovo fondale.
- PLAN-101: le future rotte navali non devono attraversare scogli dipinti; gli ostacoli
  devono essere noti come dati, non solo pixel.
- REG-001/CTR-game-001 e contratto `pixi-world-map`: nessuna verifica runtime può
  sacrificare ticker/WebGL/canvas fallback; gli invarianti INV-1..INV-11 restano ereditati
  nei task che toccano il pack/runtime.
- Trap T-01/T-04/T-13/T-16/T-25..T-28/T-33: claim visivi solo con witness che vedono;
  attenzione a sessioni parallele e a non attribuire il difetto al layer sbagliato.

## 4. Stato dell'arte / ricerca dichiarata

Ricerca web mirata su pipeline di mappe 2D painted/landmark/collision. Conferma operativa:
la prassi robusta separa arte/pittura, oggetti posizionati, metadati, collision/navigation
mask e layer di interazione. Non cambia il paradigma del repo: qui l'arte finale resta
painterly/baked, ma la provenance deve restare separata in layer e dati per audit,
rollback, maschere e rotte future.

## 5. Decisioni aperte

| id | decisione | proposta default | perché aperta |
|----|-----------|------------------|---------------|
| D1 | Quali elementi G2 entrano nel primo batch | solo reef/scogli chiaramente leggibili, escludendo duplicati quasi-POI | la reference contiene più elementi di quanti v39 possa ritenere “radi” |
| D2 | Quale elemento, se esiste, è candidato luogo latente | al massimo uno, marcato solo `latentCandidate` | il Director non ha ancora scelto la micro-isola/luogo |
| D3 | Metodo produzione sprite/scogli | deterministic-first da donor reali della mappa; AI fallback max 2 iterazioni | la scelta estetica finale resta human-eye |
| D4 | Bake finale in quale layer pack | produrre layer separato e decidere bake in `Mare`/base solo all'integrazione PLAN-135 | dipende da come P5 compone il pack finale |
| D5 | Trattamento hi-res | v1 solo canvas 2752×1536; hi-res delegato a PLAN-096/115 se il pack li usa | non introdurre una pipeline 2x non richiesta |
| D6 | Soglia di ingresso in land/sea masks | decidere per frammento da dimensione/emersione/funzione, non blanket-rule | il critico ha confutato la necessità automatica per scogli piccoli |

## 6. Design proposto

1. **Catalogo placement prima della paint.** Autorare una lista manuale/assistita di
   placement in coordinate world `2752×1536` usando la reference half-scale G2 solo come
   prior qualitativo. Non si assume una trasformazione metricamente accurata: G2 non è
   pixel-preserving e può avere distorsioni; il catalogo è quindi authoring revisionato,
   non conversione geometrica della reference. Ogni entry:
   `id`, `kind: decorativeReef|latentCandidate`, `center`, `footprintEllipse`,
   `salience`, `clearanceRadius`, `referenceBBox`, `notes`. Il catalogo è proposta di
   produzione, non gameplay.
2. **Deterministic-first painterly come ipotesi da validare, non come assunzione.**
   Costruire prima un pilota di 2–3 scogli da donor reali di rocke/isole già presenti nel
   dipinto/candidate: crop, maschera largest-component, rotazioni/riflessioni limitate,
   scala, color-match locale, alone shallow, schiuma e ombra di contatto procedurali.
   Evitare cloni riconoscibili e silhouette troppo verticali che leggono come POI. Se il
   gate umano boccia il pilota, il metodo deterministico non scala al batch: fallback
   Gemini su sheet vincolato, massimo 2 iterazioni, poi stop/ruling.
3. **Layer separato + composite.** Produrre sempre un layer RGBA `open-sea-reefs` e un
   composite offline sopra candidate v9. Il layer separato è la sorgente per diff,
   footprint, maschere e rollback; il composite è il testimone visivo.
4. **Maschere derivate, non dipinte a mano, ma con soglia esplicita.** Dai footprint
   solidi derivare proposte di delta per `land_mask`, `sea_mask`, `shallow`,
   `coastDistance`, `foam` e repack `sea_zones` solo per gli elementi classificati
   `solidObstacle` o comunque sopra soglia D6. Frammenti molto piccoli/awash possono restare
   fuori dalla land mask se l'audit mostra che il loro impatto è solo foam/shallow. Le
   maschere proposte restano in output offline finché l'audit consumatori PLAN-135/D4 e il
   gate di integrazione non autorizzano la promozione.
5. **Metadati latenti senza UI, ma senza duplicare formati prematuramente.** Il catalogo
   placement/build manifest è la fonte iniziale per coordinate, classe visiva, footprint e
   `latentCandidate`; non crea POI, anchor runtime o affordance. Un leaf runtime
   `open-sea-landmarks.json` viene introdotto solo quando esiste un consumatore concreto
   di pack/runtime/rotte che lo richiede. Quando un luogo sarà attivato, un piano gameplay
   separato consumerà questi dati.
6. **Rotte future.** Produrre un validatore che fallisce se una rotta presente/futura
   interseca footprint+dilatazione degli ostacoli. Se oggi `routes` è vuoto, il validatore
   lo dichiara e produce comunque corridor/clearance report; non inventare rotte.

## 7. Task

### T1 — Placement catalog dalla reference G2

- Input: candidate v9 + reference G2.
- Costruire una tavola annotata half/full scale con candidati numerati e classificazione
  iniziale `decorativeReef` / `latentCandidate` / `reject`.
- Produrre `.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json` con schema e
  hash input; nessuna assunzione automatica CV come verità: la detection può aiutare,
  ma la catalogazione è revisionata manualmente.
- Gate human-eye Director sul catalogo annotato: rimuovere elementi troppo salienti o
  troppo numerosi prima della produzione.
- Output falsificabile: catalogo valido, conteggio elementi, coordinate dentro canvas,
  nessun overlap con terra esistente, fascia foreground/HUD o nord riservato al cielo.

### T2 — Reef sprite/fragment production deterministic-first

- Implementare script riproducibile `scripts/plan135/build-open-sea-reef-layer.py`.
- Per ogni placement approvato: selezionare donor reale, costruire frammento con alpha,
  color-match locale, shallow halo, foam rim e contact shadow; registrare parametri e
  provenance per frammento.
- Vietato copiare pixel dalla reference Gemini come asset finale; può guidare silhouette
  e placement, non essere ritagliata.
- Output: `layer-open-sea-reefs.png` RGBA + `open-sea-reefs-build-manifest.json`.
- Gate tecnico: deterministic hash su rebuild, alpha pulita, nessun frammento fuori mare,
  nessuna intersezione con terra esistente salvo shoreline intenzionale approvata.

### T3 — Composite offline e gate visivo produzione

- Compositare layer su candidate v9 senza alterare continente/angoli/foreground.
- Produrre candidate offline `open-sea-reefs-v1/candidate.png`, board full 2×2 e detail
  1:1 ovest/est/sud; leggere inline tutti gli artifact prima di presentarli.
- Human-eye Director obbligatorio: approva, chiede riduzione salienza/conteggio, oppure
  boccia il metodo deterministico. Se bocciato, fallback AI vincolato max 2 iterazioni,
  poi stop/ruling: niente loop infinito di paintover.
- Gate meccanico: diff candidate baseline→composite confinato alle bbox dei placement;
  nessuna modifica a continente, corner, foreground, navi o HUD.

### T4 — Mask deltas e audit consumatori

- Derivare footprint solidi dai frammenti approvati; generare maschere proposte in
  `.mw/specs/mappa2-apron/open-sea-reefs/masks-proposed/`.
- Regole: land aggiunta solo su nuclei solidi/emersi; sea rimossa negli stessi nuclei;
  shallow/foam/coastDistance ricalcolate in modo deterministico; `sea_zones` repack se
  il formato corrente lo richiede.
- Audit mirato dei consumatori runtime di `land/sea/shallow/coastDistance/foam/seaZones`:
  elencare chi legge alpha vs canale packed e cosa si aspetta complementare.
- Non modificare il pack canonico. Output: diff report pixel, CSV/JSON delle componenti,
  test di complementarietà land/sea e assenza buchi/sovrapposizioni.

### T5 — Contratto dati futuro senza YAGNI

- Estendere il catalogo placement/build manifest con entries sole per geografia/ostacolo/
  latentCandidate: coordinate world, footprint, bbox, class, clearanceRadius,
  sourcePlacementId, hashes, `maskPolicy` (`solidObstacle`, `foamOnly`, `visualOnly`).
- Nessuna chiave POI/runtime/UI; nessuna attivazione; nessuna label visibile.
- Introdurre `open-sea-landmarks.json` solo se/ quando un consumatore runtime o PLAN-101
  lo richiede; fino ad allora non duplicare il catalogo in un secondo formato.
- Test schema red-first: rifiuta entries fuori canvas, classi/maskPolicy sconosciute,
  footprint vuota, latentCandidate multiplo oltre cap 1 salvo ruling esplicito.
- Documentare che consumerlo per gameplay richiede piano separato.

### T6 — Rotte/clearance validation

- Implementare `scripts/plan135/validate-open-sea-obstacles.py`.
- Se `ambient-director.json` o futuri sidecar contengono rotte, verificare collisione con
  footprint + clearance; fallimento blocking.
- Se non ci sono rotte, output deve dire esplicitamente `routes: empty/not-decidable` e
  produrre mappa clearance: nessuna rotta è stata validata per assenza dati, non passare
  silenziosamente.
- Pre-registrare 2–3 corridoi probabilmente utili ricavati dal placement approvato, come
  vincolo per PLAN-101, senza trasformarli in rotte implementate.

### T7 — Integrazione reversibile condizionata a PLAN-135

- Integrare il layer/composite solo dopo che il gate P2 della candidate base è passato o
  dopo ruling Director che accetta esplicitamente il bundle combinato. Questa non è una
  dipendenza circolare dimostrata, ma un vincolo di sequenza prudenziale: se P2 modifica
  il fondale, placement e composite vanno ricostruiti.
- Creare pack candidato alternativo/copia, mai overwrite del canonico. Il compositore deve
  poter includere/escludere `open-sea-reefs` da flag/manifest per rollback immediato.
- Estendere/scrivere test permanenti: manifest valido, hash pack, layer/mask coerenti,
  niente caricamento di asset candidate non approvato, nessun nodo POI derivato.
- Witness runtime solo dopo integrazione: `/game` e/o `/mappa2-lab` headless con WebGL
  abilitato, viewport contrattuali, giorno/notte, pan/zoom/fit; zero `pageerror`, ticker
  vivo oltre 10s, nessuna regressione CTR-game-001/pixi-world-map.

### T8 — Documentation & Knowledge Update

- Aggiornare PLAN-135 con puntatore alla variante reefs solo quando entra nel bundle di
  integrazione; non riscrivere retroattivamente il ruling G2.
- Aggiornare `.mw/specs/mappa2-apron/NOTES.md`, R-394 e handoff con hash artifact e gate.
- Se nasce un contratto dati runtime, aggiornare `.mw/contracts/components/pixi-world-map.md`
  o creare contratto leaf separato secondo governance.
- Documentare ciò che non è verificato: rotte future, hi-res, eventuale attivazione luoghi.

## 8. Behavioral Verification

| id | tipo | verifica |
|----|------|----------|
| BV-1 | schema/state | catalogo placement valido, elementi dentro canvas, classi ammesse, nessun overlap con terra/HUD/nord vietato |
| BV-2 | determinism/state | due rebuild del layer producono hash stabile; input canonici non mutati |
| BV-3 | visual/evidence | board full/detail mostrata inline e approvata/respinta dal Director; nessun claim visivo senza immagine letta |
| BV-4 | geometry/state | diff baseline→composite confinato alle bbox placement; terra/corner/foreground invariati |
| BV-5 | masks/state | land/sea complementari sui nuclei, shallow/coast/foam rigenerati deterministicamente, diff report presente |
| BV-6 | data/state | catalogo/build manifest strict valido; zero POI/affordance runtime generati; nessun leaf runtime duplicato senza consumatore |
| BV-7 | routes/state | validator collisioni eseguito; se `routes` vuoto, report `not-decidable` esplicito |
| BV-8 | runtime/evidence | solo dopo integrazione: `/game` headless WebGL viewport contrattuali, zero pageerror, ticker vivo, witness giorno/notte |
| BV-9 | human-eye | il Director distingue reef decorativi da eventuale latentCandidate senza che i reef sembrino POI; se non ci riesce, salienza/count vanno corretti |

## 9. Contratto di chiusura proposto

| id | tipo | blocca | condizione |
|----|------|--------|------------|
| OB-1 | evidence | sì | placement catalog + board annotata con ruling Director registrato |
| OB-2 | state | sì | layer reef deterministico riproducibile, manifest/provenance completi |
| OB-3 | evidence | sì | composite offline approvato o esplicitamente scartato con esito documentato |
| OB-4 | state | sì | mask proposals + audit consumatori + test complementarietà verdi |
| OB-5 | state | sì | catalogo dati strict + test red-first verdi, nessun gameplay/POI introdotto |
| OB-6 | state | sì | validator rotte/clearance eseguito con esito non ambiguo |
| OB-7 | evidence | sì | se integrato: witness runtime `/game` o `/mappa2-lab` green; se non integrato per dipendenza PLAN-135, piano resta `blocked`, non completo |
| OB-8 | state | sì | `npm run lint -- <scope>`, `npm run test -- <scope>`, `npm run build:check`, `npm run closure:lint`, `npm run governance:check` nei timeout o debito preesistente attribuito con mtime/autore |

## 10. Rischi e confini

- Il maggior rischio è estetico: donor reali riusati possono sembrare timbri ripetuti.
  Mitigazione: varietà donor, trasformazioni limitate, foam/shallow integrazione, human-eye.
- Il secondo rischio è semantico: scogli verticali/salienti diventano falsi POI.
  Mitigazione: cap salience, classificazione esplicita, BV-9.
- Il terzo rischio è geometrico: oggetti dipinti ma non noti a maschere/rotte.
  Mitigazione: footprint dati-first e validator PLAN-101.
- Non usare immagini Gemini come patch; non aprire finestre foreground; non lanciare
  subagent; non coprire failure di sessioni parallele.

## 11. Claim challenge — evidence sheet

| CLAIM | EVIDENCE | WHY MATERIAL |
|-------|----------|--------------|
| ~~G2 può essere tradotta in coordinate world con accuratezza sufficiente~~ **CONFUTATA** | il critico: non pixel-preserving e possibile distorsione; revisione applicata: T1 è authoring qualitativo, non conversione metrica | il catalogo richiede gate umano e non può essere validato come “fedele a G2” |
| Donor reali della mappa bastano per produrre scogli non artificiali | **NON DIMOSTRATA** dal critico; revisione applicata: deterministic-first è ipotesi con pilota 2–3 scogli e fallback | se il pilota fallisce, non si scala al batch |
| Gli scogli devono entrare in land/sea masks anche se piccoli | **CONFUTATA come blanket-rule**; revisione applicata: `maskPolicy` e soglia D6 per frammento | T4/T6 dipendono dalla classificazione per frammento, non da regola automatica |
| Integrare reefs prima del gate P2 crea dipendenza circolare | **CONFUTATA come causalità non dimostrata**; revisione applicata: vincolo prudenziale di sequenza, non dipendenza circolare | l'integrazione può avvenire prima solo con ruling che accetta il bundle combinato |
| `open-sea-landmarks.json` è necessario ora | **CONFUTATA come necessità immediata**; revisione applicata: niente leaf duplicato finché non esiste consumatore | riduce scope e sposta il formato runtime a quando serve |

## Tasks

- [x] **T1 — Placement catalog dalla reference G2.** Owner: agente locale. Depends: nessuno. Produce catalogo annotato e gate Director; vedi Spec §7/T1.
- [x] **T2 — Reef sprite/fragment production deterministic-first.** Depends: T1. Pilota 2–3 scogli prima del batch; vedi Spec §7/T2.
- [x] **T3 — Composite offline e gate visivo produzione.** Depends: T2. Human-eye Director obbligatorio; vedi Spec §7/T3.
- [x] **T4 — Mask deltas e audit consumatori.** Depends: T3 approvato. Solo maschere proposte offline; vedi Spec §7/T4. Output tecnico completato 2026-11-28; integrazione canonica NON autorizzata.
- [x] **T5 — Contratto dati futuro senza YAGNI.** Depends: T1/T4. Estende catalogo/build manifest; niente leaf runtime senza consumatore; vedi Spec §7/T5. Completato 2026-11-28: catalogo v2 + manifest v2 + validator/test schema red-first; nessun `open-sea-landmarks.json` (nessun consumatore).
- [ ] **T6 — Rotte/clearance validation.** Depends: T4/T5. Validator PLAN-101 e clearance report; vedi Spec §7/T6.
- [ ] **T7 — Integrazione reversibile condizionata a PLAN-135.** Depends: T3/T4/T5/T6 + gate PLAN-135 P2/P5 o ruling bundle combinato. Vedi Spec §7/T7.
- [ ] **T8 — Documentation & Knowledge Update.** Depends: avanzamento task precedenti. Vedi Spec §7/T8.

## Behavioral Verification

La sezione vincolante è in Spec §8. Gate su `completed`: BV PASS o BLOCKED documentato.

## Contratto di chiusura

La tabella vincolante è in Spec §9.


## Progress log

### 2026-11-28 — T1 catalogo prodotto, in attesa gate Director

- Script: `scripts/plan135/build-open-sea-placement-catalog.py` (`py_compile` PASS; esecuzione exit 0, log `.mw/runs/20261128-000633/t1-placement-build-r3.log`).
- Catalogo: `.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json` sha256 `ef60ba0ef00a744f378a0b02027dcd51428ce1575767301cec86e6e36f418b72`.
- Board full annotata: `.mw/specs/mappa2-apron/open-sea-reefs/placement-annotated-full-half.png` sha256 `cc40132f06f7882a2d3e0cf992f2a1078eb054d4764dae640680701271be73ac`.
- Board dettaglio 3×3: `.mw/specs/mappa2-apron/open-sea-reefs/placement-detail-board-3x3.png` sha256 `f32e5c311d8d0e3127cb00b4d5eae56658d99ebc0c8342cb684a2e1797ba030a`.
- Validazione automatica: tutti i proposed hanno centro in mare, fuori foreground; `latentCandidateCount = 1`; coordinate authored su v9, non conversione metrica da G2.
- Lettura agente dopo witness inline: entries 1/2/3 plausibili; entry 4 (`osr-east-north-reef`) resta `needsDirector` ma raccomandazione agente è reject perché il crop mostra copertura/affollamento dall'arco roccioso esistente e segnale Gemini debole; entry 3 va prodotto con salienza/altezza ridotta rispetto a G2.
- Determinismo catalogo verificato: hash catalogo stabile su due rebuild consecutivi (`t1-placement-build-final1/2.log`).
- T1 non è completo finché il Director non approva/rifiuta il catalogo.


### 2026-11-28 — T1 gate Director chiuso; scoperta backing mare est

- Director ha approvato i placement 1 `osr-west-north-reef`, 2 `osr-west-south-islet` (unico latentCandidate), 3 `osr-east-sea-stack`; placement 4 `osr-east-north-reef` è rejected. Verbatim registrato in `placement-catalog.json` → `directorGate`.
- Catalogo gated: `.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json` sha256 `8a7842db9421bc91d9c1dc9764fc18d47351b7d4ee73a2d1445329236be8778c`. Board dettaglio sha `f26c76f88766bc61961d9b8077dfa8b3ff3a0ef59903f6e9f412acd785c27748`. Validazione: un solo latentCandidate, approved in mare/fuori foreground.
- Il Director ha anche segnalato che sopra il 3 c'è molto spazio libero e che il mare sembra piatto. Review mirata prodotta in `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/`:
  - board texture `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/board-3x3.png` sha `d1aa9dbd3ce1da7cbc52ef8e99bd7098cd5e72b903787b0aba43caf3ecf00efa`;
  - probe spazio libero `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/east-open-water-space-probes.png` sha `59f89cdb23a8a65f9ccbd7f21173f5515c8a4729bd8cd7059749b761354dc199`;
  - confronto sorgente/backing `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/east-open-water-source-vs-backing-2x2.png` sha `9248de0d0979754474e4222f202d151f896b793ddfe579c9211717f11c76ff0a`;
  - report `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/texture-review.json` sha `cb2bf2c649c6425cdcd25c5e37c111bee27e694b3782886a0ce815f146591a05`.
- Evidenza visiva: v8/v9/halo110/spatial sono quasi identici nel bacino est; la diff v8→v9 amplificata è quasi nera. Il backing isolato mostra texture verticale/ripetuta non presente nel mare originale. Probe: `(2380,570)` e `(2350,500)` sono mare finale (`land-out=0`) ma dentro `diagnostic-removal=255`; `(2500,650)` è fuori removal e resta più naturale.
- Interpretazione agente: il problema non sembra introdotto dalla micro-fork inner-sea né risolvibile aggiungendo rumore globale. Il compositore sostituisce con backing sintetico anche mare dipinto che era valido e resta valido dopo il reframe. Possibile direzione tecnica da testare offline: preservare il mare originale nei pixel “stable-sea” (sorgente mare + target mare + distanza sufficiente da coste vecchie/nuove), ricostruendo solo le zone davvero invalidate.
- T2 non è ancora iniziato. Prima conviene decidere se aprire un micro-fix PLAN-135/PLAN-139 sul backing oppure accettare il backing attuale e procedere solo con i reef.


### 2026-11-28 — Backing mare: micro-test v11 non integrato

Su scelta Director («Testa fix backing») sono state generate solo candidate offline, niente pack/runtime/maschere:

- `recomposed-candidate-v11-stablesea` sha `9e8cc0aa19aa267aa9de1e69001847a1da5d4746bab6073e505e75f2c37d237b` — stable-sea preservation implementata, ma copre solo `3.04%` della removal: effetto quasi nullo. Conferma che stable-sea da sola non risolve perché la removal è entro 102px dalla vecchia costa mobile.
- `recomposed-candidate-v11-largepatch` sha `88d71ead2267978e7430db9f7cac2dd88e94974ebdb6fbe5d81a83b656ab2f00` — patch 256/spacing192/donorMargin50; cambia molto ma produce graffi/foam-like texture in open sea. Non raccomandata così com'è.
- `recomposed-candidate-v11-offsetdetail` sha `94ba12e283dca7149785afaa039afe935333884dfb6b310bd847db92f3456fc6` — usa i donatori traslati già calcolati dal compositore invece di sovrascriverli con random patch; est crop molto più pulita.
- `recomposed-candidate-v11-offsetmid` sha `81a0f24a3c53c70403f29e386ff456f1e1940ea98763977af95926967fcb784a` — estende lo stesso principio anche alla banda media; est crop vicina al mare originale come assenza di noise, ma rischia di essere troppo piatta.

Board witness già mostrate inline:

- varianti `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/board-backing-variants-2x2.png` sha `06f1b4a11eff8dffac87c369ce632b99bb1594e236ab83ae1213c7415805f26a`;
- decisione offsetmid `.mw/specs/mappa2-apron/open-sea-reefs/east-open-water-review/board-offsetmid-decision-2x2.png` sha `52a370b0f09b72a76edee7fd8d0ded32cbc1dac8a1515e252677149307b2a5aa`.

Modifica script: `scripts/plan135/build-mappa2-pieces-candidate.py` ora ha parametri `--detail-mode patch|offset`, `--patch-size`, `--patch-spacing`, `--stable-sea-source-margin`, `--stable-sea-target-margin`. `py_compile` PASS. Le candidate sono offline e non integrate.

Resume point: chiedere al Director se nel mare est preferisce **A v9 noise/cloudy**, **B offsetdetail intermedia**, **C offsetmid pulita/più piatta**, oppure una futura variante blend. Non iniziare T2 reef finché non decide il backing. Non verificato: full-map offsetmid, canali ovest/sud, runtime, HUD, viewport multiple.


### 2026-11-28 — Ruling backing mare

Director ha scelto **A v9 baseline** per il backing mare dopo il confronto v11: preferisce la texture attuale nonostante il noise verticale/cloudy; offsetdetail/offsetmid restano varianti respinte/non scelte per ora. Resume: T2 reef può partire in thread nuovo usando v9 come base, senza ulteriore backing fix salvo nuovo ruling.


### 2026-11-28 — T2 build tecnica PASS; T3 composite offline pronto per gate Director

- Script T2 `scripts/plan135/build-open-sea-reef-layer.py` (`py_compile` PASS). Output `.mw/specs/mappa2-apron/open-sea-reefs/layer-open-sea-reefs.png` sha `471634e2e70e225655a49defce4f036d6f9bd99044c677bc2f8995f5d73c34e5`; manifest `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-build-manifest.json` sha `2623ad61d139a65516cfaa1404391cce5c2f928060db810d56c56a53eca6db97`.
- Determinismo T2 PASS: stesso sha layer su rebuild consecutivi. Validazione: 3 frammenti approved, 1 solo latentCandidate, `solidLandOverlapPixels=0`, `anyLandOverlapPixels=0`, tutti entro clearance+18.
- Iterazioni interne non presentate come finali: prima build con bordi rettangolari causata da conversione colore float/uint8; corretta in `nonwater_mask`. Poi largest-component per donor singoli e attenuazione foam cyan.
- Script T3 `scripts/plan135/composite-open-sea-reefs.py` (`py_compile` PASS). Candidate offline `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/candidate.png` sha `b87d87f3028a53cefe03dfcd654c84f637535fbd9262273574b4e1ef1499ae73`; determinismo composite PASS.
- Diff meccanico PASS: `outsideLayerAlphaChangedPixels=0`; changedPixels 25686; bbox `[519,448,2453,980]`; maxChannelDiff 142. Report `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/composite-diff-report.json` sha `c53e4d76c6c532f18c15bad040414f7be16b80133b520fc1fdc473c85a6bb809`.
- Witness già letti inline: full board `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/board-open-sea-reefs-full-2x2.png` sha `39c1992fb06f708c2a19477bc4d2163b8bd08423d9bd0bfeea6867c6905c2a7e`; detail board `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v1/board-open-sea-reefs-detail-3x3.png` sha `c91163f3b7dc9ab75716a0f9e627ec2f602f365d37553c89ca8a00a315f7190a`.
- T2 è tecnicamente completato. T3 resta in attesa del gate visivo Director: approvare, ridurre salienza/conteggio oppure bocciare il metodo deterministico. Non iniziare T4/maschere prima del ruling.


### 2026-11-28 — Baseline ownership bug: v9 non è più candidate valida senza ruling

Il Director ha individuato che l'isola vegetata ovest/sud-ovest era rimasta agganciata alle terre esterne invece di viaggiare col continente. Root cause documentata in `.mw/bugs/20261128-island-ownership/`: l'ownership derivata solo dall'overlap geometrico coi poligoni fixed classificava `left` i componenti 18/19/21/24. Fix offline in `scripts/plan135/build-mappa2-pieces-candidate.py`: `--continent-centroids` come override semantico esplicito; validator aggiornato per riprodurlo.

Nuova candidate offline `.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix/candidate.png` sha `245c125b62519180237978d47e782edbf5411155c73296c81f0537e287a74b6a`; validazione offline PASS (`errors=[]`, determinismo incluso). Diff v9→v10 confinato a bbox `(265,573,787,967)`. Witness inline: `.mw/bugs/20261128-island-ownership/board-island-ownership-v10-2x2.png` e `.mw/bugs/20261128-island-ownership/board-islandfix-full-2x2.png`.

Conseguenza PLAN-139: il composite T3 su v9 è storicamente valido come pilota deterministico, ma **non deve essere approvato come produzione** finché il Director non sceglie la baseline corretta. Se v10 è approvata, serve ribasare il composite reef su v10 e rivedere almeno `osr-west-south-islet`: il diagnostic `.mw/bugs/20261128-island-ownership/board-v10-current-reef-west-south-2x2.png` mostra che il placement corrente diventa molto più vicino/affollato rispetto all'isola corretta. Non iniziare T4.


### 2026-11-28 — Nuovo artefatto baseline: cima innevata trasparente

Il Director ha osservato che la punta della montagna innevata più alta sembra trasparente. Confermato: non è introdotto da v10 (`diff v9→v10` nel crop montagne = 0), ma è un difetto preesistente v9/reframe. Evidenze in `.mw/bugs/20261128-island-ownership/board-snowpeak-transparency-2x2.png` e `.work/snowpeak-note.json`: alpha del layer continente sulla cima target molto basso (10–57/255), `land_out=0`; la `land_mask` canonica non copre la calotta alta (raw land 0 / sea 255 attorno a source y45–80), il sanitizer locale può rimuovere roccia/neve bluastra come sea-like, e `edgeTaper` attenua anche l'halo vicino al bordo superiore. Fix non iniziato per budget critico. Resume: correggere composer-local senza toccare maschere canoniche: separare opacità terra solida da taper halo e inferire/proteggere snow-cap ownership nel nord; poi rebuild v10/v11 e board 2x2.


### 2026-11-28 — v10 islandfix+snowcap e reef v2 ribasati

Director ha ordinato di procedere con baseline corretta e fix cime. `build-mappa2-pieces-candidate.py` ora: (1) inferisce composer-local la calotta innevata nord mancante dalla land mask (`northSnowcapInferredPixels=8705`) e (2) ripristina opacità piena della terra solida dopo l'edge taper dell'halo. Candidate baseline offline `.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix-snowcap/candidate.png` sha `8998284ba9803aa8d9c6d296070f1866eb3d48d02940f1056b7f0772311cfbde`; validate PASS + determinismo PASS. Witness `.mw/bugs/20261128-island-ownership/board-snowcap-fix-2x2.png`.

PLAN-139 ribasato su v10snow. Il vecchio centro `osr-west-south-islet` causava 522 px di overlap halo/foam con la terra corretta; placement spostato da `(660,929)` a `(640,990)` e catalogo aggiornato sha `81d0819f7fc758b28cab52f6bc5ca4d198dd6cf72fb70335bfe4b9c28b9ce24f`. Nuovo layer reef sha `b280c543a714f47b629d03748bbbb47f5587fc76c628264e33eb6ff72f6d737a`; validazione PASS zero overlap solid/any land; determinismo PASS. Composite v2 `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v2-v10snow/candidate.png` sha `12b825e423610d77acfe8194c96bbedfa3107621878777f14eb5dc45b7e149ca`; diff fuori alpha layer 0; deterministico PASS. Witness inline full/detail in `open-sea-reefs-v2-v10snow/`.

Mare lasciato libero dall'isola corretta: non sono stati visti artefatti ulteriori oltre la texture backing v9 già accettata; nessuna correzione extra applicata. Resta solo gate visivo Director su reef v2/baseline v10snow. Nessun runtime/pack/maschera canonica toccato.

### 2026-11-28 — Posizione manuale isola NW ribakata; reef v3 su v12manual

Il Director ha usato l'island-move tool e ha scelto cutout `(450,259)`, quindi translation manuale `dx=-148, dy=259` per il componente NW `(bbox sorgente 682,14,216x170, centroide 793.73,102.38)`. `build-mappa2-pieces-candidate.py` ora supporta `--manual-piece-centroid`/`--manual-piece-translate`: il componente diventa layer `manual-island`, entra nella removal mask come terra mobile e non segue il transform continentale. Validator aggiornato per layer/manifest manuali.

Baseline offline `.mw/specs/mappa2-apron/recomposed-candidate-v12-manual-island/candidate.png` sha `ca6371f632205105dd0652e4482b877ae982e29cfd1eab852a0d14c5bb99e6e9`; validate PASS, layer-stack maxAbs `1.5294`, determinismo PASS (`15` output stabili). Diff v12→v10 confinato a bbox `(461,0,987,521)`. Nessun overlap solido (`strong=0`) tra manual-island e continente/corner; overlap halo leggero col continente atteso vicino alla costa.

Reef ribasati su v12manual: layer `.mw/specs/mappa2-apron/open-sea-reefs/v12manual-input/layer-open-sea-reefs.png` sha `400bbe6cc1db2e1b7433d48feb98eb7bc917c791f71b5ff65099ec1d25b3b117`, rebuild deterministico PASS; validazione PASS (`solidLandOverlapPixels=0`, `anyLandOverlapPixels=0`, 3 approved/1 latent). Composite `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v3-v12manual/candidate.png` sha `f08aae2d2704225bcab9194137a6af7b1ce137751fe15d05f0c03084724790fe`, rebuild deterministico PASS; diff fuori alpha layer `0`. Witness inline full/detail in `open-sea-reefs-v3-v12manual/`.

Nota gate: `osr-west-north-reef` ora è molto più vicino all'isola spostata. Non c'è overlap solido, ma ci sono ~`1860px` di overlap effetto/halo a alpha bassa (`>0.05`) e visualmente forma quasi una catena verticale isola→reef. Poiché il tool usato dal Director non mostrava i reef, questa relazione va riesaminata prima di approvare T3: tenere così, spostare il reef, o ridurne/eliminarne la presenza.

### 2026-11-28 — T3 gate Director chiuso su v12manual

Director ha scelto l'opzione **1 — tenere così** dopo il witness v3. Ruling operativo registrato: la relazione isola manuale NW → `osr-west-north-reef` resta invariata; nessuno spostamento/riduzione/rimozione del reef. La scelta chiude il gate visivo T3 sulla composite `.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v3-v12manual/candidate.png` sha `f08aae2d2704225bcab9194137a6af7b1ce137751fe15d05f0c03084724790fe`. Prossimo task sbloccato: T4 mask deltas offline/audit consumatori, senza modificare maschere canoniche.


### 2026-11-28 — T4 mask proposals offline completate

Script deterministico `scripts/plan135/build-open-sea-mask-proposals.py` (`py_compile` PASS). Output in `.mw/specs/mappa2-apron/open-sea-reefs/masks-proposed/`, coordinate finali v12manual; nessuna maschera canonica/pack/runtime modificata.

Output/hash:

- `land_mask.webp` sha `3114f9425f2bf5cd…`
- `sea_mask.webp` sha `dd179f25727b6908…`
- `shallow_mask.webp` sha `6f73bb3824e19d57…`
- `foam_mask.webp` sha `7be85cc0ffd42d33…`
- `coast_distance.webp` sha `19a51e3598b0b63f…`
- `sea_zones.webp` sha `40241233878f209d…`
- `surf_zones.interim-copy.webp` sha `4bf8db947b483696…` — copia non promuovibile, solo per audit/packing
- report completo `mask-proposals-report.json`; board witness inline `board-mask-proposals-3x4.png`

Policy D6 applicata: tutti e tre i frammenti approved sono `solidObstacle` perché hanno nuclei solidi emersi di 830–2073 px a alpha >0.35; nessuno è una foam speck puramente visuale. Questo non è ancora activation gameplay/POI: T5/T6 devono preservare/refinare `maskPolicy`.

Validazione tecnica PASS e rebuild deterministico PASS (`changed=[]` su doppia ricostruzione):

- land/sea complementari: holes `0`, overlap `0`, over `0`;
- reef solid cores `4579/4579` on land, `0` on sea;
- `sea_zones` packed round-trip PASS: R copia esatta sea alpha; G copia canonical `surf_zones` solo interim perché i territori biome/internal-water trasformati non sono decidibili in T4.

Diff contro base v12 senza reef:

- land/sea: `4579px`, bbox `(550,473,2423,1018)`;
- shallow: `110489px`, bbox `(455,434,2480,1117)`;
- foam: `13262px`, bbox `(530,453,2443,1038)`;
- coastDistance: `111099px`, bbox `(455,434,2480,1117)`.

Audit consumatori registrato nel report. Coperto deterministicamente: sea field/sea marks (sea_mask/sea_zones R), coast-distance R/G per foam shader, shallow. Non coperto/non producibile onestamente dai soli footprint: `land_distance` per whitewater sulle rock faces, `foam_clean`/`foam_strokes` art-dependent, effetti notte che dipendono da foam_clean. `surf_zones` resta interim perché esclusioni/territori trasformati PLAN-135 richiedono pipeline finale.

Witness visivo letto inline: nuclei land puliti, shallow cyan coerente ma ampio perché distance-based, foam ring atteso attorno ai tre frammenti. Non verificato in runtime: shader foam, sea marks, seabed, night effects, HUD/viewport. Prossimo task sbloccato: T5 contratto dati futuro senza YAGNI.

### 2026-11-28 — T5 contratto dati chiuso: catalogo v2 + manifest v2 + schema test

- **Catalogo `open-sea-reefs-placement/v2`** (`.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json`, sha `621ff66f528141dfdad2424913a0c93972d4c96a5361775748753f63975c1dba`): `kind`→`class`, vocabolario chiuso dichiarato (`status`, `class`, `maskPolicy`), `maskPolicy: "review"` rimosso — i 3 approved portano `solidObstacle` dal report T4; entries approved arricchite con `production` {`sourcePlacementId`, `footprint` misurato T4 (solidPixels/threshold/bbox/centroid), `hashes` reefLayer+composite}; rejected senza dati di produzione. Fix provenance: `osr-west-south-islet` riportato nel generatore al centro ribasato `(640,990)` (il JSON v1 era stato corretto a mano, il generator era rimasto a `660,929`). Blocco `consumption`: niente chiavi POI/runtime/UI, nessuna attivazione, uso gameplay = piano separato.
- **Manifest `open-sea-reefs-build/v2`** (`v12manual-input/open-sea-reefs-build-manifest.json`): `placementId`→`sourcePlacementId`, `kind`→`class`; `EXPECTED['catalog']` aggiornato nel builder. Rigenerato deterministico — layer PNG sha invariato `400bbe6cc1db…`.
- **Script aggiornati**: `build-open-sea-placement-catalog.py` (enrichment da `masks-proposed/mask-proposals-report.json`), `build-open-sea-reef-layer.py`, `build-open-sea-mask-proposals.py` (report/CSV con i nuovi nomi — webp byte-identici a rebuild), `composite-open-sea-reefs.py` (accetta `sourcePlacementId` con fallback `placementId` per il manifest v1 storico).
- **Schema test red-first**: `scripts/plan135/validate-open-sea-placement-schema.py` (exit 0/2) + `tests/unit/plan135/openSeaPlacementSchema.test.ts` — 7/7 PASS: catalogo+manifest reali accettati; mutazioni respinte (fuori canvas, class/maskPolicy sconosciute, footprint vuota, 2° latentCandidate oltre cap, chiavi POI). Coverage exceptions `EXC-20261128-open-sea-placement-schema-{validator,test}`.
- **`open-sea-landmarks.json` NON creato**: nessun consumatore runtime/PLAN-101 lo richiede ancora (YAGNI esplicito del task).
- Verifiche: validator exit 0 su catalogo+manifest; vitest plan135 11/11; `py_compile` sui 4 script; `build:check` PASS; `closure:lint` rosso per debiti baseline preesistenti (i 4 script plan135 editati erano già flaggati; i 2 file nuovi sono coperti da exception). Non verificato: runtime, pack canonici, T6 rotte.
- Prossimo task sbloccato: **T6 rotte/clearance validation** (`validate-open-sea-obstacles.py`, mappa clearance, corridoi pre-registrati per PLAN-101).

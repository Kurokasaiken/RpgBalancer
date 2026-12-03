---
title: "PLAN-144: Climate — stagioni vere e meteo regionale nella miniatura cielo dell'HUD"
status: baptized
created: 2026-12-03
relates: R-419 (desiderata v40 FROZEN); PLAN-137 (sky wheel miniature); PLAN-098 (regional weather anchors, reference); PLAN-047 (visual fork gate)
debate: .mw/runs/20261203-v40-sky-seasons-weather (mind-weaver) — CONVERGED 5/5 ACCEPT (grok concesso dopo cross-examination), artifact-r004 sha256 e219cf5e…
---

# PLAN-144 — Climate: stagioni + meteo regionale nella miniatura del cielo

> **BATTEZZATO** dal Director 2026-12-03 (ruling «battezzo»). Prodotto da dibattito multi-AI web
> (chatgpt, claude, gemini, grok, deepseek) su desiderata v40 FROZEN, 6 round,
> 4 revisioni di artifact. Ogni OBJECT del dibattito è risolto nel corpo del piano.

## 0. Origine e vincoli del Director

Desiderata **v40 FROZEN** (`.mw/desiderata.md`), verbatim:

- *«dovremmo fare diversi cicli […] Freddo, pioggia, neve, autunno, estate, ecc»* — il cielo
  dietro il quadrante sole/luna cicla tra varianti stagionali e meteo.
- *«se almeno in un punto piove, o nevica, ecc allora lo mostriamo»* — meteo regionale vero;
  la miniatura mostra un evento se almeno una regione ne ha uno attivo.
- *«Se un giorno dura 1 min, un anno è 6 ore»* — anno = 360 giorni di gioco.
- *«possiamo fare sia stagioni che eventi atmosferici veri»* — NON varietà decorativa casuale.

Vincoli REQ: `v40-seasons-true` (transizioni graduali blendate), `v40-weather-regional`,
`v40-hud-any-region` (overlay sopra la base stagionale), `v40-config-first`, `v40-fork-first`.

## 1. Architettura (convergente, 5/5 modelli)

**Principio centrale**: il clima è una funzione pura di `(fractionalDay, worldSeed, config)`.
Nessuna estensione di store, nessuna persistenza meteo in v1. Offline catch-up O(1) per regione;
witness headless riproducibili forzando il giorno.

`fractionalDay = currentDay + continuousDayFraction(isDayPhase, cycleProgress, …)` — la
conversione esiste già in `timeOfDay.continuousDayFraction`. **worldSeed**: costante di config
in v1 (un solo mondo, un solo save; seed per-save = lane futura via PersistenceService).

### Moduli (nuovi, FUORI dal frozen clockKit)

```
src/game/world/climate/
  calendar.ts           — fractionalDay, dayOfYear = mod(fd + epochOffsetDays, 360), day 0 = primavera
  seasonBlend.ts        — seasonWeightsAt(dayOfYear) → weights[4]
  regionClimate.ts      — temperatureAt(region, dayOfYear) coseno annuale
  weatherSchedule.ts    — regionWeatherAt(region, fd, seed, cfg) → { type|null, intensity }
  hudSkyState.ts        — selectHudSkyState(snapshot) → { weights, overlay|null, veilTint, count }
  useClimateSnapshot.ts — selector memoized su useMinimalGameplay
```

Override dev `?climate=day:200,force:rain@northernPeaks` (config-gated) per witness deterministici.

### 1.2 Season blend — matematica esatta

`circDiff(d,b)` = distanza circolare con segno in [-180,180). Stagioni: primavera [0,90),
estate [90,180), autunno [180,270), inverno [270,360). Blend half-width W (default 7, ceiling 12,
config; 2W < 90). Nella finestra x ∈ [-W,W]: `β = smoothstep((x+W)/2W)`, weight(from)=1-β,
weight(to)=β. Fuori: stagione pura. **By design β = 0.5 esatto al boundary** (punto mediano del
blend); plateau a peso 1 a metà stagione. Test: somma=1 esatta, continuità, β=0.5 a ogni boundary
incluso d=0 (wrap).

### 1.3 Regioni

> **Emendamento Director 2026-12-03**: la divisione in regioni seguirà **la mappa** (secondariamente,
> quando la geografia della mappa lo detterà). Per la v1 va bene **un numero di regioni di test** —
> ma tutto resta **config-first come il resto**: numero, identità, climi e parametri delle regioni
> vivono interamente in config. Nessun numero né nome di regione è hardcoded nel dominio.

5 macroregioni logiche config-authored **di test** (v1), no poligoni/GIS: `northernPeaks` (freddo,
neve precoce), `volcano` (caldo, secco), `coastSea` (umido, tempeste), `riverlands` (nebbia),
`heartland` (temperato). Per regione: `{ id, labelKey, climate:{ baseTemp, amplitude, wetness[4],
eventRate, typeWeights per stagione, allowsStorm }, anchor? }` — anchor opzionale, reference-only
PLAN-098. **Invarianti del contratto**: il dominio itera `regionsConfig` (N arbitrario, N≥1);
il tiebreak di priorità HUD usa l'ordine dichiarato in config; seed/offset derivano dall'id
stringa, non dalla posizione. **Lane futura**: ri-derivazione della divisione dalla mappa reale —
cambio di solo config (nuovo set regioni + mapping geografico), nessuna modifica al dominio;
eventuale visualizzazione mappa del meteo resta fuori scope iter-1 (P5).

### 1.4 Event reconstruction contract (il cuore tecnico — battagliato 3 round)

- **Clock locale**: `τ = fd + off_r`, `off_r = hash(seed, region) · E` applicato UNA volta al
  clock (mai riaggiunto agli start). Epoch `k = floor(τ/E)`, E = 8 giorni di gioco (config).
- Per `(region, k)`: stream `mulberry32(hash(seed, region, k))` → happens(u1), type(u2),
  duration(u3, maxDays 6, invariante schema **maxDays < E**), startOffset(u4,
  start = kE + u4·E ∈ [kE,(k+1)E)), peak intensity(u5), envelope smoothstep rampDays 0.5,
  zero ai due estremi.
- **Prova di boundary**: start ∈ epoca k; end < (k+1)E + maxDays < (k+2)E → un evento attraversa
  AL PIÙ un boundary. Valutazione a τ in epoca m: raw(m), raw(m−1), raw(m−2) — **3 valutazioni
  RNG per regione, costo costante** (m−2 serve solo per valid(m−1); eventi da epoche ≤ m−3 non
  possono raggiungere m).
- **Dropout su raw candidates** (fix claude R4): il candidato di k è DROPPATO se il raw
  candidato di k−1 (valido o no) è ancora attivo al suo start. Deterministico, order-independent,
  nessuna ricorsione. Mai due eventi sovrapposti in una regione → intensità regionale
  CONTINUA OVUNQUE per costruzione.
- **Conversione giorni**: bias stagionali e temperatura usano giorni GLOBALI:
  `startGlobalDay = startLocal − off_r` (mod 360 che gestisce negativi — nota implementer claude).

### 1.4b Bias stagionale — un solo vettore

`w = seasonWeightsAt(startDay)` (4-vettore esatto, mai argmax, mai epoch-start):
type pick = `Σ_s w[s] · typeWeights[region][s][type]` (mix continuo, niente snap);
wetness = `Σ_s w[s] · wetness[region][s]`; risoluzione precipitazione per temperatura ALLO
START dell'evento (`temp < freezeC → neve`). **Contratto dichiarato**: il tipo è fisso per tutta
la vita dell'evento — neve che persiste qualche giorno in un disgelo si legge come coda di freddo.
Il test statistico verifica freezeC **solo allo start**.

### 1.5 Priorità HUD + disciplina view

`score = severity[type] · intensity` (config: storm 1.0, snow 0.8, rain 0.6, fog 0.3); max vince;
parità → ordine regioni config. View layer (non dominio): crossfade CSS ~1.5s + `minHoldMs`
(config, default 3000ms). Limitazione onesta documentata: a 4x churn possibile, tunabile.

### 1.6 Frozen-kit boundary (verifica orchestrator in sessione)

clockKit/HudRealTime NON modificati. Verificato: `HudRealTimeConnected` accetta già override
completo della prop `skyWheel` — lo swap stagionale base/stars non richiede alcuna modifica al kit.
Overlay meteo = sibling esterno clippato al disco (geometria tutta in `gameFrameConfig.timeOfDay.dial`;
meteo DAVANTI al sole è fisicamente corretto). **P0 audit** conferma clip/z-order sulla pagina reale;
l'unico cambio kit permesso (slot `overlayLayers` opzionale, governato: contratto + test permanente)
è il fallback SE l'audit fallisce — budget dichiarato.

### 1.7 Config

Zod: `world/calendarConfig.ts`, `world/regionsConfig.ts`, `world/weatherTypesConfig.ts` (min/maxDays,
severity, veilTint, occludesStars), `ui/hudSkyConfig.ts` (asset keys, crossfadeMs, minHoldMs,
hudActiveBand [0.35,0.5] tuning target). Refinement: `maxDays < epochDays`, `2·rampDays ≤ minDays`.
i18n `climate.*`.

## 2. Fasi

- **P0 — Visual fork gate (PLAN-047) + kit audit.** Veramente primo per tutto ciò che è visivo:
  batch meteo, approccio artistico, leggibilità a 35px (4 stagioni × {clear,rain,snow,storm,fog}
  × {day,dusk,night}, crop reale ~200×35px, 1× DPR). Output: ruling Director.
- **P1 — Climate core** (parallelo ammesso, ma niente contratti/visuale congelati prima del fork):
  moduli puri, config Zod, test ricostruzione/continuità/statistica. Verifica semantica
  fractionalDay dello store.
- **P2 — HUD wiring con arte placeholder**: adapter, crossfade stagionale, mount overlay, witness
  matrix end-to-end.
- **P3 — Produzione arte** secondo il fork; re-run witness.
- **P4 — differito opzionale**: `/climate-lab` tuning page. **P5 — fuori scope**: overlay mappa
  (PLAN-098), north sky wheel.

Iterazione 1 = P0–P3.

## 3. Posizioni fissate dal dibattito

Batch: rain, snow, storm, fog (+clear); freddo = grade invernale + soglia neve; deep_cold tagliato
(indistinguibile a 35px); fog degrada a veilTint o tagliata se illeggibile al fork. Scope iter-1:
core regionale + HUD (3-1 contro seasons-only-first: richiederebbe meteo globale finto,
contraddicendo REQ:v40-weather-regional). Kill list: autumn/summer come meteo (errore di
categoria), rotazione giornaliera, cooldownUnits (richiede storia), frost vignette sul frame,
render-texture precomposita, coupling mappa in iter-1, modifiche kit prima dell'audit.

## 4. Art pipeline

4 tile stagionali structure-locked (1024px seamless webp) dal master `sky-wheel-base.webp`:
geometria nuvole identica (crossfade senza ghosting) + grade per stagione + accento dipinto.
Approccio A default; B (dipinte per stagione) fallback del fork se A risulta piatta — qualità
visiva primaria. 4 overlay meteo trasparenti tileable, pochi elementi grandi: rain streaks
diagonali, snow 8-12 fiocchi grandi, storm massa scura + flash opzionale, fog banda lattiginosa.
Overcast = veilTint. Stelle: layer esistente modulato (`occludesStars`). Stesso scroll offset
per le tile in crossfade. Pipeline: estendere `scripts/plan135/build-sky-strip-*`. Matrice 4+M.

## 5. Verifica

- **Test di continuità** (garanzia centrale): campionamento denso (0.01 giorni) su 3 anni × seed:
  intensità regionale continua ovunque + property test brute-force estremi (u4, off_r, duration)
  ai boundary.
- Ricostruzione: esattamente 3 epoche valutate — test strumentato conta le valutazioni RNG.
- Statistica: neve solo se temp < freezeC allo start; frazione HUD-attiva nella banda tuning;
  mai overlap in regione.
- Zod rejection incluso maxDays ≥ E; i18n coverage.
- Witness headless: matrice 4 stagioni × 5 stati × 3 momenti + frame blend t=0/.5/1 + casi dropout,
  contact sheet committato.
- Governance: test clockKit-files-unchanged.

## 6. Non-goals

No simulazione atmosferica fisica; no effetti gameplay; no rendering meteo sulla mappa in iter-1;
no poligoni/GIS; no persistenza per-evento; no north sky wheel; no popup/modali; hook gameplay
solo come lane future nominate.

## 7. Documentation Impact: REQUIRED

- contratto nuovo per i moduli climate + hudSkyState; aggiornamento `day_night_time_engine_strip`
  trusted se l'adapter lo tocca; test permanenti per ogni comportamento; witness in test-results/;
  DECISION_LOG per le scelte battesimate.

## Appendice — note implementer dal dibattito (non bloccanti)

- `mod(·, 360)` deve gestire negativi nelle prime epoche (startLocal − off_r < 0).
- Armonizzare la prosa 2-vs-3 epoche nel codice: 3 valutazioni, 2 delle quali possono essere attive.
- Dibattito completo, critiche e disposizioni: `.mw/runs/20261203-v40-sky-seasons-weather/`
  (mind-weaver) — report.md sezioni Converge/Diverge/Only-one.

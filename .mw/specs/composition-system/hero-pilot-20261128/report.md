# Hero pilot 2026-11-28 — run report

Primo giro pilota della pipeline `.mw/specs/composition-system/hero-pipeline-draft.md`
(R-393 addenda 2026-11-28). Due barre: Villaggio (quieta) + Assedio (pericolo).

## Chat / raws

| barra | chat | raws | note |
|---|---|---|---|
| villaggio | `63c9f675e7181da4` (scartata) | `villaggio-bar-0`, `-v2`, `-v3` | prima bozza prompt: soggetto troppo alto (+64 css top) — 2 edit ancorati non hanno compresso |
| villaggio | `e4dfd794d9105ed3` (attiva) | `villaggio-bar-f-0` (frieze ok), `villaggio-bar-f2-0` (magenta ~puro) | prompt v2 «letterbox»: fregio basso ottenuto; resta da verificare fit (cime ~+24-27 css, fiume ~+26, tratti ~+60) |
| assedio scena | `c3ad20d83283a49b` | `assedio-scene-0` (1600×656) | fortezza in fiamme al tramonto, betulle verdi a sx, scudo rotto+papaveri in fg |
| assedio barra | `3d5e5d2902541ab2` | `assedio-bar-0` + `assedio-bar-black-0` | magenta puro; anatomia completa in una sola iterazione |

## Iterazione d1 — dissolve frame (2026-11-28 ~15:20)

Critica Director: «un frame dentro un frame» — le barre v1 avevano il guscio
completo (binari + punta a freccia) col dipinto dentro = difetto r020.
Edit ancorati (stessa chat) hanno funzionato a colpo singolo:

- assedio `3d5e5d2902541ab2` → `assedio-bar-d1-0` + `…-d1-black-0`:
  rail sup. si dissolve nel fumo a ~2/3, rail inf. affonda sotto macerie,
  punta rimossa, scudo davanti come nella golden.
- villaggio `e4dfd794d9105ed3` → `villaggio-bar-d1-0` + `…-d1-black-0`:
  rail inf. sprofonda in erba/fiume, punta rimossa, pennellate chiudono.

Regole pratiche: la dissolvenza va chiesta come edit ESPLICITO sul piatto
(o nel prompt iniziale) — il template allegato anzora Gemini a disegnare il
guscio intero; gli edit ancorati funzionano per «vernice» (ridipingere una
parte) ma NON per geometria (comprimere l'ingombro, v. chat scartata).

## Risultati stadio 3 (d1)

| barra | overhang (css, budget 16/15/34) | piatti IoU/shift | mismatch | lockedFrameDiff |
|---|---|---|---|---|
| villaggio d1 | 16.1 / 14.7 / 33.8 | 0.839 / (0,1) | 0.60% | 0 |
| assedio d1 | 16.1 / 14.7 / 33.8 | 0.873 / (0,0) | 0.19% | 0 |

(v1: villaggio IoU 0.815, assedio 0.890 — sha in `hero-*.report.json`)

(Overhang = misura dopo crop a budget; gli alpha raggiungono i bordi → crop attivo.)

## Gate metrico scena (check-scene-art, assedio-scene-0)

murk 4.8, brown 11.4, vibr 13.9, val 0.37. Flag: GREEN-SPLIT luminous 4% LOW,
MONO-FIELD rosso 72-87% su mid/low/fg, WARM-CARPET 93%. **Lettura**: scena di
fuoco al tramonto — il dominio rosso è semantico (la golden stessa: murk 66.9,
rosso 100% cielo); l'ancora verde è nella betulla a sinistra. Deviazione
giustificata, giudizio al Director.

## Fix stadio 3 emersi nel pilota

- `_align_black`: registrazione piatti per IoU di maschere binarie (±16 px) —
  il piatto nero Gemini NON è pixel-exact (shift −1px su assedio).
- Despill banda AA del template: i pixel di bordo cornice sono cotti con
  magenta; unmix `a = max(1−r/255, 1−b/255, g/255)` contro M=(255,0,255)
  elimina la riga rosa sulla silhouette esterna (prima visibile ~1px).
- Doppio batch concorrente (mio errore): due `hero-pilot-batch.sh` sullo
  stesso CDP → entrambi i try-1 falliti, editor sporco. Regola: un solo
  driver Gemini alla volta, sempre.

## Stato finale

- `hero-villaggio.png` / `hero-assedio.png` (1424×260 RGBA) — candidati.
- `gate-hero.png` — board 2×2 (barre × viewport 1440/2000) reale+zoom×2.
- Scena assedio `assedio-scene-0.png` — candidata art autonoma.
- Nota onesta: cime Villaggio tosate dal crop (eccedevano ~10 css); si
  dissolvono nel feather tranne un pino a destra con taglio più netto.
  Villaggio legge tenue a misura reale (toni chiari su mappa azzurra);
  Assedio legge forte.

## Lezioni di pipeline (da riportare nella bozza)

- Il prompt stadio-2 va vincolato in altezza: «LOW WIDE frieze … intera regione
  dipinta max ~50 px sopra il binario» — senza, Gemini riempie la tela.
- Gli edit ancorati non comprimono la geometria: se la composizione è sbagliata
  serve chat nuova con prompt corretto (T-32).
- Il magenta non è sempre #FF00FF: key adattivo su dominanza di fondo
  (`alpha_from_magenta_adaptive`, anchor = P90 dei corner).
- Fallback colori: unmix dal piatto magenta + despill (fringe viola) — il piatto
  nero resta la via qualità (quando la quota lo permette).
- Crop deterministico a budget: le eccedenze sottili (cime, code di pennellata)
  si dissolvono nel feather; elementi pieni (fiume) rischiano il taglio netto.

## Blocco quota

2026-11-28 ~12:45 — quota immagini Gemini esaurita, reset 14:01 locale.
Coda residua: villaggio black → assedio scene → assedio recompose → assedio black.

## Stadio 3/4

- `scripts/plan138/build-hero-bar.py`: alpha da magenta (adattivo), colori da
  nero o unmix-magenta+despill, lockedFrame rimesso al pixel con fade destro 80px,
  crop [0, fy-49, 1424, fy+fh+46], feather bordi, report sha+overhang.
- `scripts/plan138/compose-hero-gate.py`: board 2×2 (barre × viewport),
  reale + zoom x2 al posto simmetrico (barra 419.5×54 a y19.3, margine dx 58).
- Catture: `capture-game-top.mjs --viewport 2000x1024` aggiunto (boot-wait già
  presente); `game-no-events-2000x1024.png` prodotto.

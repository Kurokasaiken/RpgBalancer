# Registered reference artifacts (rule 46-approved-references)

## HUD Night 11 (R-392, 2026-11-26)

- `ref-hud-night-11.png`: copia integrale dell'originale esterno `Mappa fantasy strategica di Night 11.png`, 1672×941, SHA-256 `27a4ec7b8e1ed7dcc679d2bb6e830fc0af9f13039624b4ebc3ba8a434ed3e271`. Director: «è il nuovo mockup d riferimento x la HUD». Ambito ed eccezioni in `plans/PLAN-137-hud-night-11.md`: nuovo riferimento per il socket, smalto navbar dal gioco, stash da deliberare pezzo per pezzo. Nessun precedente golden eliminato.

## Cassetto (PLAN-116, ruling R-323 2026-11-10)

- `approved-cassetto-rich.png` — mockup Gemini scelto dal Director per il cassetto
  (fonte: `dev-public/mockups/plan113-comp/kit/cassetto-rich-0.png`). Il componente
  risorse vive NELLA fascia superiore interna della cornice.
- `approved-cassetto-column-fork-1440.png` / `fork-1280.png` / `closeup-1440.png` —
  baseline del visual fork `visual-fork-cassetto-colonna.md`, ruling verbatim:
  **«1 · Dentro la cornice»** — colonna 420px @1440×900, 400px @1280×800, targhette
  risorse nella fascia testata pulita, CONFIRM a proporzioni native.
- `gen-cassetto-column-frame_v2.py` — generatore della cornice estesa (tecnica
  provata nel fork): stretch solo nei campi neutri, ornamenti/gemma/placca intatti.
  Copia da `.mw/runs/20261110-cassetto-explore/column/frame_v2.py`.

## Victory/Reward popup (PLAN-047 fork, ruling R-348 2026-11-16)

- `approved-victory-pergamena-frame.png` — frame pergamena vuoto rigenerato da
  Gemini web (1024×745, zero scritte dipinte, anello→mount medaglione battezzato).
  Baseline battezzata, ruling verbatim: **«approvato, battezza»** (famiglia scelta:
  «B pergamena»). Fork card: `.mw/runs/20261116-r348-victory-ruling/visual-fork-victory-reward.md`.
- `approved-victory-reward-v5-witness.png` — witness headless del mockup
  approvato (`public/mockups/victory-reward/v5.html`, 1440×900, carico 5 crew +
  6 reward + echoes, zero overflow).
- `gen-victory-frame-gemini.mjs` + `gen-victory-frame-prompt.txt` — generatore:
  Gemini web via CDP :9222, image-editing della B ChatGPT senza scritte +30% alto.
  Lezione: rigenerazione AI del frame > patching raster (iterazioni V4 bocciate).

## Victory/Reward report live (PLAN-125 7d, ruling 2026-11-22)

- `approved-victory-pergamena-live.png` — witness live headless su `/game`
  (run reale, outcome wipe) della pergamena battezzata DOPO il fix-pass
  R-357: drop-shadow rimosso, margine dipinto nero di `frame.webp`
  flood-cut ad alpha (silhouette strappata vera), titolo oro leggibile,
  CTA centrata, aria fra i blocchi centrali, ritratto anchor a disco
  nell'anello dipinto, niente rettangolo skin sullo scroller crew.
  Ruling verbatim: **«battezzo»** (2026-11-22). Sostituisce la baseline
  live; `approved-victory-pergamena-frame.png` resta il golden dell'art.

## Roster medaglioni + vite/foglie a S (reference recuperata, 2026-11-25)

- `ref-roster-vine-medallions-band-mockups.png` — mockup originale recuperato
  dalla history git (`a4cc3a023^:dev-public/mockups/band-mockups.png`) dopo la
  richiesta verbatim del Director: **«voblio il mockup originale, quello che m
  hai mostrato nn è quello d cui parlo, molto + vecchio»**. La tavola mostra tre
  varianti verticali etichettate nel viewer originale come **A — Spina C1**,
  **B — Vite oro**, **C — Vite verde**: cerchi/medaglioni concatenati e vite
  fogliata che scende con andamento a S. Sha256:
  `6b82e9001fb0d51b3d82dd598e60b658f4343dcf535787c012ada5c4d3283e81`.
- `ref-roster-vine-medallions-bands.html` — viewer/provenienza originale
  recuperato da `a4cc3a023^:dev-public/mockups/bands.html`; conserva le etichette
  delle tre varianti. Non è il generatore dell'immagine, solo il contesto di
  presentazione ritrovato.

## Round filter sockets — controllo default filtri/chiusura (R-391, 2026-11-26)

- `ref-round-filter-sockets-2026-11-26.png` — crop incollato dal Director dei 4 socket circolari del pannello Eventi, sha256 `f64631afc7cb928e79970544d78572b5420573ec607cadf03eddb92a7163970f` (372×96). Ruling verbatim: **«la seconda immagine (dal compoentne eventi) è la reference corretta x i filtri... E' anche lo stesso elemento x fare il pulsante x perchiudere (la x grande)»**. Significato: questo socket circolare diventa il controllo visuale default per filtri e chiusura su stash/magazzino, roster e tempo; va documentato come elemento standard e non re-interpretato con altri ring/pill.
- `stash-current-state-2026-11-26.png` — screenshot dello stash corrente incollato dal Director come punto di partenza («siamo arrivati qua»), sha256 `9723b328d74e211834ca0cf883da6f5db815dc1829217e7222fc20bdd8fa49ed`. Non è golden: è baseline di stato per il prima/dopo.

## PLAN-136 round/square socket candidates + stash/time derivatives (R-391, 2026-11-26)

- `public/assets/ui/hud-real/controls/round-socket-normal.webp` — socket rotondo canonico estratto deterministicamente da `events/panel-bodytop.webp` da `scripts/hud-real/build-round-socket-control.py`, sha256 `ee978b6b6e1583d9bcdf9944b43beac3666c96f69464b2c2f21fe77e5d7e0908` (116×116). Reference concettuale battezzata: `ref-round-filter-sockets-2026-11-26.png`. Pezzo `round-socket-events-v1` registrato **candidate** finché il Director non battezza il derivato montato.
- `public/assets/ui/hud-real/controls/events-filter-round.webp` — solo il filtro circolare Events, estratto deterministicamente da `events/panel-bodytop.webp` da `scripts/hud-real/build-events-filter-round.py`, sha256 `9fd5f0abf29b1a533a011df153b372a36a6417f35b8de20fe08746c327c37db6` (90×90). Esclude il bezel/ombra esterna del socket e i pixel scuri del pannello sul bordo: è il pezzo richiesto dal Director per i filtri stash, non un socket di stato.
- `.mw/specs/hud-eventi/refs/ref-eventi-filter-components-2026-11-27.jpg` — reference Director per la famiglia filtri Events con pill `All` e round emerald. La prima ricostruzione sintetica (`events-filter-pill-empty.webp`/`events-filter-pillround-empty.webp`) è stata **bocciata** dal Director («l’originale è molto + bello»). Versione corrente: componenti generati separatamente da Gemini e ricomposti — pallino vuoto `stash-filter-round-gemini.webp` (sha256 `be86d1747a3ce2126198542660abda0fdaa18b075e8b5424deb3da01baeb1ed8`), pillola vuota `stash-filter-pill-empty-gemini.webp` (sha256 `b7111441de2b7f3bf75182829abef4b8a62e49bfe7d870e8e6b29df9561a097e`), icone keyed `stash-filter-icon-all/equipment/consumable-gemini.webp`. Base metallica resa più golden su richiesta Director tramite postprocess HSV deterministico nel builder. Runtime mantiene il testo `All` live per i18n; `all-pill-reference-keyed.png` è solo reference visiva. Raw, prompt, chat e hash in `.mw/specs/hud-real/refs/plan137-stash-filter-gemini-20261127/provenance.json`; builder deterministico `scripts/hud-real/build-stash-filter-gemini-components.py`. Il close stash riusa `stash-filter-round-gemini.webp` a 30px come pilota dello standard prima del porting HUD/UI.
- `public/assets/ui/hud-real/controls/square-socket-normal.webp` — alcova quadrata nella stessa materia/cromia del socket rotondo, costruita deterministicamente da `scripts/hud-real/build-square-socket.py`, sha256 `6209cf8a243fa176515664946f29075972c04563e3bd2614e9a8bedbf2234b36` (128×128). Pezzo `square-socket-events-v1` **candidate**; hover/focus restano effetti DOM/CSS.
- `public/assets/ui/hud-real/stash-frame-no-grid.webp` — backing stash rigenerato da Gemini senza pozzetti né scrollbar nel gutter destro (R-395), sha256 `b76df44642912cb5149be2cbb043b0ee13710a96048e81e653c5f0f1fb36f253` (1146×831). Raw/prompt/chat in `.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/`; builder deterministico post-generazione `scripts/hud-real/clean-stash-backing.py` (flood-fill alpha cut, niente inpaint/patch).
- `public/assets/ui/hud-real/time/bar-controlless.webp` e `bar-slim-controlless.webp` — varianti Time control-neutral da `scripts/hud-real/build-time-controlless-bars.py`; rimuovono i vecchi socket rettangolari dipinti così pausa/velocità montano il round socket canonico. Provenance/sha in `.mw/specs/hud-real/refs/plan136-time-controlless-provenance.json`.
- Witness finale: `test-results/plan136-stash-round-sockets/final-board.png` (2×2: reference, stash, tempo, hover alcova).

## Stash center ribbon — PLAN-137 S5 ruling Director (2026-11-27)

- `.mw/specs/hud-real/refs/ref-hud-night-11-stash-panel-swinir-x4.png` — copia di lavoro upscalata SwinIR ×4 del pannello stash Night 11, derivata deterministicamente da `ref-hud-night-11.png`; non sostituisce il mockup canonico, serve solo per leggere/croppare dettagli fini nelle tavole. Sha256 `7f879705e2d6c856c6dd4a6f9811c47f0b13961f218743f40222a3a89fbc51ee` (se diverso, aggiornare).
- `public/assets/ui/hud-real/stash-center-ribbon.webp` — bandiera/nastro smeraldo estratto dal riferimento Night 11 con alpha cutout deterministico da `scripts/hud-real/build-stash-center-ribbon.py` (217×141, sha256 `20aaf3bc32a941f023ee773333b0e3c73bf62866ec5ea61ad8219eec52dbf513`). Ruling verbatim: **«la bandiera sia ferma, e l'highlight del filtro nn sia correlato, mettila centrale e basta come ornamento»**. Uso battezzato: ornamento statico centrale dello stash, non indicatore di filtro.


## Time moon disc — PLAN-137 SP-12 / R-392 (2026-11-27)

- `public/assets/ui/hud-real/time/moon-night11-v1.webp` — disco Luna con falce luminosa e stelle estratto deterministicamente da `ref-hud-night-11.png` da `scripts/hud-real/extract-moon-night11.py` (164×164, sha256 `2228bf280679307fe2fefb314096233e289085ff4416ee4b7270c5b8ea856b5f`). Crop sorgente 76×76 `(81,31)-(157,107)`, alpha circolare dentro il bezel oro; nessun redraw/inpainting. Ricetta completa: `.mw/specs/hud-real/time/moon-night11-recipe-v1.json`; master PNG: `.mw/specs/hud-real/time/moon-night11-extraction-v1.png`. Esito Director 2026-11-27: candidato respinto dopo confronto live («la precedente è ancora migliore, lasciamo quella»); NON montato. Resta preservato come artifact di prova/provenance; `moon.webp` precedente resta il layer produzione.
- `public/assets/ui/hud-real/controls/stash-scroll-track.webp` + `public/assets/ui/hud-real/controls/stash-scroll-thumb.webp` — componente scrollbar stash rigenerato separatamente da Gemini e keyed deterministicamente da `scripts/hud-real/build-stash-scroll-components.py` (R-395). Track corrente v4 approvata dal Director sha256 `d6976f103d42ee4c8c009bd10a172226c7d4d2c9b987fe3adf18598c000aa99b` (197×2227), rigenerata con due follow-up correttivi perché v2/v3 lasciavano smalto verde dove serviva metallo; thumb sha256 `ecc38b3eeccb956ced9b7862f03498ba57affa2d18ef570d096384f06a00388b` (62×449). Raw/prompt/chat/diagnosi in `.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/`; v1, v2 e v3 respinte/intermedie preservate in `rejected/`. Uso runtime: il track/thumb DOM dello stash solo quando `scrollOverflow` è vero.

## Events battle/empty re-cut (R-386, 2026-11-28)

- `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg` — alpha-matte reference for the Events quiet/empty battle banner, same 1584×672 composition on magenta backing, sha256 `b5fc2f9f5ea173c0067919f7a7c6bdcddbff5cc8fa6699cddff62d9cfd5fc4d9`. Director verbatim: **«l0ho rifatto cn sfondo magenta, adesso dovrebbe essere + facile da scontornare senza eprdere pezzi»**. Used only for transparency keying.
- `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg` — 1:1 black-backed color reference, sha256 `a50806b422d7f368da6eaf127af034619ae094915203d87747535126490bfbd9`. Production derivative `public/assets/ui/hud-real/events/bar-battle-empty.webp` sha256 `5385c889ed8a2574179f4c11910d4b48b9539ed78cfda29b628d5b3aa1d08967` (1584×311, controlled-overflow smoke fit) via `scripts/hud-real/build-events-battle-empty.py`; evidence `test-results/r386-events-magenta-recrop/evidence.md`.

## Round socket canonico (PLAN-136, ruling Director 2026-11-28)

- `controls/round-socket-normal.webp` — il socket tondo oro+cupoleta è **il
  componente canonico** per ogni comando rotondo HUD (ruling verbatim:
  **«B è quello canonico da usare»**). Spec: `specs/round-socket.json`
  (status `canonical`).
- I socket time-control della time bar (`round-time-socket{,-hover,-pressed}.webp`)
  derivano da esso via `scripts/hud-real/build-time-socket-canonical.py`
  (rim oro rimappato a 35.5/90px tile = Ø35.5 design px, 3 stati per
  modulazione di luminosità). Gli estratti dal mockup e i redraw AI
  (Gemini `raw/socket-redraw-0.png`, ChatGPT `raw/socket-redraw-chatgpt.png`)
  sono stati provati e bocciati — faccette pixel-art, cuciture, anelli
  ambientali — e NON vanno reintrodotti.

## Bar "body" — gusci puliti ridipinti (2026-11-28)

- `public/assets/ui/hud-real/events/bar-body.webp` (2170×440, sha256 `982821140d8a5204e3dfe2b9664ef332a4018a8b04070c811846d7fbeb9d5e86`) — barra Eventi senza fregio circolare e senza banda scura interna. Gen: `.mw/specs/hud-eventi/bar-body-gen/gemini-0.png` (repaint della reference registrata, chat `https://gemini.google.com/app/29e3c7054093d4bb`); builder `scripts/hud-real/build-events-bar-body.py`. Uso: base del componente Eventi — la metà destra ospiterà l'immagine dipinta. Ruling: *«dovrebbe esserci una versione dove nn c'è il fregio circolare»* + *«ok, bello, salvalo»*.
- `public/assets/ui/hud-real/time/bar-slim-body.webp` (2859×342, sha256 `66df7cf56aa82a50…`) — barra slim Tempo senza i 4 socket dipinti e senza banda scura; bracket sinistro e punta-gemma intatti. Gen: `.mw/specs/hud-real/time/bar-body-gen/gemini-0.png` (chat `https://gemini.google.com/app/d8371ba014ebf0a7`); builder `scripts/hud-real/build-time-bar-body.py`; cucitura magenta residua sul divisore rimossa via inpaint Telea (1124px, x560-700).
- Metodo: repaint AI su sfondo magenta + ricetta magenta-key/decontaminazione/trim/gold-grade condivisa con `build-events-bar.py`. I tentativi di chirurgia raster (lerp per-riga, inpaint sui socket, patch clonate) sono stati scartati — residui e piattezza.

## Bar body golden — reference battezzate Director (2026-11-28)

- `ref-body-2026-11-28.png` (1024×571, sha256 `02ecb96c7c37c50d535f4a430a6bfae942aeeb75008974277da1d98a2447a359`) — **il componente body corretto per Tempo e Eventi** (ruling verbatim: *«la terza è il componente body corretto x tempo e x eventi (ma va flippato e vanno aggiunti gli addon corretti»*). Struttura: bracket oro ornamentale sinistro, campo smalto, punta-gemma destra (orientamento Tempo; per Eventi va flippato orizzontalmente). Sorgente: immagine creata dal Director e incollata in chat.
- `ref-body-solo-nero-2026-11-28.png` (996×166, sha256 `d714620bde71add4cbb7d232c215548a918af0f064ab297aa978c1be9e43403d`) — variante golden con campo **smalto nero**.
- `ref-body-solo-verde-2026-11-28.png` (996×153, sha256 `34f4056bd5269d86ba5c87611033c5fa1d91cdf857025c7ffb388ab5f002bb2c`) — variante golden con campo **smalto verde**.
- Sorgenti grezze preservate in `.mw/specs/hud-real/refs/body-golden/` (strip-0/1, body-src).
- Derivati AI da scartare: `events/bar-body.webp` e `time/bar-slim-body.webp` (repaint Gemini — *«nessuno dei due è il body corretto»*). Restano artifact, NON sorgenti di produzione.

## Bar body FINAL — battesimo Director (2026-11-28)

- `ref-time-body-final-2026-11-28.png` (1024×187 sorgente, sha256 `3396909a8e8c8552…`) — **il body definitivo** (ruling verbatim: *«questo è il nostro final»*). Struttura: testa-volute sx + campo smalto nero→smeraldo marezzato + punta-gemma dx. Nessun foro, pezzo unico.
- `.mw/specs/hud-real/refs/body-golden/body-final.png` (985×172, sha256 `377158d3620f…`) — versione keyata opaca su silhouette; da convertire in `time/*.webp` al montaggio.
- `ref-time-body-dipinto-2026-11-28.png` (1024×571, sha256 `76a17882…`) — sorgente dipinta da cui il final deriva: il sole è stato separato con la sua intera sede (ruling: *«il sole lo devi eliminare dall'immagine nuova, insieme alla sua sede (il ring attorno, il verde, l'ala)»* e *«nn deve esserci nulla»* nella zona tagliata).
- `.mw/specs/hud-real/refs/body-golden/piece-sole.png` (220×170, sha256 `78a31e5b…`) — pezzo sole separato: ring oro+tacche + ala-foglia, **disco smeraldo rimosso** (centro trasparente per ospitare il sun disc addon).
- `ref-time-live-day26-2026-11-28.png` (906×190, sha256 `3b5111d0…`) — reference live battezzata per la geometria di montaggio.

### Geometria di montaggio battezzata (asset 971×170)

- **Sole** (ring+sole di produzione: `dial-frame.webp` + disco `sun.webp`): centro **(85, 85)** — il medaglione siede all'estremo sinistro della barra (~9% larghezza, come nella reference live), NON al 14% di produzione storica. Footprint ring ~Ø160, ala che sborda a sinistra del canvas.
- **Socket velocità — solo i 3 più a destra** (ruling: *«vogliamo solo i 3 + a destra, nn 4»*): centri **x597 / x693 / x788**, cy 85, pitch ~96, ring ~Ø80. Componente: `controls/round-time-socket*.webp` canonico.
- **Testo Day**: zona x~175-338 nel campo scuro.
- Per **Eventi**: stesso body flippato orizzontalmente (punta-gemma sx, testa dx) + addon eventi al posto di sole/socket.

## Bar body v2 — battesimo Director (2026-11-30)

- `ref-time-body-v2-2026-11-30.jpeg` (1200×896 sorgente, sha256 `767b75f2f69df536…`) — **il nuovo body definitivo** (ruling verbatim: *«Questo è il nuovo componente battezzato»*). Generato Gemini, verificato dal Director a fianco dell'originale: stesse proporzioni/geometria. Contiene sia la barra assemblata (sopra, con sole+4 sedi di riferimento) sia il body pulito (sotto) su sfondo magenta.
- `.mw/specs/hud-real/refs/body-golden/body-v2.png` (977×164, sha256 `be3eb73a69287279`) — body keyato dal magenta, despill magenta, 4 anelli-fantasma dei socket rimossi via inpaint selettivo su baseline sfumata, alpha eroso 3px sul filo. Struttura: estremo sx **piatto** (va sotto il medaglione sole), riccioli filigrana sx, campo smalto **navy scuro→smeraldo** (più profondo al centro, più brillante verso la gemma), punta-gemma dx.
- Geometria dall'originale assemblato (asset 1140×208): centro sole a ~10% larghezza, medaglione a cavallo del bordo sx del pill (~113% altezza barra); "Day 26" subito dopo il dial (~20-37%); le 4 sedi di riferimento a ~48/56/64/73% — per la time bar si usano **solo ×1 ×2 ×4** (ruling preesistente); punta ~89-100%.
- Componenti addon: produzione (`time/dial-frame.webp` + `sun.webp`, `controls/round-socket-normal-emerald.webp` stessi di Eventi).
- Montaggio: **layer, non 9-slice/border-image** — `field` (pill+smalto) si stira come sfondo, `deco-left` (riccioli) e `deco-right` (punta) ancorati rigidi con aspect-ratio; risolve il caso asimmetrico della punta sporgente che `border-image` non gestisce. Tool interattivo: `public/tools/time-body-css/` (drag, slider larghezza, overlay produzione, addon toggle).
- Supersede `body-final.png` (985×172, battesimo 2026-11-28) che resta preservato come artifact.

### Sostituzione difetto punta (Director ruling 2026-11-30)

- La prima estrazione `body-v2` (sha `57b96e0f0c28383b`) conteneva una chiazza grigio-verde con bordo verticale alla giunzione dell'arco destro (x~811-860): difetto di pipeline, emerso ingrandendo il PNG. Preservata come `body-v2-defective.png` (solo storico, non usare).
- Ruling Director: *«cambia il nome di questa versione nel nome di quella battezzata, così non dobbiamo fare altro»* — la copia pulita della punta è diventata il canonico: `body-v2.png` ora sha256 `be3eb73a69287279f0c9d6872b3c9c41f25a62325dbb8962a2a9268bb4c7e348`.
- Confronto pixel-a-pixel vs difettoso: unica modifica di contenuto = chiazza x811-860; aloni anelli x350-700 attenuati; ~1.6k px di bordo scuro/bleed erosi sul perimetro (rotaia oro e gemma intatte); luminanza per zona invariata; zero magenta residuo.
- Il tool `public/tools/time-body-css/` usa tre ritagli contigui del canonico (`scripts/hud-real/build-time-body-css.py`, tagli x132/x808 su zone prive di ornamenti): cap sx+dx rigidi, solo il campo centrale si stira. `build-eventi-body-painter.py` legge lo stesso file — eredita il fix automaticamente.
- Montaggio su `/game` (`HudRealTime` + `timeGeometry.ts`) non ancora eseguito.

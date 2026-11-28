# Prompt di ripresa — barra Eventi «hero» (PLAN-138, 2026-11-28)

Copia tutto il blocco qui sotto in una nuova sessione aperta su `/Users/faustoboni/progetti_personali/RPG`.

```text
Riprendi PLAN-138 (R-393): la barra Eventi «hero» dipinta di /game. Il plan scritto è superato. La direzione valida è nella bozza `.mw/specs/composition-system/hero-pipeline-draft.md` e nei ruling Director in `RICHIESTE.md` R-393 (addenda del 2026-11-28). Leggili prima di tutto, insieme ad `AGENTS.md` e `context/recurring-traps.md`.

OBIETTIVO
Secondo giro pilota (il primo, in `.mw/specs/composition-system/hero-pilot-20261128/`, è stato rivisto dal Director: struttura del Villaggio giusta ma transizione a gradino, niente 3D sopra e sotto, binario che riprende dopo la scena, taglio dritto a destra; Assedio scartato per cornice doppia). Rifai le due barre in chat Gemini NUOVE, seguendo la sezione «Regole estetiche dal golden» (14 regole) e il prompt Villaggio v3 della bozza; per l'Assedio scrivi il prompt con le stesse regole. Mostrami il risultato su /game a misura reale.

COSA VOGLIO (ruling, non reinterpretarli)
- La cornice SPARISCE nell'immagine come nella golden reference (`.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg`, coppia magenta `...-magenta-2026-11-28.jpeg`). Niente quadro dentro una cornice, niente «ospiti» incollati sopra la cornice (r020 respinta).
- Anatomia: soggetto al centro della parte dipinta; a destra le pennellate; sotto UN piccolo pezzo che sborda davanti al binario; sopra qualche elemento piccolo; a sinistra, nella transizione fra testo e immagine, una SAGOMA scura contro foschia.
- Il dipinto cresce verso DESTRA, non verso il basso («è brutto»).
- Base = componente Tempo slim specchiato (`public/assets/ui/hud-real/time/bar-slim-empty.webp`): gemma a sinistra, quadrante rimosso. Linguaggio: verde laccato + oro della HUD originale, mai cornici botaniche/liberty, mai un secondo medaglione o portali tondi.
- Posizione simmetrica al Tempo: barra 419.5×54 css, stessa altezza del Tempo (oggi y 19.3, 24.3 dopo l'abbassamento di 5 px), margine destro 58 css. Misure: `test-results/plan138-direction/hud-top-rects.json`.
- Sporgenze misurate sul golden: sopra ≤24, sotto ≤15 (massa pesante), destra ≤53 css — già in `hero-template-geometry.json`, che `build-hero-bar.py` legge. Deciso: tutta la banda alta scende di 5 css (barra a y 24.3), così i 24 css sopra ci stanno. Non spostare la HUD viva in questo giro: si fa al montaggio.
- Dopo il pilota (ruling 2026-11-28): il dipinto emerge PIANO dal buio della lacca (scena in controluce); sagoma esterna irregolare e asimmetrica; sopra esce qualcosa CON UN SIGNIFICATO e straborda in una direzione; sotto una massa PESANTE che straborda; la cornice finisce dove la scena la prende e NON ricompare dopo; almeno un elemento interagisce fisicamente con la cornice; la cornice non diventa MAI trasparente né velata.
- Gemma: colore per famiglia semantica, uguale in tutta la HUD (pericolo rosso/arancio/ambra, quest blu/zaffiro, neutrale/lavoro smeraldo; mai oro su oro). La gemma NON è dipinta nella barra: è un livello separato. Il codice colore globale è un lavoro a parte, non farlo qui.
- Nella parte di lacca a sinistra: glifo del tipo + titolo + countdown («5d»), testo vivo i18n. Mai testo dipinto.
- Il dipinto intero è un'opera autonoma (art vendibile, splash di caricamento). I pixel della barra NON devono coincidere con il dipinto: la barra è una versione ricomposta.
- Varietà: non sempre la stessa formula. Ogni barra sceglie 2–3 rotture fra: sopra (basso), sotto, pennellate, binario che diventa il materiale del tema. La crepa nel pannello solo per eventi speciali (incubo, interdimensionali).

PIPELINE (dettagli nella bozza)
0. Ingressi già pronti: `scripts/plan138/build-hero-template.py` → `test-results/plan138-direction/hero-template-magenta.png` (da allegare), `hero-layout-guide.png` (solo per noi), `hero-template-geometry.json`.
1. Dipinto intero: pipeline skill `scene-author` (per il Villaggio esiste già; per l'Assedio va generato, con la golden come riferimento).
2. Ricomposizione: Gemini, una chat per barra, allegati template + dipinto + golden; prompt del Villaggio già scritto nella bozza. Poi, nella stessa chat, la stessa immagine su fondo nero puro.
3. Post deterministico (`scripts/plan138/build-hero-bar.py`): alpha dal magenta e colori dal nero; cornice vera RIMESSA AL PIXEL nella zona `lockedFrame`, che ora copre SOLO gemma e pannello (rigenera prima `scripts/plan138/build-hero-template.py`): i binari dopo appartengono alla scena; ritaglio alle sporgenze della geometria; report con sha. Il velo di `scripts/plan138/apply-hero-transition.py` è facoltativo e solo su mia richiesta.
4. Gate: cattura /game headless a 1440×900 e 2000×1024, misura reale + zoom ×2 (script di riferimento `scripts/plan138/capture-game-top.mjs`, `compose-symmetric-seat.py`; aspetta la fine del boot: lo screenshot T0 era sulla schermata di caricamento). Controlli automatici che bloccano: niente oro o cornice fuori zona né binario che ricompare dopo la scena; nessun pixel pieno sui bordi della tela tranne le pennellate a destra; cornice bloccata invariata. Curva di luminosità contro il golden con `scripts/plan138/compare-golden-pilot.py <barra> <out.png>`: salita lunga, niente gradini. Lettura scritta sulle 14 regole, una per una, guardando la barra a misura reale; mai scrivere «anatomia completa» senza averla guardata. Poi mostrami tutto.

NON FARE
- Non montare niente in produzione e non toccare `bar-battle-empty.webp` (golden/fallback, sha pin).
- Non toccare la mappa (isola sotto la barra: me ne occupo io) né il componente Risorse.
- Niente finestre in primo piano: solo headless/background.
- Non presentare candidati con difetti noti: prima itera nella stessa chat Gemini con edit ancorati.

DOMANDE ANCORA APERTE (chiedimele solo quando servono, una alla volta, con due scelte semplici)
- Quando il pannello si apre (versioni 2 e 3 del componente, mockup `.mw/specs/hud-eventi/refs/mockup-eventi-3stati-tmp.png`), il dipinto resta come testata o si riduce?
- Un dipinto per tipo di evento o uno per singolo evento?
- Lo stato «nessun evento» diventa una scena calma (critica: oggi è l'elemento più rumoroso della banda)?

FATTO = due barre pilota ritagliate, con la cornice vera rimessa al pixel, catturate su /game a misura reale accanto al Tempo, con la lettura scritta e il report; poi aspetti il mio giudizio.
```

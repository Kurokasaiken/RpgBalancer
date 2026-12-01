# Pipeline barra Eventi «hero» — bozza (2026-11-28)

> **Superata il 2026-11-30 da PLAN-138 r021 (§R21)** per body, prompt e montaggio: body
> battezzato v2 al posto del guscio Tempo, Gemini dipinge solo la scena dentro
> `hud-eventi/sagoma/gemini/01-forma.png`, montaggio con
> `scripts/hud-real/mount-eventi-painting.py`. Restano valide le **14 regole estetiche dal
> golden** (sotto) e le note di collaudo su Gemini; il resto è storico.

Stato: **bozza di esplorazione**, non battezzata. Sostituisce nella sostanza il D1 di
PLAN-138 r020 (respinto). Nasce dai ruling Director in `RICHIESTE.md` R-393 del
2026-11-28. Diventa revisione di PLAN-138 solo dopo il primo giro pilota e l'ok
del Director.

## Cosa deve uscire

Per ogni evento hero (versione 1 del componente: barra chiusa, un evento):

1. **Dipinto intero** — opera autonoma ad alta risoluzione: reference, art
   vendibile, splash di caricamento. Non dipende dalla barra.
2. **Barra hero** — una versione **ricomposta** del dipinto (i pixel non devono
   coincidere) in cui la cornice vera della HUD si scioglie nell'immagine come nella
   golden reference (`~/Downloads/componente eventi.jpeg`, copia registrata
   `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg`).

Anatomia richiesta (Director): soggetto al centro della parte dipinta; a destra
le pennellate; sotto un pezzo che sborda; sopra qualche elemento interessante; a
sinistra, nella transizione tra testo e immagine, una sagoma. Le regole dettagliate
sono nella sezione **Regole estetiche dal golden** qui sotto.

## Vincoli fissi

- **Cornice**: Tempo slim specchiato (`time/bar-slim-empty.webp`), gemma a sinistra,
  quadrante rimosso. Linguaggio: verde laccato + oro della HUD originale.
- **Posizione su /game — simmetrica al Tempo** (misure `test-results/plan138-direction/hud-top-rects.json`):
  barra 419.5×54 css, stessa altezza del Tempo (y=19.3), margine destro = margine
  sinistro del Tempo (58 css). Oggi gli Eventi stanno a y=12 e a 48 dal bordo: gli
  spazi fra le barre diventano uguali (33/33 a 1440). Ruling Director 2026-11-28:
  il dipinto cresce **verso destra, non verso il basso** (tavola `seat-symmetric-1440.png`).
- **Sporgenze** (misurate sul golden con `scripts/plan138/compare-golden-pilot.py`:
  sopra 24.2, sotto 8.2, destra 52.9 css): **sopra ≤24, sotto ≤15 (la massa pesante),
  destra ≤53 css**. Valori in `hero-template-geometry.json`, letti da
  `build-hero-bar.py`. I limiti 16/15/34 del primo pilota erano più stretti del
  golden e hanno prodotto la cima piatta e il taglio a destra. **Deciso** (Director
  2026-11-28, «Abbassa di 5 px»): tutta la banda alta scende di 5 css, così sopra la
  barra ci sono 24.3 css e la sporgenza del golden ci sta. Barra Eventi a y=24.3; il
  Tempo e le Risorse scendono insieme (lo spostamento della HUD viva si fa al
  montaggio, vedi stadio 5).
- **Pozzo del testo**: glifo del tipo (non solo colore) + titolo + countdown
  compatto («5d»), tutto nella parte di lacca a sinistra; titoli lunghi con regola
  di troncamento da definire.
- **Gemma**: colore per famiglia semantica, uguale in tutta la HUD — pericolo
  rosso/arancio/ambra, quest blu/azzurro/zaffiro, neutrale/lavoro smeraldo; mai oro
  su oro. La gemma non è dipinta nella barra: resta un livello separato che cambia
  per evento (dipende dalla sessione «codice colore semantico»).
- **Testo**: mai dipinto; il testo è vivo (i18n).
- **Varietà**: non sempre la stessa formula. Ogni barra sceglie 2–3 rotture dal
  menu: sopra (basso), sotto (pezzo che sborda), pennellate a destra, binario che
  diventa il materiale del tema (radice, ramo, pietra), **crepa nel pannello solo
  per eventi speciali** (incubo, interdimensionali).

## Regole estetiche dal golden

Fonti: ruling Director R-393 del 2026-11-28 (addenda dopo il pilota), discussione
Director–GPT incollata in sessione, misure `test-results/plan138-direction/golden-vs-villaggio.png`.
Ogni barra le rispetta tutte; la lettura scritta del gate le cita una per una.

1. **Emerge piano.** Nel golden il dipinto comincia verso i 170 css (su 419.5) come
   sagome quasi dello stesso scuro della lacca, dentro fumo o ombra; la luce piena
   arriva solo verso i 300 e resta sotto metà luminosità. Mai un gradino da lacca
   nera a foschia chiara (difetto del Villaggio: nero fino a 200, salto a 0.7 a 280).
2. **Il buio della lacca continua nel buio della scena.** Scena in controluce: le cose
   vicine sono sagome scure, la luce sta lontana, dietro. È questo, più della
   lunghezza della sfumatura, che evita l'«appare dal nulla».
3. **Sagoma esterna irregolare e asimmetrica**, con un andamento diagonale (bassa nella
   transizione, si alza, scende, chiude a destra verso l'alto). Mai blocchi, bordi
   dritti o tagli verticali.
4. **Sopra esce qualcosa con un significato**: una conseguenza dell'evento o della vita
   della scena (fumo dell'incendio, proiettili in volo, stendardi al vento, ali,
   chiome mosse dal vento, fumo dei camini), che straborda in una direzione. Mai un
   elemento casuale.
5. **Sotto una massa pesante** di primo piano che straborda dal basso verso destra:
   macerie, rocce, cascata, radici. È più grande degli elementi lontani (salto di
   scala) e proietta ombra sul binario.
6. **La cornice finisce dove la scena la prende e non ricompare dopo.** Il binario alto
   viene inghiottito (fumo, chiome o montagne davanti); il binario basso affonda sotto
   la massa pesante. Nessun pezzo di binario né punta d'oro oltre la scena (nel
   Villaggio il binario riprende dopo il ruscello e rompe l'immersione).
7. **Almeno un elemento della scena interagisce fisicamente con la cornice** (GPT): la
   copre, la schiaccia, ci si intreccia (radici attorno al binario), ci si appoggia.
   Non semplicemente sovrapposto.
8. **La cornice non diventa mai trasparente né velata.** Dissolvenze e veli valgono solo
   per l'immagine; la cornice ha regole sue (finisce, viene coperta, non sfuma in alpha).
9. **Caldo contro freddo più un accento**: due famiglie di colore in contrasto, il verde
   della lacca come terzo, e un accento saturo piccolo dove deve andare l'occhio (nel
   golden il rosso di stendardi e scudo = pericolo).
10. **Profondità a 3–4 piani con salto di scala**: primo piano grande e vicino,
    soggetto, lontano, cielo.
11. **Qualcosa sta succedendo**: movimento e una piccola storia. Anche lo stato quieto ha
    un piccolo evento (fumo dal camino, uccelli in volo, un viandante che parte).
12. **Tre tipi di bordo**: morbido (atmosfera, in alto), netto (oggetto vicino, in basso),
    pennellata secca color pergamena (fine a destra), come se si vedesse il supporto.
13. **Skyline leggibile**: profilo frastagliato scuro contro cielo chiaro, che regge
    anche a misura reale (la barra è piccola).
14. **Varietà**: non sempre la stessa formula. Punti di rottura che cambiano da barra a
    barra: sopra, sotto, estremità destra, a volte vicino alla transizione. Esempi GPT:
    *foresta* — radici che emergono dal basso e si intrecciano col binario, chiome e
    foschia sopra il bordo alto; *villaggio* — cascata che attraversa il bordo
    inferiore, montagne che interrompono quello superiore, piccoli dettagli
    architettonici in primo piano; *incursione* — ali, corna o rocce che rompono la
    sagoma in alto, un artiglio o una roccia che regge la parte bassa; *arcano* — una
    luce che attraversa la superficie, frammenti cristallini dal bordo, polvere
    luminosa (niente portali tondi). La crepa nel pannello solo per eventi speciali.

Fuori dalla pipeline (da segnalare, non da risolvere qui): il pannello di lacca del
guscio Tempo è piatto rispetto al golden (che ha bagliore verde e incisioni sottili
negli angoli). È il guscio condiviso di R-386: un eventuale ritocco è un lavoro a
parte.

## Stadi

### 0. Ingressi deterministici (fatto)
`scripts/plan138/build-hero-template.py` →
`test-results/plan138-direction/hero-template-magenta.png` (da allegare al
generatore: cornice vera fino a x=820, senza bussola né manicotto del quadrante),
`hero-layout-guide.png` (zone, solo per noi), `hero-template-geometry.json`
(geometria condivisa dagli stadi successivi), `hero-frame-mask.png` (pixel della
cornice vera, per la regola 8).

### 1. Dipinto intero
Pipeline `scene-author` invariata: scheda-scena dalla fiction → prompt con ref
battezzata → gate `check-scene-art.py` → lettura scritta. Formato della scene
library (3168×1344). Unica aggiunta al prompt: un soggetto chiaro e almeno un
elemento di primo piano che possa «uscire» (servirà alla barra).

### 2. Ricomposizione barra (Gemini, nella chat del dipinto)
Allegati: template magenta + dipinto intero + golden come riferimento del *come*.
Seconda richiesta nella stessa chat: stessa immagine con fondo nero puro (serve per
separare colori e trasparenze, come per il golden). Prompt: vedi sotto.

### 3. Post-produzione deterministica
- alpha dal magenta, colori dal nero (helper di `build-events-battle-empty.py`);
- **cornice rimessa al pixel** nella zona `lockedFrame`, che ora copre **solo gemma e
  pannello** (fino a ~166 css): i binari dopo appartengono alla scena, che deve poterli
  coprire e farli finire (regole 6–7);
- velo di transizione **facoltativo**, solo se il Director lo chiede dopo aver visto la
  barra: `scripts/plan138/apply-hero-transition.py` con le impostazioni esportate da
  `public/tools/hero-transition/` (costruito senza richiesta: tenerlo o toglierlo
  lo decide il Director). Non tocca mai i pixel della cornice (regola 8);
- ritaglio alle sporgenze di `hero-template-geometry.json` (24/15/53);
- report: diff della cornice nella zona bloccata = 0, alone sul bordo alpha,
  sha256 di ingressi e uscite.

### 4. Gate
- cattura `/game` headless a 1440×900 e 2000×1024, misura reale + zoom ×2;
- controlli automatici che bloccano: (a) nessun oro né cornice fuori dalla zona
  prevista e nessun binario che ricompare dopo la scena; (b) nessun pixel pieno sui
  bordi della tela, tranne le pennellate a destra; (c) cornice bloccata invariata;
- curva di luminosità lungo la barra confrontata con quella del golden
  (`compare-golden-pilot.py`): salita lunga, niente gradini;
- lettura scritta sulle 14 regole del golden, una per una, guardando la barra a misura
  reale; il report non dice «anatomia completa» senza averla guardata;
- occhio del Director → pick.

### 5. Montaggio
Barra hero per evento/tipo in `eventsBarConfig` (chiave da definire), gemma dal
codice colore. Nello stesso passo: banda alta 5 css più bassa (ruling 2026-11-28) e
Eventi nel posto simmetrico al Tempo. Tocca `GameTopChrome` (`topChrome.marginPx`
regola anche il margine laterale e l'occupazione pubblicata `insets.top`, INV-1), il
contratto `game-top-chrome` e i test `r339TopChrome`: va fatto con test e witness,
non come ritocco isolato. Versioni 2 e 3 (pannello con filtri, lista intera) restano da
definire: dipende dalla risposta su cosa fa il dipinto quando il pannello si apre.

## Pilota proposto

Due barre, una per ciascun caso d'uso della pipeline e per i due estremi della
scala di intensità (critica: lo stato vuoto non deve essere l'elemento più
rumoroso della banda; ruling Director sul vuoto ancora da prendere):
1. **Villaggio (quieto)** — da un dipinto intero che esiste già (`src/assets/mood/rude-beauty/villaggio.png`,
   prompt in `src/docs/prompts/prompt_library.md`). Prova lo stadio 2–4 da solo;
   candidato per lo stato «nessun evento».
2. **Assedio (pericolo)** — rifà il golden con la cornice vera. Prova anche lo
   stadio 1: il dipinto intero dell'assedio non esiste ancora; il golden fa da
   riferimento.

## Note di collaudo (pilota 2026-11-28, in corso)

- **Vincolo verticale obbligatorio nel prompt**: la formula «LOW, WIDE frieze
  hugging the bar … the entire painted region, mountains and sky included, may
  rise at most about 50 pixels above the top gold rail» è quella che produce il
  fregio. Senza, il soggetto torreggia (+60 css) e gli edit ancorati NON
  comprimono la geometria (2 tentativi, identica bbox) — serve chat nuova.
- **Magenta non garantito puro**: il fondo può uscire ~[222,78,211] o
  ~[230,48,228]; il key va ancorato alla dominanza misurata sul piatto
  (`alpha_from_magenta_adaptive` in `build-hero-bar.py`).
- **Colori**: il piatto nero resta la via qualità; in assenza (quota) l'unmix
  dal magenta + despill dei bordi è il fallback — lascia un alone viola
  residuo sui bordi sottili: ok per preview, non per candidato.
- **Crop**: il ritaglio a budget con `feather_crop_edges` dissolve bene code di
  pennellata e cime sottili; elementi pieni (fiume, pietre) se eccedono restano
  tagliati — il prompt deve tenerli dentro budget, non il crop.
- **Cornice**: Gemini ridisegna il guscio entro ±2 px (binari oro sulle stesse
  righe del template) → `lockedFrame` re-impose + fade destro 80 px è pulito.
- **Dissolvenza della cornice — CRITICO**: il template allegato anzora Gemini a
  ridisegnare il guscio COMPLETO (binari + punta a freccia) → «quadro dentro
  una cornice», difetto r020. Il prompt stadio-2 deve chiedere ESPLICITAMENTE:
  rail superiore si dissolve a ~2/3 nella scena, rail inferiore affonda sotto
  gli elementi dipinti prima della fine, NESSUNA punta a freccia — il dipinto
  chiude in pennellate libere. Gli edit ancorati funzionano per ridipingere
  una parte (questo fix è riuscito al primo colpo), NON per comprimere la
  geometria complessiva.
- **Quota**: l'account immagini si è esaurito dopo ~4 generazioni (reset orario
  allo :01); batch residuo schedulato `scripts/plan138/hero-pilot-batch.sh`.

## Ruling A (2026-11-28): solo dipinto, niente body nel prompt

Gemini genera SOLO il dipinto, su magenta puro, senza cornice, gemma, pannello né
testo. La barra la compone `scripts/plan138/build-hero-layers.py` con asset reali, in
tre livelli dal basso in alto:
1. **lacca + binari veri** (Tempo slim specchiato), tagliati netti a 256 css: oltre
   quel punto i binari non esistono (regola 6). Mai sfumati: la cornice non è mai trasparente.
2. **dipinto** — alfa dal magenta, colore per unmix. La sua alfa decide dove copre lacca e binari.
3. **gemma vera** in cima a tutto, mai coperta.

Gate automatici (nel report): G1 gemma identica al guscio vero; G2 i binari finiscono
sotto dipinto opaco (copertura ≥ 0.9 al taglio); G3 nessun pixel di dipinto fuori dalla zona.

Ingressi:
- canvas vuoto: `test-results/plan138-direction/painting-only/canvas-magenta-empty.png`
- zona del dipinto (px e %): `test-results/plan138-direction/painting-only/painting-zone.json`
  (x 11.2–93.6 %, y 26.9–69.2 % del canvas)

Prova con dipinto sintetico (NON Gemini): gemma identica, G1–G3 PASS, binari finiti
sotto il dipinto. Restano da correggere nella chiave: un alone viola-rosa ai bordi del
dipinto (residuo del magenta), da chiudere prima di giudicare la qualità vera. Visto a
misura reale in `layers-on-game.png`.

## Prompt stadio 2 — Villaggio v4 (solo dipinto)

Chat Gemini nuova. Allegati: (1) `canvas-magenta-empty.png`, (2) `villaggio.png`,
(3) golden, solo come riferimento della forma.

```text
Image 1 is a blank canvas: flat pure magenta #FF00FF, 1584x672. Paint ONLY one wide painted scene inside the zone from 11% to 94% of the canvas width and from 27% to 69% of its height. Everything else stays flat magenta: no frame, no border, no gem, no panel, no text, no letters, no logos, no shadow on the magenta.

Image 2 is the painting to use. Image 3 is the reference for how a painting dissolves out of a dark bar: study its SHAPE and its VALUES, not its frame.

The scene is the village from image 2, backlit by a low late-afternoon sun behind the peaks:
1. LEFT, first 25% of the zone's width: the scene emerges slowly out of darkness. Dark silhouettes of a timber fence and a hay cart, almost as dark as deep green-black, inside soft haze. Full light only from about 60% of the zone's width onward. No sudden jump.
2. CENTRE: the timber houses with golden thatched roofs, the peaks and the warm light — the clearest part. One small saturated accent (a lit window).
3. RIGHT: the painting frays into loose dry brushstrokes on the magenta, the colour of parchment. The silhouette grows to the right: never a straight vertical cut.
4. ABOVE the zone's top edge, up to 45% of the zone height: only what has a meaning — peaks breaking the skyline and chimney smoke drifting up and to the right. Nothing else.
5. BELOW the zone's bottom edge: ONE heavy foreground mass spills down and to the right — a waterfall falling over big wet rocks, larger and nearer than the houses, casting its shadow on the ground. At most a quarter of the zone height below the edge.
6. Where the painting passes over the frame's gold rails, it COVERS them: peaks and smoke over the top edge, rocks over the bottom edge. Do not draw any rail or gold line.
7. Depth in 3–4 planes with a jump in scale; a dark jagged skyline against the bright sky, readable even very small.

Keep the broad oil impasto of image 2 and its palette (azure sky, teal shadows). Write no text.
```

Seconda richiesta nella stessa chat:

```text
Same image, change nothing else: replace only the magenta background with flat pure black #000000.
```

## Stadio 3 (solo dipinto) — fit, velo, binari: parametri del primo test (Assedio, 2026-11-28)

`scripts/plan138/build-hero-layers.py` fa, in ordine: chiave magenta → colori puliti
(despill + colore dal dipinto pieno + correzione del viola) → **scala** uniforme
ancorata in basso a destra → **velo scuro** verso il colore della lacca, che scopre il
dipinto da un punto a un altro → binari tagliati ciascuno al proprio punto → dipinto →
gemma vera in cima. Il velo agisce solo sul dipinto, mai sulla cornice.

Comando del test più vicino al golden (v12, 2026-11-28):

```bash
python3 scripts/plan138/build-hero-layers.py --painting <magenta.png> --out <bar.png> \
  --scale 1.04 --top-soft 70 --veil-start 175 --veil-end 290 --veil-gamma 1.3 \
  --veil-strength 1.0 --show-from 150 --show-full 190 --zone-loss-max 0.45
```

Regole del velo (dal confronto col golden): dentro la cornice il nascosto diventa la
lacca vera del pannello (riga per riga; nelle righe dei binari la lacca accanto, mai
l'oro); fuori dalla cornice non annerisce, sfuma (`--veil-outside`); la scena poggia
sul binario basso (davanti solo la linea d'oro, sotto nessun dipinto tranne la massa
pesante); le pennellate finali si ritingono pergamena (`--fray-start`). La scala va
scelta perché il primo elemento (la torretta) affiori dove affiora nel golden (~200 css):
dipende dal dipinto.

Cornice come nel golden (v8): il fumo passa **davanti** al binario alto e lo inghiotte
(`--top-cover-start 175 --top-cover-ramp 35 --top-rail-end 215`); il binario basso resta
davanti al terreno e lo coprono solo le macerie (`--bottom-cover-start 345
--bottom-rail-end 392`); oltre 300 css binari e lacca sono ricostruiti da una finestra
pulita del guscio, così la bussola del Tempo non compare. Mancano, perché sono del
body: il canale di smalto verde dei binari e la punta d'oro lavorata in fondo al
binario basso (servirebbe una lastra a parte, regola due lastre).

Con `--scale` assente lo script adatta tutto il dipinto alla zona (più piccolo, il fumo
alto sta intero ma il castello perde presenza). Binari: alto finisce a 300 css, basso a
385 css, pannello a 300 css (misure del golden). Gate: G1 gemma identica; G2 il dipinto
copre i tagli; G3 la zona toglie meno del 12 % del dipinto. Confronto col golden:
`scripts/plan138/compare-golden-pilot.py <bar.png> <out.png> 40,73,1280,165`; anteprima su
/game: `scripts/plan138/preview-on-game.py <bar.png> <out.png> "<etichetta>" 73`.

Limite noto: il colore viene dal piatto magenta; il fumo ha il magenta incorporato e la
correzione lo neutralizza, ma i colori veri si recuperano solo con il piatto nero (la
seconda richiesta del prompt). Con il piatto nero il passo di correzione si può togliere.

## Sbuffo del binario basso e opacità sopra i binari (v14, 2026-11-28)

Comando del test (Assedio):

```bash
python3 scripts/plan138/build-hero-layers.py --painting <magenta.png> --out <bar.png> \
  --scale 0.80 --shift-x -22 --top-soft 60 --veil-start 190 --veil-end 300 --veil-gamma 1.2 \
  --veil-strength 1.0 --show-from 165 --show-full 205 --zone-loss-max 0.25 \
  --bottom-cover-start 350 --tip-start 335 --tip-length 46 --tip-rise 6 --cover-alpha 0.6
```

- Opacità del dipinto sopra i binari: `--cover-alpha 0.6` (dentro la cornice 1.0). Sale a 1 solo dove
  il binario finisce (fine nascosta).
- Sbuffo: dal binario vero, righe d'oro, che a `--tip-start` si piega verso l'alto di `--tip-rise`
  css e si assottiglia. Il golden ha una foglia d'oro spessa con canale verde: da uguagliare con una
  lastra generata (due lastre) se il Director lo vuole identico.
- Proporzione del dipinto: `--scale` + `--shift-x`; il castello del golden occupa ~265–420 css.

## Marker del Director → regioni (v18, 2026-11-28)

Il Director indica le zone con `public/tools/hero-markers/` (JSON in px css della barra). Lo script
le legge come regioni: `--dark-region x0,y0,x1,y1[,forza]` (quasi nero, fuso con la lacca) e
`--full-region x0,y0,x1,y1` (dipinto pieno, senza velo né sfumature). Bordi morbidi
`--region-feather`. Sotto il bordo del body il dipinto cresce in diagonale (`--slope-start/len/depth`);
`--shift-y` abbassa il dipinto perché le macerie scendano sotto il bordo.

```bash
python3 scripts/plan138/build-hero-layers.py --painting <magenta.png> --out <bar.png> \
  --scale 0.80 --shift-x -22 --shift-y 4 --top-soft 60 --veil-start 190 --veil-end 300 --veil-gamma 1.2 \
  --veil-strength 1.0 --show-from 165 --show-full 205 --zone-loss-max 0.25 --bottom-cover-start 350 \
  --tip-start 335 --tip-length 46 --tip-rise 6 --cover-alpha 0.6 --region-feather 12 --dark-feather 26 \
  --dark-region 209.7,4.5,271.7,49.2 --full-region 184.7,-17.8,314.7,2.2 --full-region 344.7,50.5,430.7,65.8
```

## v21 (2026-11-28): castelli in alto, torre, bordo basso nascosto

Comando riproducibile: `scripts/plan138/build-assedio-v21.sh <nome> [opzioni]`. Regole: regione piena in alto a
sinistra (castelli in fiamme interi, niente alfa); dentro la cornice nero fino alla torre, torre con velo
parziale, dopo la torre velo zero; il binario basso finisce a 262 css sotto il terreno e non si vede dentro
l'immagine (niente sbuffo dentro la scena); il dipinto sborda 4 css sotto il bordo con margine morbido.
Posizioni nel dipinto adattato (scala 0.80, shift −22/+4): castelli in fiamme 200–290 css, y −20…+15; torre
grande 278–296; muro del castello da ~305.

## v22 (2026-11-28): bordo basso che continua, sagome asimmetriche

`scripts/plan138/build-assedio-v22.sh <nome>`. Il binario basso (linea d'oro) continua davanti alla scena finché
le macerie non lo coprono (~338 css); sopra la sagoma è fatta di pennacchi di fumo di altezze diverse, sotto è una
massa di macerie netta che pesa a destra: non speculari. Parametri: `--top-plumes`, `--top-base`, `--top-edge-soft`,
`--slope-*`, `--bottom-wobble`.

## v23 (2026-11-28): binario come nel golden e punta a foglia

`scripts/plan138/build-assedio-v23.sh <nome>` con `--scene-rail`. Binario basso sotto la scena = [bordo d'oro][canale
verde][linea d'oro], niente orli scuri sopra/sotto; si chiude in una foglia (`--tip-start 296 --tip-length 48
--tip-rise 9 --tip-swell 0.5`) con la coda coperta dalle macerie; nessun frame sotto dove il dipinto scende. Limite:
il canale del guscio Tempo è molto più scuro di quello del golden, che è verde luminoso.

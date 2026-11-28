# Guida ai prompt — barra Eventi «hero» (metà destra)

Stato: **bozza 2026-11-28**, da provare sul primo giro. Fonti: ruling Director in `RICHIESTE.md`
R-393 (tutti gli addenda del 2026-11-28), discussione Director–GPT, confronti con la golden reference.

## 1. Cosa chiediamo a Gemini, e cosa no

La barra Eventi ha due metà:

- **Metà sinistra: fissa, nostra.** Gemma, pannello di lacca verde, spazio del testo. Non la tocca
  nessuno: la rimettiamo noi identica dopo la generazione. Il testo (titolo + countdown) e il colore
  della gemma sono nostri e cambiano per evento.
- **Metà destra: la dipinge Gemini.** Dal punto in cui finisce l'immagine 1 fino alla fine: la scena
  e il modo in cui le linee della cornice entrano nella scena e finiscono.

Gemini non deve mai: ridisegnare gemma o pannello, scrivere testo, inventare una cornice nuova,
mettere la scena dentro un riquadro.

## 2. Allegati, sempre in quest'ordine

| # | File | A cosa serve |
|---|---|---|
| 1 | `.mw/specs/composition-system/half/hero-half-template-magenta.png` | la nostra metà sinistra vera, tagliata poco prima del centro della barra, su magenta |
| 2 | `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg` (golden reference) | **il modello**: come deve essere l'immagine finita a destra |
| 3 | `.mw/specs/composition-system/half/hero-half-zones-clean.png` | la mappa delle zone: sei riquadri numerati e colorati con dentro una sagoma grigia del tipo di contenuto (1 ciano = buio, 2 giallo = primo elemento, 3 rosso = soggetto, 4 verde = sopra, 5 arancio = sotto, 6 viola = pennellate) |
| 4 | il dipinto sorgente, se esiste (es. `src/assets/mood/rude-beauty/villaggio.png`) | soggetto, palette, pennellata |
| 5 | la reference di stile approvata del tema, se c'è (protocollo scene: `villaggio`, `assalto-goblin`, `drago`, `aqueduct`; file in `src/assets/mood/`) | lo stile dei nostri dipinti; si allega solo se il tema coincide |

Una chat Gemini per barra. Mai allegare `hero-half-zones.png`: è solo per noi (ha scritte sopra).

## 3. Come descrivere l'immagine finita (senza numeri tecnici)

Gemini capisce le proporzioni rispetto a ciò che vede. Usiamo sempre le stesse parole:

- **la barra**: la fascia verde e oro dell'immagine 1;
- **l'altezza della barra**: il suo spessore, è l'unità di misura per sopra e sotto;
- **il taglio**: il punto in cui l'immagine 1 finisce, poco prima del centro della barra;
- **la fine della barra**: nella barra finita, a circa cinque sesti della larghezza della tela.

La barra finita, da sinistra a destra (vedi la golden reference). Tra parentesi il numero del
riquadro nell'allegato zones-clean — nell'immagine ogni riquadro è numerato e contiene una sagoma
grigia del tipo di contenuto:

1. **dal taglio a circa due terzi della barra** (riquadro 1, ciano): dentro la barra è ancora buio,
   la lacca diventa la parte in ombra della scena; solo sagome quasi nere nella foschia;
2. **a circa due terzi** (riquadro 2, giallo): affiora il **primo elemento**, ancora mezzo nell'ombra;
3. **l'ultimo terzo** (riquadro 3, rosso): il **soggetto**, pieno e illuminato;
4. **oltre la fine** (riquadro 6, viola): pennellate secche che si sfrangiano, per circa un'altezza di barra;
5. **sopra la barra**, dal taglio alla fine (riquadro 4, verde): l'elemento con un significato, al
   massimo mezza altezza di barra sopra il bordo, più alto a sinistra e più basso a destra;
6. **sotto la barra**, nell'ultimo quarto e poco oltre (riquadro 5, arancio): la massa pesante, al
   massimo un quarto di altezza di barra sotto il bordo.

## 4. Le regole (ognuna con la frase pronta per il prompt)

1. **Lascia stare la nostra metà.** *"Keep everything in image 1 exactly as it is: the emerald gem, the lacquered green panel and the gold lines — same shapes, same colours, same position. Do not redraw or decorate them."*
2. **Il buio continua nel buio.** Dopo il taglio la lacca diventa l'ombra della scena: niente salto da pannello scuro a foschia chiara. *"Right after the cut, the dark panel turns into the shadowed near part of the scene: almost black silhouettes in faint mist. No sudden jump from dark to bright."*
3. **Un primo elemento, poi tutto pieno.** *"At about two thirds of the bar, the first element emerges, still half in shadow. After it, everything is fully visible and lit."*
4. **Controluce.** *"The light comes from behind the scene (low sun, fire): near things are dark silhouettes with warm rim light."*
5. **Sopra: qualcosa con un significato, pieno, non trasparente.** È una conseguenza dell'evento o della vita della scena (fumo dell'incendio, proiettili, stendardi, ali, chiome, fumo dei camini). *"Above the bar, {TOP}. It is solid and clearly visible, not faded."*
6. **Sopra e sotto diversi e asimmetrici.** Sopra pennacchi morbidi di altezze diverse; sotto roccia netta. *"The top edge is soft and irregular, made of plumes of different heights — taller on the left, lower on the right. The bottom edge is crisp and heavy."*
7. **Sotto: una massa pesante che straborda.** Più grande e vicina del soggetto, verso destra. *"Below the bar, in its last quarter and a little beyond its end, {BOTTOM} spills over the bottom edge, bigger and nearer than the subject, at most a quarter of the bar height below it."*
8. **Le linee della cornice.** La linea alta entra dal taglio e viene inghiottita da ciò che sta sopra, intravista attraverso il fumo. La linea bassa (bordo d'oro, canale verde, linea d'oro sottile) corre pulita sotto la scena, che ci poggia sopra, finché arriva la massa pesante: lì finisce in una punta a foglia che sale e si assottiglia, con la coda sotto la massa. Dopo, niente cornice. *"The top gold line continues from the cut and is swallowed by what rises above the bar; it stays faintly visible through it, then disappears. The bottom line continues clean under the scene — gold edge, green channel, thin gold line, with no dark outline above or below — and the scene sits directly on it. Where the heavy mass begins, the bottom line ends in a leaf-shaped tip that curves upward and thins out, its tail hidden under the mass. After that there is no frame at all."*
9. **Destra: pennellate pergamena.** *"At the right end the painting frays into loose dry brushstrokes the colour of parchment, fanning slightly upward, going past the end of the bar by about one bar height. No straight edge, no vertical cut, no rectangle."*
10. **Proporzioni.** Il soggetto sta nell'ultimo terzo e non riempie tutta l'altezza. *"The subject is not oversized: it sits in the last third of the bar, as in image 2."*
11. **Colore.** Due famiglie in contrasto (caldo contro freddo) più il verde della lacca, e **un solo** accento saturo dove deve andare l'occhio. Niente arcobaleno, niente portali tondi, niente secondo medaglione.
12. **Profondità.** 3–4 piani con un salto di scala (primo piano grande, soggetto, lontano, cielo) e uno skyline scuro e frastagliato su cielo chiaro, leggibile anche piccolissimo.
13. **Qualcosa sta succedendo.** Anche la scena quieta ha un piccolo evento (fumo, uccelli, una luce).
14. **Fondo e testo.** *"Everything outside the painting is flat pure magenta #FF00FF: no gradient, no shadow on the magenta. No text, no letters, no logos anywhere."*
15. **Varietà.** Ogni barra sceglie 2–3 punti di rottura tra: sopra, sotto, fine destra, linea che diventa il materiale del tema (radici, rami, pietra). **La crepa nel pannello solo per eventi speciali** (incubo, interdimensionali).

## 5. Scheda da compilare prima di ogni prompt

Come nel protocollo delle scene di quest (skill `scene-author`): la scheda **deriva dalla fiction
dell'evento** (il testo dell'evento nel gioco), niente oggetti inventati, e il Director la approva
prima di scrivere il prompt.

| Campo | Cosa scrivere |
|---|---|
| Evento | nome e famiglia (pericolo / quest / neutrale) |
| Intensità | quieta / tesa / pericolo pieno |
| Soggetto (ultimo terzo, riquadro 3) | cosa e com'è illuminato |
| Primo elemento (due terzi, riquadro 2) | una sagoma riconoscibile che affiora |
| Sopra (significato, riquadro 4) | cosa sale sopra la barra e perché |
| Sotto (massa pesante, riquadro 5) | cosa straborda in basso a destra |
| Fine della linea bassa | punta a foglia, oppure radici/rami/pietra per variare |
| Fonte nella fiction | dove nel testo dell'evento stanno soggetto, sopra e sotto |
| Luce e palette | da dove viene la luce, le due famiglie, l'accento **con il nome di una gemma** (rubino, smeraldo, zaffiro, ambra…) |
| Un segno di vita | almeno uno, con il suo colore (corvi neri, muschio smeraldo, acqua turchese…) |
| Reference di stile | quale delle approvate, se il tema coincide |
| Rotture scelte | 2–3 tra sopra / sotto / destra / linea che cambia materiale / crepa (solo speciali) |

## 6. Prompt base

Si compila sostituendo i campi tra graffe. Il primo messaggio della chat è questo, con i tre allegati.

```text
Image 1 is the left part of our game HUD bar on flat magenta. Image 2 (the golden reference) shows exactly how the finished bar must look on the right side: the scene, the way it rises from the dark panel, how it overflows above and below, and how it frays into brushstrokes at the end. Use image 2 as the model for everything to the right of the cut, but keep OUR bar from image 1: do not copy the gem, the ornate frame or the text of image 2. Image 3 is a layout guide for the right side: six numbered coloured frames show exactly where each part goes, and the faint grey shape inside each frame marks the kind of content for that spot. Frame 1 (cyan, inside the bar right after the cut) is the near-dark start; frame 2 (yellow, inside the bar) is the first element emerging, still half in shadow; frame 3 (red, inside the bar) is the fully lit subject; frame 4 (green, above the bar) is the meaningful element rising over the top edge; frame 5 (orange, below the bar) is the heavy mass spilling under the bottom edge; frame 6 (violet, at the right end) is the dry brushstrokes. The frames, the numbers and the grey shapes are guides, not content: never paint them. {SOURCE_LINE}

Keep everything in image 1 exactly as it is: the emerald gem, the lacquered green panel and the gold lines — same shapes, same colours, same position. Do not redraw or decorate them. Continue the bar to the right of the cut on the same canvas; the finished bar ends at about five sixths of the canvas width.

The scene: {SCENE}.

From left to right:
- Right after the cut, the dark panel turns into the shadowed near part of the scene: almost black silhouettes in faint mist. No sudden jump from dark to bright.
- At about two thirds of the bar, the first element emerges, still half in shadow: {FIRST}.
- In the last third of the bar, the subject, fully visible and lit: {SUBJECT}. It is not oversized, as in image 2.
- At the right end the painting frays into loose dry brushstrokes the colour of parchment, fanning slightly upward, going past the end of the bar by about one bar height. No straight edge, no vertical cut, no rectangle.

Above the bar, from the cut to the end: {TOP}. It is solid and clearly visible, not faded, rising at most half the bar height above the bar. The top edge is soft and irregular, made of plumes of different heights — taller on the left, lower on the right.

Below the bar, in its last quarter and a little beyond its end: {BOTTOM} spills over the bottom edge, bigger and nearer than the subject, at most a quarter of the bar height below it. Its edge is crisp and heavy. Top and bottom must look different and asymmetric.

The frame lines: the top gold line continues from the cut and is swallowed by what rises above the bar; it stays faintly visible through it, then disappears. The bottom line continues clean under the scene — gold edge, green channel, thin gold line, with no dark outline above or below — and the scene sits directly on it. Where the heavy mass begins, the bottom line {LINE_END}. After that there is no frame at all.

Light and colour: {LIGHT}. Depth in 3-4 planes with a jump in scale: a big near foreground, the subject, the far background, the sky; a dark jagged skyline against a brighter sky, readable even when the bar is shown very small. One small saturated accent only: {ACCENT}. A small sign of life: {LIFE}.

Style: our hand-painted style — broad oil brushwork with thick impasto, Jaime Jones-like confident strokes, Rude Beauty palette.{STYLE_REF_LINE}

Everything outside the painting is flat pure magenta #FF00FF: no gradient, no shadow on the magenta. No text, no letters, no logos anywhere. No second medallion, no round portal, no rainbow light, no new decorative frame.
```

`{SOURCE_LINE}` se c'è un dipinto sorgente: *"Image 4 is our painting: use its subject, palette and brushwork."* — altrimenti si toglie.
`{STYLE_REF_LINE}` se è allegata la reference di stile: *" Image 5 is our approved style reference: match its brushwork and colour handling, not its content."* — altrimenti si toglie.
`{ACCENT}` va scritto con il nome di una gemma (es. *"ruby red banners"*), `{LIFE}` con il colore (es. *"black crows circling the smoke"*).
`{LINE_END}` di base: *"ends in a leaf-shaped tip that curves upward and thins out, its tail hidden under the mass"*.

**Secondo messaggio, nella stessa chat** (serve per pulire bordi e fumo):

```text
Same image, change nothing else: replace only the magenta background with flat pure black #000000.
```

## 7. Correzioni

- **Nella stessa chat** (edit sull'immagine appena fatta): colori, un dettaglio, togliere un oggetto,
  rendere più pieno l'elemento sopra, scurire l'inizio. Una correzione per messaggio.
- **Chat nuova** (gli edit non spostano la geometria): immagine troppo alta o larga, soggetto troppo
  grande, metà sinistra ridisegnata, scena chiusa in un riquadro, linea bassa che continua sotto la
  massa.

Frasi pronte:
- *"Keep everything else; make what rises above the bar fully solid, not faded."*
- *"Keep everything else; the part right after the cut must be almost black, like the panel."*
- *"Keep everything else; the bottom line must end in the leaf-shaped tip under the heavy mass, with no piece of line after it."*
- *"Keep everything else; remove the dark outline above and below the bottom gold line."*

## 8. Esempi compilati

### A. Assedio al castello — pericolo

- `{SCENE}`: *a castle under siege at sunset, a burning town on the hills behind it*
- `{FIRST}`: *the dark silhouette of a wooden siege tower*
- `{SUBJECT}`: *the castle walls and towers with red banners, lit from behind by the sunset*
- `{TOP}`: *the burning town and thick smoke columns, with flaming projectiles arcing across the sky*
- `{BOTTOM}`: *rubble and a broken palisade with a battered shield bearing a red cross, leaning in front*
- `{LINE_END}`: base (punta a foglia sotto le macerie)
- `{LIGHT}`: *backlit by the setting sun and the fires: warm orange fire against cool grey smoke and stone*
- `{ACCENT}`: *the ruby red of the banners and of the shield*
- `{LIFE}`: *black crows circling the smoke*

### B. Villaggio — nessun evento (quieto)

- `{SOURCE_LINE}`: con `villaggio.png`
- `{SCENE}`: *our frontier village in a mountain valley at the end of the day, calm*
- `{FIRST}`: *the dark silhouette of a timber fence and a hay cart*
- `{SUBJECT}`: *timber-and-stone houses with golden thatched roofs, the jagged peaks behind*
- `{TOP}`: *the jagged peaks breaking the top edge and chimney smoke drifting up and to the right, a few birds*
- `{BOTTOM}`: *a small waterfall falling over big wet rocks*
- `{LINE_END}`: base
- `{LIGHT}`: *low warm sun behind the peaks, cool teal shadows, the azure sky of image 3; quieter and less saturated than a danger scene*
- `{ACCENT}`: *one amber lit window*
- `{LIFE}`: *a few white birds rising from the valley, turquoise water in the stream*

### C. Incursione goblin nella foresta — pericolo (variante della linea)

- `{SCENE}`: *a goblin war band moving through a dark old forest*
- `{FIRST}`: *a twisted tree trunk in silhouette*
- `{SUBJECT}`: *goblin banners and torches among the trees, a crude war totem*
- `{TOP}`: *the dense canopy breaking the top edge, crows taking flight*
- `{BOTTOM}`: *thick roots and mossy stones*
- `{LINE_END}`: *turns into roots that wrap around it and sink into the ground under the heavy mass*
- `{LIGHT}`: *cold moonlight behind the trees, warm torchlight in the middle*
- `{ACCENT}`: *the amber flames of the torches*
- `{LIFE}`: *emerald moss on the roots, black crows*
- Reference di stile: `assalto-goblin` (allegato 4)

### D. Frattura interdimensionale — evento speciale (crepa ammessa)

Uguale al prompt base, più questa riga dopo *"From left to right"*:
*"This is a special event: a thin luminous crack runs from the scene into the dark part of the panel, as if the panel itself were breaking. Keep it thin and sharp, no glow flooding the panel."*

- `{SCENE}`: *ruins split by a rift in the air, fragments of stone floating*
- `{FIRST}`: *a broken arch in silhouette*
- `{SUBJECT}`: *the rift: a narrow vertical tear of cold light among the ruins (not a round portal)*
- `{TOP}`: *floating stone fragments drifting upward*
- `{BOTTOM}`: *cracked crystal shards and rubble*
- `{LIGHT}`: *cold light from the rift against dark warm stone*
- `{ACCENT}`: *the sapphire light of the rift*
- `{LIFE}`: *pale moths drifting toward the light*

## 9. Controlli automatici (stesso protocollo delle quest, profilo «barra hero»)

Gli stessi due controlli delle scene di quest, con un profilo tarato per la barra. Il profilo delle
quest bocerebbe anche la golden reference, che è buia per metà apposta.

1. **Prima di inviare il prompt** — deve dare `PASS`:

```bash
python3 scripts/check-scene-prompt.py --profile hero-bar prompt.txt
```

Controlla stile, accento con nome di gemma, segno di vita con colore, piani di profondità, niente
termini vietati, e tutte le frasi della guida (metà sinistra intatta, golden reference come modello,
inizio quasi nero, primo elemento, sopra, sotto, linea bassa, pennellate pergamena, magenta, niente
testo).

2. **Su ogni immagine ricevuta (versione magenta)** — deve dare `PASS`:

```bash
python3 scripts/check-scene-art.py --profile hero-bar --template .mw/specs/composition-system/half/hero-half-template-magenta.png immagine.png
```

Giudica solo il soggetto (ultimo terzo della barra) con soglie tarate sulla golden reference, il
fondo magenta pulito, e che la metà sinistra non sia stata ridisegnata (se fallisce: chat nuova).

## 10. Controllo a occhio prima di accettare un'immagine

Si guarda l'immagine e la si confronta con la golden reference. Se un punto fallisce si corregge
(§7); i punti 1, 6, 7 e 10 falliti vogliono una chat nuova.

1. Metà sinistra identica all'immagine 1 (gemma, pannello, linee).
2. Nessuna scritta.
3. Fondo magenta pulito, senza sfumature né ombre.
4. Dopo il taglio buio vero, senza gradino.
5. Primo elemento a due terzi, mezzo in ombra; dopo tutto pieno.
6. Sopra: elemento con significato, pieno, pennacchi irregolari più alti a sinistra, non oltre mezza altezza di barra.
7. Sotto: massa pesante nitida verso destra, non oltre un quarto di altezza di barra.
8. Linea alta inghiottita da ciò che sta sopra; linea bassa pulita, senza orlo scuro, che finisce a foglia sotto la massa; dopo nessuna cornice.
9. Destra: pennellate secche pergamena, nessun taglio dritto.
10. Soggetto non troppo grande, nell'ultimo terzo.
11. Un solo accento di colore, niente secondo medaglione.
12. Seconda versione su nero con la stessa composizione.

## 11. Dopo (lato nostro)

La metà sinistra si rimette identica e la giuntura si sfuma nel tratto buio, dove uno scarto di
qualche pixel non si vede. Poi: ritaglio alla misura di /game, verifica a misura reale e zoom ×2, e i
marker del Director per le correzioni (`public/tools/hero-markers/`). **Da fare**: lo script di
post-produzione per questa strada (oggi `scripts/plan138/build-hero-layers.py` lavora sul solo
dipinto, senza linee generate). Le misure tecniche stanno in
`.mw/specs/composition-system/half/hero-half-geometry.json` (generato da
`scripts/plan138/build-hero-half-template.py`), non nei prompt.

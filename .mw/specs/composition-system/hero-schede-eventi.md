# Schede-scena — barre hero degli eventi reali

Stato: **bozza 2026-11-28, da approvare** (guida `hero-prompt-guide.md` §5:
la scheda deriva dalla fiction dell'evento e il Director la approva prima
del prompt). Una scheda = una barra = una chat Gemini.

> 2026-11-30 (PLAN-138 r021): il campo «Fine della linea bassa» non serve più (la linea è
> del body battezzato, sempre uguale). «Primo elemento» = a un terzo della fascia della
> forma, «Soggetto» = metà destra della fascia. Prompt compilati da queste schede in
> `.mw/specs/hud-eventi/sagoma/gemini/prompts/`.

Fiction di origine (chiavi `idleVillage` it-IT, `public/locales/it-IT/idleVillage.json`):
gli eventi mostrati dalla barra sono `gameFrame.events.fixtures.*`
(`invasion`, `wolves`, `expedition`, `granary`, `harvest`, `caravan` —
montati in `game-frame.tsx`/`game-frame-pixi.tsx`) più lo stato vuoto
`gameFrame.events.empty`. Per `invasion` la fiction completa è in
`world.goblinInvasion.warTable` (description, parchmentDescription,
scoutReport).

Domanda aperta (non blocca queste schede): una barra per evento o per tipo?
Le fiction qui sotto sono per evento; `wolves` e `invasion` sono entrambi
«threat» ma scene diverse — servono due barre comunque.

## Vietato (vale per tutte le schede)

- Volti o anatomia leggibili: figure solo come sagome di massa distanti.
- Testo, lettere, loghi; cornici nuove, secondi medaglioni, portali tondi,
  luce arcobaleno.
- Fango/terra rivoltata descritta come scavata (T-19): terreno come muschio,
  radici, sassi, stoppie.
- Elementi non presenti nella fiction: niente creature o oggetti inventati.

---

## 0. VUOTO — «Nessun evento all'orizzonte» (quieto)

| Campo | |
|---|---|
| Evento | stato vuoto della barra; famiglia neutrale (gemma smeraldo) |
| Intensità | quieta — non deve essere l'elemento più rumoroso della banda |
| Soggetto (ultimo terzo) | case di legno e pietra con tetti dorati di paglia, le vette frastagliate dietro, in luce piena di fine giornata |
| Primo elemento (due terzi) | sagoma scura di una staccionata di legno e un carretto da fieno, mezza nell'ombra |
| Sopra (significato) | le vette che spezzano il bordo alto e il fumo dei camini che va su a destra, pochi uccelli — la vita quieta del villaggio |
| Sotto (massa pesante) | una piccola cascata che cade su grandi rocce bagnate |
| Fine della linea bassa | punta a foglia che sale e si assottiglia, coda sotto le rocce |
| Fonte nella fiction | `gameFrame.events.empty` («Nessun evento all'orizzonte.») → il villaggio del giocatore in pace; dipinto sorgente `src/assets/mood/rude-beauty/villaggio.png` |
| Luce e palette | sole basso caldo dietro le vette contro ombre teal fredde + verde lacca; accento: **una finestra ambra** accesa |
| Un segno di vita | uccelli bianchi che salgono dalla valle; acqua turchese del ruscello |
| Reference di stile | `villaggio` — è l'allegato 3 (sorgente) e coincide con la ref approvata |
| Rotture scelte | sopra (vette + fumo), sotto (cascata), destra (pennellate) |

## 1. INVASION — «L'orda goblin raggiunge il villaggio» (pericolo)

| Campo | |
|---|---|
| Evento | invasion; famiglia pericolo (gemma rossa/ambrata) |
| Intensità | pericolo pieno |
| Soggetto (ultimo terzo) | l'avanguardia goblin in marcia: stendardi grezzi, torce accese, un totem da guerra scuro — pieni e illuminati dal calore delle torce |
| Primo elemento (due terzi) | un tronco contorto in sagoma scura con uno stendardo goblin piantato |
| Sopra (significato) | corvi neri che si alzano in stormo dalla boscaglia e il fumo delle torce — il disturbo provocato dalla marcia |
| Sotto (massa pesante) | radici spesse e sassi muschiosi del margine del bosco |
| Fine della linea bassa | la linea diventa radici che la avvolgono e affondano sotto la massa |
| Fonte nella fiction | `fixtures.invasion`; `warTable.description` («Un esercito goblin sta marciando verso le tue terre»); `scoutReport` («massiccia avanguardia goblin che marcia dalle Distese del Nord») |
| Luce e palette | luce fredda nordica dietro gli alberi contro il calore ambra delle torce; accento: **fiamme ambra** delle torce |
| Un segno di vita | corvi neri in volo; muschio smeraldo sulle radici |
| Reference di stile | `assalto-goblin` (allegato 4, tema coincide) |
| Rotture scelte | sopra (corvi + fumo), sotto (radici e sassi), linea → radici |

## 2. WOLVES — «Lupi avvistati vicino al bosco antico» (pericolo)

| Campo | |
|---|---|
| Evento | wolves; famiglia pericolo |
| Intensità | tesa — minaccia quieta, non battaglia |
| Soggetto (ultimo terzo) | tre-quattro lupi in filo al limitare del bosco antico, il capobranco fermo con la testa alta, in controluce |
| Primo elemento (due terzi) | un grande tronco di quercia antica in sagoma, coperto d'edera |
| Sopra (significato) | la chioma scura del bosco antico e uccelli che si alzano spaventati — il segno che qualcosa si muove |
| Sotto (massa pesante) | un tronco caduto coperto di muschio e felci |
| Fine della linea bassa | punta a foglia sotto il tronco caduto |
| Fonte nella fiction | `fixtures.wolves` («Lupi avvistati vicino al bosco antico») |
| Luce e palette | giorno freddo in foschia, argento e teal; controluce sui lupi; accento: **gli occhi ambra** del capobranco |
| Un segno di vita | corvi neri nella chioma; felci pallide sul tronco |
| Reference di stile | nessuna delle quattro approvate coincide → due allegati soli |
| Rotture scelte | sopra (chioma + uccelli), sotto (tronco caduto) |

## 3. EXPEDITION — «La spedizione torna dal nord» (positivo)

| Campo | |
|---|---|
| Evento | expedition; famiglia neutrale/positiva (gemma smeraldo) |
| Intensità | quieta |
| Soggetto (ultimo terzo) | la spedizione sulla strada di crinale: figure piccole con animali da soma e un vessillo zaffiro, in luce piena |
| Primo elemento (due terzi) | una pietra miliare (cairn) in sagoma scura sul ciglio della strada |
| Sopra (significato) | le vette del nord che spezzano il bordo; uccelli in volo — il ritorno a casa |
| Sotto (massa pesante) | un costone roccioso con ghiaione e arbusti |
| Fine della linea bassa | punta a foglia sotto il costone |
| Fonte nella fiction | `fixtures.expedition` («La spedizione torna dal nord») |
| Luce e palette | luce bassa del nord, distanze blu fredde contro il calore dorato della valle di casa; accento: **vessillo zaffiro** |
| Un segno di vita | uccelli bianchi in volo; fiori bianchi alpini sul costone |
| Reference di stile | nessuna approvata coincide; sorgente candidata `rude-beauty/marcia-crinale.png` (allegato 3, se il Director la vuole) |
| Rotture scelte | sopra (vette + uccelli), sotto (costone) |

## 4. GRANARY — «Granaio completato» (positivo/lavoro)

| Campo | |
|---|---|
| Evento | granary; famiglia neutrale/lavoro (smeraldo) |
| Intensità | quieta |
| Soggetto (ultimo terzo) | il granaio nuovo: struttura di legno fresco dorato con il tetto appena finito, sacchi di grano alla porta |
| Primo elemento (due terzi) | una catasta di travi e pali del ponteggio in sagoma scura — i resti del cantiere |
| Sopra (significato) | il colmo del tetto che supera il bordo e colombe che vi si posano, paglia che vola nel vento — il lavoro appena finito |
| Sotto (massa pesante) | travi, fascine di paglia e la fondazione di pietra |
| Fine della linea bassa | punta a foglia sotto le travi |
| Fonte nella fiction | `fixtures.granary` («Granaio completato») |
| Luce e palette | luce calda del raccolto, legno ambra contro ombra fresca; accento: **grano dorato** |
| Un segno di vita | passeri bruni che beccano il grano; covoni dorati |
| Reference di stile | `villaggio` (allegato 4, tema edilizio rurale coincide) |
| Rotture scelte | sopra (colmo + colombe), sotto (travi e paglia), destra (pennellate) |

## 5. HARVEST — «Raccolto di grano pronto» (positivo)

| Campo | |
|---|---|
| Evento | harvest; famiglia neutrale/positiva |
| Intensità | quieta |
| Soggetto (ultimo terzo) | un campo di grano dorato con covoni fasciati, l'orlo del villaggio lontano dietro |
| Primo elemento (due terzi) | un covone (pagliaio) in sagoma scura |
| Sopra (significato) | rondini che saettano e pula dorata che si alza nell'aria calda |
| Sotto (massa pesante) | stoppie tagliate con un cesto di vimini e una falce appoggiati |
| Fine della linea bassa | punta a foglia sotto le stoppie |
| Fonte nella fiction | `fixtures.harvest` («Raccolto di grano pronto») |
| Luce e palette | sole dorato del pomeriggio, campo caldo contro colline lontane fredde; accento: **papaveri vermiglio** nel grano |
| Un segno di vita | passeri bruni; papaveri rossi |
| Reference di stile | `villaggio` (allegato 4, tema rurale coincide) |
| Rotture scelte | sopra (rondini + pula), sotto (stoppie e cesto), destra (pennellate) |

## 6. CARAVAN — «Arriva una carovana di mercanti» (visita, positivo)

| Campo | |
|---|---|
| Evento | caravan; famiglia visita/neutrale (smeraldo) |
| Intensità | quieta |
| Soggetto (ultimo terzo) | la carovana sulla strada: carri coperti, bestie da soma e pennoni rubino, in luce piena |
| Primo elemento (due terzi) | una pietra miliare al ciglio della strada in sagoma scura |
| Sopra (significato) | pennoni e stendardi della carovana che superano il bordo e la polvere dorata della strada — il movimento dell'arrivo |
| Sotto (massa pesante) | una ruota di carro con casse appoggiate, in primo piano |
| Fine della linea bassa | punta a foglia sotto la ruota |
| Fonte nella fiction | `fixtures.caravan` («Arriva una carovana di mercanti») |
| Luce e palette | mattina calda, polvere dorata contro ombre fresche del mattino; accento: **pennoni rubino** della carovana |
| Un segno di vita | uccelli bianchi che seguono la carovana; fiori bianchi di bordovia |
| Reference di stile | nessuna approvata coincide; sorgente candidata `rude-beauty/viaggio-andata.jpg` (allegato 3, se il Director la vuole) |
| Rotture scelte | sopra (pennoni + polvere), sotto (ruota e casse), destra (pennellate) |

---

## Note di varietà

Le due barre «pericolo» si distinguono: invasion = guerra in marcia (caldo
torce contro freddo nordico, linea → radici), wolves = minaccia quieta
(argento-teal, occhi ambra). Le quattro positive restano distinte per
soggetto e accento (zaffiro expedition, dorato granary, vermiglio harvest,
rubino caravan) — mai la stessa formula due volte (regola 15 della guida).

Ordine di produzione proposto (un prompt alla volta, una chat per barra):
**0 VUOTO** (ha il sorgente `villaggio.png` e chiude lo stato più visibile)
→ **1 INVASION** (l'unico evento guidato dallo stato di gioco reale) →
poi le altre cinque. Dopo ogni immagine: gate `check-scene-art.py
--profile hero-bar --template …/hero-half-template-magenta.png` + lettura
a occhio §10 prima della successiva.

---
id: PLAN-137
status: in_progress
request: R-392
date: 2026-11-26
documentation_impact: REQUIRED
documentation_targets: plans/INDEX.md, RICHIESTE.md, .mw/specs/hud-real/refs/REGISTERED.md, src/docs/docs/design/hud_component_guide.md, src/docs/docs/idle_village/COMPONENT_MASTER_INDEX.md
---

# Night 11: portare la HUD, non sostituire il gioco con una schermata

**Autorità.** «Mappa fantasy strategica di Night 11.png è il nuovo mockup d riferimento x la HUD.» Originale esterno, conservato senza trasformazioni: [Night 11](../.mw/specs/hud-real/refs/ref-hud-night-11.png), 1672×941, SHA-256 `27a4ec7b8e1ed7dcc679d2bb6e830fc0af9f13039624b4ebc3ba8a434ed3e271`.
`visual-fork: skipped — riferimento esplicito R-392 per Voce, trio, forma nav, socket, luna, allarme e composizione dell'orizzonte; eccezione esplicita: smalto della nav dalla nav di progetto, non da Night 11 — puntatore: .mw/specs/hud-real/refs/ref-hud-night-11.png` Non autorizza nuove destinazioni nav, POI, un nuovo pannello Quest/Eventi/Reports o una nuova economia. Le decisioni stash qui sotto NON sono battezzate.

**Dipendenze.** Nel perimetro World Surface del master plan (`src/docs/docs/MASTER_PLAN.md`, `DESIGN_PILLARS.md` §1). PLAN-124 mantiene roster e stash separati; PLAN-136/R-391 resta la base funzionale. Night 11 sostituisce il *look* del socket Eventi, non le regole di chiusura, capacità o filtro. Conservare i pezzi v1: nuovi ID versionati secondo PLAN-130/131. Dal 2026-11-27 tutto ciò che sta dentro la mappa (bordo nord, cielo, scia sul mare, villaggio, idee ambientali) appartiene a [PLAN-135 §17–§18](../src/docs/docs/plans/PLAN-135-game-map-apron-outpaint.md): questo piano resta solo HUD.

**Confine Eventi proposto.** R-386 è il proprietario del componente Eventi — barra speculare al Tempo, pannello aperto, filtri, righe, animazione e semantica gemma. PLAN-137 non lo ridisegna e non copia la lista verticale *Quests/Events/Reports* del mockup. Nel perimetro di questo plan entrano solo le migrazioni trasversali già richieste («ovunque»): inventario dei suoi socket, compatibilità del nuovo stile selezionato, verifica del top chrome montato e aggiornamento dei contratti se cambia la pittura. Funzionalità, struttura del pannello e restante chiusura di R-386 restano lavoro secondario/separato; nessuna forchetta Events dentro Night 11.

## Stash: cosa cambia davvero e cosa propongo di portare

Confronto a vista fra l'originale e il [ritaglio `/game` di PLAN-136](../test-results/plan136-stash-round-sockets/witness-game-stash-panel.png), non con il vecchio stash pre-136. Sono due scale diverse: si confrontano proporzioni e gerarchia, non pixel assoluti. In entrambi: titolo in testata, cinque colonne, celle vuote scure con riflesso diagonale, quantità in basso a destra, nessuna didascalia sotto. Non sono novità.

| ID | Oggi → Night 11 | Proposta al Director |
|---|---|---|
| S1 | Piccolo forziere scuro dentro l'angolo → forziere caldo, volumetrico, sporgente sotto la testata, con stella laterale | **Portare** il forziere come pezzo indipendente, senza coprire titolo o prima cella. |
| S2 | Bordo e angoli scuri relativamente uniformi → oro inciso sottile sui lati, punte più pronunciate, accenti smeraldo, gemma blu al centro del piede | **Portare** lati e angoli. Votare la gemma separatamente: propongo sì, senza farne un pulsante. |
| S3 | Fondo verde marezzato e fascia vuota ampia al piede → campo più liscio petrolio, separatore sottile sotto la testata, piede corto | **Portare** separatore e piede corto; **attenuare**, non eliminare, la materia del nostro fondo. |
| S4 | Titolo compatto, filtri piccoli a destra → titolo serif più presente, fila leggibile di cinque glifi (tutti, spada, scudo, fiala, stella) | **Portare** gerarchia e leggibilità. **Non** dedurre cinque categorie dall'illustrazione; mappare solo filtri reali. Il nuovo stile dei socket è già deciso. |
| S5 | Micro-pennant legato al filtro attivo → bandiera/nastro smeraldo con punta oro | **Ruling Director 2026-11-27:** portare come **ornamento statico centrale**. La bandiera resta ferma, non segue il filtro e non è correlata al suo highlight/selezione. |
| S6 | X grande in testata → nessuna X visibile nel mockup | **Tenere la X** di R-391, aggiornata nel nuovo stile. Non sacrificare l'uscita per somiglianza grafica. |
| S7 | Alcove con bordo oro spesso e acceso → filetto bronzo/oro sottile, angoli smussati, più spazio agli oggetti | **Portare** il filetto a riposo; conservare hover/focus e riempimento delle celle vuote. Non cuocere gli slot nel fondale. |
| S8 | Icone piccole e quantità minute → oggetto protagonista con conteggio avorio ben leggibile | **Portare** scala ottica, contrasto e margine numero; **tenere** asset, quantità, tooltip e dati reali. Verificare conteggi a più cifre. |
| S9 | Griglia concentrata in alto con molto fondo residuo → tre righe distribuite nel corpo, margini più equilibrati | **Portare** il ritmo, non una griglia fissa 5×3. Scroll laterale solo su overflow reale; filtri e close restano fermi. |

Gate stash: per ogni riga (e per i sottopezzi separabili di S2/S3), proporre crop attuale/target e prova sul componente alla stessa scala, in tavole 2×2; registrare **porta / tieni attuale / riprova**. Una riga senza ruling resta attuale. Il gate non blocca i sette interventi già diretti. Ruling già registrato: **S5 = bandiera statica centrale, ornamento indipendente dal filtro** (Director 2026-11-27).

## Sequenza esecutiva

1. **Fissare il prima e la provenienza.** Da `/game` headless, ricatturare HUD notte/giorno e stash aperto dal worktree che si implementerà. Inventario dei controlli realmente montati (inclusi menu e pannelli aperti, roster, eventi, Time, X e varianti fuori `SkinScope`): owner, stato, asset dipinto o controllo vivo, migrazione prevista. Inventariare separatamente comandi tondi, CTA con testo e superfici speciali: nessuna esclusione silenziosa da «ovunque». Bloccare coordinate dei crop, regioni materiali e condizioni dei witness prima di produrre asset.
2. **Socket prima dei consumatori.** Da filtro griglia acceso e glifi inattivi di Night 11 estrarre corpo neutro, ring e maschera glifo separati. Conservare un solo preset/primitivo condiviso; niente bagliore impresso sull'icona. Off = bordo bronzo vecchio, non oro acceso; selected = ring oro definito, luce *nel glifo* e alone esterno. Hover/focus distinguibili dalla selezione; disabled leggibile; un comando momentaneo non resta selezionato. Prima scheda stati in `/hud-lab`, poi migrazione di ogni riga dell'inventario su `/game`, incluse le X e i controlli dipinti da neutralizzare. Sullo stash in questa fase cambiano solo i controlli già decisi.
3. **Chrome inferiore.** Voce (`HudRealVoce`): estrarre ritratto di profilo con corona, arco oro e drappo con albero; alpha pulito anche sui capelli, senza fogliame/mappa rettangolare. Busto persistente, messaggio live separato, dismiss/riapertura invariati. Trio (`data-hud-corner`): la capsula orizzontale a tre dischi all'estremo inferiore destro, **non** la lista verticale sopra. Riprendere sagoma, filetto e ritmo; conservare menu, Director condizionale, mostra/nascondi HUD e scorciatoie, senza fingere che un pin sia il comando Director. Testare due e tre pulsanti e recupero a HUD nascosta. Navbar (`HudRealNav`): estremità fogliate affusolate, sedi tonde e medaglione-città centrale dominante. Separare smalto da oro/gemme; usare lo **smalto smeraldo della nav esistente** (campione prima della sostituzione: `context/mockup-pipeline-profile.md`, mediana Lab 18,7 / −19,1 / 4,7), non la lacca petrolio né una schiarita su tutta la barra. Conservare destinazioni, label accessibili, locked e active, anche se il mockup mostra meno testo.
4. **Chrome superiore.** Time: derivare proprio il disco con falce luminosa e stelle in alto a sinistra, non un'icona equivalente; sostituire il livello `moonUrl` nelle geometrie usate (slim e normale), non sole, cornice, clock o controlli. Risorse (`HudRealResources`): usare il segnale esistente `item.tone === 'danger'`; sostituire il trattamento allarme con una riga rossa sotto **la sola cella in pericolo** e triangolino rosso a destra. Valore, capacità e descrizione localizzata restano vivi. Nessuna soglia dedotta da `0/27`: a parità di cifra è il view model che decide. Provare entrata, uscita, due risorse in pericolo e layout compatto senza sovrapposizioni.
5. **Stash deliberato.** Applicare soltanto il sottoinsieme approvato S1–S9 sulla base PLAN-136. Prima il frame scalabile e il fondo, poi testata, celle e quantità; niente modifica a inventario, assegnazione, drag o ledger. Riutilizzare gli stessi pezzi e gli stessi stati del passo 2.
6. **Mappa, orizzonte nord, cielo e scia sul mare → [PLAN-135 §17–§18](../src/docs/docs/plans/PLAN-135-game-map-apron-outpaint.md)** (ruling Director 2026-11-27: PLAN-137 resta solo HUD).
7. **Montaggio e accettazione.** Usare pipeline PLAN-127/128 `mw-slice-run` per ogni superficie dipinta: crop/ricetta/hash → pezzi candidati → prova isolata → montaggio reale. Non sostituire i golden precedenti; promuovere per pezzo dopo confronto. Niente CSS di pagina o testi rasterizzati. Ogni fase può tornare al pezzo precedente senza migrazioni di salvataggi.

## Contratto di chiusura dell'implementazione

### Critica della tavola (parte HUD) e idee da provare, non nuovi impegni

Le voci di mappa (luce della tavola, candidati non celesti) sono in PLAN-135 §18.

- Lo stesso oro acceso incornicia montagne di bottino, POI, navbar e stato senza eventi. Tenere l'oro come materiale; riservare il picco di contrasto al bersaglio attivo. Test pratico: con stash aperto e pane in pericolo, riesco a trovare l'allarme prima della gemma centrale della nav?
- Il rosso del contatore Quest compete col rosso del pane a zero. Proposta da deliberare: ceralacca o avorio per un conteggio ordinario, rosso + triangolo per un rischio reale. «Nothing on the horizon» e «Next Event in 1 day» meritano una distinzione esplicita tra *adesso* e *in arrivo*: nessun cambio automatico al feed.

### Idee HUD dal censimento 2026-11-26

Il resto del censimento (principio di reattività della mappa, scarti, faro, candidati di mappa) è in PLAN-135 §18.

1. **Quadrante Time come miniatura della ruota** (produzione): il quadrante mostra in piccolo lo stesso arco di cielo dipinto che gira a nord — un solo asset a due scale, il giocatore impara a leggere l'ora in entrambi i posti. *Dipende dalla ruota del cielo, oggi parcheggiata (PLAN-135 §17.6).*
2. **Stato di quiete della HUD** (produzione): dopo N secondi senza input, oro e gemme scendono del 10–15% di luminanza e il mondo guadagna contrasto relativo. È reattivo all'attività del giocatore, non decorativo. Da tarare in lab; reduced-motion = nessuna transizione.
7. **Rito del cambio giorno** (lab): al passaggio di giorno il numero si aggiorna con un micro-rituale di 1–2 s (incisione sulla placca, eventuale riga di Voce); mai un pop-up. È legato al clock di gioco, non decorazione.
11. **Voce illuminata dalla fase del giorno** (da deliberare): filo di luce sul solo ritratto col colore della fase. CONFLITTO: il piano esclude di illuminare i pannelli HUD — serve ruling esplicito del Director, limitato al ritratto.

## Battesimo operativo autonomo (2026-11-27, notte del Director)

Il Director ha autorizzato l'esecuzione senza ulteriori domande dopo la critica multi-AI. Per evitare che il piano resti un catalogo di micro-gate, questa esecuzione battezza un primo incremento di produzione stretto e verificabile:

1. **Contratto di reattività.** In produzione entrano solo effetti `clock-driven` o `state-driven`. Nebbia, aurora, cometa, pioggia di stelle, eclissi, faro, rito del cambio giorno e Voce illuminata restano `lab-only/deferred`: nessun fenomeno raro entra in questo incremento. Il cielo nord è ammesso perché è il clock stesso, non decorazione ambientale.
2. **Stato socket prima dei consumatori.** Il primo incremento chiude la matrice minima round/square: rest, hover, press, selected, focus, disabled; `selected` non è affidato al solo colore/glow — ha anche un segno geometrico di ridondanza (linguetta/pennoncino). Hover e focus restano stati distinti. Gli asset mancanti vengono derivati dal socket neutro già battezzato, senza cuocere glifi o bagliori nelle icone.
3. **Gerarchia/luminanza.** Il rosso resta riservato al pericolo reale: la cella risorsa `tone=danger` riceve filetto vermiglio, underline e triangolo non cromatico; il testo/trend resta vivo e localizzato. L'oro ordinario non compete col pericolo. Lo stato di quiete HUD è solo attenuazione luminosa (10–15%) dei chrome non critici dopo inattività, disattivata in reduced-motion; mai scomparsa di allarmi o contenuto.
4. **Un solo clock.** La miniatura del quadrante Time e la ruota del cielo usano la stessa frazione continua del ciclo giorno+notte (`continuousDayFraction`), mai due fasi divergenti. La pausa le ferma entrambe perché entrambe derivano dal tick di gioco. (La ruota del cielo è parcheggiata: PLAN-135 §17.6; il clock condiviso col quadrante resta qui.)
5. **Cielo nord.** Spostato in PLAN-135 §17 (ruling 2026-11-27: nord a mare per ora, cielo serale opzionale §17.6).
6. **Incremento 1, non riduzione del mandato.** La sostituzione pittorica integrale di Voce/nav/trio e il rifacimento S1–S9 dello stash non sono chiusi nel primo incremento e restano lavoro obbligatorio successivo. Reframe della mappa, cielo e gate villaggio: PLAN-135 §17–§18.
7. **Accettazione.** Oltre ai test di unità/contract, la prova occhio headless deve mostrare `/game` a 1672×941 (viewport del mockup) in giorno/notte, più 1280×720 e 1440×900. Le catture devono essere lette inline; nessuna conclusione percettiva solo da diff o metriche.

## Verifiche comuni

- **Stato (blocking):** test permanenti red-first sulle superfici toccate: filtri/pressione e chiusura da tastiera, indice di copertura dei controlli, zero allarmi sui non-danger e rimozione al recupero, cambio sole/luna senza salto del clock, click/riapertura Voce, destinazioni/shortcut, quantità e overflow. Estendere fra gli altri `tests/unit/idleVillage/villageStash.test.tsx` e le suite dei rispettivi owner. `npm run test -- <file>` deve fallire senza il nuovo comportamento. B-add per nuovi invarianti; B-amend con R-392 per vecchie prescrizioni di materiale/allarme in conflitto; nessuna rimozione implicita di INV.
- **Occhio (blocking):** headless con WebGL, confronto registrato alla viewport del mockup 1672×941, poi 1280×720, 1440×900, finestra Director 2000×1024 e mobile supportato. Stesso stato, scala e crop, niente confronti lab-vs-live spacciati per `/game`. Per socket, campionare bordo inattivo vs attivo, interno del glifo e alone esterno; per nav misurare lo smalto nella fascia del profilo materiale. Per gli altri pezzi verificare silhouette, assenza di pixel del vecchio fondale, clipping e hit-area. Soglie e regioni fissate al passo 1, prima dei risultati. `NOT_COMPARABLE` non passa. Ruling Director per fedeltà e scelte stash.
- **Bundle:** ereditare `expected_checks` da `.mw/surface-map.json`; T-01/03/04/13/21/32/33, budget asset e cold boot di PLAN-126. Lint scoped, test scoped, `build:check`, `closure:lint`, `governance:check`, `slice:audit`, contratti e `verify:bundle`; evidenze in `test-results/` e `.mw/runs/<task>/verification.json`. Aggiornare guida HUD, contratti e doc trusted/indice interessati, stato e piani dipendenti prima di `fatta` con `bundle:`. Questo draft non certifica alcun cambio runtime.

## Stato esecuzione — primo incremento (2026-11-27 notte)

Implementato in `/game` il primo incremento battezzato sopra:

- matrice socket round: asset dipinti `round-hover`, `round-pressed`, `round-selected`, focus distinto e pennoncello geometrico per `selected`;
- polish comportamentale Director 2026-11-27: lo stato selected/pressed della famiglia round aggiunge alone oro diffuso sul ring e bloom calda nel glifo; Tempo conserva socket e geometria ad anello già battezzati. Per i soli filtri stash il Director ha poi bocciato la ricostruzione sintetica e autorizzato la sostituzione con pallino/pillola/icone generati separatamente da Gemini e ricomposti (`stash-filter-*-gemini.webp`), testo `All` live per i18n, nessun socket di stato o asset swap; su richiesta Director la base metallica è resa più golden con postprocess deterministico nel builder, senza cambiare forma/componenti;
- allarme risorse limitato a `tone === 'danger'`: keyline vermiglia quieto, underline e triangolo non cromatico, nessuna inferenza da valori numerici;
- quiete HUD come attenuazione luminosa dopo inattività, ripristino su input e nessuna rimozione di contenuto;
- stesso clock continuo giorno+notte per cielo nord e miniatura Time; `?tod=` in sviluppo ora guida anche il quadrante, così il witness non può mostrare mondo-notte con quadrante-giorno;
- cielo dipinto dentro maschera mare nord, stelle potenziate abbastanza da sopravvivere al fit `/game`, nessun fenomeno raro;
- primo velo clock-driven di scia sole/luna sul mare (`sea-glint.webp`), tagliato su maschera mare, posizione off-map al wrap, oro/pesca a dawn/dusk e argento controllato di notte;
- segnale di ritorno spedizione: tratto ritorno in argento e lanterne attorno al party, state-driven da `fase === 'ritorno'`.

Non chiuso in questo incremento: sostituzione pittorica integrale Voce/nav/trio, rifacimento stash S1–S9, gate villaggio, fenomeni celesti rari, calendario/cometa/pioggia di stelle. Questi restano lavoro successivo esplicito, non incompletezza nascosta.

Witness primario: `test-results/plan137-night11/`. Verifica percettiva finale e limiti residui sono registrati in `.mw/runs/plan137-webplan/IMPLEMENTATION-HANDOFF.md`.

**Proprietà dopo il 2026-11-27:** cielo nella vecchia maschera mare, stelle e scia sul mare (`sea-glint.webp`) di questo incremento passano a PLAN-135 §17 (decisione aperta D-proto). Il clock condiviso col quadrante Time e i punti HUD restano qui.

# SUBPLAN-BOARD — coordinamento sessioni parallele PLAN-135/PLAN-137

Creato: 2026-11-27. Ledger di coordinamento, NON contenitore di specifiche:
le spec vivono in PLAN-135/PLAN-137, qui c'è solo stato e puntatori.

## Regole (vincolanti per ogni sessione)

1. **Claim atomico**: quando una sessione prende una riga, aggiorna SOLO quella
   riga (`stato: in corso`, run/sessione, data) prima di iniziare il lavoro.
   Mai riscrivere l'intero file, mai toccare righe altrui.
2. **Una riga per sessione**: nessuna sessione lavora su due righe insieme.
3. **Transizioni**:
   - `disponibile` → `in corso`: la sessione che la prende.
   - `in corso` → `da testare`: la sessione quando ha finito TUTTO il lavoro
     del prompt (artefatti + test + handoff). Non è un completamento.
   - `da testare` → `completato`: SOLO il Director, dopo aver testato/visto.
   - `da testare` → `in corso`: se il Director rimanda indietro con note.
4. **Handoff obbligatorio**: ogni sessione che chiude produce
   `.mw/runs/<run>/HANDOFF.md` — cosa ho scoperto/deciso che serve agli altri
   subplan, cosa resta aperto, cosa non ho verificato. Una riga bloccata si
   sblocca quando l'handoff del predecessore esiste.
5. **Piani off-limits**: le sessioni NON modificano PLAN-135, PLAN-137,
   RICHIESTE.md, plans/INDEX.md. Scrivono solo la propria riga qui e il
   proprio handoff. La sincronizzazione dei piani è centralizzata.
6. **Heartbeat**: a fine sessione aggiornare `ultimo update` della propria
   riga anche se il lavoro non è finito — una riga in corso senza update
   recente è sospetta morta.
7. **bloccato-da**: indica l'handoff/gate necessario, non solo l'ID.

## Stato legenda

`disponibile` · `bloccato` · `in corso` · `da testare` · `completato`

## Board

| ID | Subplan | Piano | Stato | Bloccato da | Run/sessione | Output atteso | Ultimo update | Note |
|---|---|---|---|---|---|---|---|---|
| SP-1 | Mare: P1 candidate v9 offline §17.4 (metodo v8 evoluto, layer mare/terra separati) | PLAN-135 §17.4 | **da testare** | — | sp1-mare-v9-20261128 | candidate v9 + layer separati + tavola + validazioni OB-1/2/3 + handoff | 2026-11-28 | Output in `.mw/specs/mappa2-apron/recomposed-candidate-v9/`; handoff `.mw/runs/sp1-mare-v9-20261128/HANDOFF.md`; tavola `test-results/plan135-pieces/board-v9-sea-square.png`. NON integrata, pack canonico intatto. Gate successivo: P2 eye-gate Director con navbar finale/viewport multiple; D2/D3 non ancora certificati |
| SP-2 | Derivati + remap coordinate (ora P3–P4) | PLAN-135 §17.4 | bloccato | SP-1 gate PASS + handoff layer + footprint navbar SP-6 | — | derivati rigenerati, mapping applicato, test remap | — | Test devono fallire senza remap. Il fit in basso si verifica contro la NUOVA navbar, non la vecchia |
| SP-3 | Integrazione reversibile + witness runtime (ora P5–P6) | PLAN-135 §17.4 | bloccato | SP-2 completato + SP-6 montata | — | `/game` 1440×900 giorno/notte vs baseline | — | Config-first, reversibile. Witness di fit validi solo con la navbar Night 11 montata |
| SP-4 | Voce: estrazione ritratto/corona/arco/drappo + montaggio | PLAN-137 passo 3 | **in corso** | — | sessione Director 2026-11-27 (prompt Voce) | asset versionati + witness `/game` + handoff estrazione | 2026-11-27 | Alpha capelli pulito; comportamento invariato |
| SP-5 | Trio bottom-right: capsula orizzontale tre dischi | PLAN-137 passo 3 | **da testare** | — (usa handoff SP-4 se esiste) | sp5-trio-night11-20261127-devin | asset + witness + handoff | 2026-11-27 | Conservare menu/Director/hide-HUD/shortcut. Prompt: `.mw/prompts/SP-5-trio.md`. Handoff: `.mw/runs/sp5-trio-night11-20261127-devin/HANDOFF.md` |
| SP-6 | Navbar: estremità fogliate, sedi tonde, medaglione, smalto smeraldo | PLAN-137 passo 3 | **da testare** | — (usa handoff SP-4/SP-5 se esiste) | sp6-navbar-night11-20261127-devin | asset + witness + **footprint silhouette spec** + `.mw/runs/sp6-navbar-night11-20261127-devin/HANDOFF.md` | 2026-11-27 | **Direzione finale Director 2026-11-27: base navbar preesistente congelata; dentro solo icone Night 11 + medaglione centrale rigenerato Gemini.** Post-review fix: icone corrette `icons-night11-v3` (testa roster ripristinata) e barra `bar-dark-medallion-v2.webp` senza alone quadrato cotto; footprint spec v2 rigenerata; v1/v2 Night 11 respinte e non montate. Handoff: `.mw/runs/sp6-navbar-night11-20261127-devin/HANDOFF.md`. **Supersessione icon layer 2026-12-01 (R-404):** il Director ha chiarito di volere i glifi incisi precedenti; i socket nav non montano più `icons-night11-v3`, mentre dock art/geometria/medaglione Night 11 restano validi |
| SP-7 | Stash S1–S9: PREPARAZIONE gate crop/target (no implementazione) | PLAN-137 passo 5 | **da testare** | — | sp7-stash-gate-20261127-devin | tavole 2×2 per riga S1–S9 pronte per ruling Director | 2026-11-27 | Solo preparazione gate: crop attuale/target alla stessa scala, niente implementazione. L'implementazione sarà una riga successiva dopo i ruling. Prompt: `.mw/prompts/SP-7-stash-gate.md` |
| SP-8 | Socket consumatori: inventario controlli + migrazione "ovunque" | PLAN-137 passo 1-2 | disponibile | — | — | inventario + migrazione stati round/square | — | Attenzione: tocca molti file; incremento 1 già parziale, leggere stato git prima |
| SP-9 | Ruota cielo dinamica runtime + nuvole lente + scia refinement | PLAN-135 §17.6/§18 (parcheggiato: cielo serale opzionale) | bloccato | handoff layer SP-1 + integrazione SP-3 | — | cielo dinamico su layer separati, test clock | — | Il cielo NON deve essere cotto nel layer base |
| SP-10 | Gate lettura villaggio: luce/forme A/B | PLAN-135 §18.5 | disponibile | — | — | tavola 2×2 giorno/tramonto + misure forme | — | Solo gate, niente produzione prima del ruling |
| SP-11 | Celesti/faro/rito cambio giorno: pilot singolo | PLAN-135 §18.4 (rito cambio giorno: PLAN-137) | bloccato | SP-9 + ruling Director su quale pilot | — | un solo evento pilota in lab | — | Esclusione reciproca eventi rari |
| SP-12 | Disco Luna Night 11 nel quadrante Time (solo layer moonUrl, slim+normale) | PLAN-137 passo 4 | **da testare** | — | sp12-luna-time-20261127-devin | moon precedente ripristinato + candidato Night11 respinto + handoff | 2026-11-27 | Estrazione piccola controllata. NON la miniatura-ruota (morta col cielo). Prompt: `.mw/prompts/SP-12-luna-time.md` |

## Incremento 1 già implementato in `/game` (notte 2026-11-27) — in attesa di test Director

Queste righe non hanno bisogno di claim: il lavoro è già nel worktree
(non committato). Sono `da testare`: il Director le guarda e decide
`completato` oppure rimanda indietro con note. Witness esistenti in
`test-results/plan137-night11/` — attenzione: `final3-day-1440.png` e
`final3-night-1440.png` precedono il fix del quadrante `?tod=`, quindi la
mappa notturna si vede ma il quadrante in quei witness è ancora errato.

| ID | Cosa | Piano | Stato | Come testare | Ultimo update |
|---|---|---|---|---|---|
| SP-0a | Socket round: hover/pressed/selected dipinti, focus distinto, pennoncello geometrico selezione | PLAN-137 passo 2 | da testare | `/game`: hover/press/click sui bottoni tondi HUD (menu, filtri); selected deve avere pennoncello oltre al glow | 2026-11-27 |
| SP-0b | Allarme risorse solo `tone=danger`: underline vermiglia + triangolo non cromatico | PLAN-137 passo 4 | da testare | `/game` con risorsa in pericolo: solo quella ha riga rossa+triangolo; rientrata dal pericolo → sparisce | 2026-11-27 |
| SP-0c | Quiete HUD: attenuazione luminosa dopo inattività, ripristino su input | PLAN-137 censimento #2 | da testare | `/game`: non toccare nulla ~30s+, l'HUD si attenua; muovi mouse/click → torna piena | 2026-11-27 |
| SP-0d | Clock continuo unico cielo+quadrante; `?tod=` guida ambient E dial | PLAN-137 revisione nord | da testare | `/game?tod=night` e `?tod=day`: mappa e quadrante devono essere concordi; niente salto di fase in high-speed | 2026-11-27 |
| SP-0e | Cielo prototipo nella vecchia maschera mare nord + stelle | PLAN-135 §17.7 D-proto (era PLAN-137) | da testare | `/game?tod=night`: stelle visibili dietro cresta/nuvole. NOTA: è prototipo, sarà superato da SP-1/SP-9 — testare se la direzione piace, non come finale | 2026-11-27 |
| SP-0f | Scia sole/luna sul mare (`sea-glint.webp`), clock-driven | PLAN-135 §17.7 D-proto (era PLAN-137 6bis) | da testare | `/game` alba/tramonto/notte: scia oro/pesca di giorno, argento controllato di notte, mai su terra/rotte | 2026-11-27 |
| SP-0g | Ritorno spedizione: tratto argentato + lanterne attorno al party | PLAN-137 censimento #3 variante | da testare | `/game` con spedizione in fase ritorno: tratto argento e lumi attorno al marker | 2026-11-27 |

## Regole batch parallelo chrome (Director 2026-11-27: «tutte queste sostituzioni facciamole tutte in parallelo»)

SP-4/SP-5/SP-6/SP-7-prep possono girare in parallelo con queste regole di file-scoping:

1. **skinScope.css — append-only**: ogni sessione può SOLO aggiungere regole in coda, dentro un blocco marcato `/* === SP-N <nome> === */`. Vietato modificare, riordinare o formattare regole esistenti. Se serve cambiare una regola esistente: STOP, nota in handoff.
2. **HudRealRoundButton e socket condivisi — read-only**: riusare la matrice stati dell'incremento 1, mai modificarla. Esigenze di modifica vanno in handoff.
3. **game-mappa2.tsx — minimal-touch**: solo se indispensabile al montaggio del proprio pezzo, modifiche chirurgiche; mai refactor.
4. **Asset directory**: ogni sessione scrive solo nella propria sottodirectory di `.mw/specs/hud-real/` e nei propri file asset versionati. Mai overwrite di asset altrui o v1.
5. **Witness incomparabili tra sessioni**: ogni lane verifica il PROPRIO pezzo contro il riferimento, sapendo che il resto del chrome può essere vecchio o in lavorazione. La verifica di composizione finale è un passo successivo centralizzato, non delle singole lane.
6. **SP-8 resta fuori dal batch**: superficie troppo ampia, si sblocca quando le lane chrome sono `completato`.
7. **Prompt canonici in `.mw/prompts/`**: ogni riga ha il suo prompt-file; il Director avvia la sessione incollando il bootstrap della riga.

## Note di coordinamento

- SP-1 e SP-4 sono state lanciate PRIMA della creazione di questa board:
  ai loro prompt è stato aggiunto il protocollo board via addendum.
- Finestre di lavoro parallelo sicure: filone mappa (SP-1/2/3) e filone HUD
  chrome (SP-4/5/6) non condividono file; SP-8 ha superficie ampia, valutare
  collisione con SP-4/5/6 prima del claim.
- Dipendenza strutturale aggiunta 2026-11-27: la silhouette della HUD decide il fit della mappa. La navbar è la priorità dichiarata; stessa logica si applicherà al top chrome (Time/Risorse/Eventi) per la verifica delle cime libere — da registrare quando quei subplan vengono creati.
- Witness `/game`: dev server canonical localhost:5173 condiviso in sola
  lettura. Riutilizzare se attivo, mai uccidere processi altrui.
- **Sincronizzazione centrale 2026-11-27 (ruling Director, PLAN-135 §17):** geometria §16.1 confermata (continente 0.90 +58, **angoli fermi**), costruita con il **metodo v8** (mare unico non scalato, terra+alone ritagliati) che sostituisce il compositore v2–v7; **nord a mare**; angoli scalati, nuvole e cielo serale = fase opzionale §17.6. SP-1: geometria invariata, ma metodo e cielo nel nord superati — la riga SP-1 non è stata toccata perché appartiene a un'altra sessione, va informata dal Director. Strumenti: `scripts/plan135/build-mappa2-pieces-candidate.py --corner-scale 1.0`, `capture-hud-alpha-v2.mjs` (la v1 fotografava il velo di boot: tavole v6/v7 «fit HUD simulated» senza HUD vera), `build-pieces-board.py`; tavole in `test-results/plan135-pieces/`. Parte mappa/cielo/villaggio di PLAN-137 spostata in PLAN-135 §18.

# Desiderata

<!-- ISTRUZIONI (rimuovi questa sezione dopo il freeze)

§F1 — Genesi collaborativa:
1. Il Director esprime l'intento in forma grezza qui sotto.
2. Si discute. Claude può chiedere, chiarire, evidenziare ambiguità.
3. Claude propone una formulazione.
4. Il Director avalla. Senza avallo non esiste desiderata e il ciclo non parte.

§F2 — Mutabilità versionata:
Ogni modifica aggiunge una versione (v2, v3...), non sovrascrive.
La versione corrente è quella con numero più alto e status: FROZEN.

§F3 — Ambiguità:
Se la desiderata è ambigua, Claude chiede — non interpreta e procede.

§F4 — Ancoraggio:
Viene ripetuta verbatim in testa a ogni prompt di ogni round, a tutti i modelli.
-->

---

## v1

**Status:** FROZEN
**Date:** 2026-08-07
**Authorized by:** Fausto
**Reason:** approval via "procedi" in sessione

**Intento del Director:**
Adottare il protocollo Mind Weaver nel progetto RPG: portare il workflow (explorer, planner, executor), il sistema di richieste/desiderata e la catalogazione della documentazione, preservando le informazioni e i workflow specifici di RPG (mandate, Kanban, trusted components, Style Lab, config-first).

**Formulazione proposta da Claude:**
Adottare il protocollo Mind Weaver nel progetto RPG: portare il workflow (explorer, planner, executor), il sistema di richieste/desiderata e la catalogazione della documentazione, preservando le informazioni e i workflow specifici di RPG (mandate, Kanban, trusted components, Style Lab, config-first).

**Formulazione approvata (FROZEN):**
Adottare il protocollo Mind Weaver nel progetto RPG: portare il workflow (explorer, planner, executor), il sistema di richieste/desiderata e la catalogazione della documentazione, preservando le informazioni e i workflow specifici di RPG (mandate, Kanban, trusted components, Style Lab, config-first).

---

## v2 — World Surface: mappa viva da esplorare con gli occhi

**Status:** `FROZEN`
**Date:** 2026-08-12
**Authorized by:** Fausto
**Reason:** avallo via chat "x il resto è frozen", con due rettifiche: nessun numero fisso di layer, V3 scaffold come base strategica.

**Intento del Director:**
- La mappa di World Surface **non è più una dashboard tattica (Dispatch)**; è un **mondo da esplorare con gli occhi**.
- Il linguaggio visivo è **pittorico/fantasy**, ispirato a Hearthstone/Marvel Snap: cornice intagliata, montagne/foreste/mare, creature, vita atmosferica, rare scoperte.
- **Layer concettuali multipli** e **sistemi di rendering reali limitati/profilati**; il budget di rendering è quello di una app Tauri desktop su WebView, non illimitato.
- Le **reazioni nascoste** non devono dipendere da sequenze di click rapide; il dwell di 10s è solo un'idea da valutare, **non una meccanica approvata**.
- Il **trattamento cinematografico spettacolare** è riservato a eventi ad alta posta, es. Invasione Goblin che può chiudere il run.
- Gli eventi **ordinari devono rimanere localizzati** e non bloccare l'interazione.

**Formulazione proposta da Claude:**
- Il nuovo **Pillar 1 in `DESIGN_PILLARS.md`** sostituisce il vecchio Dispatch e ancorala direzione del gioco.
- A runtime i sistemi di rendering reali devono essere un **numero limitato**, misurato e profilato per Tauri, con DOM/CSS per contenuto statico e PixiJS per dinamica.
- **Vietati senza profilazione**: mesh deformation continua, rifrazione fisica, volumetric fog.
- I **trigger nascosti candidati** sono: hover intenzionale breve su landmark, attraversamento di zone, condizioni di mondo (notte/pioggia), catene di osservazione. Il dwell di 10s può restare solo per un easter egg rarissimo, non come meccanica primaria.
- I **tier di presentazione eventi** sono: ambient (nessun rischio), threat (avviso localizzato), major (più marcato ma non bloccante), run-threatening (cinematica piena, rara).
- **V3 scaffold** (`src/ui/idleVillage/worldSurface/`) è la base strategica del lavoro; la component-based plan non è attiva e sarà rivalutata dopo stabilizzazione di V3.
- Il prossimo piano dovrà produrre: budget layer/effetti concreti, scelta del trigger system, tabella tier eventi con condizioni oggettive.

**Still unresolved:**
- Quale **trigger principale** per le reazioni nascoste? (hover-breve, zone, world-state, catene, o combinazione?)
- **Responsabilità esatte** di ogni layer concettuale e dei passi di rendering reali.
- **Budget Tauri concreto** (target hardware, fps, memoria, dimensione bundle).
- Se il percorso `/world-surface` dovrà puntare a V3 e cosa succede al legacy `/world-surface` test harness.

**Formulazione approvata (FROZEN):**
La mappa di World Surface diventa un **continente dipinto vivente da esplorare con gli occhi**: più layer concettuali, sistemi di rendering reali limitati e profilati per Tauri, reazioni nascoste data-driven senza click-sequence, tier di presentazione eventi, e trattamento cinematografico riservato agli eventi che minacciano il run. Il V3 scaffold esistente è la base strategica; la component-based plan resta in sospeso. Il prossimo passo è produrre un piano tecnico per il budget layer, il sistema di trigger e i tier eventi.

---

## v3 — POI Quest System

**Status:** FROZEN
**Date:** 2026-08-11
**Authorized by:** Fausto
**Reason:** avallo via "procedi" in sessione dopo esplorazione R-005 con 12 domande chiarite.

**Intento del Director:**
I POI di tipo *quest* si distinguono dagli altri POI per tre caratteristiche: (1) timer visivo come cerchio magico che si scrive attorno al POI, (2) skill check automatici per milestone, (3) quest card con esito da raccogliere manualmente.

**Formulazione proposta da Claude:**
I POI di tipo *quest* si distinguono dagli altri POI della famiglia per tre caratteristiche. (1) **Timer visivo**: durante la spedizione, attorno al POI si scrive progressivamente un cerchio magico — iscrizione arcana che si materializza carattere per carattere partendo dalle ore 12, senza binari né cerchio preesistente, nel linguaggio visivo "si riempie di luce". (2) **Skill check per milestone**: a ogni 25% della durata totale (calcolata dalla somma delle fasi del blueprint) si esegue uno skill check con Destiny Astrolabe V1, alimentato dalla somma delle stat dei residenti assegnati; ogni fase può produrre ferite/morte/loot modifier senza interrompere la quest; il giocatore può interrompere manualmente. (3) **Quest card con esito manuale**: completato il cerchio, il POI è cliccabile — si apre la `QuestChronicle` (card cinematografica a fasi) con rope luminosa, un riquadro per fase, animazione Astrolabe visibile, consumabili spendibili prima del lancio, e un pulsante "Raccogli ricompense" che chiude la card, restituisce i residenti al roster e applica le ricompense. Tutto il sistema — timer, card, slot behavior, coupling al time engine — deve essere portabile con una riga (frozen kit) e valido per tutta la famiglia POI, non solo per il POI quest.

**Formulazione approvata (FROZEN):**
I POI di tipo *quest* si distinguono dagli altri POI della famiglia per tre caratteristiche. (1) **Timer visivo**: durante la spedizione, attorno al POI si scrive progressivamente un cerchio magico — iscrizione arcana che si materializza carattere per carattere partendo dalle ore 12, senza binari né cerchio preesistente, nel linguaggio visivo "si riempie di luce". (2) **Skill check per milestone**: a ogni 25% della durata totale (calcolata dalla somma delle fasi del blueprint) si esegue uno skill check con Destiny Astrolabe V1, alimentato dalla somma delle stat dei residenti assegnati; ogni fase può produrre ferite/morte/loot modifier senza interrompere la quest; il giocatore può interrompere manualmente. (3) **Quest card con esito manuale**: completato il cerchio, il POI è cliccabile — si apre la `QuestChronicle` (card cinematografica a fasi) con rope luminosa, un riquadro per fase, animazione Astrolabe visibile, consumabili spendibili prima del lancio, e un pulsante "Raccogli ricompense" che chiude la card, restituisce i residenti al roster e applica le ricompense. Tutto il sistema — timer, card, slot behavior, coupling al time engine — deve essere portabile con una riga (frozen kit) e valido per tutta la famiglia POI, non solo per il POI quest.

---

## v4 — POI Quest System: pannelli flottanti e ritmo delle fasi

**Status:** FROZEN
**Date:** 2026-08-12
**Authorized by:** Fausto
**Reason:** avallo esplicito — "considerali come la desiderata e risolvili tutti uno ad uno".

**Intento del Director (verbatim):**
- "quando si apre il Detail nn posso + uscire e nn posso interagire con nient'altro."
- "quando sn nella quest nn posso interagire"
- "quei pannelli devono essere poter spostati (ded)"
- "Le fasi della risoluzione devono essere risolti 1 ad uno, ma deve passare il tempo tra le varie fasi. Se c sn 4 fasi, e la quest dura un minuto, 60/4 secondi è qunato dura ogni fase. nn possono risolversi tutte insieme."
- "quando sono nelle milestone nn posso ridurre a icona, o interagire con il resto della pagina"
- "la pagina di reward/vittoria deve essere fatta da 0 partendo da: /design-system"

**Formulazione approvata (FROZEN):**
I pannelli del POI quest — POI detail, quest card e skill check di milestone — non
sono modali che bloccano lo schermo: sono **pannelli flottanti**. Ognuno si può
**spostare** trascinandone l'intestazione, **ridurre a icona** e **chiudere**, e
mentre è aperto il resto della pagina resta pienamente interagibile: nessun
backdrop, nessuna cattura del puntatore. Più pannelli possono coesistere e quello
toccato per ultimo passa davanti.

Le fasi di una quest si risolvono **una alla volta, con tempo reale che scorre tra
l'una e l'altra**: ogni fase occupa una fetta uguale della durata della quest
(quattro fasi su un minuto = quindici secondi ciascuna) e non è mai possibile che
più fasi si risolvano nello stesso istante. Finché uno skill check è aperto e in
attesa del giocatore il tempo della quest non avanza; se il giocatore lo riduce a
icona la fase si risolve da sé e la quest riprende a scorrere.

La schermata di **ricompensa/vittoria** è riscritta da zero sui primitivi del
design system (`/design-system`): non è più uno splash sovrapposto alla cronaca,
ma una superficie propria che presenta esito, fasi affrontate, ricompense e sorte
del party, e da cui si raccoglie.

---

## v5 — Mockup AI → componente React + asset ad hoc: protocollo generale

**Status:** `FROZEN`
**Date:** 2026-08-14
**Authorized by:** Fausto
**Reason:** avallo via "procedi" in sessione

**Intento del Director:**
Stabilire un protocollo generale, riutilizzabile, per passare da mockup generati con AI a componente React funzionante con asset grafici ad hoc, integrato nel progetto RPG.

**Formulazione proposta da Claude:**
Definire un protocollo end-to-end — valido per qualsiasi componente UI o World Surface — che copra: generazione e valutazione del mockup; decisione sull’idoneità dell’immagine; produzione degli asset (formati, dimensioni, ottimizzazione Tauri/WebView); stesura di prompt veri e reali; e integrazione nel repo rispettando skin system, frozen kits, i18n, config-first e component reuse.

**Formulazione approvata (FROZEN):**
Definire un protocollo end-to-end — valido per qualsiasi componente UI o World Surface — che copra: generazione e valutazione del mockup; decisione sull’idoneità dell’immagine; produzione degli asset (formati, dimensioni, ottimizzazione Tauri/WebView); stesura di prompt veri e reali; e integrazione nel repo rispettando skin system, frozen kits, i18n, config-first e component reuse.

**Still unresolved:**
- Quale generatore AI/tool viene usato per i mockup.
- Se il protocollo debba produrre anche il componente React o solo gli asset.
- Workflow one-shot vs iterativo e chi/come valuta la qualità.

---

## v6 — Mockup → CSS/React + asset ad hoc: paintover consentito

**Status:** `FROZEN`  
**Date:** 2026-08-14  
**Authorized by:** Fausto  
**Reason:** avallo via "ok, cambia la regola: puoi fare paintover a tuo piacimento" in sessione; rettifica della decisione v5 handoff "zero paintover"

**Intento del Director:**
Per qualsiasi componente UI o World Surface, il workflow operativo è: il Director prima prova CSS/React. Se non è soddisfatto, richiede un mockup generato con AI o fornisce un mockup esterno. L'agente converte il mockup in CSS/React al meglio delle sue possibilità, crea solo gli asset che non sono riproducibili in CSS, e può usare paintover come strumento di correzione quando serve. Zero divieti assoluti: il risultato conta più del mezzo.

**Formulazione proposta da Claude:**
Stabilire un protocollo operativo minimalista per passare da mockup (AI o esterno) a componente React: (1) massimizzare CSS/React, (2) generare o rigenerare solo gli asset strettamente necessari, (3) consentire paintover come correzione legittima, (4) mantenere i vincoli di i18n, config-first, skin system e component reuse, (5) fissare un budget stretto di tempo/iterazioni per evitare loop aperti.

**Formulazione approvata (FROZEN):**
Per qualsiasi componente UI o World Surface, il workflow operativo è: (1) tentativo CSS/React-first; (2) se il Director non è soddisfatto, generazione o uso di un mockup AI (SDXL 1.0 base, img2img, IP-Adapter) o mockup esterno; (3) conversione in CSS/React al meglio delle capacità; (4) creazione degli asset ad hoc solo per le parti non riproducibili in CSS; (5) paintover consentito come strumento di correzione. Il protocollo resta ancorato a i18n, config-first, skin system, component reuse e a un budget stretto di tempo/iterazioni.

---

## v7 — Documentazione AI-friendly + suite di test per l’integrazione di componenti in pagine

**Status:** `FROZEN`
**Date:** 2026-08-15
**Authorized by:** Fausto
**Reason:** avallo via "va bene così, procediamo" in sessione

**Intento del Director:**
Quando un agente deve mettere componenti in una pagina, deve sapere come comportarsi senza dover fare domande. Il progetto deve avere documentazione comprensibile per un LLM e una suite di test ad hoc, linkata ai documenti, per catturare regressioni.

**Formulazione proposta da Claude:**
Ogni superficie di integrazione (pagina, kit, flusso) deve avere un documento AI-readable: sezioni esplicite, contratti in stile `Given/When/Then`, esempi di input/output, riferimenti incrociati a `COMPONENT_MASTER_INDEX.md` e comandi di test eseguibili. Ogni documento ha una suite di test Playwright/RTL linkata, dati di test JSON/config-driven e hook `window.__*TestHooks` esposti. Il primo caso d’uso è la **POI family** (desiderata v3/v4); v7 ne formalizza il metodo e lo rende riutilizzabile.

**Formulazione approvata (FROZEN):**
Ogni superficie di integrazione (pagina, kit, flusso) deve avere un documento **AI-readable** con: Goal, Data flow, Scenarios, Visual/Runtime contracts, Invariants, Test commands, Evidence. I contratti sono espressi in stile `Given/When/Then`; ogni documento linka ai test Playwright/RTL con dati JSON/config-driven e hook esposti. Il metodo viene applicato per la prima volta alla **POI family**: creare `poi_family_spec.md` come root e le spec figlie per job/training/maintenance/cooldown/quest, con `poiQuestRegressions.spec.ts` esteso o una nuova suite POI. Il pattern "Director input → spec → test → evidence" viene catturato in `.mw/runs/` e, se ricorrente, proposto per `PROPOSALS.md`.

**Still unresolved:**
- Nome e posizione del template AI-friendly (`.mw/templates/ai-friendly-spec.md` o `src/docs/docs/idle_village/_template.md`).
- E2E-only, unit-only o entrambi per ogni integrazione.
- Quando un test è sufficiente oltre Playwright (es. unit per `QuestPowerEngine`).

---

## v8 — Golden UI Foundation

**Status:** `FROZEN`
**Date:** 2026-08-17
**Authorized by:** Fausto
**Reason:** avallo via "3" in sessione

**Intento del Director:**
Il piano Golden UI Foundation v2 è approvato come direzione. Non costruiamo un design system astratto: stabiliamo un processo per trovare e congelare la qualità visiva canonica di Idle Village, partendo da un audit forense, estrarre il DNA dai componenti migliori (Golden 0), e usarlo per produrre 5 Golden Screens con baseline deterministiche.

**Formulazione proposta da Claude:**
Convalidare il DNA visivo di Idle Village attraverso: (1) una fase di Target Freeze condizionale su artefatti visivi reali; (2) un Forensic UI/Art Audit con la metrica Identity; (3) una fase Golden 0 — Trusted Component Forensics che non presuppone `PgCard` + `SlottedMedal` ma li usa come candidati iniziali; (4) un Visual DNA Contract con token, materiali, tipografia e invariants; (5) una Golden Foundation minimale derivata dalle 5 Golden Screens; (6) `/design-system` come UI Lab; (7) screenshot baseline Playwright con metadati semantici e distinzione hard/soft regression; (8) un agent skill che dice agli agenti cosa è Golden, cosa è legacy e cosa non può cambiare. Out of scope: Storybook, AestheticPolicyEngine, freeze di N componenti prima dell'audit, Figma come source of truth.

**Formulazione approvata (FROZEN):**
Il progetto RPG adotta il **Golden UI Foundation** come processo per determinare e congelare la qualità visiva canonica del gioco. Il percorso parte da: (1) **Target Freeze** condizionale su artefatti visivi reali in `Prismatic Wanderlust`, con approvazione del Director sui due pilastri (Wilderness/Empire) e del **Kill List**; (2) **Forensic UI/Art Audit** con criteri Visual Quality, DNA Fidelity, Identity, **Bible Compliance**, **Fidelity**, Reuse, Technical Health; (3) **Golden 0 — Trusted Component Forensics** sui 2–3 componenti top dell'audit, senza presupporre `PgCard` + `SlottedMedal`, mappati contro la **bibbia artistica** `src/docs/docs/plans/art_direction_plan.md` v0.10, la **costituzione del Visual Fidelity Lab** `src/ui/visualFidelityLab/fidelity-notes.md` e la **foundation recipe** `src/ui/visualFidelityLab/foundationRecipe.ts`; (4) **Visual DNA Contract** con token semantici, **Shared Material Recipe** (10 layer), **Silhouette-Adaptation Laws**, Material/Frame libraries, tipografia e `visualInvariants`; (5) **Golden Foundation** minimale, costruita solo ciò che serve alle 5 Golden Screens (World Map, Character, Settlement, Quest/Expedition, Event/Outcome); (6) **`/design-system`, `/visual-fidelity-lab` e `/design-vs-fidelity` come UI Labs**; (7) **baseline deterministiche Playwright** con metadati semantici e distinzione hard/soft regression; (8) **agent skill** per bloccare la deriva visiva. Esplicitamente out of scope: Storybook, `AestheticPolicyEngine`, freeze di un numero fisso di componenti prima dell'audit, Figma come source of truth, ricostruire `/visual-fidelity-lab` o `/design-vs-fidelity`. Il piano di riferimento è `.mw/runs/2026-08-17-golden-ui-foundation/golden_ui_foundation_plan_v2.md` e l'audit iniziale è `.mw/runs/2026-08-17-golden-ui-foundation/UI_AUDIT.md`.

**Still unresolved:**
- Quale skin diverrà ufficialmente canonical: `Prismatic Wanderlust` è candidata, ma deve essere approvata su artefatti visivi reali (Phase 0).
- Quali componenti entreranno nel Golden 0 dipende dai risultati dell'audit e dalla review visiva.
- Quale tool e soglia di diff per le baseline deterministiche.

---

## v9 — La geometria avversariale non deve essere amorfa

**Status:** `FROZEN`
**Date:** 2026-08-18
**Authorized by:** Fausto
**Reason:** avallo diretto in sessione — "Desiderata V9 = la geometria avversariale non deve essere per forza un goo o qualcosa di amorfo"

**Intento del Director:**
Il goo — blob scuro dai contorni organici e irregolari — non è l'unica forma
ammessa per rappresentare la difficoltà dello skill check, e non sta
funzionando. La geometria avversariale è libera di non essere amorfa.

**Formulazione approvata (FROZEN):**
La geometria avversariale dello skill check **non deve essere per forza un goo
o qualcosa di amorfo**.

**Cosa questo sblocca (e cosa no):**
Questo desiderata è un *permesso*, non un mandato. Congela la libertà di
abbandonare il blob organico; **non** congela quale metafora la sostituisca.
La ragnatela è la direzione che il Director ha scelto di prototipare per prima,
non la forma approvata in via definitiva.

**Contesto tecnico:**
- Il carattere amorfo del bordo nasce da una singola funzione, non dalla forma
  d'insieme: `gooBlob(θ) = 1 + 0.035·sin(3θ) + 0.022·sin(5θ) + 0.014·sin(7θ)`
  in `src/ui/idleVillage/components/destinyAstrolabeV7/engine.ts`
  (antenato: `blob(theta)` in `destinyAstrolabeV3/geometry.ts:97`). È quella
  somma di seni che fa sembrare arbitraria una soglia che è un numero preciso.
- La spec canonica dell'astrolabio **nomina il goo** in tre punti di
  `.mw/specs/destiny-astrolabe/prompt.md` (base, Empire, Wilderness) e nel
  `design-intent.md` ("failure is *in the goo*"). Sostituirlo richiede una
  revisione di quegli artefatti, che hanno provenance firmata.
- Perimetro di rischio: **V1 resta canonica** per il gameplay (desiderata v3,
  RICHIESTE Q5). V6/V7 sono laboratori: la sperimentazione non tocca le quest.

**Still unresolved:**
- Quale metafora vince: ragnatela, ombre portate, morsa, corrente. Solo la
  prima viene prototipata.
- Se la *contabilità* (unità discrete e numerabili) diventi un requisito
  vincolante o resti una proprietà desiderabile di una sola soluzione.
- Se il numero mostrato resti la formula `50+(stat−diff)` o diventi la
  probabilità geometrica reale (`geo.probPct`): divergono fino a −43.8 pt nel
  caso multi-skill, dove è la formula a sbagliare.
- Se e quando revisionare `prompt.md` / `design-intent.md` della spec
  canonica.

---

## v10 — Placeholder funzionali e skin-ready per scheda, equip, consumabili e skill equip

**Status:** `FROZEN`
**Date:** 2026-08-18
**Authorized by:** Fausto
**Reason:** avallo via "ok" in sessione

**Intento del Director:**
Costruire componenti placeholder per scheda del personaggio, meccanismo di equip, oggetti equippabili, oggetti consumabili e skill da equippare. I componenti devono essere già funzionali e collegati al sistema di skin, in modo che il lavoro Golden UI possa concentrarsi sull’estetica senza rifare i contratti.

**Formulazione proposta da Claude:**
Costruire un piano ombrello con sub-piani per: (1) scheda del personaggio, (2) meccanismo di equip, (3) oggetti equippabili, (4) oggetti consumabili, (5) skill da equippare. Ogni componente sarà un placeholder che implementa il contratto funzionale e l’integrazione con il sistema di skin (skinConfig, i18n, config-first, component reuse), in modo che il successivo lavoro Golden UI possa affinare la qualità visiva senza rifare i contratti.

**Formulazione approvata (FROZEN):**
Il progetto RPG costruisce un piano ombrello con sub-piani per scheda del personaggio, meccanismo di equip, oggetti equippabili, oggetti consumabili e skill da equippare. Ogni componente sarà un placeholder funzionalmente corretto e skin-wired, integrato con skinConfig, i18n, config-first e component reuse, in modo che il lavoro Golden UI possa affinare l’estetica senza rifare i contratti.

---

## v11 — Skill Check Web V1: la rete lanciata, e il fallimento critico messo in scena

**Status:** `FROZEN`
**Date:** 2026-08-18
**Authorized by:** Fausto
**Reason:** decisioni date esplicitamente in sessione, una per una

**Intento del Director:**
Uno *skill check cinematografico*, non un astrolabio. L'avversario è una
ragnatela — scelta contro il rovereto dopo test di fattibilità comparato. Il
fallimento critico vale il 5%, **viene dato** dal sistema, e va **messo in
scena**, non modellato.

**Decisioni ferme (ognuna data dal Director, non dedotta):**

1. **Nome:** `skill-check-web-v1` (rotta, cartella `src/ui/skillCheckWebV1/`,
   componente `SkillCheckWebV1`). Scelto per non collidere con
   `/minimal-skillcheck` e `/minimal-skillcheck-v6` già esistenti.
2. **Metafora:** ragnatela. Il rovereto è stato prototipato e scartato: leggeva
   come ghirlanda decorativa invece che come minaccia — l'opposto del motivo per
   cui era stato proposto.
3. **Il ragno NON esiste.** Corollario dato dal Director: i fili non si posano
   uno per volta, la rete **viene lanciata** come evento unico. Il beat 1 non è
   tessitura, è **lancio**.
4. **I raggi sono addolciti verso il BASSO** in coordinate mondo, non
   perpendicolarmente al raggio. Argomento del Director: se piegano verso il
   basso non può nascere una spirale, perché metà delle linee curverebbe verso
   l'alto. Verificato: regge anche a curvatura estrema.
5. **Il bordo** è una curva liscia a fascio doppio con nodi di ancoraggio.
   Approvato dopo tre tentativi falliti (cerchio con tremolio, esagono,
   tridecagono): il difetto comune erano le faccette.
6. **Le punte della stella BUCANO il telaio.** Dentro il muro la stella è piena
   (regione di successo vera, dove la pallina può fermarsi); fuori resta solo il
   contorno, perché la pallina non esce dall'arena e una campitura piena
   promette un successo non ottenibile.
7. **Fallimento critico: 5%, viene dato, NON è una regione geometrica.**
   Non c'è vittoria automatica: il fallimento critico esiste sempre. Ma non si
   modella una probabilità nel board — l'esito è scelto a monte e il board lo
   mette in scena. Messa in scena approvata: la pallina si è **già fermata sulla
   stella** e un filo superstite la agguanta. Sapore X-COM: la drammaturgia sta
   nella sorpresa dopo il sollievo, non in una meccanica di dadi.

**Cosa questo NON autorizza:**
- Nessun tetto geometrico, anello o sacca dedicati al fallimento critico. Il
  tetto alle valli è stato implementato, misurato (area 0.13–0.53%, sacca larga
  3px) e **smontato**: un tetto sul raggio non può garantire un'area.
- Nessuna vittoria automatica, in nessuna forma.
- La parola "spirale" non descrive niente di questa geometria: le trasversali
  sono **trame**, corde fra raggi consecutivi. Il lessico è quello della
  tessitura (ordito / trame), non della biologia.

**Invarianti verificati che non possono rompersi:**
- punte della stella esattamente a `rOf(stat)` — errore misurato `0.0e+0`
- parità = 50.09% dell'area a **ogni** livello (`VALLEY_F = 0.3675`),
  scale-invariante da 20/20 a 95/95
- graduazione **equal-area** (`rim·√(k/N)`): lettura esatta, scarto `0.000`. La
  graduazione lineare — quella di V6/V7 oggi — sbaglia fino a **+12.5 pt** e fa
  leggere tre numeri diversi alle tre parità
- la graduazione vive sul **board** (scala 1..99), non sulla tela: la tela porta
  il carattere, il board porta la misura

**Still unresolved:**
- Il beat del fallimento critico è in progettazione verificata; la messa in
  scena precisa (tempi, meccanismo del filo, cosa non deve telegrafare) non è
  ancora chiusa.
- Il movimento del lancio non è mai stato giudicato: il pane del browser congela
  `requestAnimationFrame`, quindi solo il Director può approvarlo.
- La rete quasi scompare a stat molto alta. Con il crit-fail non geometrico non è
  più un problema di correttezza, ma resta una scelta di regia aperta.
- Se le tacche di `drawAxisRig` in V6/V7 vadano corrette a equal-area: per la
  stessa ragione dimostrata qui, **la scala attuale di V6/V7 è fuorviante**.

---

## v12 — Strato punti-stat, Trial by Fire, consumabili e authoring delle attivita'

**Status:** `FROZEN`
**Date:** 2026-08-20
**Authorized by:** Fausto
**Reason:** "approvo cn queste modifiche" — avallo esplicito sulla candidata rev. 2 presentata in sessione, con le correzioni del turno finale (config-first, "pool" invece di "DB")

**Relazione con v10:** v10 congela i *contratti dei componenti placeholder* (scheda, equip,
equippabili, consumabili, skill) realizzati in `src/pages/hero-components-lab.tsx`. v12 sta
**sopra** v10: definisce da dove vengono i numeri, come i consumabili entrano ed escono dalle
attivita', e come le attivita' si autorano. Non rimpiazza v10, la alimenta.

### Vincolo trasversale (ribadito dal Director, prevale su tutto il resto)

**Config-first, sempre. Tutti i numeri e i valori nominati qui sono il DEFAULT ATTUALE, non
valori hardcoded.** Vivono in config modules validati Zod e consumati read-only da UI/logica
(`.windsurf/rules/philosophy.md` §Config-first). Ogni numero in questo documento va letto come
"il default che stiamo usando adesso", mai come costante. Corollario: **single source of truth**
— ogni concern ha esattamente una casa canonica, la duplicazione e' un bug.

### User-stated

- Le stat vivono su una **scala a punti** con **modificatori di peso** per stat:
  HP x4 (-20 punti = -80 HP; base 200 -> 120), TxC ~x1 su base 50% +25% se armato
  (-20 punti -> 55% di colpire). Default attuali, non hardcoded.
- Ordini di grandezza a occhio: eroi fino a ~+25, PG normali fino a ~+5, negativi fino a ~-20.
  **Non stabiliti a tavolino: vanno decisi e implementati.** Requisito fermo: facilmente
  modificabili — cioe' config-first.
- Confine Balancer<->equip: il danno medio della scheda e' il danno di un'**arma media**;
  il +25% TxC e' l'essere armato.
- POI -> POI-detail -> **slot rack** -> slot. **Ogni slot ha modificatori specifici e ne
  conferisce.**
- Mandare **piu' PG degli obbligatori** deve poter dare: loot migliore, minor probabilita' di
  morte, o **spostare la probabilita' di morte da un PG a un altro** (PG deboli come carne da
  macello).
- **Trial by Fire**: un PG non-eroe che supera **3 quest** (default) con **deathChance >= 5%**
  (default) diventa un personaggio eroico; le sue stat aumentano vertiginosamente. Da
  implementare **e da documentare**.
- **Tutti possono equipaggiare tutto.** Il **numero di skill equipaggiabili dipende da un
  valore tipo Intelligenza** (o simile).
- Consumabili: modo per **mostrarli**, ottenerli da **quest o job di edifici speciali**,
  **mandarli** nelle quest e **usarli** nelle quest. Il consumo e' **scelta del giocatore**.
- Modo **carino, estetico** per creare e modificare le attivita' (quest/job), e per generarle
  **automaticamente**.
- Deve esistere comunque un **pool di quest prestabilite** (non un DB reale: nel progetto oggi
  non si usano DB — JSON o formato equivalente).
- Distinguere nome-del-valore da nome-della-stat (HP = valore, Costituzione = stat che lo
  calcola con un calcolo matematico): **riconosciuto ma rinviato**, non interessa ora.
- Dove serve un nome non ancora deciso, usare **nomi temporanei**.

### AI inference (marcata come tale)

- Il livello mancante e' uno **strato punti-stat sopra lo strato valori**, con tasso di cambio
  per stat. Il tasso di cambio e' il **peso HP_eq gia' esistente e gia' validato Monte Carlo**
  (`+10 Damage ~ +50 HP`, weight 5.0; TxC 2.0), non un secondo sistema parallelo.
- La formula del Director combacia con quella canonica: `hitChance = TxC + 50 - Evasion`
  (`src/docs/docs/BALANCING_SYSTEM.md`), con `BASELINE_STATS.txc = 25`. Il "+25% perche' armato"
  non e' un modificatore percentuale: e' il contributo `txc` dell'arma. `50 + 25 - 20 = 55`.
- Serve **un solo modello di contributo con provenance**
  (`base | equip | skill | consumable | slot | trial-by-fire`): le fonti nominate dal Director
  sono la stessa operazione sulla stessa valuta. E' cio' che rende vero il "facilmente
  modificabile" invece che dichiarato.
- `deathChance` va da **per-quest** (`questConfig.ts:58`, default 0.01-0.08) a **per-slot**:
  senza questo, "spostare la morte da un PG a un altro" non ha dove esistere. Prerequisito
  strutturale delle altre due parti.
- `survivalCount` esiste gia' su `ResidentState` (`testResidents.ts:26`) ed e' il contatore
  naturale di Trial by Fire, ma **non filtra per deathChance**: va filtrato o affiancato da un
  secondo contatore.
- Il confine PG<->equip e' **gia' dichiarato** nel Balancer dal flag `baseStat`:
  `hp, damage, txc, evasion, critChance, critMult` = pool umano; `ward, armor, resistance,
  armorPen, penPercent, lifesteal, regen` = solo equip/talenti/razze; `isDetrimental` per
  `failChance/failMult`. **Il caso non coperto e' l'equip che contribuisce a una `baseStat`**
  (l'arma su `txc`).
- `intelligence` esiste gia' in `defaultConfig.ts:292` ma **come requisito di archetipo, non
  come stat del residente**: per reggere gli slot skill va promossa a stat, oppure va scelto
  un altro valore.
- **Tre baseline HP in conflitto**: `BASELINE_STATS.hp = 100` (il bersaglio su cui sono stati
  tarati TUTTI i pesi Monte Carlo), 200 (l'umano base dichiarato dal Director), 280/210
  (`TEST_RESIDENTS`). Non e' estetica: se l'umano base ha 200 HP, ogni punto HP vale metta' in
  TTK e **tutti gli altri pesi sono fuori scala di 2x**. Una sola puo' essere l'unita' di
  misura; le altre due derivano da lei.
- Collisione lessicale: `heroic` oggi qualifica la **difficolta' quest**
  (`story|skirmish|dangerous|heroic`, soglie skill-check 30/45/60/75 in
  `questSkillCheckConfig.ts:24`), non lo stato del PG.
- Quest Chronicle: **il momento della scelta esiste gia'** come tipo di fase `timedChoice`
  (`types.ts:283`, colore skin in `QuestChronicle.tsx:66`). **Manca il consumabile**:
  `QuestPhaseRequirement` copre solo Trial / Combat / Work, e `PhaseOutcomeEffects` da'
  `resources / reputation / unlockActivityIds` — nessun oggetto d'inventario ne' in ingresso
  ne' in uscita. Va aggiunto un quarto tipo di requirement e un effetto di consumo.
- Il pool di quest prestabilite **esiste gia' come formato**: `QuestBlueprint` con `phases[]`,
  `requirements`, `successEffects/failureEffects`, `copy`, `riskProfile` (`types.ts:313`) e
  schema Zod in `quests/questBlueprints.schema.ts`. La domanda aperta non e' "dove sta il pool"
  ma **chi scrive dentro il pool**.
- Base UI: componenti v10 in `src/pages/hero-components-lab.tsx` (`EquipSlotRack`,
  `ConsumablePile`, `SkillDeck`, `PgDetailCard`, `EquippableItemCard`, `ItemDragToken`) piu'
  `ResidentSlotRack` sul lato POI.

### Nomi temporanei (autorizzati dal Director, sostituibili)

- `veteran` — il PG promosso da Trial by Fire (perche' `heroic` e' occupato dalla difficolta').
- `statPoints` — lo strato a punti (-20..+25 circa).
- `statScale` — il tasso di cambio punti -> valore di gioco (HP x4, TxC x1, ...).

### Emendamento rev.2 — 2026-08-21 (Director, stessa sessione)

Quattro decisioni che cambiano la direzione A come registrata sopra:

1. **Il confine non e' un oggetto separato: e' la TELA IN EVIDENZA.** Prima si disegna la
   ragnatela intera, poi si ripassa il giro di trame che passa dal muro. Le 24 barre viola
   tangenti sono smontate — un oggetto separato che segna un'area rischiava di diventare il
   secondo goo, che e' l'errore individuato dal Director sul goo stesso.
2. **Il confine deve avere la casualita' della tela**, e puo' cambiare forma a ogni tiro:
   «puo' cambiare, anzi e' meglio». Quindi nessun blocco del jitter degli angoli dei raggi.
3. **Le proporzioni non devono essere precise al 100%:** «noi sappiamo in anticipo dove si deve
   fermare la pallina». L'esito e' scelto a monte, quindi la geometria e' un'illustrazione
   accurata a qualche punto percentuale, non un calcolo vincolante.
4. **IL BORDO SPESSO E' IL FALLIMENTO CRITICO — «non e' solo estetica».** Questo **revoca** il
   divieto della v11 («nessun tetto geometrico, anello o sacca dedicati al fallimento
   critico»): il Director assegna esplicitamente al bordo il mestiere di portare il 5%.
   Nota di provenienza: il divieto della v11 nasceva da una misura sulle SACCHE nelle valli
   (0.13% d'area, larghe 3px) — un anello invece regge il numero, ed e' questo che rende
   praticabile la decisione nuova.
5. **«Non solo i nodi»:** la linea porta il confine, il nodo lo ancora. Entrambi.

**Meccanismo (AI inference, misurato):** una trama e' una corda fra due raggi consecutivi che
cede verso il mozzo, quindi fra la corda e il muro resta una LUNETTA. L'insieme delle lunette
e' la fascia di fallimento critico, con bordo interno = un filo vero della tela e bordo esterno
= il muro fisico (quindi la pallina rimbalza sul disegno, non contro il nulla).
L'area della fascia dipende **solo** da (raggi x cedimento) e **non** dalla difficolta' —
verificato identico a difficolta' 20, 50 e 80:

```
cedimento 0.17:  14 raggi -> 9.22%   18 -> 6.35%   22 -> 5.23%   26 -> 3.93%
spread fra 6 seed a 22 raggi: 4.73-5.26%
```

Quindi 22 raggi e il giro scalato per bisezione fino all'area esatta: **forma casuale, area
imposta**. Lo spessore e' irregolare per costruzione — spesso dove i raggi sono larghi, sottile
dove sono vicini — ed e' li' che si vede la casualita' della tela.

**Bug trovato e corretto di conseguenza:** `inEpic` usava una fascia di spessore FISSO
(`epicW = (R-3)*crit% = 17.9px`), che valeva il 31.9% dell'area a difficolta' 20, il 17.8% a 50,
il 12.4% a 80 e il 10.4% a 99 — invece del 5%, e variabile con la difficolta' mentre il
fallimento critico e' una costante di sistema. Ora la soglia e' proporzionale
(`muro * sqrt(1-crit/100)`), quindi l'area e' esattamente crit% a ogni difficolta'.

**Cosa resta disallineato, dichiarato:** la fascia DISEGNATA e' festonata, quella del VERDETTO
e' uniforme. Le due hanno la stessa area (5%) ma non la stessa forma. Unificarle vuol dire far
leggere al resolver il giro di trame del tiro corrente.

### Emendamento rev.3 — 2026-08-21 (Director, stessa sessione)

Decisioni sulla CATENA DI RISOLUZIONE, tutte User-stated:

1. **Si tirano ENTRAMBI i D100 prima di qualunque disegno**: esito *e*
   ferita/morte/niente. Non "prima l'esito, poi il rischio".
2. **Dalla coppia si ricava il punto d'atterraggio**, e lo si sa prima di animare.
3. **Prima dell'animazione si deve sapere che il board disegnato puo' soddisfare quel punto.**
4. **Se non lo puo', si cambia la GEOMETRIA** — non si riestrae il tiro. E basta cambiare
   «la posizione o l'inclinazione», non ridimensionare le bande.
5. **Il vincolo e' di INTERSEZIONE, non di evitamento.** Correzione esplicita di una mia
   inferenza sbagliata: avevo scritto che le crepe del terremoto non devono toccare il punto
   d'atterraggio. Falso — se l'esito e' `almost + ferita` **ci deve essere** un punto dove il
   terremoto della ferita tocca l'almost. La regione richiesta e'
   `regione(esito) ∩ zona raggiunta dal terremoto(rischio)`.
6. **Tiro unico**, e la pallina si ferma dove deve. Non nei paraggi.
7. **`almost` NON e' garantito**, puo' stare fuori dall'area. Garantiti sono solo il **5% di
   fallimento critico** e il **5% di successo critico**, ed entrambi sono **valori variabili**
   da config, non costanti.
8. **Il bordo ha priorita' SULLA stella:** «epicFail e' semplicemente il bordo come sempre».
   La tela sta sopra il fiore, quindi il bordo non viene mai coperto.
9. **Successo critico = 5% dell'area di successo** (stella ∩ arena), non dell'arena e non
   dell'unione.
10. **Messa in scena del secondo dado:** i due terremoti — fenditura che si chiude per la
    ferita, spacco che resta aperto per la morte.
11. **Impatto puntuale** al posto del flash bianco globale finale.

**AI inference (misurato) che sostiene il punto 4:** le trasformazioni ammesse per far esistere
l'intersezione devono **conservare la misura** — rotazione, fase, seed — perche' ridimensionare
una banda cambierebbe la probabilita', cioe' romperebbe il numero mostrato al giocatore per far
entrare un caso particolare. Rotazione e fase si': raggio e spessore no.

**AI inference (misurato) sul cap:** con `almost` non garantito l'unica banda incassata a
prescindere e' il 5% di fallimento critico, quindi il massimo successo mostrabile e' **95** —
cioe' quello che `shownProb` fa gia'. Il mio 90 di due turni prima assumeva `almost` garantito
ed era sbagliato.

### Still unresolved

- Di quanto salgono le stat alla promozione; se la promozione e' certa o probabilistica; se e'
  irreversibile e se un veteran puo' retrocedere.
- La formula esatta slot-skill <-> Intelligenza (o quale valore la governa).
- Percorso di authoring delle attivita': editor in-game, offline, o ibrido (JSON canonico +
  editor che esporta verso quel JSON + generatore che produce lo stesso formato). Rischio
  nominato: un editor che salva "per comodita'" in localStorage crea una quarta sorgente di
  verita'.
- Quale delle tre baseline HP e' l'unita' di misura canonica. **Vincolo fermo: una sola
  sorgente, le altre derivate.**
- Se il negativo (-20) e' raggiungibile per debuff, per nascita, o entrambi.
- Nomenclatura valore<->stat (HP / Costituzione): rinviata esplicitamente dal Director.

### Cosa v12 NON autorizza

- Nessun numero hardcoded in componenti o logica: tutti i default nominati qui vivono in config
  Zod-validata.
- Nessuna seconda sorgente di verita' per baseline, pesi, blueprint quest o inventario.
- Nessun secondo sistema di pesi parallelo a HP_eq.
- Nessuna implementazione prima che il planner abbia prodotto un piano: v12 e' una desiderata,
  non un mandato di esecuzione.

## v13 — Skill Check Web V1: contenimento e avversario sono due oggetti distinti

**Status:** `FROZEN`
**Date:** 2026-08-21
**Authorized by:** Fausto
**Reason:** "Aggiorna, scelgo A" — avallo esplicito sull'aggiornamento e scelta della
direzione A fra le tre presentate in sessione esplorativa.

**Relazione con v11:** v13 **sostituisce** i punti 3 e 6 di v11 e ne conserva tutto il resto.
v11 diceva che la tela *e'* il muro dell'arena e che la stella la strappa crescendo; v13 dice
che il muro e' un oggetto separato e che la tela resta intera. Gli invarianti numerici di v11
(punte a `rOf(stat)`, parita' = 50%, `VALLEY_F = 0.3675`) restano validi e non sono toccati —
e' proprio la separazione a garantirlo.

### User-stated (dato dal Director, non dedotto)

1. **Il contenimento e l'avversario sono due cose diverse.** La pallina deve rimbalzare
   *circa* dove stava il goo, ma quell'area si puo' rappresentare come si vuole.
2. **Quell'area deve mostrarsi DIVERSA** — magica, di un altro colore.
3. **Non un cerchio: LINEE** che stanno circa da quelle parti. La pallina puo' muoversi
   ovunque ma non superarle.
4. **La ragnatela va disegnata tutta, bella e intera.** Non si spacca.
5. **Ordine dei beat:** prima appare il fiore, poi le si butta addosso la tela.
6. **Il goo non esiste piu'.** Una cosa sola puo' essere l'avversario.
7. **La ghiera di bronzo resta un cerchio** al bordo del board.
8. **Direzione scelta: A — campo di contenimento a barre tangenti.** Scartate: B (confine che
   si rivela solo all'impatto) e C (confine come cambio di medium).

### AI inference (derivato, marcato come tale)

- **Le barre devono essere TANGENTI al muro, non corde.** Un poligono circoscritto tocca la
  curva in un punto per lato e sta fuori altrove: la pallina non puo' attraversare una barra,
  e la bacia dove la barra e' tangente. Con le corde succede l'opposto: la pallina passa oltre.
  Questa non e' una scelta estetica, e' la differenza fra funzionare e non funzionare.
- **La tangenza va calcolata sulla CURVA del muro, non su un cerchio.** Prima ipotesi mia,
  sbagliata: barre perpendicolari al bisettore del proprio arco. Misurata: errore massimo fino
  a 27-85px con difficolta' disomogenee, perche' `rCheckAt` varia in modo monotono attraverso
  ogni settore e una retta tangente a un cerchio non la segue. Tangente alla curva vera
  (includendo dr/dtheta) e poi spostata in fuori del minimo necessario:

  ```
  barre |  tutte 50 |  tutte 20 | misto 65/55/70/40/85 | estremo 10/90/15/85/20
     12 |   15.8px  |    8.5px  |        23.2px        |        33.9px
     16 |    9.0px  |    4.8px  |        13.9px        |        19.4px
     20 |    5.4px  |    2.9px  |         8.9px        |        12.4px
     26 |    3.6px  |    1.9px  |         5.5px        |         7.6px
  ```
  `errore` = quanto la pallina si ferma PRIMA di toccare la barra, nel punto peggiore.
  **20-26 barre tengono l'errore sotto la decina di pixel su tutto lo spazio delle
  difficolta'**, e con la pallina di raggio 9 e un alone di 8-10px sulla barra il residuo e'
  assorbito dall'alone.
- **Il muro fisico resta `rCheckAt` invariato**, quindi nessuna probabilita' si muove: la
  separazione fra contenimento e disegno costa **zero** sul bilanciamento. Per confronto,
  portare il muro sul festone della tela costerebbe la parita' da 50.00% a 54.32% e una
  ricalibrazione di `VALLEY_F` da 0.3675 a 0.2955 (misurato).
- **Gerarchia di valore:** fiore (premio) sopra tutto, tela (minaccia) al 70%, barre (regola)
  distinte per famiglia di materiale — la seta e' fredda e diffusa, la barra e' glifo compatto
  e saturo. Le barre vanno **sotto** la tela.
- **La barra reagisce solo quando viene invocata:** al bacio della pallina lampeggia. La regola
  si manifesta all'impatto, non prima.
- **La tela non racconta piu' le probabilita'.** Prima copriva la sola regione di fallimento,
  quindi la sua estensione *era* il rischio. Ora copre tutto e non si rompe: il numero lo
  dicono la stella e l'arena, e lo risolve la pallina.

### Cosa questo NON autorizza

- Nessuna ricalibrazione di `VALLEY_F` ne' spostamento del muro fisico: `rCheckAt` non si
  tocca.
- Nessuna regione geometrica per il fallimento critico — il divieto di v11 resta in vigore, e
  le barre non sono un'eccezione: non devono fare niente di speciale al crit-fail finche' il
  Director non lo chiede.
- Nessun ritorno del goo sotto altro nome: niente campiture d'area che leggano come sostanza.
- Nessuna barra come CORDA del muro (la pallina la attraverserebbe).

### Still unresolved

- ~~Estensione della tela~~ **RISOLTO 2026-08-21, Director:** «grande come il board e appesa
  alla ghiera coi tiranti». La tela copre tutto il board e i tiranti la legano alla ghiera, che
  diventa il ramo. Corollario: il muro dell'arena non e' piu' segnato dalla tela in nessun
  punto, quindi il campo a barre non e' un abbellimento — e' l'unica cosa che dice dove la
  pallina rimbalza. I due pezzi vanno insieme o il board mostra una pallina che sbatte
  contro il nulla.
- **Se le barre debbano portare la misura** (piu' fitte o piu' accese = difficolta' piu' alta)
  o se la misura resti al righello sul board.
- **Se la tela debba riavere un mestiere informativo** senza rompersi — l'ipotesi sul tavolo e'
  la densita' proporzionale alla difficolta'.
- **Il movimento non e' mai stato giudicato:** il pane del browser congela
  `requestAnimationFrame`, quindi lancio, arrivo della tela e rimbalzi li approva solo il
  Director.

---

## v14 — Skill Check: una materia sola, due stati. Il goo è la tela coagulata

**Status:** `FROZEN`
**Date:** 2026-08-22
**Authorized by:** Fausto
**Reason:** "approvo" esplicito sulla candidata presentata in sessione, dopo sei turni di
esplorazione e una ricerca sulla semiotica del segno visivo (Peirce: icona / indice / simbolo).

**Relazione con v13:** v14 **sostituisce** la direzione A della v13 (il confine come oggetto
separato, prima barre tangenti poi trame in evidenza). La catena di risoluzione di v13 rev.3
(PLAN-008: due D100 prima, intersezione, atterraggio garantito) **resta valida e non è toccata**.

### Il difetto che v14 corregge, e perché era strutturale

Sei tentativi hanno fallito sulla stessa domanda del Director — «si capisce a colpo d'occhio che
se cadi qui hai perso?» — e la causa non era il contrasto (misurato 9.1:1, tre volte la soglia)
né la palette. Era che **il fallimento non era una cosa**: era l'avanzo del fiore. Un avanzo non
ha nome, e ciò che non si può nominare non si può leggere.

In termini di Peirce si stavano costruendo **simboli** (forme che vanno spiegate) dove serviva un
**indice** (un segno che si legge per connessione fisica, senza convenzione). Le forme astratte
richiedono contesto e familiarità per significare: è l'opposto di «a colpo d'occhio».

### User-stated (parole del Director)

1. **La ragnatela è una materia sola, e un pezzo di essa si separa come GOO.** Il goo è il
   fallimento.
2. **La stella cambia forma** in funzione dello spazio che occuperebbe: tanto spazio → fiore
   (valli larghe); spazio medio → stella; tutto lo spazio → stella con **valli ancora più
   strette**.
3. Il fallimento è una **superficie forte**: se ti fermi lì, hai perso.
4. **La parte dove rimbalza la pallina deve essere materia negativa**, non chiara.
5. **Il cerchio attorno alla ragnatela va via.**
6. Una differenza di **30 punti** fra stat e difficoltà non può già rendere il fallimento
   illeggibile.
7. La stella a cinque punte ha senso **con cinque stat**; con altri numeri il Director è aperto
   a proposte.
8. La tela va **sotto** (disegnata prima), come nelle versioni precedenti.

### AI inference (derivata, marcata come tale)

- **La variabile è l'AMPIEZZA delle valli, non la profondità.** L'area costa larghezza ×
  profondità, la visibilità costa solo lunghezza: stringendo l'ampiezza il costo in area crolla e
  l'incisione resta lunga. Misurato su un'arena da 192 di raggio:

  ```
  successo 50% → valli 38.4°  (fiore)          fallimento come anello: 56px spalmati
  successo 70% → valli 23.0°  (stella)                                  31px
  successo 85% → valli 11.5°  (stella aguzza)                           15px
  successo 95% → valli  3.8°  (disco inciso)                             5px
  a 95%: cinque fessure larghe 13px alla bocca e LUNGHE 144px, contro un anello da 5px
  ```

  La progressione del punto 2 non è una scelta di stile: è la soluzione dell'equazione.
- Il tentativo precedente (variare la profondità a ampiezza fissa) porta necessariamente al
  cerchio — misurato: a 95/20 la matematica risponde «valli = 1.000», cioè un disco. È l'errore
  che v14 corregge.
- **Il goo deve circondare il muro per tutto il giro**, o il punto 4 non è garantito. La fascia
  costa il suo spessore in successo massimo mostrabile, e lo spessore minimo è il raggio della
  pallina (4.7% del raggio dell'arena → 9% dell'area → cap 91%).
- **Filamento → massa è un INDICE**, e per questo si legge senza legenda: è la ragione per cui
  questa direzione è più forte di spine (icona ambigua: già scartate come «ghirlanda
  decorativa») e di crepe (segno già occupato dal secondo dado).
- Le fessure devono **allargarsi verso la bocca**: a 95% sono larghe 13px e la pallina ha raggio
  9, quindi appoggiata dentro coprirebbe tutta la fessura e la lettura sarebbe ambigua.
- Il passaggio filamento→massa deve leggersi come **la stessa materia**: stessa famiglia di
  colore e filamenti annegati visibili nel goo, come insetti nella resina. Un goo a tinta piatta
  annulla il meccanismo.

### Cosa questo NON autorizza

- Nessun anello, cerchio o bordo continuo disegnato attorno alla tela (punto 5) — incluso il
  taglio della lastra di ghiaccio, che è il cerchio attualmente visibile.
- Nessuna variazione della sola profondità delle valli a ampiezza fissa: è la strada che porta al
  cerchio.
- Nessun secondo significato sulle crepe: restano la messa in scena del secondo dado.
- Nessun ritorno del fallimento come «avanzo» senza nome.

### Invarianti che restano

- punte della stella a `rOf(stat)`, errore misurato `0.0e+0`;
- `rCheckAt` è il muro fisico: non si tocca, o si muovono tutte le probabilità;
- catena di risoluzione di PLAN-008: due D100 prima del disegno, punto d'atterraggio
  nell'intersezione esito ∩ zona, traiettoria che termina sul punto, `spatialVerdict` asserzione;
- lo stream RNG della frattura resta salato e separato.

### Still unresolved

- se le fessure stanno **sugli assi** (una per skill, quindi «questa skill ti tradisce») o **fra
  gli assi** come le valli di oggi;
- **il colore della vittoria** — mai scelto. Candidata non confermata: smeraldo (praterie della
  bibbia, convenzione vivo/morto, non compete col bronzo);
- **quanto può scendere il successo massimo mostrabile** per pagare la fascia di goo al muro
  (il minimo derivato è 91%);
- la famiglia di forme per numeri di stat **diversi da cinque**;
- se `bg.png` desaturato c'entra ancora: il Director ha messo in dubbio la propria idea, quindi
  resta candidata aperta e non è un requisito.

---

## v15 — La stella copre la trama. Il personaggio, la difficoltà, e la differenza

**Status:** `FROZEN`
**Date:** 2026-08-22
**Authorized by:** Fausto
**Reason:** "Approvo il piano, procedi" — sulla candidata v15 presentata in sessione.

**Relazione con v14:** v15 **sostituisce** la v14. Non la corregge: ne rovescia la direzione.
La v14 trattava il fallimento come una fascia da inventare al muro, e la forma come un
parametro da adattare fino a far tornare l'area. Qui non si adatta niente: ci sono due
forme, entrambe date dai dati, e la prova è la loro differenza.

### Il modello

    la stella   = il personaggio      (cinque punte, le cinque stat)
    la trama    = la difficolta       (la materia sotto)
    la prova    = quanto resta scoperto

### User-stated (parole del Director)

1. **La stella è il personaggio.** Cinque punte, le cinque stat.
2. **La difficoltà è la materia sotto**, e la prova è **quanto ne resta scoperto** rispetto
   alla stella che le sta sopra.
3. La percentuale di successo è la parte **coperta**.
4. **La materia della difficoltà è tessuta, non colata.** «Non riusciamo a fare un'estetica
   con movimenti tipo catrame, per questo siamo passati alla ragnatela.» Questo è il vincolo
   che decide la materia: il catrame chiede una superficie che si deforma in continuo, la
   seta no.
5. Come il sistema di **Dispatch** (cinque stat, la prova come copertura di una richiesta),
   ma **più bello e più ricco**.
6. **Ferita e morte stanno dentro entrambe le regioni**: ferito+successo e morte+fallimento
   devono poter accadere.
7. **Solo la stella.** Nessuna famiglia di forme alternative: il fiore non serve.
8. **Nessun tetto artificiale.** Se il successo è automatico non si tira lo skill check: si
   mostra il risultato.

### AI inference (derivata, marcata come tale)

9. Il dominio della pallina è la materia della difficoltà: si ferma sul coperto → successo,
   sullo scoperto → fallimento. È un **indice** e non ha bisogno di legenda.
10. `P(successo) = area(trama ∩ stella) / area(trama)`. Nessun fitting, nessuna bisezione,
    nessuna manopola: due forme dai dati, la percentuale è la sottrazione.
11. La geometria della difficoltà **esiste già** nel codice — `axisCheck` / `rCheckAt`. Oggi
    è un muro invisibile: va resa visibile, non inventata.
12. Lo scoperto appare **dove la stat non arriva**, cioè sull'asse della skill che tradisce:
    è questo il «più ricco» rispetto a una barra di copertura.
13. La stella che sborda oltre la trama non copre niente, perché là non c'è materia da
    coprire: è talento che la prova non chiede.
14. Il punto 8 **sostituisce** il tetto dell'87,98% e la fascia di spessore minimo della
    v14: erano artefatti di una banda inventata dall'AI, non requisiti del Director.
15. Cadono anche: il colore della vittoria (la stella è il personaggio, non ha un colore
    della vittoria — la voce era un'invenzione dell'AI nata da una preview dipinta di verde),
    e la domanda «fessure sugli assi o fra gli assi», che si risolve da sé perché lo scoperto
    compare dove la stat è corta.

### Cosa questo NON autorizza

- nessuna materia che richieda deformazione continua di superficie (catrame, colata, fluido);
- nessuna forma scelta o adattata per far tornare una percentuale;
- nessuna fascia, anello o bordo continuo inventato per «fare da fallimento»;
- nessun secondo significato sulle crepe: restano la messa in scena del secondo dado.

### Invarianti che restano

- punte della stella a `rOf(stat)`, errore misurato `0.0e+0`;
- catena di risoluzione di PLAN-008: due D100 prima del disegno, atterraggio
  nell'intersezione esito ∩ zona, traiettoria che termina sul punto;
- i due assi ortogonali di `zones.ts` — ed è il punto 6 che li conferma come scelta, non
  più solo come correzione di un bug;
- lo stream RNG della frattura resta salato e separato.

### Still unresolved (differite dal Director: «vedremo»)

- se la trama scoperta è **dipinta** (`bg.png` desaturato come impasto) o solo **di filo**:
  si decide dopo i test, guardando entrambe le versioni;
- la soglia oltre la quale il check non si tira più — 95%+ «la cosa di XCOM», o un disegno
  specifico per il 95%.

---

## v16 — Il goo torna, ma come densità e non come colata. La stella dimagrisce per gradi

**Status:** `FROZEN`
**Date:** 2026-08-29
**Authorized by:** Fausto
**Reason:** «fai la V16. rieproviamo cn goo e valutiamo. A+B va bene» — avallo esplicito
sulla revoca del divieto della v15 e sulla direzione A+B emersa in sessione esplorativa.

**Relazione con v15:** v16 **revoca il divieto di materia fluida** della v15 e **conserva
integralmente il modello**. La v15 vietava «catrame, colata, fluido» perche' il Director aveva
constatato che non si riusciva a ottenere quell'estetica; il Director decide ora di riprovarci
con una diagnosi nuova, e di valutare il risultato. Tutto il resto della v15 — stella =
personaggio, materia sotto = difficolta', prova = quanto resta scoperto — resta in vigore.

**Nota di processo:** le richieste R-032..R-039 hanno lavorato sul catrame **saltando la v15**,
che era la FROZEN piu' recente e lo vietava. La v16 sana quella deriva a posteriori. Il lavoro
gia' fatto non viene buttato: viene ricondotto sotto mandato.

### Il difetto che la v16 corregge, e perche' non era un problema di rifinitura

Sei tentativi sul goo, e tre AI esterne consultate sul video, hanno tutti concluso «manca
materialita' e fisica: aggiungi viscosita', filamenti, gocce, menischi, specular». La diagnosi
percettiva era giusta, il livello era sbagliato. Due risultati la ancorano:

- **Motoyoshi et al. (Nature, 2007)** e la letteratura successiva: la lucentezza percepita di
  una superficie dipende dalla **skewness positiva dell'istogramma di luminanza**, e correla
  *inversamente* con l'albedo. Una superficie scura viene riconosciuta come **materiale** solo
  se possiede una piccola popolazione di pixel molto luminosi.
- Una regione che assorbe tutta la luce viene letta come **vuoto**, e un occlusore quasi
  uniforme genera l'impressione che dietro non ci sia niente.

Misurato nel sorgente: il catrame e' dipinto con `rgba(1,3,14,.97)` → `rgba(3,5,20,.95)` →
`rgba(2,3,16,.90)`. **Tutta la massa vive in tre valori sul fondo della scala**, quindi la sua
skewness e' nulla per costruzione. Non e' catrame poco rifinito: e' percettivamente un buco, e
nessuna quantita' di viscosita' lo trasforma in sostanza.

### User-stated (parole del Director)

1. **Si riprova con il goo e si valuta.** Il divieto della v15 e' revocato.
2. **Direzione A+B approvata:**
   - **A — la coreografia.** La minaccia non nasce piu' al centro e cresce. Il modello dice
     che la minaccia e' *cio' che la stella non copre*, quindi periferica: l'animazione deve
     smettere di raccontare il contrario.
   - **B — il nero diventa densita', non colore.** Distribuzione di luminanza reale, con
     pochi picchi luminosi. Non simulazione fisica: indizi percettivi.
3. **Il bottone resta al centro.** «Se nn al centro nn so dove metterlo in modo che abbia senso
   se nn li. Fuori nn ha senso. Decentrato nn ha senso.»
4. **La ghiera di bronzo e' brutta e va rifatta.** Doveva essere «letteralmente il ring della
   Medal di /primitives», con «tipo 8 layer», secondo la guida sui componenti UI e la bibbia
   estetica del progetto.
5. **La stella dimagrisce per gradi.** «Nn dovrebbe essere fiore o stella o stella allungata,
   ma variare poco a poco (ogni petalo) in base al delta.» Le tre forme discrete cadono.
6. **Il teal interno non convince** e potrebbe avere piu' senso qualcos'altro.
7. **L'almost va mostrato correttamente.**
8. **Gli obelischi non restano in scena** con questo tipo di animazione.

### AI inference (derivata, marcata come tale)

9. Il punto 5 **sostituisce la regola delle tre forme** (fiore sotto 1.00, stella normale
   1.00-1.83, stella stirata verso phi^2) che era stata dichiarata chiusa. La famiglia discreta
   con commutazione a finestra sparisce: resta una funzione continua del delta, **valutata per
   punta** e non per l'intera figura, perche' ogni punta ha la sua stat e il suo delta. Sono
   cinque numeri, non uno: e' questo che rende leggibile *quale* skill ti tradisce (v15 §12).
10. Il punto 7 ha una causa misurata: la banda di *almost* **dipinta** e' un profilo scalato
    radialmente (`s*1.085`), quindi spessa ~25px sulle punte e ~10px nelle valli, mentre la
    fisica `inAlmost` usa **16px costanti**. Il disegno dice una cosa e il verdetto un'altra.
    «Mostrarlo correttamente» significa: la banda dipinta e' la banda che il verdetto usa.
11. Il punto 4 e' misurabile: il bezel attuale sono **tre cerchi** SVG, contro gli 8-12 layer
    che `visual_design_philosophy.md` prescrive come standard del progetto.
12. Il punto 2A non implica che gli obelischi restino in scena — il punto 8 lo esclude
    esplicitamente. La propagazione periferica va ottenuta senza ancore persistenti.
13. Vincolo di piattaforma confermato: Tauri su system WebView, **WebGPU non affidabile**
    (nessuna configurazione documentata in Tauri, 2026). Il WebGL2 SDF esistente e' il tetto
    tecnico: niente compute shader.
14. La geometria del modello **e' gia' corretta e gia' misurata** — `P = area(stella ∩ arena) /
    area(arena)`, punte a `rOf(stat)`, silhouette dipinta a 0.08px dalla teoria. Il lavoro della
    v16 e' sulla **pelle e sulla coreografia**, non sul modello.

### Cosa questo NON autorizza

- nessuna riscrittura del modello di probabilita': `P` resta l'area coperta sull'area totale;
- nessuno spostamento di `rCheckAt` — e' il muro fisico, e con lui tutte le probabilita';
- nessun compute shader / WebGPU;
- nessun ritorno della famiglia discreta di forme (fiore | stella | stella stirata);
- nessuna banda, anello o bordo inventato che non corrisponda a una regione che il verdetto usa
  davvero;
- nessun obelisco persistente in scena.

### Invarianti che restano

- punte della stella a `rOf(stat)`;
- `rCheckAt` invariato;
- catena di risoluzione di PLAN-008: due D100 prima del disegno, atterraggio nell'intersezione
  esito ∩ zona, traiettoria che termina sul punto;
- lo stream RNG della frattura resta salato e separato.

### Criteri di accettazione (misurabili, non estetici)

- **skewness** dell'istogramma di luminanza della regione scura **> 0**, con almeno 1-2% di
  pixel in fascia alta e nessun bin oltre il 65% del totale della regione;
- **nessun fotogramma** in cui la regione scura sia una macchia *centrale* connessa che occupa
  meno del 60% del raggio dell'arena;
- **contatto:** gradiente di luminanza misurabile entro N px dal bordo della stella, su tutto
  il perimetro (se e' 0, la stella e' un adesivo);
- **almost:** lo spessore dipinto coincide con `ALMOST_W` entro 1px su tutto il perimetro;
- **test a freddo:** 5 persone che non conoscono il gioco, frame statico, «quale regione e' la
  difficolta'?» — ≥80% corrette in ≤2s.

### Still unresolved

- **il colore interno** (punto 6): il teal e' in discussione, la sostituzione non e' scelta;
- **quale ricetta di ring** riusare come base per gli 8-12 layer: il progetto non ha oggi una
  ghiera che raggiunga quello standard, quindi va scelta o composta;
- **la forma della funzione di dimagrimento** per punta: monotona nel delta, ma la curva
  esatta non e' decisa.

---

## v17 — Il contratto di copertura vince sulla forma

**Status:** `FROZEN`
**Date:** 2026-08-30
**Authorized by:** Fausto
**Reason:** «avallo la desiderata» — avallo esplicito sulla formulazione presentata.
**Origine:** decisione del Director in sessione di pianificazione, verbatim:
«fiore pieno va bene, vince il contratto».

**Relazione con v16:** v17 **non sostituisce** la v16, la **completa**. La v16 stabiliva che
la stella dimagrisce per gradi e che ogni petalo varia col proprio delta, ma non diceva cosa
fare quando la forma richiesta dal contratto e la forma voluta dall'occhio divergono. Questa
e' quella regola, e serve perche' la divergenza e' stata **misurata**, non ipotizzata.

### Il difetto che la v17 chiude

Misurato sul modello parametrico gia' esistente:

- alla parita' una **stella vera** (fianchi a corda) copre il **34.4%**, non il 50%;
- con la valle del fiore inchiodata a 0.3675, **sette casi su sedici** sfondano in alto: a
  85/50 il massimo ottenibile e' 78.6% contro un bersaglio di 85%;
- la via d'uscita «stella grassa» e' vietata dal Director stesso, nel sorgente di V16:
  «la stella cicciona non voglio vederla mai».

Quindi contratto e forma **non sono conciliabili ovunque**, e senza una regola di precedenza
ogni taratura futura ricadrebbe nello stesso conflitto.

### User-stated (parole del Director)

1. **Vince il contratto.** `copertura = 50 + (stat − difficolta')`. La forma e' quella che
   serve a produrlo.
2. **Il fiore pieno e' accettato**, anche sopra la parita', anche dove l'occhio avrebbe
   preferito una stella.

### AI inference (derivata, marcata come tale)

3. La regola non e' dolorosa dove conta, e il motivo e' geometrico: **sotto e attorno alla
   parita' comanda la forma**, perche' li' le punte stanno dentro il muro e si leggono;
   **sopra la parita' comanda il contratto**, perche' li' il muro taglia comunque le punte e
   il contratto non contende niente di visibile.
4. Ne segue che **la valle del fiore va sbloccata** da 0.3675 fino a ~0.55 (0.416 a 80/50,
   0.442 a 85/50, 0.503 a 95/50, 0.541 a 99/50). La punta resta tonda: nessuna cicciona.
5. La precedenza vale **oltre il singolo piano**: governa il componente, non il lavoro in
   corso. E' per questo che sta in desiderata e non solo nella Spec di PLAN-010.

### Cosa questo NON autorizza

- nessuna stella a punta acuta con valle alta (la «cicciona»): resta vietata, ed e' impossibile
  da costruire nel modello V16;
- nessun ritorno della regola `punta/muro` come pilota della forma;
- nessun disco con cinque fessure;
- nessuna forma fuori dall'insieme ammesso, nemmeno per centrare il contratto: dove il
  contratto non e' raggiungibile si **satura**, e lo scarto va spiegato dalla frontiera di
  fattibilita' e non da una taratura opportunistica.

### Invarianti che restano

- punte della stella a `rOf(stat)`;
- `rCheckAt` e' il muro fisico e non si tocca;
- il bottone THROW resta al centro; gli obelischi non restano in scena;
- catena di risoluzione di PLAN-008.

### Still unresolved

- il caso **50/35** (scarto +7.7 nel campione), rimandato dal Director;
- il fondo interno: **pergamena** e' la candidata principale, non confermata.

---

## v18 — Knowledge & Design Repository governato per RPG

**Status:** `FROZEN`
**Date:** 2026-08-30
**Authorized by:** Fausto
**Reason:** avallo esplicito "approvo, usa chatGPT web e claude web"

### User-stated
- Consolidare le informazioni sparse (due account ChatGPT, repo Git, agenti) per il progetto RPG in un'unica fonte di verità.
- Il repository Git resta la fonte di verità: documentazione versionata, ADR, game data.
- ChatGPT Web, altri account ChatGPT, Devin, agenti e IDE devono consultare le stesse fonti.
- ChatGPT Web rimane interfaccia comoda per discutere gameplay, bilanciamento, design (voce/chat).
- Usare il protocollo multi-AI web con ChatGPT Web e Claude Web per esplorare l'architettura.

### AI inference
- Architettura: Git repo → canonical docs + game data + decisions → MCP → client AI.
- Gerarchia della verità: ADR accepted → canonical docs → game data → current implementation → proposals → agent notes → discussion.
- Separazione read path (retrieval via MCP/Git) e write path (proposta → PR → validazione → merge).
- Struttura `/docs` con sezioni numerate (`00_PROJECT`, `10_GAMEPLAY`, `20_BALANCE`, `30_DESIGN`, `40_ARCHITECTURE`, `decisions`, `agents`).
- Documenti chiave: `SOURCE_PRIORITY.md`, `CURRENT_STATE.md`, `AGENT_RULES.md`, `DECISION_PROCESS.md`.
- MCP inizialmente read-only; scrittura su workflow controllato.
- Fasi proposte: (1) consolidamento, (2) canonicalizzazione, (3) MCP, (4) AI orchestration.

### Still unresolved
- Trasferimento manuale dei contenuti dalle conversazioni ChatGPT: fuori scope tecnico ma da indicare.
- Quando abilitare la scrittura via MCP.
- Stack del server MCP (Node/TypeScript, Python, stdio/SSE).
- Criterio di done per la fase di esplorazione.
- Se il pattern deve essere clonabile per altri progetti e come.

---

## v19 — World Surface: ombre nuvole sempre attive, autorizzazione shader/parallasse overlay e Water Effect Lab

**Status:** `FROZEN`
**Date:** 2026-08-31
**Authorized by:** Fausto
**Reason:** «breath sempre on», «aggiorna i vincoli», e «voglio una pagina ad hoc x il mare con diversi tentativi uno accanto all'altro» — avallo direttoriale esplicito in sessione esecutiva.

**Relazione con v2, v5 e DESIGN_PILLARS §1:** v19 **non sostituisce** l'intento della mappa viva, ma **revoca due vincoli operativi** che il Director ha deciso di abbassare per permettere sperimentazione controllata sull'acqua e sulla profondità:
- il divieto di shader custom su World Surface diventa un **permesso condizionato** (lab, profilazione, fallback DOM);
- il divieto di parallasse si restringe ai **layer full-canvas baked 4240×2828**; nuvole, ombre, luce, token e altri overlay separabili possono usare micro-parallasse.

### User-stated (parole del Director)
1. **Le ombre delle nuvole devono essere sempre attive** (`breath` sempre on), non legate a un flag.
2. **I vincoli sono generici e possono essere cambiati dal Director** quando serve: shader custom, parallasse su overlay, e qualsiasi altro vincolo progettuale sono revisionabili su sua decisione esplicita.
3. **Serve una pagina ad hoc per il mare** dove provare diversi tentativi d'effetto uno accanto all'altro, sempre raggiungibile dal TestHub.
4. **Per l'acqua serve un piano intelligente, non altri tentativi alla cieca**: la pagina di laboratorio è lo strumento per confrontare tentativi misurabili, non una scappatoia per sperimentare a caso.

### AI inference (derivata, marcata come tale)
- Il revoca non è una licenza generica: shader e parallasse restano **profilati e documentati**; ogni tecnica nuova deve produrre un evidence log con frame-time, DPR, e fallback DOM.
- Le nuvole e le ombre sono overlay separabili, quindi la loro micro-parallasse non espone bordi neri sui layer baked.
- La pagina di lab è un test page (`/sea-effect-lab`) con due o più pannelli affiancati; ogni pannello è una configurazione valida del `WorldSurfaceRenderer`, non un componente isolato.

### Cosa questo NON autorizza
- Muovere layer full-canvas 4240×2828 con CSS transform o parallasse (resta vietato: esporrebbe bordi e cuciture).
- Attivare shader custom senza fallback DOM, profilazione, e approvazione del Director.
- Sostituire `WorldSurfaceWaves` o il piano reattivo con tentativi non misurati: il lab è confronto, non produzione.

### Invarianti che restano
- `prefers-reduced-motion` per tutti gli effetti.
- Budget misurato su WebView/Tauri.
- Config-first e Zod per ogni nuovo parametro.

---

## v20 — Astrolabe V6.3: materialità, prisma sul goo e fondi materici

**Status:** `FROZEN`
**Date:** 2026-08-31
**Authorized by:** Fausto
**Reason:** avallo esplicito in sessione esplorativa: "nero per il goo, fondo interno più materico (mercurio/pergamena), pallina distinta, effetto prismatico benzina sul goo, outer ring stratificato".

### User-stated (parole del Director)
1. Il **goo nero** deve diventare materia densa con **effetto prismatico tipo benzina** (iridescenza sottile, non psichedelica).
2. L'**outer ring** deve guadagnare 8-12 layer di graffi, patina, ossidazione, usura; non più pulito.
3. Il **fondo interno** non deve essere pergamena obbligatoriamente, ma qualcosa di più materico; due varianti da esplorare: **mercurio fuso** (grigio-argento che si muove) e **pergamena viva** (calda, bruciata, venata).
4. La **pallina** e i suoi effetti luce devono restare distinti dall'avorio del fiore e dal grigio/nero del goo/ombra.
5. Si desidera esplorazione multi-AI su queste varianti prima di pianificare.

### AI inference (derivata, marcata come tale)
- L'effetto prismatico va tenuto sottile per non rompere la leggibilità del bordo di fallimento; il goo resta nero in massa, con iridescenza solo sulle creste e sui bordi attivi.
- Outer ring "stratificato" = non aggiungere 8 layer reali se non performanti, ma simulare l'impressione di 8-12 stadi di usura con 2-3 layer SVG/CSS + texture/filtri.
- "Mercurio" può essere animato con distorsione canvas/SDF/semplice noise CSS; "pergamena" con gradienti e texture statica o micro-animata.
- La pallina può usare colori caldi/trasparenti: ambra, rame, turchese, verde acido, con alone proprio.

### Cosa questo NON autorizza
- Cambiare la geometria, il resolver o il gameplay dello skill check.
- Aggiungere shader complessi senza fallback DOM/profilazione.
- Rendere il componente non deterministico o non testabile.

### Invarianti che restano
- Config-first e Zod per nuovi parametri.
- `prefers-reduced-motion` per tutti gli effetti.
- Budget Tauri/WebView misurato.
- Nessun CSS ad-hoc standalone: preset skinConfigRegistry se nuovi token.

---

## v21 — World Surface: il mondo respira nella materia (terraferma)

**Status:** `FROZEN`
**Date:** 2026-09-08
**Authorized by:** Fausto
**Reason:** avallo in sessione — "eliminalo" (vincolo layer fermi), "Il mare ci sto lavorando a parte, parliamo solo della terra ferma. va bene x biomi".

### User-stated (parole del Director)
- La mappa è troppo statica anche con la vita ambientale esistente (nuvole, onde, stormo): guardare lo stesso dipinto fermo stanca l'occhio nel lungo periodo.
- Obiettivo: **tutto il mondo pulsa lentamente, sempre** — e "pulsa" include **movimento percettibile della materia** della terraferma (foreste, coste, terreno che ondeggiano), non solo luce.
- Il plan "World Surface Breathing Animation" (feDisplacementMap su DOM, translate, opacity pulsing) è **scartato**: serve un piano adeguato al problema.
- Il vincolo Pillar 1 "i layer full-canvas restano fermi" è **eliminato**: la deformazione in-place è autorizzata.
- Scope: **solo terraferma** — il mare ha il suo cantiere (`WorldSurfaceSeaRipple`, Slice 1-bis).
- Displacement **mascherato per bioma**: approvato ("va bene x biomi").

### Formulazione approvata (FROZEN)
La terraferma di World Surface deve **pulsare lentamente e continuamente**: la materia dipinta (foreste, coste, terreno) ondeggia in place tramite **displacement field animato dentro Pixi** — si muove il campo, non i quad, quindi nessun bordo si scopre (pattern già certificato su Slice 1-bis per l'acqua). Il displacement è **mascherato per bioma** (riuso delle maschere `land_mask`/`sea_mask`/`shallow_mask` della pipeline `build-terrain-masks.mjs`): intensità differenziata per tipo di terreno. Il mare è escluso dallo scope. L'effetto è sempre attivo (stato di default del mondo, non evento né trigger), a bassa frequenza, con parametri in config (config-first), pausa fluida su drag/zoom, e **profilazione Tauri obbligatoria** prima del rollout. I quad dei layer non subiscono mai trasformazioni geometriche (translate/tilt/scale restano vietati). Il Pillar 1 in `DESIGN_PILLARS.md` è stato emendato di conseguenza (§21, §38).

### Still unresolved
- Frequenza/ampiezza target del battito: da tarare a occhio in sessione.
- Intensità differenziata per bioma (foreste vs coste vs montagne): valori da definire nel piano.
- Se un respiro di luce globale resta come layer complementare o è assorbito nel displacement.
- Come il displacement convive con i POI marker e le reaction zone ancorate a coordinate mondo (i pixel sotto un POI si muovono — il marker resta fermo o segue?).

---

## v22 — Audit e direzioni per l'HUD esterno di RpgBalancer

**Status:** `FROZEN`
**Date:** 2026-09-22
**Authorized by:** Fausto
**Reason:** approvazione esplicita in sessione della desiderata candidata

### User-stated
- Esaminare il mockup fornito come proposta per l'HUD esterno di **RpgBalancer**.
- Verificare se è coerente con lo stile visivo del progetto, il DNA **Prismatic Wanderlust** e le informazioni/componenti che il gioco deve mostrare.
- Operare con la prospettiva di un **lead senior UI designer AAA**.
- Fare ricerca online su riferimenti, pattern e soluzioni comparabili.
- Produrre una critica spietata ma costruttiva del componente.
- Proporre soluzioni alternative concrete, includendo esempi di codice.

### AI inference
- La valutazione distingue identità artistica, gerarchia informativa, leggibilità/accessibilità, navigazione, rapporto tra mappa e chrome, scalabilità e compatibilità con i sistemi esistenti.
- Prima di proporre codice vengono esaminati il progetto RPG reale, lo stack UI e le decisioni documentate.
- Le alternative possono mettere in discussione layout, densità, navigazione e ruolo della schermata, non soltanto la palette.

### Still unresolved
- Quali elementi debbano essere sempre visibili e quali contestuali.
- Quale direzione proposta verrà adottata.
- Il livello di fedeltà degli esempi di codice, dipendente dallo stack effettivo del repository.

### Formulazione approvata (FROZEN)
Valutare il mockup dell'HUD esterno di RpgBalancer contro Prismatic Wanderlust, i pillar, i sistemi e i componenti reali del progetto; svolgere ricerca online comparativa; produrre una critica UI AAA spietata e costruttiva; proporre più direzioni alternative con esempi tecnici coerenti con React, config-first, skin system, i18n e component reuse, senza assumere che il mockup sia una specifica da copiare.

---

## v23 — Mission Planner: la spedizione come problema da risolvere con simulazione live

**Status:** `FROZEN`
**Date:** 2026-09-29
**Authorized by:** Fausto
**Reason:** avallo via "procedi" in sessione sulla candidata presentata, dopo le 4 decisioni Director registrate in R-078

**Relazione con altre desiderata:** risponde alla domanda aperta di R-076 (il divertimento vive *prima* della quest). Sta **sopra** v12 (consumabili come scelta del giocatore, più PG degli obbligatori, deathChance per-slot) e ne rende visibili gli effetti; non modifica la risoluzione della quest di v3/v4.

### User-stated
- Serve un'interfaccia per stabilire chi mandare in missione e vedere **istantaneamente** come cambiano i risultati: aggiungo/tolgo un PG, aggiungo un consumabile, cambio un equip → le % di morte/ferita/successo cambiano subito.
- Nessun pulsante "Calcola"/"Simula": è un **mission planner reattivo**. "Costruisco la soluzione e vedo immediatamente cosa comporta".
- I risultati devono essere **leggibili come conseguenze delle scelte**: delta visibili e spiegazione del perché.
- Tre zone: `PARTY` (chi parte), `LOADOUT` (con cosa parte ciascuno), `OUTCOME` (conseguenza live).
- Deve esistere già dalle prime quest: è il tutorial invisibile della scelta ("posso mandare qualcuno con lui — ma quel villager non lavora per quei giorni").
- Decisioni 2026-09-29: (1) `partial` **non** è successo — successo = **almeno il 50% delle prove superate**; (2) durata modificabile dal loadout, **tipo con le cavalcature**; (3) rischio **per slot e anche totale aggregato**; (4) **pannello separato**, nome **"Planner"**.

### AI inference
- Il motore reattivo esiste già: `useQuestAssignmentPreview` (deterministico, rng-free, ricalcolo su slot/item) sopra `QuestPowerEngine`. Va esteso, non riscritto.
- "P(≥50% fasi superate)" richiede la probabilità di successo **per fase** (da `buildAstrolabeSkillsForPhase` / `questSkillCheckConfig`) combinata sulle fasi; è la parte di modello più nuova.
- Il rischio per-residente è lo stesso prerequisito che v12 indica per "spostare la morte da un PG a un altro".

### Formulazione approvata (FROZEN)
1. **Planner come pannello separato** (nome "Planner"), `FloatingPanel` non bloccante (v4), apribile dalla quest prima della partenza.
2. **Tre zone:** `PARTY` (add/remove residente negli slot), `LOADOUT` (equip e consumabili per membro), `OUTCOME` (derivato, mai editabile).
3. **Reattività totale:** ogni modifica ricalcola immediatamente successo, ferita, morte, durata, reward. Calcolo **deterministico e rng-free**, esteso da `useQuestAssignmentPreview`/`QuestPowerEngine`.
4. **Leggibilità:** ogni metrica mostra il delta rispetto alla configurazione precedente (`18% → 11% ↓`); una sezione **WHY** elenca i contributi per sorgente (stat PG, equip, slot, consumabile, penalità).
5. **Successo** = probabilità di superare **almeno il 50% degli skill check di fase**; `partial` non conta come successo.
6. **Rischio per slot e aggregato:** ferita/morte per ogni membro della spedizione **e** totale party.
7. **Durata modificabile** tramite canale dedicato (`durationDelta`/`timeMult`) popolato da config su item/equip specifici (es. cavalcature), non da regole generiche.
8. **Invarianti:** config-first (Zod), i18n, skin via `skinConfigRegistry` (niente CSS standalone), riuso primitive e placeholder v10.

**Fuori scope:** risoluzione della quest (cerchio magico, astrolabe, chronicle — v3/v4).

### Still unresolved
- Formula esatta di combinazione delle probabilità per fase (fasi indipendenti vs correlate) e arrotondamento della soglia 50% con numero dispari di fasi (es. 3 fasi → 2 su 3?).
- Come si esprime il "costo opportunità" (giorni di lavoro persi dal villager) nel Planner: mostrato o solo implicito.
- Se il Planner resta aperto e riprende lo stato dopo la chiusura (draft della spedizione) o si resetta.

### Emendamento rev.2 — 2026-09-29 (Director, stessa sessione)

Requisito concettuale aggiunto, verbatim del Director:

«Il Planner deve essere progettato come uno spazio di sperimentazione reversibile.
Il giocatore deve poter aggiungere, rimuovere e sostituire membri/equip/consumabili
in qualsiasi ordine e vedere immediatamente le conseguenze, senza confermare o
simulare. Ogni modifica deve essere reversibile e la configurazione ripristinata
deve produrre esattamente gli stessi outcome. La UI deve rendere evidente la
relazione causa → effetto, non soltanto il risultato numerico.»

Precisazioni del Director sulla UI:

1. **Distinzione netta INPUT / OUTPUT.** PARTY e LOADOUT sono input liberamente
   modificabili; OUTCOME e BY MEMBER sono conseguenze derivate, mai editabili.
2. **BY MEMBER obbligatorio:** ferita/morte per ogni singolo membro della
   spedizione, sempre visibile accanto all'aggregato — il membro che assorbe il
   rischio deve risultare il più esposto («carne da macello», v12). Mai un unico
   "Death 8%" che nasconde chi rischia.
3. **WHY prima delle percentuali:** contributi raggruppati per metrica, in
   linguaggio causa → effetto (`+ Companion → + Strength contribution →
   − injury risk`), non log tecnico.
4. **Reversibilità esatta come test:** `A → A+PG → A+PG+equip → A+PG+equip+
   consumabile → … → A` produce outcome identici. Esatti, non approssimati.
5. **Niente costo opportunità numerico** (es. "−20 gold"): il costo emerge dal
   gioco (durata missione, membro che non lavora). Il Planner non è un foglio
   Excel.
6. Il Planner è una **feature di gameplay fondamentale**: è il laboratorio dove
   il giocatore impara il sistema (PG → equip → skill → consumabile = modi
   diversi di manipolare il rischio), senza spiegazioni verbali della matematica.

### Emendamento rev.3 — 2026-09-29 (Director, risposte alla critica multi-AI)

Tre decisioni sui punti aperti sollevati dalla cold read di PLAN-018:

1. **`almost` NON è una fase superata.** Ai fini della regola "almeno il 50%"
   passano solo `win` e `bigwin`. Questo cambia la semantica runtime:
   `isPassingVerdict` smette di contare `almost` come passata — la banda
   near-miss resta narrativa (cronaca/astrolabe) ma non conta nel tier.
   *Impatta il balance: le quest diventano più difficili (~10pp per fase).*
2. **Solo un membro morto smette di contribuire alle fasi successive**
   (precisazione Director: "solo morto"). Le sue stat escono dalla somma party
   delle skill-check successive e non tira più rischi. **Il ferito resta**:
   contribuisce normalmente alle fasi successive e continua a tirare rischi
   (può morire dopo; la ferita resta come esito persistente a fine quest).
   Le fasi diventano **dipendenti** tramite l'insieme dei vivi: il modello
   analitico non può assumere indipendenza.
3. **La cavalcatura occupa uno slot equip.** Ridurre la durata ha un costo
   meccanico: lo slot non può ospitare altro equip. Niente "free lunch".

### Emendamento rev.4 — 2026-09-30 (Director, risposte D1–D4 della v3)

1. **D1 — cover approvato:** esiste una meccanica di protezione per cui
   slot/item/tag stat di un membro riducono il rischio degli **altri** membri
   (`coverRiskDelta`, pp). Così "+compagno → − rischio aggregato" è possibile e
   la catena WHY è vera.
2. **D2 — checkpoint continua/ritirati:** «il giocatore dovrebbe avere
   l'opzione di scegliere tra ogni fase se vuole continuare o quittare».
   Ogni fase termina con un punto decisionale: continuare alla fase successiva
   o ritirarsi. Il ritiro chiude la quest con il tier calcolato sulle fasi
   giocate (stessa regola ≥50%); gli effetti delle fasi già risolte restano
   applicati. Wipe (tutti morti) = chiusura forzata → `deadly`.
3. **D3 — consumabili pool party:** applicati a ogni check (semantica
   esistente), consumati al lancio.
4. **D4 — `checkStatTags` + `partyStatMult`:** separata la stat numerica del
   check dal gate di ruolo (`statRequirement`); valore del moltiplicatore dal
   balance report MP-00.

---

## v24 — Macro plan Quest: prima una quest vera e divertente, poi l'integrazione, poi la generazione

**Status:** `FROZEN`
**Date:** 2026-10-01
**Authorized by:** Fausto
**Reason:** avallo in sessione sulla formulazione proposta ("Io la fisserei così, con due piccole precisazioni"), con precisazioni del Director incorporate.

**Relazione con altre desiderata:** risponde a R-076 (da chiarire → aperta). Riposiziona v23/PLAN-018 come precedente implementativo da adattare (vedi punto 6). Recepisce le decisioni 2026-10-01 in `context/DECISION_LOG.md` (informazione secondaria, morte = spesa di risorsa PG, slot obbligatori/secondari).

### User-stated
- Le quest sono il primo step del prodotto. Serve un macro plan diviso in più plan.
- *"adesso dobbiamo fare la quest, risolverla e dire 'è interessante'. Poi dobbiamo fare in modo di farla diventare una vera quest: infrastrutture, niente di mockato, ecc. Poi fare in modo di vedere anche la parte precedente: il planning, assegnare gli slot, ecc. Una volta che è 'correttamente integrato' con il resto del progetto, con le schermate corrette ed interessanti, poi pensiamo a come generarle oltre che a mano, cominciando da fare customizzazione per le varie fasi, ecc."*
- *"nn ho detto che il generatore è fuori scope, ma che deve essere previsto 'dopo questa fase', e sì anche le chain quest."*
- *"S1 non deve dimostrare che l'architettura è buona: deve dimostrare che la quest, in quanto gioco, è interessante."*

### Formulazione approvata (FROZEN)

1. **Cinque stadi in sequenza**, ciascuno uno o più plan figli:

   | Stage | Obiettivo | Cosa deve essere vero alla fine |
   |---|---|---|
   | **S1 — La quest interessante** | Prototipare una quest completa scritta a mano | Il loop di spedizione è divertente anche con mock/placeholder |
   | **S2 — La quest vera** | Portare quella stessa quest sull'infrastruttura canonica | Nessun mock nel percorso di risoluzione; conseguenze persistenti reali |
   | **S3 — La parte precedente** | Costruire planning e preparazione della spedizione | Il giocatore può decidere chi mandare e perché |
   | **S4 — Integrazione** | Collegarla al gioco vero | Villaggio → planning → quest → ritorno → conseguenze funziona come un unico gioco |
   | **S5 — Oltre lo scritto a mano** | Rendere il sistema componibile e generativo | Personalizzazione fasi → chain → generazione → narrativa emergente |

2. **S5 è fuori dal contratto di S1–S4.** È previsto, non escluso, ma non si progetta oggi un generatore su un sistema di quest di cui non si sa ancora se è divertente. S5 si definisce dopo S4, a partire dalla definizione empirica di "buona quest" prodotta da S1–S4.
3. **Modello della quest da validare in S1:** `PARTY → QUEST → PHASE → SITUATION → APPROACH → CHECK/CHOICE → CONSEQUENCE → NEXT PHASE` (non solo `party → power → outcome`). Combat sostituibile da fase simulata o risoluzione astratta: se la spedizione non regge senza combat, è un'informazione da registrare.
4. **S1 è il vero gate. Criterio di "è interessante":** durante la quest il giocatore prende decisioni che cambiano concretamente il problema successivo e ha motivo di preoccuparsi delle conseguenze (situazione → informazione incompleta → scelta dell'approccio → check su combinazione di stat → conseguenza → nuova situazione modificata). Non basta "funziona tecnicamente" né "la storia è carina". Fallisce se il giocatore pensa *"ho cliccato sulle opzioni migliori che mi dava il gioco"*.
   - **Gate A — Director:** conoscendo il sistema, trova la quest abbastanza interessante da volerla rigiocare.
   - **Gate B — piccolo playtest** con persone che non conoscono il sistema, solo dopo Gate A: verifica che le decisioni siano percepite come significative e comprensibili (scelte capite, rischio percepito, nessuna scelta dominante, informazioni ricordate, nessuna fase noiosa, morti comprensibili, curiosità per la fase successiva). Non deve dimostrare validità commerciale.
   - **S1 PASS = Gate A + Gate B.**
5. **Invarianti trasversali a tutti gli stadi** (non uno stadio a sé): config-first/Zod, i18n, `skinConfigRegistry`, primitive esistenti, slice verticali. **S1 può derogare temporaneamente agli invarianti infrastrutturali** in quanto prototipo di gameplay, ma il suo codice non deve poter essere scambiato per architettura definitiva.
6. **PLAN-018 non si cancella e non è struttura immutabile:** è infrastruttura/precedente implementativo da adattare alla nuova definizione di quest. S1 viene prima di decidere quanto ne sopravvive. In S2/S3 si mappa: cosa si riusa, cosa si adatta, cosa è concettualmente superato, cosa manca. Il gameplay validato guida; l'implementazione precedente si adegua.

### Domande-guida degli stadi
S1: "Questa quest è un gioco interessante?" → S2: "Possiamo farla davvero, senza trucchi?" → S3: "Preparare la spedizione è altrettanto interessante?" → S4: "È diventata parte del gioco, non una demo isolata?" → S5: "Ora che sappiamo cosa deve generare il sistema, possiamo automatizzarne la produzione?"

### Still unresolved
- ~~Dimensione della quest di riferimento S1~~ → rev.1: struttura definita dal Director.
- ~~Dove vive il prototipo S1~~ → chiuso in rev.1.
- ~~Composizione e modalità del playtest Gate B~~ → rev.1: Gate B fuori da S1.
- In quale stadio rientra il playtest esterno (Gate B).

### Emendamento rev.1 — 2026-10-01 (Director, stessa sessione)

1. **Quest di riferimento S1:** *"la quest di riferimento è quella che ho descritto specificamente nella discussione con cui abbiamo iniziato questa conversazione"*, poi precisata dal Director (verbatim):

   ```
   Partenza
   Viaggio
   - durante il viaggio può comparire un evento, per esempio un mercante/vendor;
   - possibilità di acquistare un consumabile.
   Esplorazione
   - devi capire meglio cosa c'è davanti.
   - possibile approccio con:
     - Percezione
     - Percezione + Intelligenza
     - oppure una soluzione fisica, tipo Forza + Costituzione + Percezione per arrampicarsi e osservare dall'alto.
   Conseguenza dell'esplorazione
   - non necessariamente danno;
   - puoi ottenere informazioni, modificare la difficoltà della fase successiva, scoprire un pericolo, ecc.
   Scelta di approccio
   - per esempio:
     - infiltrarsi furtivamente → Destrezza
     - entrare dalla porta principale / parlare → Carisma
   - quindi la scelta determina anche quale competenza diventa rilevante nella fase successiva.
   Evento
   - poteva essere combattimento, trappola, ostacolo ambientale, NPC, scoperta, minaccia, opportunità, ecc.
   Nuova esplorazione
   Scoperta/lore
   - qualcosa che aggiunge informazione sul luogo o sul mondo.
   Ulteriore evento / ricompensa
   Obiettivo
   Ritorno
   ```

   Sostituisce la lettura "spedizione goblin" proposta dall'AI. La dimensione della quest S1 è definita da questa struttura.
2. **Prototipo S1:** *"pagina lab isolata"*.
3. **Playtest:** *"io faccio il playtest"*.
4. **Gate B fuori da S1** (modifica il punto 4): *"in questa fase nn m interessa il gate B particolarmente, posso mandare al max un video, ma nn farlo provare alla gente un gioco così poco finito"*. **S1 PASS = Gate A** (giudizio del Director). Facoltativo: video della quest mostrato ad altri come feedback. Il playtest con persone esterne non è eliminato ma non appartiene a S1; in quale stadio rientri resta da decidere.
5. **Cosa conta per la vittoria:** *"quello che nn è una 'prova' nn da 'punteggio' x la vittoria, quindi attualmente solo gli skill check, se poi introduciamo anche combattimenti o altro ne parliamo. Ma anche il combattimento sarebbe un evento che puoi superare o no"*. La regola v23 "≥50% delle prove superate" conta solo gli skill check.
6. **Checkpoint continua/ritirati** (precisa v23 rev.4 D2): *"nn dopo ogni fase, deve essere dopo ogni fase che può avere conseguenze di ferita, morte o perdita di HP, quindi probabilmente gli skill check (prima)"*. Lettura AI **da confermare**: il punto decisionale si colloca a ridosso delle fasi rischiose (skill check), prima di affrontarle. Nota: "perdita di HP" non esiste nel modello attuale (solo ferita/morte).
7. **Gold e inventario:** *"Gold x comprare le cose, l'inventario ci serve Comunque x gli altri consumables che sn già previsti."* Il mercante del Viaggio vende per gold (risorsa `gold` già in config); l'inventario consumabili è necessario.
8. **Contenuti S1:** *"Prepara una bozza e io correggo"* — bozza AI in `.mw/runs/20261001-s1-reference-quest-draft/draft.md`, il Director corregge.
9. **Checkpoint confermato:** il punto continua/ritirati sta **prima** di ogni skill check rischioso (conferma Director: *"si, intendevo quello"*). Chiude l'ambiguità del punto 6.
10. **Calcolo della vittoria:** *"50% o + di quelli fatti alla fine: alla fine della quest si calcola se è riuscita o no, nn c'è bisogno d saperlo prima. mentre per la preview si fa cn quelle sicure."* Il denominatore sono gli skill check effettivamente affrontati; il Planner/preview calcola solo sui check certi del percorso.
11. **Fuga:** *"Se scappi hai fallimento, ma t porti dietro tutto quello che hai preso. Magari danni in + qunado fuggi? da decidere/bilanciare in un secondo momento."*
12. **Stat:** *"nessuna d queste stat dovrebbe esistere, sn mock. le stat sono quelle del balancer. Damge, HP, chanceToHit, ecc."* Le stat `strength`/`agility`/`endurance`/`intelligence`/`perception` in `idleVillage/defaultConfig.ts` sono mock; la fonte di verità sono le stat del balancer (`balancer-default-config.json`, `STAT_DESCRIPTORS`). **Aperto:** come gli approcci non di combattimento (Percezione, Intelligenza, Carisma…) si esprimono con le stat del balancer.
13. **Competenze derivate (opzione C):** *"percezione probabilmente sarà un sottoprodotto di TiroXColpire, Forza da Damage, Costituzione da HP, ecc. nn toccare il balancer, quindi direi C, ma è secondario"*. Le competenze di quest sono derivate dalle stat del balancer (es. Percezione ← `txc`, Forza ← `damage`, Costituzione ← `hp`); il balancer non si modifica. Mappatura completa (Intelligenza, Carisma, …) da definire, non bloccante per S1.

### Emendamento rev.2 — 2026-10-02 (FROZEN, approvazione Director: «approvo»)

**Relazione con v24 rev.1:** sostituisce i punti 5 e 10 *solo* dove usano «≥50% dei check affrontati» come condizione di vittoria e headline di preview; supera l'interpretazione della sconfitta in PLAN-019 D-8 legata a quella soglia. Restano validi struttura S1–S5, Gate A, sequenza di riferimento, mock isolati S1, checkpoint prima dei check rischiosi, fuga con bottino, nessuna reward finale per quest fallita, stat derivate senza toccare il balancer e tutti gli altri punti non incompatibili. PLAN-018 resta precedente implementativo da rimappare dopo S1: il suo calcolo a soglia non viene modificato automaticamente da questo emendamento.

**User-stated (sessione 2026-10-02):**
- HP separati da ferita/morte; lo stop delle iterazioni S1 è il parere del Director, senza timebox automatico.
- La quest soddisfatta dà il **reward di quest** in una prova-obiettivo precisa. Ciò che si acquisisce nelle fasi superate o senza check si tiene; vincere fasi può dare extra. Fuga/ritirata conserva il bottino già raccolto ma resta un fallimento. Se il leader muore, la reward di quest è persa, anche se la prova-obiettivo era già riuscita. L'effetto del fallimento delle singole fasi sulla possibilità di proseguire non è ancora definito: si valida in S1 sulla quest di riferimento.
- La «% di riuscita della quest» intesa *dalla partenza* è composta dai rischi e percorsi prima dell'obiettivo, non solo dalla probabilità condizionata di superare la prova-obiettivo. Consumabili usabili durante la spedizione e decisioni future rendono la previsione dipendente dalle ipotesi; niente numero esatto inventato dove manca il modello. Nel planning la fase che dà reward è evidente; delle altre si sa almeno la competenza primaria e indizi sui pericoli (veleno, malattia, ecc.); un esploratore più capace rivela più dettagli secondari.
- Ruolo/slot speciale di leader, slot con rischi di ferita/morte diversi e slot opzionale `bodyguard` come sacrificio leggibile. La protezione del bodyguard riguarda **solo gli esiti di ferita/morte generati dagli skill check**, non eventi, spell, combattimenti o effetti diretti. Può intercettare per primo un esito dannoso destinato a uno slot protetto; le modalità quando più membri rischiano contemporaneamente sono da validare in S1. Il morto non contribuisce alle fasi successive; il ferito può continuare.
- Lo skill check può essere uno sforzo di gruppo presentato come un solo tiro visibile: il verdetto di riuscita è del gruppo, mentre ferita e morte sono tirate per ogni slot separatamente. Per tutti e cinque i verdetti (`epicfail`, `fail`, `almost`, `win`, `bigwin`) possono esistere modificatori alle chance di ferita/morte **prima** dei tiri personali. Proposta iniziale per il prototipo: `win` −5 **punti percentuali** a morte e ferita; `fail`/`almost` neutri. Preservare per i critici il downgrade morte→ferita su `bigwin` e l'upgrade ferita→morte su `epicfail` come spostamenti di rischio pre-roll, senza ancora fissarne la quantità o l'ordine di cumulo.

**AI inference approvata come direzione, non formula canonica:** la reward di quest richiede la prova-obiettivo soddisfatta e il ritorno del leader vivo; la riuscita di altre prove non determina più da sola la vittoria. La preview compound, quando esisterà, dovrà distinguere fatti noti, informazioni nascoste e ipotesi sulle scelte future. La partecipazione del bodyguard modifica a sua volta il rischio per slot: PLAN-018 oggi usa roll per membro indipendenti dal verdetto e cover additiva, quindi non è una prova che questa nuova regola sia già implementata.

**Still unresolved, da trattare nel piano figlio S1 e/o successivi senza assunzioni silenziose:** quantità dei modificatori critici e clamp (parametri di lab, mock iniziali in `quest-design.md`); precisione di una preview compound quando la politica di uso dei consumabili e le diramazioni sono ignote. Scelta motore canonico, stat derivate definitive e persistenza sono di S2/S3, non di S1. *(Chiusi in matrice 2026-10-02: contenuti della quest, transizioni post-fallimento, fuga post-obiettivo = niente perso, bodyguard su danni multipli e da ferito, `bigwin` eredita −5pp, wipe = si perde tutto, death save = 5% su morte → ferito — vedi `quest-design.md` e DECISION_LOG.)*

---

## v25 — Audit e refactoring della knowledge base orientata agli agenti AI

**Status:** FROZEN
**Date:** 2026-10-05
**Authorized by:** Fausto
**Reason:** approvazione esplicita in sessione ("approvo") sulla candidata presentata dall'explorer

**User-stated:**
- Audit della documentazione di tutti i progetti che usano Mind Weaver, priorità RPG Balancer (`~/progetti_personali/RPG`).
- Obiettivo: massimizzare retrieval accuracy e consistenza per agenti AI — distinguere fatti/decisioni/assunzioni/ricerca/questioni aperte, autorità esplicita per dominio, tracciabilità tra concetti, resistenza a documenti contraddittori o obsoleti, aggiornamento incrementale, ricostruzione dello stato del progetto senza leggere tutto, identificazione dell'impatto di un cambiamento, preservazione del contesto storico rilevante.
- **Fase 1 — solo audit, nessuna modifica.** Deliverable: report con sezioni A–H (struttura attuale e problemi, knowledge gap, contraddizioni, problemi di autorità, problemi di retrieval, nuova struttura proposta, piano di migrazione, risk assessment).
- **Fase 2 — migrazione solo dopo approvazione** del report e della strategia.
- Gli artefatti che definiscono l'architettura di conoscenza (in MW: `CANON.md`, `CANON-FORMAT.md`, `AGENTS.md`, regole di `plans/INDEX.md`, `.mw/SCHEMA.md`, spec battezzati immutabili; equivalenti nei progetti) **possono essere modificati solo previa autorizzazione diretta del Director, punto per punto, mai automaticamente.** L'AI può produrre «proposte di cambiamento».

**AI inference:**
- L'architettura di conoscenza già esistente (in RPG: `CANON.md` come mappa delle autorità, `CURRENT_STATE.md`, `DESIGN_PILLARS.md`, `DECISION_LOG.md`, `RICHIESTE.md`, desiderata, `context/INDEX.md`, rules `.windsurf/`, skills `.devin/`, trusted docs + `COMPONENT_MASTER_INDEX`) è il **vincolo e la baseline** dell'audit, non l'oggetto da riscrivere: l'audit misura dove autorità e retrieval falliscono in pratica.
- La tassonomia del template (FACT/DECISION/INFERENCE/ASSUMPTION/UNRESOLVED/FROZEN/RESEARCH/OBSOLETE) è la **griglia di valutazione**, non una struttura da imporre: dove coincide con le distinzioni esistenti si usa quella, le divergenze si segnalano.
- «Tutti i progetti» = il metodo validato su RPG Balancer dev'essere replicabile; la prima applicazione è RPG. Le proposte vanno ancorate a failure di retrieval osservati, non immaginati (MW-P-005) e minimali (MW-P-010).
- Perimetro RPG da inventariare: `*.md` di root (~245 file a depth ≤2), `docs/`, `context/`, `.windsurf/`, `.devin/`, `.mw/` (INDEX, plans, specs), trusted docs, `test-results/` come evidence.
- La desiderata vive in `RPG/.mw/desiderata.md` come v25 (file desiderata del progetto oggetto dell'audit).

**Still unresolved:**
- Inclusione di `.mw/runs/` e `archive/` nel perimetro *ristrutturabile* (default proposto: censiti e marcati storici, non ristrutturati).
- Collocazione del report: raw in `RPG/.mw/runs/<ts>-kb-audit/` + sintesi indicizzata, oppure doc tracciato (default proposto: entrambi — raw in runs, report in un file linkato da `.mw/INDEX.md`).
- Formato della «proposta punto per punto» per gli artefatti di architettura (default: elenco numerato una modifica = un punto, con motivo e impatto, nel report sezione F/G).

---

## v26 — Strategist: layer di direzione pre-desiderata

**Status:** FROZEN
**Date:** 2026-10-06
**Authorized by:** Fausto
**Reason:** approvazione esplicita in sessione ("approvo") sulla candidata presentata dall'explorer

**User-stated:**
- Un ruolo/skill `strategist` per **discussioni libere** su direzione, futuro del gioco, bilanciamento e scope ampio — come le discussioni con lo strategist di RPG Balancer prima di Mind Weaver.
- Produce **documentazione di direzione** e **bozze di macro plan**; arriva a toccare il MASTER_PLAN.
- Quando in discussione si decide una strada, va **scritta correttamente modificando i documenti esistenti** — non tenuta come proposta in sospeso. Se il Director cambia idea, i documenti si modificano di nuovo.
- Dalle discussioni emergono **argomenti circoscritti** che entrano nel pipeline standard: desiderata → explorer → planner.
- Forma approvata: **cappello + skill sottile + regola di handoff**.
- La skill `strategist` di Mind Weaver (decomposizione dei piani, PLAN-038) viene **rinominata** per liberare il nome; in RPG `strategist` è il nuovo ruolo di direzione.

**AI inference:**
- Nuovo nome della skill MW: `decomposer` (semantica PLAN-038: classificazione direct/task/sub-plan).
- Nessun gate di desiderata FROZEN per entrare in modalità strategist: è il layer *pre-desiderata* — lavora proprio per generare le desiderata future.
- Hat `game_director` aggiunto a `.mw/prompt-enhancers.md` (condiviso via symlink con mind-weaver), usabile via `mw-ask --hat` e `--auto-hat`.
- Skill sottile in `coordinator/skills/strategist/SKILL.md`, stile dei wrapper `mw-*`: pre-flight contesto, discussione libera, scrittura nei doc di direzione su decisione del Director, regola di handoff. Niente macchina a fasi.
- Handoff: ogni argomento circoscritto emerso diventa voce `da chiarire` in `.mw/desiderata.md`; gli intenti operativi vanno in `RICHIESTE.md` come da regola standard.
- Perimetro di scrittura: documenti di direzione (MASTER_PLAN, `src/docs/docs/plans/*_strategic_plan.md`, doc di design) su decisione presa in discussione; `CANON.md`, `DESIGN_PILLARS.md`, `context/DECISION_LOG.md` solo su parola esplicita del Director.
- La decisione direzionale resta del Director ("se decidiamo... deve essere scritto correttamente"); l'AI cura la forma, non sceglie la direzione.

**Still unresolved:**
- Propagazione del rename `strategist` → `decomposer` agli altri progetti che montano le skill MW globali (work-solver, jobhunter, ecc.) — la rinomina vale ovunque via `~/.agents/skills`, ma i documenti storici di progetto possono citare il vecchio nome.

---

## v27 — `QuestTheatre`: la quest nel gioco reale è una storia a nodi che aspetta ai bivi

**Status:** `FROZEN`
**Date:** 2026-10-06
**Authorized by:** Fausto
**Reason:** avallo via «avallo» in sessione esplorativa (R-088), dopo discussione della proposta ChatGPT «Presentazione della quest» (share `6ac5017a`).

**Relazione con altre desiderata:** non modifica il gameplay — la catena S1 (`PARTY → QUEST → PHASE → SITUATION → APPROACH → CHECK/CHOICE → CONSEQUENCE`) e QUEST_RULES restano invariate. Definisce **presentazione e semantica temporale** della quest sulla superficie canonica `/game`. v3/v4 restano fonte per il contratto dei pannelli (FloatingPanel: spostabile, riducibile a icona, non bloccante); il teatro eredita il container e ne cambia contenuto e scala. Il lab S1 resta sperimentale e fuori scope.

### User-stated

1. Scelte e skill check **non si risolvono automaticamente**. Solo il tempo scorre.
2. La quest si ferma alla prima fase che richiede il giocatore e **aspetta ai bivi** — *"una storia a nodi che mi aspetta ai bivi"*.
3. Il tempo reale pre-paga le durate: chi apre in ritardo gioca le fasi pendenti una dopo l'altra senza attese; *"il gameplay è identico"*.
4. Direzione **B**: `QuestTheatre` come componente nuovo — stage renderer (narrative / choice / check / consequence / reward) che **ospita** i contenuti esistenti (chronicle, skill check, reward panel, kit, log) dentro `FloatingPanel`, con modalità **expanded**.
5. **Scartati dalla proposta ChatGPT:** stato narrativo (`IN DANGER` / `RETURNING`) e livello di pericolo implicito — *"nn mi interessa"*.

### AI inference (derivata, marcata come tale — interpretazione avallata con il punto 3)

- Una fase **senza decisione** (puro viaggio, puro evento narrativo) si auto-completa allo scadere del suo tempo: la quest si ferma solo davanti a un bivio, un check o un checkpoint.
- Se il giocatore guarda *live*, le fasi arrivano man mano che i loro timer completano; i bivi lo aspettano.
- «Il mondo continua a esistere» resta un requisito percettivo (Pillar 1): il teatro non deve coprire lo stato del mondo più del necessario — coerente con v4 (nessun backdrop).

### Candidate dalla proposta (da validare nel piano)

- **Timeline narrativa** = traccia dei nodi passati + prossimo nodo noto; il futuro ignoto non si mostra, nemmeno come `?` — coerente con QUEST_RULES §2 (stat primaria sempre rivelata, resto intel-gated).
- **Party strip** sempre leggibile; **decision panel** per check/scelte (probabilità, conseguenze, assistenza disponibile).
- **Expedition kit** come drawer (non sempre visibile); **chronicle/log** con timestamp narrativi.
- **Retreat** sempre presente ma distinto, con **anteprima delle conseguenze** al click.
- **Art cinematografica** che porta il peso emotivo; UI sobria, quasi da libro illustrato.
- **Header** con titolo + obiettivo (e deadline se esiste).

### Cosa questo NON autorizza

- Nessuna auto-risoluzione di scelte, skill check o checkpoint — nessun default policy silenzioso.
- Nessun pannello modale bloccante né backdrop: vale v4 integralmente.
- Nessun duplicato di `QuestChronicle` / `MilestoneCheckModal` / `QuestRewardPanel`: il teatro *ospita*, non rifà (invariante Component Reuse).
- Nessuna implementazione prima del planner: v27 è desiderata, non mandato di esecuzione.
- Nessuna applicazione al lab S1 (sperimentale) né alla superficie deprecata.

### Still unresolved

- Forma esatta della modalità expanded (quanto del mondo resta visibile; docked vs floating massimizzato).
- Se più quest contemporanee = più teatri, o una quest attiva alla volta.
- Come il teatro segnala "la quest chiede attenzione" quando è ridotto a icona (halo POI, tick sul day-clock, entrambi).
- Destino del modello v3 (fasi temporizzate auto-risolte) quando il teatro arriva sulla superficie: convergenza o coesistenza.

### Emendamenti approvati

- **Deroga R-199 (2026-10-16):** la schermata di esito/ricompensa NON è ospitata nel teatro (contravviene al punto 4 «ospita… reward panel») — `QuestRewardPopup` è una placca page-level non-modale montata fuori dal DOM della finestra; il teatro conserva la narrativa di chiusura. Richiesta verbatim del Director: *"quando la quest finisce la schermata di reward deve essere un componente /popup esterno, nn all'interno della quest stessa"*. Valgono comunque v4 (niente backdrop/modali) e Component Reuse (corpo = `QuestEpilogue` condiviso).
- **Deroga R-199 (2026-10-16):** i companion opzionali (party/belt/log) partono **chiusi di default** (`questWindow.companionsDefaultOpen: false`) — revoca il «tutto visibile» di R-196, richiesta verbatim *"i componenti opzionali devono essere chiusi d default"*.

---

## v28 — Luce dinamica 2D sulla mappa dipinta: ombre nuvole, god rays, luci su POI/landmark

**Status:** `FROZEN`
**Date:** 2026-10-09
**Authorized by:** Fausto
**Reason:** avallo esplicito — "approvo, procedi" sulla candidata v28 rivista dopo la critica multi-AI web (`.mw/runs/2026-10-09-dynamic-lighting-critique/`).

**Intento del Director (verbatim):**
- "va bene, e vorrei anche vedere il god rays" (approva penombra nuvole + sprite additivi + god rays).
- "noi abbiamo un tool dove ci sn gli slidere degli effetti in quella pagina, le cose vanno la dentro. Voglio poterle mettere anche a 0% x vedere la differenza con e senza".
- Luci su: "POI e landmarks". Sole: "da in alto a sinistra verso basso a destra". Ombre: "nn so, proviamo entrambe le cose e poi decidiamo".

**Formulazione approvata (FROZEN):**
La mappa mondo dipinta (`/game-frame-pixi`, pipeline PixiJS/WebGL2) guadagna tre effetti di luce dinamica, tutti nel **tuning panel degli slider** (`TuningPanel`/`PixiMapTune`), ognuno con slider **0% = pass smontato dal render graph** (non output nero) per il confronto diretto con/senza:

1. **Ombre nuvole a confronto multi-variante** — selettore `cloudShadowMode: 'sprite' | 'blur' | 'raymarch'`, stesso tetto di opacità per tutte, decisione a pari p95:
   - `sprite` = gli offset cloud-shadow sprites esistenti;
   - `blur` = **baseline nuova**: occlusion texture low-res per banda nuvole (scrollata via uniform offset alla stessa velocità dello sprite, nessun rebake a runtime, tiling seamless) + blur direzionale separabile lungo la direzione del sole → penombra morbida;
   - `raymarch` = variante costosa solo per confronto visivo (marcia per-pixel nel campo di occlusione).
2. **God rays** — blur **direzionale** (non radiale screen-space) della maschera sintetica dei gap tra nuvole (`1 − occlusion`), in direzione mondo fisso TL→BR, quad viewport-sized, compositing additivo. Se a vista legge come sbavatura il Director lo taglia (slider a 0).
3. **Luci additive su POI e landmarks** — sprite falloff radiale `blendMode: add`, figli del world container (seguono pan/zoom gratis), flicker via alpha/scale sul ticker, cap ~12 visibili con budget di overdraw, tint per tipo da palette, clamp d'intensità da config.

**Vincoli (critica multi-AI assorbita):**
- Ogni effetto è un **quad viewport-sized con shader proprio** (blend multiply/add); MAI un Pixi filter sul container della mappa da 12 MP (replica il disastro CSS da 1016 ms).
- Tutto in PixiJS/WebGL2; DOM/CSS per luce dinamica escluso (misurato: inutilizzabile).
- Config-first: nuovi campi `PixiMapTune` via Zod, nessun valore hardcoded.
- **Soglie di abort pre-dichiarate** su `/map-benchmark` (Tauri, finestra visibile): penombra ≤ +2 ms p95, god rays ≤ +1 ms p95, light sprites ≤ +0.5 ms p95, worst frame ≤ 33 ms — più test combinato con tutti gli effetti attivi (i costi non sommano linearmente). Chi sfora non si abilita di default: si torna al piano.
- Test di parità: tutti gli slider a 0 deve dare la stessa distribuzione p50/p95/worst del renderer senza codice nuovo.
- Task 0: verificare dove vivono oggi le coordinate POI/landmark e che siano in world-space 4240×2828; se no, adapter esplicito + test che un POI noto cada sul pixel dipinto corretto a zoom 1.0.
- Niente volumetrica, niente filtri su layer full-res, niente pass a risoluzione mondo.

**Still unresolved:**
- Criterio finale di scelta `cloudShadowMode` dopo il confronto visivo del Director (decisione sua, post-misura).
- I landmark specifici che prendono luce e la loro sorgente di coordinate (manifest vs config — dipende da task 0).

---

## v29 — Trappole ricorrenti consumate al momento del lavoro (pre-flight, non registro)

**Status:** FROZEN
**Date:** 2026-10-11
**Authorized by:** Fausto
**Reason:** avallo esplicito — "procedi" sulla candidata presentata in sessione explorer (audit attriti MW-in-RPG)

**Intento del Director (verbatim):**
- *"esempio di errore ricorrente: ad esempio: + volte nella pagina /game la mappa continua a diventare troppo grande e l'HUD copre una parte di terrra, e nn dovrebbe. Poi aumenta il mare e appaiono delle linee tra il mare "vecchio" e quello nuovo."*
- *"opzione 3, ma dobbiamo assicurarci che vengano lette e utilizzate, tipo preflight e cose del genere"*

**Formulazione approvata (FROZEN):**

*User-stated*
1. Gestire gli errori ricorrenti di processo/protocollo emersi in RPG con regole preventive, non con un nuovo registro di osservazioni.
2. Le regole devono essere lette e usate davvero: meccanismo di pre-flight (o equivalente) che le porta dentro il lavoro al momento giusto.

*AI inference*
3. Il meccanismo è trigger-scoped: un file di trappole (`context/recurring-traps.md`) indicizzato per superficie; le skill `mw-*` lo consultano nel pre-flight quando il task tocca una superficie taggata.
4. Una trappola entra nel file solo con ≥2 istanze documentate (soglia `learn` / MW-P-005): niente cimitero di casi singoli.
5. Non un quindicesimo file `.windsurf/rules/` always-on: "sempre presente" ≠ "letto al momento giusto" (evidenza ATTRITI mind-weaver: regola in posizione di attenzione ottimale violata comunque — il problema è il momento che la interroga, non la posizione).
6. Contenuto RPG-specifico; se il meccanismo prova di funzionare, la generalizzazione a Mind Weaver è un passo successivo separato.

*Still unresolved*
- Se serve anche un guard meccanico per le trappole verificabili da codice (es. test "terra mai sotto HUD").
- Estensione del trigger a skill non-mw (`agent-execution-mandate`, `idle-village-task`) dopo prova d'uso.

---

## v30 — Vista Villaggio (`Village` view mode) e Menu Edifici su `/game`

**Status:** `FROZEN`
**Date:** 2026-10-15
**Authorized by:** Fausto
**Reason:** avallo esplicito via "C / mock / si" + "pianifica" sulla candidata v30 presentata in sessione explorer (R-194)

### User-stated
1. **Superficie in `/game` con `villaggio.png`:** implementare su `/game` la schermata del Villaggio e degli edifici usando `src/assets/mood/villaggio.png` come immagine principale.
2. **Rimozione watermark Gemini:** eliminare il simbolo a stella di Gemini in basso a destra da `villaggio.png`.
3. **Ingressi alla vista Villaggio (Direzione C):** la schermata si apre come **vista a tutta area dentro `/game`** (`activeNavId = 'village'`) sia cliccando sulla **regione `village`** della mappa del mondo, sia cliccando sul pulsante **`Village`** nella barra di navigazione in basso (`plinth`). Cliccando **`Map`** nella nav bar si torna alla mappa del continente.
4. **Icon-first e poco testo:** usare **icone e pochissimo testo** per gli edifici, delegando i dettagli (cosa fanno, livello, costi e valori di upgrade) al **tooltip sull'icona**.
5. **Rimozione del Warehouse dalla mappa:** il Magazzino (`Warehouse`, `building-stash`) **non** deve più apparire come icona/marker sulla mappa del continente; vive dentro la schermata del Villaggio (insieme all'accesso a `VillageStashPanel` e a `MerchantPanel`).
6. **Catalogo edifici e upgrade mock:** includere **Taglialegna, Cava/Miniera, Farm/Orto, Warehouse/Magazzino, Palizzata, Torre d'Osservazione** più gli altri edifici di dominio della documentazione (**Locanda, Fucina, Infermeria, Baraccamento, Emporio/Mercato**), completi di livelli, cosa fanno e valori di upgrade. Gli upgrade/costruzioni sono **mock-backed** (sola visualizzazione/controllo inerte come `PLAN-032 SP-2/SP-3`, nessuna mutazione reale dello store economico).

### AI inference
1. **Persistenza del canvas Pixi nello switch `Map` ↔ `Village`:** quando `activeNavId === 'village'`, la vista Villaggio copre lo slot mappa dentro `GameFrame` lasciando visibili le lastre HUD fisse (Risorse, Orologio/Giorno, Menu, Nav Plinth, Roster/Pannelli se aperti), mentre `PixiWorldMap` resta montato sotto per evitare il teardown/ricreazione del contesto WebGL2 (`PLAN-031` perf gate).
2. **Tooltip Hover-Pinnable (contratto `hud_component_guide.md` §5b.7, R-172):** poiché il tooltip sull'icona dell'edificio contiene valori di upgrade e, per Warehouse/Emporio, l'azione per aprire `VillageStashPanel` / `MerchantPanel`, il tooltip rispetta il contratto *hover-pinnable* del progetto (140ms grace al passaggio del mouse, pulsante pin e chiusura `X`, `SkinScope` + `data-hud-controls` sul root per trappola **T-03**).
3. **Inpainting locale + WebP per `villaggio.png`:** il watermark Gemini in basso a destra viene rimosso tramite patch-healing locale dei soli pixel della losanga (senza croppare i bordi dell'immagine 21:9), verificato a occhio nel browser reale (**T-04**).
4. **Aggiornamento del contratto `PLAN-032 SP-2/SP-3`:** il marker `building-stash` viene rimosso da `anchors` in `game-frame-pixi.tsx` (e i relativi test di SP-2 vengono aggiornati di conseguenza); la scorciatoia `v` e il menu Pannelli continuano a funzionare.
5. **Invarianti tecnici:** tutti i dati degli edifici (10-11 edifici, livelli, costi in `wood/iron/gold/food`, valori effetto, coordinate pin su `villaggio.png`) vivono in un modulo config validato con **Zod** (`villageBuildingsConfig.ts`, `deepFreeze`); tutte le stringhe usano `react-i18next` (`en` + `it-IT`) con sintassi ICU `{var}` (**T-11**).

### Still unresolved
- **Tasto rapido da tastiera:** se il tasto `v` debba aprire direttamente la vista `Village` o restare sul `VillageStashPanel` (default nel piano: `v` resta su `villageStash` nel registry `HUD_PANELS` per non rompere `PLAN-032-SP-2`, mentre `Esc` nella vista `Village` senza pannelli aperti riporta a `Map`).
- **Layout delle icone su `villaggio.png`:** calibrazione visiva a schermo in `1440×900` e `1280×800`.


---

## v31 — Workflow single-agent: kanban/dispatch in pausa, chiusura a contratto

**Status:** `FROZEN`
**Date:** 2026-10-16
**Authorized by:** Fausto
**Reason:** direttiva verbatim in sessione — "x adesso meti questa roba in pausa, in caso c servirà lo reimplementeremo secondariamente. quindi metti nei plan, nelle skill e qualsiasi altro riferimento di nn usare + il kanban e cose del genere. si crea un plan con un contratto, si implementa con l'agente locale in devin desktop, si controlla il contratto per vedere se tutto è stato fatto correttamente e basta"

**Formulazione approvata (FROZEN):**
La kanban board, il dispatch coordinator/ai-worker/harness e la pipeline
prompt-spec sono **in pausa**: non fanno più parte del workflow operativo e
non vengono cancellati (riattivazione solo su decisione esplicita del
Director, informata dal benchmark PLAN-039). Il ciclo operativo è:
**plan con contratto di verifica → implementazione con l'agente locale
(Devin Desktop) → controllo del contratto (`verify:bundle` → `bundle.json`)
→ chiusura `fatta` in `RICHIESTE.md` con citazione bundle.** Il gate
meccanico di chiusura resta attivo come `closure:lint` (ex `kanban:lint`,
solo gate R-189 su RICHIESTE/board-diff). Ledger operativo: `RICHIESTE.md`
+ `plans/INDEX.md`.

---

## v32 — Verifica comportamentale meccanica: da fatica del Director a gate (piano S0–S5)

**Status:** `FROZEN`
**Date:** 2026-10-17
**Authorized by:** Fausto — *"avallo"* (2026-10-17)
**Provenance:** bozza prodotta dal dibattito multi-AI `20261017-s0s5-debate` in mind-weaver (CONVERGED su `artifact-r002`) + ruling Director seq 50-51
**Reason:** il Director perde tempo nel ciclo "agente dichiara fatto → lui ritesta → fallisce → rispiega → ripete". Esiste già la materia prima (`verify:bundle` + `closure:lint`, CTR-001..004 con `components`, `.mw/regression/`, `recurring-traps.md` T-01..T-15); manca il binding meccanico file→check e la fase BV dentro le skill.

**Formulazione (bozza — da congelare):**

*User-stated (fonte: desiderata v52 mind-weaver + dibattito + ruling)*

1. Ridurre la fatica di verifica del Director: meno difetti trovati da lui dopo il "concluso", non una review in più.
2. Le verifiche diventano **gate meccanici fail-closed** dentro il circuito `verify:bundle`/`closure:lint` esistente — nessun secondo giudice LLM.
3. Un file toccato senza superficie mappata richiede una **disposition esplicita** (mappatura o `coverage_exception` auditabile); il bundle è ROSSO senza.
4. `coverage_exception` su comportamento non verificato → **gate bloccante `awaiting_director`** fino a `director_answer` (nessuna auto-approvazione dell'agente).
5. Bugfix: test di riproduzione prima del fix, con hash del file **e hash dell'output della run rossa**; modifiche legittime → nuova riproduzione protocollata, mai mutazione silenziosa.
6. Baseline rossa su superfici non toccate: **nessun escape hatch** — si ripara; se i presupposti del test non sussistono più, il test va **scartato** (rimozione registrata).
7. `verifier.json` = receipt generato da script (exit code + hash check legati all'albero finale); schema backward-compatible; giudizio LLM solo advisory.
8. La fase BV entra nelle skill: planner shift-left (CTR+traps delle superfici toccate → acceptance criteria), executor gate di chiusura meccanico; decision report con campi `resolved`/`open`/`escalated` (schema-check, contenuto advisory).
9. Misura: `found-by: agent-bv|director|gate` — quota `director` → ~0 in ~5 plan; tool AI a pagamento solo se resta gap misurato.

*Riferimento piano:* `.mw/runs/20261017-bv-rpg-critique/plan-s0-s5.md` (mind-weaver, status converged r003). Slice usabili singolarmente: S0 igiene AGENTS → S1 `contracts:check` nativo → S2 red-first lockato → S3 verifier.json receipt → S4 BV nelle skill → S5 dogfood+metrica.

*Still unresolved*
- Forma operativa della risposta Director a `awaiting_director` nel repo RPG (il meccanismo `director_answer` esiste nel runtime di dibattito mind-weaver; in RPG serve la porta equivalente nel circuito bundle/skill).
- Budget di completezza del mapping file→superficie per /game.

---

## v33 — Gate d'intento alla chiusura: risultato vs desiderata e chiarimenti, non solo vs plan

**Status:** `FROZEN`
**Date:** 2026-10-17
**Authorized by:** Fausto
**Reason:** Director, verbatim: *"rispetto a quello che voglio cm implementazione o fix, il risultato finale nn sia soddisfacente o sbagliato. il risultato nn deve essere misurato rispetto al plan e basta, ma anche rispetto alla desiderata e chiarimenti del director, magari controllato con ai esterne o qualcosa del genere x essere oggettivo"* — e: *"se alla conclusione del plan, il risultato finale nn è allineato alla desiderata, significa che qualcosa è andato storto nel planning o dopo, e va rifatto. nn è un plan concluso."*

**Formulazione (bozza — da congelare):**

*User-stated*

1. Il risultato finale di un plan è misurato rispetto alla **desiderata FROZEN + chiarimenti del Director**, non solo rispetto al plan e al suo contratto.
2. Se a conclusione il risultato non è allineato alla desiderata → qualcosa è andato storto nel planning o dopo → **va rifatto: non è un plan concluso.**
3. Il controllo d'allineamento può essere affidato a **AI esterne** o meccanismo equivalente, per obiettività.

*AI inference (bozza)*

4. **Gate bloccante su `fatta`/`completed`**, stesso rango di `closure:lint`: nessuna chiusura senza `intent PASS` o `waived-director` esplicito del Director.
5. **Intent ledger per task** (es. `.mw/runs/<task>/intent.md` creato all'avvio): slice della desiderata FROZEN pertinente + richiesta verbatim + ruling Director emersi in sessione. Ogni item mappa su obbligazione tecnica (`verification.json`), `intent-check`, o `human-eye` — coverage per-ID (pattern T-06).
6. **Audit in contesto pulito**: il revisore (AI esterna via `mw-ask`/broadcast o clean-context come `verifier.json`) riceve ledger + artefatti di evidenza, **non il diff**; per ogni item: `covered | gap | unverifiable` con citazione dell'evidenza. `gap`/`unverifiable` → blocco o escalation al Director.
7. **Confine onesto del giudice AI:** l'audit copre fedeltà/copertura dei requisiti dichiarati; il giudizio estetico/"soddisfacente" resta `human-eye` + signoff Director. Il check riduce i miss d'intento, non sostituisce il veto del Director.
8. **Diagnosi obbligatoria su fallimento:** intent rosso → la chiusura riporta se il disallineamento nasce nel plan (re-planning) o nell'esecuzione (re-implementazione) — il rework riparte dal punto guasto, non dal "non concluso" generico.
9. **Relazione con v32:** v32 copre l'asse contratto→evidenza (gate meccanici, *nessun giudice LLM*); v33 copre l'asse intento→risultato (giudice LLM ammesso, solo qui). I due gate sono cumulativi: `fatta` richiede bundle PASS **e** intent PASS.

*Decisioni Director (2026-10-17)*

10. **Revisore = pannello di AI esterne** (multi-provider, come i dibattiti web), non singolo modello.
11. **Check d'intento anche shift-left:** il plan viene controllato contro desiderata+chiarimenti **prima del battesimo** — l'errore di planning si paga una volta, non due.
12. **Slice FROZEN, mai il file intero — invariante globale:** nessun tool, skill o agente può passare l'intero `desiderata.md` a un modello/revisore; si passa **solo la versione FROZEN pertinente** estratta in file dedicato (precedente operativo: v49 estratta a mano per PLAN-060). Da fixare in tutti i consumatori (`mw-critique-plan.py` — bug noto T-014/PLAN-062, `mw-iterative-deliberate.py` con `--desiderata`, dibattiti web, skill che citano `--desiderata`). Lista completa dei consumatori da auditare nel plan.

*Still unresolved*
- Posizione del ledger (`intent.md` nella run dir vs sezione del manifest) e meccanismo di voto del pannello (maggioranza vs unanimità su `gap`).

---

## v34 — Cinematica delle scene quest: depth-parallax sistematico + regia dei beat

**Status:** `FROZEN`
**Date:** 2026-10-17
**Authorized by:** Fausto — *"procedi"* (2026-10-17, avallo sulla formulazione proposta presentata in sessione)
**Reason:** richiesta Director in sessione 2026-10-17 — *"x le immagini che stiamo
usando cm asset x le quest (cinematografiche, ecc). potresti prenderle e dividerle
in vari layer e fare degli effetti di parallasse per ciascuna, sistematicamente?
[...] Oppure sarebbe meglio generare le immagini direttamente cm prompt che danno
i layer distaccati e il parallasse? [...] Sei un lead UI senior designer [...] fa
una ricerca online, dammi una critica spietata e costruttiva [...] Poi proponi
delle soluzioni a tua volta, cn esempi di codice"* — e poi *"tutte, plan multi ai
web"*.

*Esplorazione svolta (sintesi):* ricerca online su stato dell'arte (layer
decomposition = ricerca 2025 non production-ready; parallasse 2.5D via depth map
= commodity matura; text-to-layered = research, non affidabile su scene
pittoriche) + audit del codice (Theater/StageBand = `<img>` DOM con Ken Burns +
cinemaFx config-driven; `DESIGN_PILLARS.md` §1 vieta parallasse a quad full-canvas
e prescrive deformazione in-place, v21). Direzione ibrida proposta e scelta dal
Director con *"tutte"*.

*User-stated*

1. Valutare e migliorare la qualità cinematografica delle immagini usate come
   asset delle quest (scene in `Theater`/QuestRunWindow e `StageBand`/S1 lab).
2. Il Director vuole **tutte** le parti della proposta ibrida presentata, e il
   piano prodotto tramite **dibattito multi-AI web**.

*AI inference (marcata)*

3. *"tutte"* = la direzione ibrida completa: (A) depth-parallax sistematico via
   depth map, (B) camera diretta dal beat, (C) overlay atmosferici separabili,
   (D) cutout 2-layer manuale solo su poche scene hero — più la dimostrazione
   tecnica su scena reale come prima slice.
4. Accettando la critica, restano fuori: slice sistematico in N layer dei raster
   esistenti; generazione "layered by prompt"; video loop AI (parcheggiato,
   candidato futuro per il trailer).
5. Scope: superfici quest (`Theater`, `StageBand`). La mappa mondo NON è in scope
   (già governata dalla decisione pillar + v21).
6. Vincoli ereditati: config-first (`questTheatreFx`/`atmosphereAssets`),
   reduced-motion ⇒ nessun effetto (I-5), token skin, budget WebView/Tauri
   profilato, verifiche solo headless/background (CTR-foreground-001).

*Still unresolved (delegati al dibattito/piano, non bloccano il freeze)*

- Quali scene hero ricevono il cutout 2-layer (scelta Director o proposta del piano).
- Ampiezza di drift, overscan e budget percettivo (da tarare sullo spike).
- Forma runtime del depth-parallax nel Theater (canvas Pixi vs WebGL minimo vs
  altra tecnica) — decisione tecnica delegata al piano.
- Se la depth bake entra nella pipeline `rpg-gen-mockup.py` o resta script separato.
- Criterio "abbastanza cinematografico": eye-check del Director sulla demo.

**Formulazione approvata (FROZEN):**
<!-- REQ:v34-goal -->Le scene quest su /game guadagnano qualità cinematografica
percepita in modo **sistematico** su tutti gli asset presenti e futuri, non solo
su casi singoli.<!-- REQ:v34-depth -->Parallasse via **depth map precalcolata**
per asset (es. Depth Anything V2 o equivalente) con **deformazione in-place dei
pixel** — coerente con DESIGN_PILLARS §1 (niente translate di quad interi;
ampiezza contenuta + overscan per non esporre bordi).<!-- REQ:v34-camera -->Mosse
di camera dirette dal tipo di beat (es. push-in su combat/harm, pan su viaggio,
hold+letterbox su dialogo, zoom su verdict), config-driven in `questTheatreFx`.
<!-- REQ:v34-atmo -->Overlay atmosferici separabili per scena (nebbia, luce,
particelle) — la classe di layer che i pillar ammettono in parallasse.
<!-- REQ:v34-cutout -->Cutout 2-layer manuale riservato a un piccolo set di scene
hero scelte dal Director (cutout + inpaint via pipeline locale esistente).
<!-- REQ:v34-exclusions -->Escluse: slice sistematico in N layer dei raster
esistenti; generazione layered-by-prompt; video loop AI.<!-- REQ:v34-slice -->
Prima slice verticale: **spike dimostrabile** del depth-parallax su una scena
reale (Theater o lab), valutabile a occhio dal Director prima dell'estensione al
catalogo.<!-- REQ:v34-invariants -->Config-first, reduced-motion ⇒ nessun
effetto, skin token, budget WebView profilato, verifiche headless.

## v35 — Visual fork gate: nessuna scelta estetica silenziosa dell'agente

*User-stated*

1. Quando un task crea o modifica elementi grafici e sono possibili
   rappresentazioni materialmente diverse, l'agente non sceglie a priori:
   prepara opzioni (default 2, max 3) con documento comparativo e preview
   visibile; il Director seleziona o rigetta.
2. Il risultato finale è misurato rispetto all'opzione selezionata iniziale
   (baseline congelata + emendamenti approvati).
3. Se non serve fork, l'agente dichiara lo skip con un puntatore verificabile.

*AI inference (marcata)*

4. Il fork vive in esplorazione (`mw-explorer`); fork scoperti in planning
   attivano `INTENT_GATE_VISUAL_FORK` in `mw-planner` (stop → ruling → resume
   sullo stesso draft).
5. Verifica ibrida: misure meccaniche same-viewport + giudizio umano; l'occhio
   del Director prevale sulla metrica (T-04).
6. Varianti scartate fuori dal tree di produzione; spike visuali con lifecycle
   dichiarato (`promote|remove`, default remove); un plan → un bundle (v31).
7. Preview = pagina servita su localhost aperta dal Director (Preview tab di
   Devin Desktop suggerita), mai apertura automatica (regola 16).
8. Enforcement meccanico: `closure:lint` fallisce su bundle che toccano file
   visivi nel diff reale senza copertura `visual-fork:` (card scope list o
   skip puntato) nel plan.

**Formulazione approvata (FROZEN):**
<!-- REQ:v35-fork -->Quando un task crea o modifica elementi grafici e sono
possibili rappresentazioni materialmente diverse (gerarchia, composizione,
densità, affordance), l'agente non sceglie a priori: prepara opzioni (default
2, max 3) con documento comparativo e preview visibile su localhost; il
Director seleziona o rigetta.<!-- REQ:v35-baseline -->Il risultato finale è
misurato rispetto all'opzione selezionata iniziale: baseline congelata con
hash+provenance + ledger emendamenti approvati dal Director.
<!-- REQ:v35-skip -->Se non serve fork, l'agente dichiara lo skip con un
puntatore verificabile (riferimento frozen citato, rappresentazione unica
nominata, o perimetro file non-visivo); uno skip senza puntatore è un difetto.
<!-- REQ:v35-verifica -->Verifica ibrida: obbligazioni same-viewport
pre-registrate + human-eye su artefatto side-by-side; l'occhio del Director
prevale sulla metrica (T-04); variante scartata mai in produzione; spike
visuale effimero salvo promozione dichiarata nel plan.

*Origine:* R-216; PLAN-047 (battezzato 2026-10-18); dibattito multi-AI web
converged `mind-weaver/.mw/runs/20261018-visual-fork-gate-debate/`
(artifact-r003, 5/5 ACCEPT). Implementazione: skill mw-explorer / mw-planner /
painter / mockup-generator + template `.mw/templates/visual-fork/` +
estensione `closure:lint`.

---

## v36 — Sistema vivo di contratti per-componente, integrazioni e test sincronizzati su `/game`

**Status:** `FROZEN`
**Date:** 2026-10-18
**Authorized by:** Fausto — *"procedi"* (2026-10-18, avallo sulla candidata v36 presentata in sessione)
**Reason:** il Director vuole evitare che la lista dei bug UI si allunghi e che vecchi bug si ripresentino a ogni ritocco di layout, estendendo la copertura a tutti i componenti e alle integrazioni di `/game` con un ciclo vivo di aggiornamento sincronizzato tra documentazione, contratti di interazione e test.

*User-stated*

1. Fare un audit di tutto ciò che è in `/game`, avere un documento per componente su come si deve comportare e test di validazione che controllino tutto ciò che deve fare e come lo deve fare.
2. Avere un documento di integrazione per le interazioni con gli altri componenti con cui può interagire.
3. Poiché il progetto è in divenire, quando si aggiorna un componente e cambia un comportamento, vanno aggiornati il documento e testato/modificato il test corrispondente.
4. Quando il Director dice *"questa cosa è un bug"* o chiede un comportamento specifico, questo va aggiunto al documento su come deve comportarsi / come devono interagire i componenti e, quando applicabile, va aggiunto o aggiornato il test automatico.
5. Produrre il piano tramite dibattito **Multi-AI web** (`mw-web-debate`).

*AI inference (marcata)*

6. **Riuso senza duplicazione (DRY / `40-documentation-governance`):** l'inventario meccanico di `/game` e le bozze `SCHEDA` di `PLAN-043 WS-5` (`S11`/`S12`), `COMPONENT_MASTER_INDEX.md`, `.mw/contracts/` e `.mw/surface-map.json` vengono unificati o collegati invece di creare un secondo registro parallelo.
7. **Granularità dei documenti d'integrazione:** i contratti d'integrazione coprono i flussi/accoppiamenti reali tra componenti su `/game` (es. `PixiWorldMap ↔ GameFrame HUD`, `Roster ↔ SlotRack ↔ QuestExpeditionDetail`, `QuestExpeditionDetail ↔ TimeEngine ↔ MapQuestPoi`, `QuestRunWindow ↔ Astrolabe ↔ Settlement/HUD`, `VillageScreenView ↔ VillageRegistry ↔ Stash/Merchant`), non il prodotto cartesiano di coppie che non interagiscono.
8. **Binding meccanico con i gate esistenti (`PLAN-044` / `PLAN-051`):** l'aggiornamento sincronizzato `codice ↔ doc componente/integrazione ↔ test` si aggancia a `.mw/surface-map.json`, `contracts:check`, `red-first` e `closure:lint`, distinguendo tra:
   - *bug* (comportamento rotto rispetto al contratto o segnalato dal Director → test rosso prima del fix + aggiornamento doc/contratto + fix verde),
   - *evoluzione intenzionale di comportamento* (aggiornamento esplicito di doc/contratto + aggiornamento test nello stesso task, mai test mutato in silenzio).

*Still unresolved (delegati al dibattito Multi-AI web)*

- Struttura esatta dei file (se 1 file per componente + 1 file per contratto d'interazione sotto `src/docs/docs/game_surface/` o `.mw/contracts/`, e come evitare esplosione di boilerplate).
- Come verificare meccanicamente che una modifica comportamentale a un componente abbia aggiornato anche doc + test senza bloccare i refactor puramente interni.
- Strategia di migrazione/ritiro delle vecchie spec e suite legacy (`/poi-quest-detail-roster-time-clock`) rispetto a `/game`.

**Formulazione approvata (FROZEN):**
<!-- REQ:v36-audit-components -->Su `/game` ogni componente attivo ha una scheda/contratto vivo che definisce cosa deve fare e come, collegato ai propri test di validazione;<!-- REQ:v36-integration-contracts --> le interazioni reali tra componenti sono coperte da contratti d'integrazione dedicati e test automatici collegati, a partire dall'audit completo di `/game`.<!-- REQ:v36-living-sync --> Il sistema è mantenuto vivo: (1) ogni modifica che altera il comportamento di un componente o di un'interazione deve aggiornare contestualmente il documento relativo e aggiungere/modificare il test collegato;<!-- REQ:v36-bug-or-spec-capture --> (2) ogni volta che il Director segnala un bug (*"questa cosa è un bug"*) o richiede un comportamento specifico, la regola viene aggiunta al documento del componente/integrazione e protetta da test automatico;<!-- REQ:v36-mechanical-binding --> (3) l'enforcement si integra nei gate meccanici esistenti (`surface-map`, `contracts:check`, `red-first`, `closure:lint`) senza duplicare i registri.<!-- REQ:v36-web-debate --> Il piano esecutivo viene definito tramite dibattito Multi-AI web (`mw-web-debate`).


## v37 — Astrolabio: silhouette a famiglia uniforme per board, morph accoppiato

**Status:** `FROZEN`
**Date:** 2026-10-23
**Authorized by:** Fausto — *"approvo"* (avallo sulla candidata in sessione, dopo i ruling
sulle soglie 10%/35% e sulla copertura qualitativa)
**Reason:** la forma deforme ricorrente nelle quest — valli scavate fin quasi al nucleo con
punte tonde — e' il quadrante proibito che la v17 e PLAN-010 avevano gia' chiuso per
costruzione e che `starProfile.ts` di V6.2 ha resuscitato disaccoppiando mix e depth.

**Relazione con v16/v17:** la v16 aveva sciolto le tre famiglie discrete («la stella
dimagrisce per gradi, ogni petalo col proprio delta») e vietato il ritorno alla famiglia
discreta. Questa desiderata **revoca quel divieto**: la famiglia torna discreta ma decisa
**a livello di board**, non per petalo — le punte continuano a variare nelle proporzioni.
Della v17 restano l'accoppiamento morph (punta tonda ⟺ valle alta) e l'impossibilita'
costruttiva del quadrante proibito; cade la semantica «coverage-wins» come pilota della
forma — la silhouette diventa un glifo qualitativo.

### User-stated (parole del Director)

1. «Peggore e' il delta x il party = fiore (il party e' in difficolta'), party un po' +
   forte = stella. Molto + forte = stella magra.»
2. «Sopra il 10% stella, sopra il 35% stella magra» — il margine e' stat vs difficolta'.
3. «Nn voglio c sia differenza tra le forme scelte» — tutte e cinque le punte sono della
   stessa famiglia; «il mezzo fiore strano nn deve apparire mai, alcune punte fiore e
   alcune punte stella nemmeno».
4. «Se la maggioranza delle stat sono + grandi [...] tutte le punte sono a forma di stella.
   Se invece no sono tutte a forma di fiore» — la famiglia si decide a maggioranza.
5. Ogni vertice ha costruzione propria nelle proporzioni: le lunghezze delle punte seguono
   le stat reali per asse.
6. Copertura dipinta: «circa gia' funziona cosi' cambiando le forme, lo stiamo rispettando»
   — glifo qualitativo, nessun solver esatto.

### AI inference (derivata, marcata come tale)

7. Ogni asse vota la propria famiglia dal margine (fiore <10%, stella 10-35%, magra >35%);
   il board prende il livello piu' alto che raggiunge la maggioranza (≥3 assi >35% ->
   magra; altrimenti ≥3 assi >10% -> stella; altrimenti fiore). Con una sola skill gli assi
   coincidono.
8. L'accoppiamento morph di `coverage.ts` (PLAN-010 CP-C) e' la forma della soluzione: un
   solo parametro decide insieme profondita' di valle e forma della punta — il quadrante
   «valle profonda + punta tonda» non e' costruibile.
9. Bande di valle di partenza: fiore ~0.42-0.55, stella ~0.15-0.30, magra ~0.15 — numeri
   da battezzare sui test visuali.

### Cosa questo NON autorizza

- nessuna forma fuori dalle tre famiglie (nessun mezzo-fiore, nessun disco con fessure,
  nessuna "blade");
- nessuna famiglia diversa per petalo;
- nessuna rimozione della stella magra («la stella magra ci serve, nn dobbiamo toglierla»);
- nessun cambio a verdetto o probabilita' (`skills`, `check.score` invariati — la
  silhouette e' display-only).

### Still unresolved

- bande di valle esatte e raggio di stiramento della stella magra — si battezzano sui
  test visuali della pagina V6.2.

**Formulazione approvata (FROZEN):**
<!-- REQ:v37-family-uniform -->La silhouette dell'astrolabio appartiene a una sola famiglia
per board — fiore | stella | stella magra — decisa a maggioranza delle stat reali per
asse;<!-- REQ:v37-thresholds --> soglie sul margine stat/difficolta': sopra il 10% stella,
sopra il 35% stella magra, altrimenti fiore;<!-- REQ:v37-morph-coupled --> profondita'
della valle e forma della punta sono accoppiate per costruzione: nessuna forma con valle
profonda e punta tonda, nessuna mescolanza di famiglie sullo stesso
board;<!-- REQ:v37-tip-lengths --> le lunghezze delle punte restano per-asse e seguono le
stat reali;<!-- REQ:v37-coverage-glyph --> la silhouette e' un glifo qualitativo — la
copertura dipinta e' approssimata dalla famiglia, nessun solver esatto.

## v38 — Expedition planning UI: assorbimento strutturale del mockup approvato

**Status:** `FROZEN`
**Date:** 2026-11-15
**Authorized by:** Fausto — *"approvato"* (avallo sulla candidata presentata in sessione,
dopo il dibattito multi-AI `20261115-wanderlust-ui-plan` e i ruling D6 edge-tab /
D10 Chronicle top-right)

### User-stated (parole del Director)

1. «xò come prima parte in assoluto voglio che sia l'assorbimento d questo mockup di
   di gpt, o come fase iniziale o come subplan 1. approvo» — il mockup ChatGPT è la
   baseline di direzione (registrato in `.mw/specs/expedition-ui/refs/`).
2. «mi piaceva l'idea di aver qualcosa che occupasse "meglio" la parte morta a destra» —
   il componente expedition è un cassetto/console ancorato al bordo destro, non una
   finestra flottante.
3. «da qui possiamo prendere un village stash migliorato» — stash come superficie a
   griglia + filtri + card dettaglio (contenuto del mockup stash-grid).
4. «per adesso voglio che sia in alto a destra e il resto si sposti a sinistra, poi si
   vede, niente tab pendente» — la superficie eventi futuri (Chronicle) è docked
   top-right; il top chrome si sposta a sinistra.
5. La mappa resta protagonista: niente superfici che la coprono senza motivo.

### AI inference (derivata, marcata come tale)

6. Lo stash vive come tab segmentato Roster|Stash nella colonna sinistra docked — il
   reliquiario centrale flottante del mockup è veto-adjacent (no-popup); il contenuto
   (griglia, filtri, dettaglio) si porta dentro il tab.
7. Stati minimi inclusi nella stessa fase perché economici ora: CTA disabilitata +
   motivo inline, slot party vuoto/pieno, empty-state edge-tab (D6 mode b), journey
   "N days" + totale.
8. Bag slot render-only in questa fase (assegnazione → S2).
9. Tutto via skinConfigRegistry, config Zod, i18n EN/IT, primitivi esistenti —
   implementazione conforme a artifact-r004 (`20261115-wanderlust-ui-plan`).

### Cosa questo NON autorizza

- popup/modal/overlay che coprono la mappa;
- modifiche a regole gameplay o meccaniche quest;
- alterare `QuestRunWindow` o superfici run;
- tipografia sentence-case, food-cost preview, bag-assign interattivo, accenti
  blu/verde, port della Chronicle (slice successive).

### Still unresolved

- forma finale della superficie Chronicle («poi si vede» — S1 riserva solo la zona
  top-right via token);
- estetica del dettaglio stash dentro il tab (griglia piena vs righe — si battezza
  in esecuzione sulla larghezza reale della rail).

**Formulazione approvata (FROZEN):**
<!-- REQ:v38-mockup-absorption -->Subplan 1 = assorbimento strutturale del mockup
ChatGPT su `/game`:<!-- REQ:v38-drawer-docked --> drawer expedition docked
flush-right (token clamp 360/23vw/460), canvas full-bleed con insets via Zustand e
pan/zoom clamp al rettangolo libero;<!-- REQ:v38-left-column --> colonna sinistra
Roster|Stash a tab segmentati, persistente di default, mutua esclusione ≤1100px;
<!-- REQ:v38-top-chrome --> top chrome snellito a sinistra, zona top-right riservata
alla futura Chronicle docked (niente tab pendente);<!-- REQ:v38-states --> stati
minimi: CTA disabilitata+motivo, slot party vuoto/pieno, empty-state edge-tab,
journey "N days"+totale;<!-- REQ:v38-invariants --> tutto via skinConfigRegistry,
config-first, i18n EN/IT, primitivi esistenti; niente overlay sulla mappa.

## v39 — Mare aperto PLAN-135: scogli/isolette/faro come geografia e luoghi latenti

**Status:** `FROZEN`
**Date:** 2026-11-27
**Authorized by:** Fausto — *"approv"* (avallo sulla candidata R-394 presentata in sessione,
dopo il chiarimento *"anche potenziali luoghi alcuni"*)

### User-stated (parole del Director)

1. «guarda questa mappa, adesso che abbiamo + mare aperto, cosa facciamo? aggiungiamo
   qualche scoglio in +? qualche isoletta? il faro?» — il problema esplorato è la
   popolazione/geografia del mare aperto dopo il reframe 0.90.
2. «anche potenziali luoghi alcuni» — alcuni elementi aggiunti possono essere luoghi
   futuri, non solo decorazione visiva.

### AI inference (derivata, marcata come tale)

3. La fork texture-only del mare interno non è materiale a riposo: non è la direzione
   principale e non va promossa di per sé.
4. Il mare aperto deve restare leggibile: pochi elementi, gerarchia chiara, nessun
   affollamento da arcipelago.
5. Gli elementi vanno distinti in due classi:
   - **scogli/reef decorativi** — piccoli, non interattivi, senza affordance da POI;
   - **luoghi latenti** — micro-isola e/o faro-isola visualmente memorabili, attivabili
     in futuro da quest/eventi/stato reale.
6. Un luogo latente è geografia dipinta, non un medaglione velato: resta coerente con il
   ruling PLAN-135 che scarta il POI ignoto come icona bloccata/velata.
7. Le navi restano un sistema dinamico separato: nessuna nave cotta nel dipinto.
8. Nord/cielo non sono il terreno giusto per spendere dettagli importanti finché la fase
   cielo resta aperta.

### Cosa questo NON autorizza

- nessuna modifica a pack canonico, runtime `/game`, maschere, rotte navali o POI reali;
- nessun batch di nuovi POI o meccanica gameplay;
- nessun affordance visivo cliccabile/velato per luoghi non ancora attivi;
- nessun affollamento del mare aperto;
- nessuna nave cotta nel dipinto;
- nessuna implementazione senza visual-fork offline e ruling esplicito.

### Still unresolved

- numero, posizioni e dimensioni precise dei reef/scogli;
- se il faro entra nel primo batch o dopo;
- quale micro-isola può diventare luogo latente;
- metodo costruttivo: compositing da mare/coste esistenti, paintover o generazione mirata;
- riflessi futuri su maschere mare/terra, rotte navali, coordinate gameplay e POI reali.

**Formulazione approvata (FROZEN):**
<!-- REQ:v39-sparse-open-sea -->L'arricchimento del mare aperto deve essere rado e
gerarchico: pochi scogli/reef e al massimo 1–2 luoghi latenti, mai un mare affollato;
<!-- REQ:v39-two-classes -->scogli/reef decorativi e luoghi latenti sono classi visive
distinte — i primi non devono sembrare interattivi, i secondi devono essere memorabili;
<!-- REQ:v39-latent-no-affordance -->un luogo latente è geografia dipinta senza affordance
UI finché una quest, un evento o uno stato reale non lo attiva — nessun medaglione
velato o falso POI;<!-- REQ:v39-fork-first -->prima di qualsiasi produzione serve una
visual-fork offline con mare pulito, reef sparsi e reef+luoghi latenti;
<!-- REQ:v39-no-baked-ships -->nessuna nave viene cotta nel dipinto: navi e rotte restano
dinamiche.


## v40 — Cielo del tempo: stagioni vere e meteo regionale nella miniatura HUD

**Status:** `FROZEN`
**Date:** 2026-12-03
**Authorized by:** Fausto — *"plan multi ai web"* (avallo sulla candidata presentata in
sessione + metodo di pianificazione, precedente R-179/v59)

### User-stated (parole del Director)

1. *«nel componente del tempo, dove c'è il coso che tiene il sole, dietro ha una specie
   di "cielo". dovremmo fare diversi cicli dove facciamo vedere magari una versione
   diversa ogni tanto. Freddo, pioggia, neve, autunno, estate, ecc»* — il cielo dietro
   il quadrante sole/luna (miniatura sky wheel della barra del tempo, PLAN-137) cicla
   tra varianti visive stagionali e meteo.
2. *«il gioco avrà diversi punti di meteo, non è che se piove ovunque nella mappa. Ma
   magari facciamo che se almeno in un punto piove, o nevica, ecc allora lo mostriamo?»*
   — il meteo è regionale; la miniatura mostra il meteo se **almeno una regione** ha un
   evento attivo.
3. *«Se un giorno dura 1 min, un anno è 6 ore»* — anno di gioco = 360 giorni = 6 ore reali.
4. *«quindi possiamo fare sia stagioni che eventi atmosferici "veri"»* — entrambi i
   sistemi: stagioni legate al calendario **ed** eventi meteo reali (non varietà
   decorativa casuale).

### AI inference (derivata, marcata come tale)

5. Quattro stagioni di ~90 giorni di gioco ciascuna (~90 min reali); le transizioni sono
   blend graduali su più giorni, mai tagli netti.
6. Gerarchia visiva: la stagione definisce la base del cielo (palette, luce, umore);
   l'evento meteo è un overlay che la sovrascrive temporaneamente quando attivo.
7. Config-first: durate, palette, tipi di meteo e regole di priorità in config
   (`src/balancing/config/**` con schema Zod), niente valori hardcoded.
8. Visual-fork card obbligatoria prima del piano di produzione (gate PLAN-047): come si
   leggono stagione e meteo in pochi pixel di miniatura.
9. Le varianti devono essere grossolane — umore/tinta dominante e pochi elementi grandi
   (fiocchi, gocce, foglie) — perché la miniatura è piccolissima e il dettaglio fine
   diventerebbe rumore.

### Cosa questo NON autorizza

- nessuna modifica al gameplay o agli effetti delle meccaniche esistenti;
- nessuna simulazione meteo regionale completa se il perimetro approvato la esclude;
- nessuna implementazione senza visual-fork offline e ruling esplicito.

### Still unresolved

- perimetro della prima iterazione: solo miniatura HUD alimentata da stagioni + stato
  meteo minimo, oppure anche simulazione regionale completa sulla mappa;
- quali eventi meteo nel primo batch (pioggia, neve, nebbia, temporale, freddo intenso…);
- regola di priorità quando più regioni hanno meteo diverso attivo;
- se/come il meteo diventa visibile sulla mappa stessa e quando;
- se la sky wheel nord della mappa (oggi OFF per R-398) entra nel perimetro.

**Formulazione approvata (FROZEN):**
<!-- REQ:v40-seasons-true -->le stagioni sono una funzione del calendario di gioco
(anno = 360 giorni = 6 ore reali), con transizioni graduali blendate su più giorni;
<!-- REQ:v40-weather-regional -->il meteo è regionale: eventi atmosferici veri legati a
regioni/punti della mappa, non un meteo globale uniforme;
<!-- REQ:v40-hud-any-region -->la miniatura del cielo nella barra del tempo mostra
l'evento meteo se almeno una regione ne ha uno attivo, come overlay sopra la base
stagionale;
<!-- REQ:v40-config-first -->durate, palette, tipi di meteo, priorità e soglie vivono in
config validato, mai hardcoded nel componente;
<!-- REQ:v40-fork-first -->prima di qualsiasi produzione serve una visual-fork offline
sulla leggibilità di stagione+meteo nella miniatura.

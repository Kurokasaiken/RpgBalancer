# Barra Eventi «hero» — canone, metodo e montaggio

Stato: **vale dal 2026-12-01** (PLAN-138 r021, R-393). Documento unico da leggere prima di creare un'immagine per
un evento o di toccare il componente. Sostituisce, per body, prompt, alfa e montaggio, la bozza
`.mw/specs/composition-system/hero-pipeline-draft.md` (restano valide le sue 14 regole estetiche) e le revisioni
r019/r020 di PLAN-138.

## 1. Cosa usiamo

**Il componente in gioco:** `src/ui/idleVillage/hudReal/HudRealEventsBar.tsx`. Un evento con arte registrata in
`EVENTS_BAR_CONFIG.heroBar.arts` si disegna come **tre livelli sovrapposti** tagliati da una stessa tela, più il testo
vivo (titolo i18n + countdown compatto) sopra:

| livello | file (Castle Siege) | cosa è |
|---|---|---|
| 1 body | `public/assets/ui/hud-real/events/hero/castle-siege-body.webp` | il body battezzato, lacca smeraldo vera, **senza velo** |
| 2 velo | `…/castle-siege-velo.webp` | nero con alfa a forma di **D**: la «D scura» che fa apparire il dipinto dal buio |
| 3 dipinto | `…/castle-siege-painting.webp` | la scena su magenta scontornata, con la sua alfa (fronte curvo dentro il frame, maschera di fumo sopra) |

Gli eventi **senza** arte registrata restano sul guscio Time specchiato; lo stato **vuoto** resta sul raster
`bar-battle-empty.webp` (golden/fallback, sha pin invariato). Lo slot (419.5×68.35, `emptyBattle`) non cambia, quindi
`insets.top` non cambia (INV-15a): i livelli sborda(no) dallo slot.

**Config:** `src/balancing/config/idleVillage/eventsBarConfig.ts` → `heroBar` (`cssPerCanvasPx` = 419.5/1584,
posizione/larghezza dei livelli, box del testo, `arts: { <event-id>: {body, velo, painting} }`). Per aggiungere
un evento si aggiunge una voce in `arts`: nessun cambio al componente.

**Script (tutti in `scripts/hud-real/`):**
- `build-eventi-sagoma.py` → ricostruisce la base fissa in `.mw/specs/hud-eventi/sagoma/` (body, sagoma, maschera di
  fumo, allegati Gemini).
- `mount-eventi-painting.py <risposta.png> <cartella> [--alfa-auto | --alfa-json f.json]` → monta un dipinto nuovo.
- `build-eventi-hero-assets.py <cartella> <nome> <event-id>` → taglia e salva i tre livelli di produzione + manifest.
- `build-eventi-alfa-tool.py` → rigenera il tool di regolazione.
- `scripts/check-scene-prompt.py --profile eventi-sagoma` → gate dei prompt per Gemini.

**Tool:** `public/tools/eventi-alfa/index.html` (immagini incorporate, funziona anche da file). Regola a occhio il
fronte a D (sei punti), il velo scuro (forza, larghezza, curva), l'alto (maschera di fumo o rampa) e dà un JSON.

**Test:** `tests/unit/idleVillage/eventsHeroBar.test.tsx` (7) + `r339TopChrome.test.tsx` (29, invariati).

## 2. Cosa è battezzato (canone)

| cosa | file | sha256 (16) | decisione |
|---|---|---|---|
| Body Eventi v2 | `.mw/specs/hud-real/refs/body-golden/body-v2.png` (girato, punta col fregio tagliata) | `be3eb73a…` | Director 2026-11-30 «nuovo componente battezzato» (REGISTERED.md §Bar body v2) |
| Dipinto Castle Siege v2 | `.mw/specs/hud-eventi/refs/ref-eventi-castle-siege-painting-v2-2026-11-28.png` | `8040d792…` | Director 2026-11-28 (ritaglio al pixel del golden) |
| **Golden corretto** | `.mw/specs/hud-eventi/sagoma/golden-corretto.png` | `55ad8e6b…` | **Director 2026-11-30 «va bene così / base approvata»**: il golden rimontato sul body vero |
| Body posato (con velo 55%) | `sagoma/body-montato.png` | `3e23730c…` | solo per riprodurre il golden corretto (`--velo`) |
| **Body posato, senza velo** | `sagoma/body-montato-nudo.png` | `a30af43c…` | Director 2026-12-01 «senza velo» — **è il body di produzione** |
| Sagoma (alfa del golden corretto) | `sagoma/sagoma-alpha.png` | `c6c4e1d9…` | base fissa |
| Maschera di fumo (alto) | `sagoma/alto-sagoma.png` | `625dc487…` | dal golden, Director 2026-12-01 |
| Forma per Gemini | `sagoma/gemini/01-forma.png`, `consegna-alpha.png` | `65ba32ea…` | base per ogni prompt |
| Castle Siege in gioco | `public/assets/…/hero/castle-siege-{body,velo,painting}.webp` | `9cc5fb5b…` / `31e31404…` / `a062bc34…` | Director 2026-12-01 «monta in /game» |

Il **golden reference originale** (`ref-eventi-bar-battle-empty-*.jpeg`, cornice vecchia) **non è più un canone di
cornice**: resta solo riferimento di stile e di anatomia. **Non battezzato:** il colore della gemma per famiglia
semantica (sessione a parte), la regola di quando un evento vero usa la sua arte (vedi §6).

## 3. L'anatomia (non negoziabile)

Misurata sul golden corretto, in px della tela 1584×672 (frazioni del body in `sagoma/sagoma.json`):
1. **Body vero, proporzioni native** (mai stirato), posato «pannello su pannello»: scala 1.1458, posa (319, 246),
   1001×188. Il filo d'oro basso del body è il pavimento della scena.
2. **Il dipinto entra a x 700 (38% del body)**; prima di allora nulla.
3. **La D scura (velo):** livello nero con alfa = `veloForza` × (1 − distanza/`veloLarghezza`)^`veloCurva`, calcolata
   dalla distanza dal **fronte** (polilinea a 6 punti: (683,238), (727,270), (813,297), (872,347), (898,397),
   (983,415) — letta sul golden, stima a occhio). A destra/sopra del fronte il velo è al massimo (0.62), a
   sinistra/sotto sfuma: il buio dipinto copre prima i fili d'oro in alto e prende spazio in basso a destra, la lacca
   col testo resta libera in basso a sinistra. Sulle righe del pannello; il filo d'oro basso resta chiaro.
4. **L'alfa del dipinto** segue lo stesso fronte (larghezza 170, curva 1.5, un po' di grana): pieno a destra/sopra, cala
   a sinistra/sotto. **Non** è una rampa orizzontale: spostare solo quest'alfa non cambia quasi niente (dipinto e lacca lì
   sono entrambi scuri), il contrasto lo fa il velo.
5. **La parte alta** (sopra il frame) si vede attraverso la **maschera di fumo del golden** (bordi a nuvola, scia
   diagonale), che torna a 1 tra x 960 e 1080 per non tagliare l'elemento del pittore; il filo d'oro alto resta coperto
   dalla scena dal punto d'entrata.
6. **Fine del body:** sfuma in 70 px sotto un mucchio di rocce (massa pesante); niente taglio netto, niente ricciolo.
7. Proporzioni, posizioni, alfa: **sempre in frazioni del body**, mai px assoluti (rende la pipeline indipendente
   dal body specifico).

## 4. Come creiamo l'immagine di un evento

1. **Scheda** (`.mw/specs/composition-system/hero-schede-eventi.md`): solo evento (riga dalla fiction, niente oggetti
   inventati) e atmosfera. Il Director approva.
2. **Prompt** da `sagoma/gemini/prompts/base.txt` con `{EVENT}`, `{MOOD}`, sorgente/stile. **Gemini ha libertà** (ruling
   2026-12-01): chiediamo *un elemento d'effetto in primo piano* e *uno in alto, morbido e semi-trasparente*, non cosa né
   come. Gate obbligatorio: `python3 scripts/check-scene-prompt.py --profile eventi-sagoma <prompt>` → PASS.
3. **Generazione** (il Director, ruling 2026-10-27): chat nuova per evento, allegati nell'ordine `01-forma.png`,
   `02-esempio-consegna.png`, `03-risultato-montato.png` (+ sorgente/stile). Gemini dipinge **solo la scena** su
   magenta dentro la forma grigia, mai la barra. Guida completa: `.mw/specs/composition-system/hero-prompt-guide.md`.
4. **Montaggio:** `python3 scripts/hud-real/mount-eventi-painting.py <risposta.png> <cartella> --alfa-auto`.
   Calibra da solo scala e posizione sulla silhouette consegnata, scontorna il magenta, applica fronte, velo e maschera
   di fumo. Scrive `<nome>-livello.png`, `<nome>-velo.png`, `<nome>-montato.png`, report e `…-alfa-suggerita.json`.
5. **Regolazione a occhio** nel tool; il JSON del Director (`--alfa-json`) vale più del suggerimento.
6. **Controllo con zoom** contro il golden corretto (entrata dal buio, filo d'oro basso senza striscia verde, fine del
   body coperta, fumo e pennellate interi, nessun resto di cornice) e witness su /game (T-04).

## 5. Come la montiamo sul componente

1. `python3 scripts/hud-real/build-eventi-hero-assets.py <cartella> <nome> <event-id>` → tre webp con lo **stesso
   ritaglio** (300,100)-(1584,470) della tela + `<event-id>.manifest.json` (sha, dimensioni, sorgenti).
2. Voce in `EVENTS_BAR_CONFIG.heroBar.arts['<event-id>']` (tre path).
3. Il componente sceglie l'arte dall'`id` dell'evento selezionato; titolo e countdown sono testo vivo i18n (mai
   dipinto). Box del testo: x 125, y 24, 138×24 css (titolo sul pannello, countdown dopo; il testo sta sul tratto dove
   la lacca resta leggibile).
4. Test e witness headless: `node test-results/plan138-hero-mount/witness.mjs 1440x900 2` (con
   `?eventsPreview=castle-siege`, solo DEV).

## 6. Verificato, e cosa resta aperto (2026-12-01)

**Verificato:** 7 test nuovi + 29 di `r339TopChrome` verdi; typecheck pulito; witness /game headless a 1440×900 (DPR 1 e
2) e 2000×1024: tre livelli caricati, titolo «Castle Siege» non troncato, `errors: []`; slot 419.5×68.35 invariato.
Evidenza: `test-results/plan138-hero-mount/`.

**Aperto:**
- **Fumo tagliato in alto:** il dipinto sporge di ~38 css sopra il body (come il golden), ma la HUD ha solo ~17 css
  sopra la barra a 1440×900: metà del fumo esce dallo schermo. Opzioni: comprimere la fascia del fumo (≈0.7, come il
  raster vecchio), abbassare la banda alta della HUD di ~20 css (tocca Time e Risorse, contratto top-chrome), o
  dissolvere il fumo al bordo dello schermo. **Decisione del Director.**
- **Quando un evento vero usa l'arte:** oggi l'arte è legata all'`id` `castle-siege`, che esiste solo con il seam DEV
  `?eventsPreview=castle-siege`. Non c'è ancora un evento di gioco che lo emetta. Per un evento già vero (es.
  `invasion`) basta generare la sua arte e aggiungere la voce in `arts`.
- Colore della gemma per famiglia semantica; contratto `game-top-chrome` (INV-15 bozza); versioni con pannello aperto.
- Non provato: dipinto uscito da Gemini con i nuovi prompt a libertà (la prima consegna «invasion» è stata montata,
  ma con il prompt precedente).
- Il tool non simula `fronteGrana` né le due regole opzionali (`fronteVisibilita`, `fronteAreaVisibile`, spente di default).

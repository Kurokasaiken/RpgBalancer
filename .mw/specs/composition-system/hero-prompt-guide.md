# Guida ai prompt — dipinto della barra Eventi (PLAN-138 r021)

> **Documento canonico unico dal 2026-12-01: `.mw/specs/hud-eventi/EVENTS-HERO-BAR.md`** (cosa usiamo, canone e battezzato, come si crea un'immagine, come si monta sul componente). Questa guida resta il dettaglio dei prompt e del montaggio.

Stato: **valida dal 2026-11-30.** Sostituisce la guida del 2026-11-28, quella in cui
Gemini dipingeva la metà destra della barra insieme alle linee della cornice: quel
metodo è superato. Base approvata dal Director il 2026-11-30: il **golden corretto**
(`.mw/specs/hud-eventi/sagoma/golden-corretto.png`). Riferimento tecnico del montaggio:
`.mw/specs/hud-eventi/painter-mount-guide.md`.

## 1. Chi fa cosa

- **Gemini dipinge solo la scena**, su magenta, dentro una forma grigia. Non disegna mai
  la barra: niente cornice, linee d'oro, gemma, pannello o testo (Ruling A, 2026-11-28).
- **La barra la mettiamo noi**: sempre il body battezzato
  (`.mw/specs/hud-real/refs/body-golden/body-v2.png`, girato per Eventi), posato come in
  `sagoma/body-montato.png`.
- **Il montaggio lo fa lo script** `scripts/hud-real/mount-eventi-painting.py`. Trova da
  solo dove va il dipinto (calibrazione), applica la sagoma (la scena esce dal buio al
  38% del body e poggia sul filo d'oro basso) e copre la fine del body.

## 2. Allegati, sempre in quest'ordine

| # | File | A cosa serve |
|---|---|---|
| 1 | `.mw/specs/hud-eventi/sagoma/gemini/01-forma.png` | la tela: magenta con la forma grigia da riempire (posizione, misura e contorno della scena) |
| 2 | `.mw/specs/hud-eventi/sagoma/gemini/02-esempio-consegna.png` | **l'esempio di consegna**: Castle Siege da solo su magenta, esattamente ciò che vogliamo indietro |
| 3 | `.mw/specs/hud-eventi/sagoma/gemini/03-risultato-montato.png` | il risultato montato (= golden corretto): come useremo l'immagine, con la nostra barra |
| 4 | dipinto sorgente, se esiste (es. `src/assets/mood/rude-beauty/villaggio.png`) | soggetto, palette e pennellata |
| 4/5 | reference di stile approvata del tema, se coincide (es. `src/assets/mood/rude-beauty/assalto-goblin.jpg`) | stile, mai contenuto |

Regole fisse: una chat Gemini nuova per ogni evento. Non allegare mai il golden originale
con la cornice vecchia, né altri composti nostri: solo questi file (memoria «golden
reference = l'esempio»). Nel prompt niente css e niente px, si descrive l'immagine finita.

## 3. Cosa decidiamo noi e cosa decide Gemini (ruling Director 2026-12-01)

Le AI potenti lavorano meglio con gradi di libertà (principio di Mind Weaver). Quindi il prompt
**non dice cosa dipingere né come**. Dice solo:
- **l'evento** in una riga, dalla fiction del gioco (`{EVENT}`), e l'**atmosfera** (`{MOOD}`);
- **due elementi da chiedere, scelti da Gemini**: (1) in primo piano, nel rigonfiamento in basso a
  destra, *un elemento d'effetto* più grande e vicino del resto; (2) sopra la fascia, *un elemento
  d'effetto che sale in modo morbido e semi-trasparente*. Entrambi devono appartenere all'evento;
- **vincoli tecnici**: dipingere solo dentro la forma grigia, fondo magenta, terra piatta, buio a
  sinistra che schiarisce piano, pennellate a destra, niente barra, niente testo.

Niente più «primo elemento», «soggetto», oggetti, luce, accento o segno di vita imposti: sono gradi di
libertà di Gemini. Il Director sceglie tra le varianti che arrivano. L'esempio allegato (Castle
Siege) mostra solo come si usa la forma, non cosa dipingere.

La scheda dell'evento si riduce a: evento (riga dalla fiction), atmosfera, eventuale sorgente/stile.

## 4. Prompt

Modello: `.mw/specs/hud-eventi/sagoma/gemini/prompts/base.txt` (campi `{EVENT}`, `{MOOD}`,
`{SOURCE_LINE}`, `{STYLE_REF_LINE}`). Già compilati e passati dal controllo:

- `prompts/00-vuoto-villaggio.txt`: stato vuoto, allegato 4 = `villaggio.png`;
- `prompts/01-invasion.txt`: invasione goblin, allegato 4 = `assalto-goblin.jpg` come stile.

`{SOURCE_LINE}`: *" Image 4 is our painting of …: use its place, palette and brushwork."*, oppure
vuoto. `{STYLE_REF_LINE}`: *" Image 4 (o 5) is our approved style reference: match its brushwork and
colour handling, not its content."*, oppure vuoto.

Niente seconda richiesta su fondo nero: il montaggio scontorna dal magenta.

## 5. Controllo del prompt (obbligatorio, deve dare PASS)

```bash
python3 scripts/check-scene-prompt.py --profile eventi-sagoma prompt.txt
```

Il controllo verifica lo stile, l'accento con nome di gemma, la libertà concessa a Gemini («free to
decide», «of your choice»), l'assenza di oggetti imposti (tronchi, radici, cascate, tetti…) e le
frasi del brief: magenta, forma grigia, allegati 2 e 3, divieto di dipingere la barra,
inizio quasi nero, linea di terra, parte alta, massa pesante, pennellate pergamena,
niente testo.

## 6. Controllo a occhio dell'immagine ricevuta (prima di montarla)

1. Solo scena su magenta pulito: nessuna barra, cornice, linea d'oro, gemma, testo.
2. Nessun grigio rimasto della forma.
3. Forma rispettata: stessa posizione e misura della forma grigia, fondo della fascia piatto.
4. Inizio a sinistra quasi nero, schiarisce piano; primo elemento mezzo in ombra.
5. Soggetto nella metà destra della fascia, non troppo grande.
6. Sopra: elemento con un significato, pieno, pennacchi più alti a sinistra.
7. Sotto a destra: una massa pesante nitida, più grande e vicina del soggetto.
8. Destra: pennellate secche pergamena, nessun taglio dritto.
9. Un solo accento di colore.

Correzioni: un dettaglio, un colore o un oggetto si correggono nella stessa chat («Keep
everything else; …»). Se la scena è fuori forma (troppo alta, troppo larga, barra
disegnata, chiusa in un riquadro) serve una chat nuova: gli edit non spostano la geometria.

## 7. Montaggio e calibrazione

```bash
python3 scripts/hud-real/mount-eventi-painting.py <risposta.png> <cartella>
```

- Ridimensiona alla tela 1584×672, poi **calibra**: trova scala e spostamento che fanno
  coincidere la silhouette consegnata con quella approvata (`sagoma/consegna-alpha.png`).
  Su copie dell'esempio rimpicciolite, ingrandite o spostate ritrova la posa con un errore
  di pochi px (≤ ~5 px agli estremi).
- Correzioni a mano, sopra la calibrazione: `--scala 1.02 --dx -6 --dy 3` (il report
  scrive cosa ha trovato); `--no-fit` lascia l'immagine com'è.
- Applica la sagoma sul body, la silhouette del dipinto fuori dal body (dentro l'involucro
  approvato), copre la fine del body, riempie eventuali buchi nella fascia.
- Scrive `<nome>-montato.png`, `<nome>-livello.png` (RGBA da sovrapporre a
  `sagoma/body-montato.png`) e `<nome>-report.json` (calibrazione, matrice, buchi).

Poi controllo con zoom contro il golden corretto: entrata, filo d'oro basso, punta,
pennellate (gli stessi punti che il Director ha corretto il 2026-11-30, vedi
`painter-mount-guide.md`).

### La D scura è un velo sulla lacca (Director 2026-12-01, correzione)
Avevo capito male: la «D scura che va da alfa a far apparire» non è l'alfa del dipinto, è un **velo scuro sulla lacca** con la forma a D: nero con alfa, più scuro a destra/sopra del fronte, che sfuma verso il basso a sinistra. Il dipinto appare dal buio di quel velo. Per questo muovere l'alfa del dipinto, anche al massimo, non cambiava quasi nulla: dipinto e lacca lì sono entrambi scuri, e l'alfa non crea contrasto (differenza massima 25 su 255).
- Livello nuovo: `<nome>-velo.png` (RGBA nero, alfa = `veloForza` × (1 − distanza/`veloLarghezza`)^`veloCurva`, sulle righe del pannello; il filo d'oro basso resta chiaro). Ordine dei livelli: body (`body-montato-nudo.png`) → velo → dipinto.
- Parametri nel JSON del tool: `veloForza` (0.62), `veloLarghezza` (230), `veloCurva` (1.2). Nel tool i cursori «Velo scuro D».
- Evidenza: `.mw/runs/plan138-invasion-20261130/confronto-velo-D.png`.

### Alfa dentro il frame: fronte curvo a D (Director 2026-12-01, vale questa)
Le rampe orizzontali sotto erano sbagliate: l'alfa dentro il frame non ha un fronte verticale. Nel golden il buio dipinto è una **D girata**: il lato piatto è in alto, lungo i fili d'oro, la pancia scende a destra come una **S inclinata** e prende sempre più spazio in basso. **A destra/sopra della linea il dipinto si vede del tutto; a sinistra/sotto l'alfa cala con la distanza dalla linea** (bordo morbido da fumo, con un po' di grana). Così i fili d'oro del frame si vedono a sinistra e poi spariscono dove c'è il fumo o le fiamme, e la lacca con il testo resta libera in basso a sinistra.
- Parametri (nel JSON del tool e nel suggerimento): `pannelloModo: "fronte"`, `fronte` (6 punti x,y in px della tela 1584×672), `fronteLarghezza` (170 px, perpendicolare alla linea), `fronteCurva` (1.5), `fronteGrana` (0.15, solo nel montaggio). Punti di partenza letti sul golden: (683,238), (727,270), (813,297), (872,347), (898,397), (983,415) — stima a occhio del 2026-12-01, non una misura.
- **Alfa dinamico dai colori (regole opzionali, spente di default, Director 2026-12-01):** l'occhio non legge l'alfa ma alfa × |dipinto − lacca|: un dipinto scuro sulla lacca verde si vede subito, uno della stessa luminosità della lacca non si vede, quindi lo stesso alfa «sembrava» diverso. Nella zona del fronte il montaggio fa seguire al fronte la **differenza visibile**, non l'alfa: `alfa = min(1, fronte × V / |dipinto − lacca|)` (V = `fronteVisibilita`, default 0 = spenta, 18 è un valore da provare; scala 0–255; peso `fronte^3` verso la linea, che resta opaca). I pixel molto diversi dalla lacca entrano piano, quelli simili ci sono e basta. 0 = alfa pura. Seconda regola, `fronteAreaVisibile` (default 0 = spenta; 0.40 = misurata su Castle Siege): cerca per bisezione la larghezza del fronte che fa leggere ai due dipinti la stessa quota di zona (pixel con differenza visibile ≥ 25). Su Invasion dà larghezza 131 invece di 170, Castle Siege 165: la differenza a occhio è piccola, e una seconda misura indipendente non dà quote uguali (0.51 contro 0.66), quindi le due regole **non sono una garanzia**: la scelta per evento resta quella a occhio nel tool (cursori larghezza e visibilità). Misura: in questo esempio il cambio di alfa è piccolo (circa 0.1 in media), perché la distanza colore dei due dipinti è simile (45 contro 39); cosa distingue davvero Invasion da Castle Siege è soprattutto il colore a destra della linea (nebbia grigio-azzurra contro bruno scuro), dove il dipinto è pieno per costruzione.
- Il tool ha i punti gialli trascinabili. `--pannello rampa` rimette la rampa orizzontale. Castle Siege approvato: `--velo --pannello rampa --rampa 60 --alto-off`.
- Evidenza: `.mw/runs/plan138-invasion-20261130/confronto-fronte.png`.

### Alfa in alto: sagoma di fumo (Director 2026-12-01, correzione)
La rampa lineare sulla parte alta non si vedeva e non era quello che serviva: serve una **sagoma con un alfa suo**. Nel golden la parte alta si vede attraverso fumo con bordi a nuvola, una scia diagonale e brandelli, non attraverso un gradiente. `sagoma/alto-sagoma.png` (generata da `build-eventi-sagoma.py`) è la **maschera di fumo del golden**: grigi 0–1, bordi a nuvola, la fascia del filo d'oro alto continua il bordo della nuvola, a destra (da ~960 a ~1080) torna a 1 per non tagliare l'elemento alto del pittore. Modo di default `altoModo: "sagoma"`, `altoForza: 1` (0..1: quanto la maschera taglia); `altoModo: "rampa"` ritorna alla dissolvenza lineare descritta qui sotto. Nel tool: selettore «Alto: modo» e cursore «Alto: forza».

### Alfa anche in alto (Director 2026-12-01)
Il bordo sinistro della parte alta (sopra il frame) era un taglio verticale: è il bordo della forma grigia, che Gemini riempie fino lì. Ora anche la parte alta ha un'alfa: dissolvenza da `altoInizioX` a `altoFineX` (default: inizio = prima colonna di pittura sopra la fascia, fine = +120 px), con `altoCurva` (default 1.0) e `altoInclinazione` (default 0.4: più il fumo è alto, più tardi compare, quindi il bordo diventa un taglio obliquo). Vale per le righe sopra il pannello, filo d'oro alto compreso. Nel tool sono le maniglie **azzurre** e i due cursori «Alto». `--alto-off` rimette il taglio dritto. L'idea del golden originale (castelli e fumo che sfumano a sinistra) è approssimata, non riprodotta: i castelli in fiamme restano in parte visibili.

### Alfa dal disegno, con tool (ruling Director 2026-12-01)
L'alfa **segue il disegno**, non il contrario: Gemini resta libero, l'unico vincolo è che il dipinto parta scuro a sinistra. Il montaggio propone da solo la rampa guardando il dipinto (`suggest_alpha` in `mount-eventi-painting.py`): **inizio** = entrata della sagoma (x 700), **fine** = dove il contrasto del dipinto dentro il frame arriva al 50% del suo massimo, più 70 px; **curva** 3; righe sotto il filo d'oro alto. Il filo d'oro alto resta coperto dalla scena come nel golden corretto.
- `--alfa-auto` usa il suggerimento (scritto sempre in `<nome>-alfa-suggerita.json` e nel report). Su Invasion suggerisce 1045 (il Director aveva scelto 1050 a mano), su Castle Siege 1057.
- Il **tool** si apre già col suggerimento; il pulsante «Suggerito dal disegno» ci riporta; il Director corregge a occhio e dà il JSON, che vale più del suggerimento (`--alfa-json`). Per un evento nuovo: `scripts/hud-real/eventi-alfa-suggerite.json` va aggiornato (o si rigenera il tool con le nuove suggerite) e `python3 scripts/hud-real/build-eventi-alfa-tool.py`.
- Body: **senza velo** per i nuovi eventi (`body-montato-nudo.png`); `--velo` per l'aspetto del golden corretto, `--velo-forza 0.22` per un velo leggero.

### Alfa dentro il frame: tool e rampa (2026-12-01)
Ruling Director: la parte in alfa sta **dentro il frame** (tra i fili d'oro), né sopra né sotto, ed è **lunga sull'asse X**: arriva circa alla prima bandiera della scena consegnata.
- **Tool**: `public/tools/eventi-alfa/index.html` (immagini incorporate: funziona anche aprendo il file; si rigenera con `python3 scripts/hud-real/build-eventi-alfa-tool.py`; via dev server: `/tools/eventi-alfa/index.html`). Due linee da trascinare (inizio, fine), curva, righe (dentro il frame / tutto il body), sfondo, vista «solo alfa». «Copia JSON» dà `{inizioX, fineX, curva, righe}` in px della tela 1584×672.
- **Montaggio**: `python3 scripts/hud-real/mount-eventi-painting.py <risposta> <cartella> --alfa-json file.json`. Senza JSON: `--alfa-fino X` (x dove diventa pieno, es. 975), `--rampa N`, `--righe panel|body`. Default: rampa 275, righe `panel`.
- La prima volta (2026-11-30) avevo capito male: rampa corta solo sul pannello, poi su tutto il body fili compresi. La causa di fondo del «non si vede»: lacca e dipinto lì sono entrambi quasi neri, quindi cambiare l'alfa cambia pochissimo. Il tool serve a decidere a occhio.

### Entrata del dipinto sul body: rampa (2026-11-30)
- La sagoma approvata (golden corretto, Castle Siege) fa salire l'alfa da 0 a 1 in **60 px** e poi il dipinto è **opaco al 100%**. Non c'è nessun «velo» semi-trasparente nel body: il buio dell'entrata sono i colori scuri del dipinto, non trasparenza. (Il «0.11 → 0.57» delle vecchie note descriveva il golden originale, non quello corretto.)
- Per i **nuovi eventi** il montaggio usa una **rampa lunga**: `--rampa 275` (default) oppure `--alfa-fino X` (x della tela dove l'alfa arriva a 1: per «invasion» 975 = la prima bandiera): l'alfa sale piano, quasi lineare, su tutta l'altezza del body, **filo d'oro alto compreso**, e la lacca verde e il filo si intravedono sotto il dipinto fino a quel punto. `--rampa 60` riproduce la sagoma approvata (Castle Siege invariato: prova su tre copie, scarto identico a prima).
- Evidenza (sopra rampa 60, sotto rampa fino alla prima bandiera): `.mw/runs/plan138-invasion-20261130/v2-rampa-confronto.png`. Con la rampa su tutto il body il filo d'oro alto sfuma piano: è quello che rende visibile l'alfa, perché lacca e dipinto in quel punto sono entrambi quasi neri.

### Correzioni del montaggio (2026-11-30, dopo la prima consegna «invasion»)
- **Proporzioni**: se Gemini risponde con un'altra proporzione (la prima era 16:9, la tela è 2,36:1) l'immagine NON viene più stirata: si aggiunge magenta ai lati e la calibrazione trova scala e posizione.
- **Linea di terra**: il fondo della fascia consegnata viene portato sul fondo della forma approvata (sul filo d'oro del body), così il bordo scuro del body non si vede sotto la scena. `--squash-y 0.70` comprime la scena rispetto a quella linea, se serve.
- **Fine del body**: dove la sagoma vuole la massa e la consegna non c'è, la massa viene completata con copie spostate della massa consegnata; la massa entra con una sfumatura morbida, senza tagli verticali.
- **Bordi**: colori della frangia ricostruiti dalla pittura piena vicina (niente macchie nere, meno rosa dal magenta), niente frammenti sospesi, taglio del bordo destro della risposta.
- Evidenza: `.mw/runs/plan138-invasion-20261130/v2-fixed-confronto.png` (sopra la V2 precedente, sotto la corretta).

## 8. Limiti noti

- La calibrazione allinea la silhouette, non i contenuti: se Gemini cambia molto la forma
  (fumo molto più alto, massa altrove) la posa trovata va controllata a occhio e corretta
  con `--scala/--dx/--dy`.
- Testo o pezzi di cornice dipinti dentro la scena non vengono tolti: li vieta il prompt,
  li ferma il controllo a occhio.
- Non ancora provato su un dipinto vero uscito da Gemini (solo su copie trasformate
  dell'esempio).

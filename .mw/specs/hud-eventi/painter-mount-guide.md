# Guida al montaggio del dipinto sulla barra Eventi

Guida per montare un dipinto di evento sulla barra Eventi con il **body battezzato**,
sempre nello stesso posto e con la stessa anatomia. Scritta per essere consegnata a
un'altra AI o riletta tra mesi. Prima il lavoro in esteso, poi il riferimento tecnico.

> **Documento canonico unico dal 2026-12-01: `.mw/specs/hud-eventi/EVENTS-HERO-BAR.md`** (cosa usiamo, canone e battezzato, come si crea un'immagine, come si monta sul componente). Questa guida resta il dettaglio dei prompt e del montaggio.

> Nota 2026-11-30: dentro il body il dipinto è opaco (alfa 1.0) dopo l'entrata; la parola «velo» in questa guida indica solo l'ombra scura prima dell'entrata e i colori scuri del dipinto, non trasparenza. Per i nuovi eventi l'entrata usa una rampa lunga (`--rampa 260`), vedi `hero-prompt-guide.md`.

> **Stato (2026-11-30, approvato dal Director):** la base è il **golden corretto**
> (`sagoma/golden-corretto.png`): il golden reference originale rimontato sul body
> battezzato. Il golden originale (cornice vecchia, sbagliata) resta solo come
> riferimento di stile. Sostituisce la versione precedente di questa guida (taglio al
> ~51%, body stirato, posa scelta a mano in X): quei numeri non valgono più.

## 1. Il lavoro, in esteso

La barra Eventi ha due metà logiche:

- **metà sinistra, fissa**: la gemma, il campo smaltato verde, il testo dell'evento.
  È sempre il body battezzato e non cambia mai.
- **metà destra, dipinta**: la scena dell'evento entra dalla barra ed esce in tre
  direzioni: sopra (fumo), sotto a destra (massa pesante, scudo, rocce) e oltre la
  punta (pennellate secche).

### L'anatomia (non negoziabile)

Da sinistra a destra:

1. **buio**: la scena entra dal buio al ~38% del body; un velo scuro sulla lacca
   la anticipa, poi la scena compare in ~60 px;
2. **elementi che affiorano**: torri, fuochi lontani, sagome;
3. **soggetto pieno e illuminato** nell'ultimo terzo;
4. **fumo sopra** la barra, che scende fino al bordo d'oro superiore (nessun vuoto);
5. **massa pesante** in fondo: le rocce coprono la fine aperta del body, lo scudo
   pende sotto il bordo basso;
6. **pennellate secche a destra**, con le code sottili semi-trasparenti.

Dentro la barra la scena poggia **sul filo d'oro basso** del body: niente lacca verde
tra il dipinto e il bordo.

### Perché ora non si sceglie più niente a mano

Il golden corretto ha fissato una volta per tutte: dove sta il body, dove entra la
scena, quanto è visibile in ogni punto e dove finisce. Tutto è salvato in una
**sagoma**, cioè una mappa che dice quanto si vede il dipinto in ogni pixel. Per un
evento nuovo il pittore dipinge dentro la forma, e il montaggio applica la sagoma in
automatico. Non ci sono più scelte di posa.

### Le due regole di trasparenza

- **sul body** decide la sagoma: entrata, velo e pannello sono identici per ogni
  evento, qualunque cosa il pittore abbia disegnato come barra;
- **fuori dal body** decide il dipinto: fumo, pennellate e massa tengono la loro
  silhouette, scontornata dal magenta, ma solo dentro l'involucro approvato (l'area
  della sagoma allargata di poco).

## 2. Riferimento tecnico

### File (`.mw/specs/hud-eventi/sagoma/`, tela 1584×672 = tela del golden)

| file | cosa è |
|---|---|
| `golden-corretto.png` | **la base approvata**: body + dipinto Castle Siege |
| `body-montato.png` | il body battezzato posato sulla tela (RGBA), con il velo scuro prima dell'entrata |
| `sagoma-alpha.png` | la sagoma (grigi: bianco = dipinto pieno, nero = si vede il body o il fondo) |
| `sagoma-dipinto.png` | il livello dipinto di Castle Siege, alfa = sagoma: `body-montato` + questo = `golden-corretto` (scarto ≤1/255) |
| `sagoma-forma.png` | il modello per il pittore: body vero su magenta, area da dipingere in grigio neutro attraverso la sagoma |
| `sagoma.json` | geometria: posa del body, entrata, bbox del dipinto, anche in frazioni del body |

Sorgenti (non modificati): golden `refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg`,
body `.mw/specs/hud-real/refs/body-golden/body-v2.png` (girato e con la punta tagliata in
`public/tools/eventi-body-painter/body-eventi-keyed.png`), dipinto
`refs/ref-eventi-castle-siege-painting-v2-2026-11-28.png`.

Script:
- `scripts/hud-real/build-eventi-sagoma.py`: ricostruisce tutti i file qui sopra;
- `scripts/hud-real/mount-eventi-painting.py <dipinto.png> <cartella>`: monta un dipinto nuovo.

### Come è stata ricavata la sagoma

- Il dipinto v2 è un **ritaglio al pixel del golden** (SIFT: scala 1.000, offset
  (590,105), 670/673 inlier). Quindi i pixel del golden sono il dipinto: la scena resta
  esattamente dov'è nel golden.
- **Body**: proporzioni native, nessuno stiramento. Posato "pannello su pannello":
  i suoi fili d'oro interni (y 6 e 150 nel body) vanno sui fili d'oro interni del
  golden (y 253 e 418). Scala 1.1458, posa (319, 246), dimensioni 1001×188. La fine
  aperta (colonna 856 del body) cade a x 1300 e sfuma in 70 px sotto le rocce.
- **Entrata**: x 700 (come nel golden) = **38% del body**, rampa di 60 px. Profilo
  misurato nel pannello: 0 al 38%, 0.24 al 40%, 0.71 al 42%, 1.0 dal 45% in poi.
- **Fascia della rotaia vecchia in alto** (y 222–253, ora sopra il body): pixel del
  golden, opachi da x 736 (misurato: da lì la scena copre del tutto la rotaia).
- **Pulizie fatte una volta sul golden**: testo "horizon." e ricciolo rimossi da sotto
  la scena (inpaint); arco d'oro della cornice vecchia (x 1160–1305, y 403–419) tolto;
  mucchio di rocce sulla fine del body, preso dal tratto di sole rocce del golden.
- **Fuori dalla barra**: scontorno magenta con guadagno 1.08 (tiene le code delle
  pennellate); nessuna sfocatura fuori dalla barra.

### Proporzioni portabili (frazioni del body: x da sinistra, y dall'alto)

- entrata della scena: **0.381**;
- area dipinta: x 0.257 → 1.259, y −0.718 → 1.154 (il fumo sale fino a ~0.7 altezze
  del body sopra di esso, la massa scende fino a ~0.15 sotto);
- fine del body sotto le rocce: 0.98.

Per un body diverso con la stessa anatomia si scala tutto con queste frazioni: mai
pixel assoluti.

### Montare un evento nuovo

Brief, allegati, prompt e controlli per Gemini: `.mw/specs/composition-system/hero-prompt-guide.md`
(PLAN-138 r021). In breve: Gemini riceve `gemini/01-forma.png` (forma grigia su magenta),
`gemini/02-esempio-consegna.png` (Castle Siege da solo su magenta) e
`gemini/03-risultato-montato.png`, e restituisce **solo la scena** su magenta.

```bash
python3 scripts/hud-real/mount-eventi-painting.py <risposta.png> <cartella> [--scala 1.0 --dx 0 --dy 0] [--no-fit]
```

Lo script:
- ridimensiona alla tela 1584×672;
- se il pittore ha disegnato comunque la barra, la riallinea sulla gemma (SIFT, scala
  0.9–1.1) e nasconde la sua barra (anello di 13 px attorno al body);
- altrimenti **calibra**: cerca scala e spostamento che fanno coincidere la silhouette
  consegnata con `consegna-alpha.png` (minimi quadrati, ricerca FFT a 1/4 e poi rifinitura
  a piena risoluzione); `--scala/--dx/--dy` correggono a mano sopra la calibrazione;
- scontorna il magenta (guadagno 1.08, despill);
- sul body applica la sagoma, ma la scena si ferma sul filo d'oro basso del body
  (`floorY` 414 in `sagoma.json`; il filo resta visibile fino al mucchio di rocce,
  `pileX0` 1205); fuori usa la silhouette del dipinto, dentro l'involucro (sagoma
  allargata di 28 px); copre sempre la fine del body; riempie i buchi magenta dentro la
  fascia;
- scrive `<nome>-montato.png`, `<nome>-livello.png` (RGBA da sovrapporre a
  `body-montato.png`) e `<nome>-report.json` (calibrazione, matrice, buchi).

Poi controlla a occhio, con lo zoom, l'entrata, il filo d'oro basso, la punta e le pennellate.

Verifiche fatte sullo script (2026-11-30): con la barra disegnata, il golden corretto
rimpicciolito a 1024 px viene riallineato (scala 0.9995), una copia spostata di (12, 4) px e
scalata 1.01 pure (scala 0.99). Senza barra (solo scena), copie dell'esempio di consegna
scalate 0.88 o 1.10, spostate fino a 120 px o rimpicciolite a 1024 px vengono calibrate
con un errore di pochi px (≤ ~5 px agli estremi); evidenza `sagoma/prova-montaggio.png`
(consegna trasformata → montaggio → golden corretto). Non è ancora stato provato su un
dipinto nuovo uscito da Gemini.

Limite noto: lo script non toglie testo o pezzi di cornice disegnati dal pittore
*dentro* l'area della scena. Il prompt deve vietarli.

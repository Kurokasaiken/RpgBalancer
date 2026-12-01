# Mappa tropicale — reference notes

## Approved reference — 2026-12-01

Director approval verbatim: «perfetto, approvo, battezzo.»

Artifacts:

- `refs/approved-mappa-tropicale-current.png` — PNG completa attuale, copiata da
  `/Users/faustoboni/Downloads/Mappa fantasy di oceani e continenti tropicali.png`.
- `refs/approved-mappa-tropicale-damage-crop.png` — ritaglio mostrato e approvato in chat,
  coordinate sull'immagine intera `x1000–1700, y250–760`.
- `refs/ref-mappa-tropicale-variante-isole.png` — variante correlata usata solo come
  riferimento comparativo, non come sorgente pixel certificata.

Note forensi sintetiche: la zona centro-destra presenta una regione lattiginosa/piatta,
bande orizzontali e una macchina calda/giallastra diffusa. La PNG contiene un manifest
C2PA `caBX` che dichiara `softwareAgent=ChatGPT`, `version=gpt-image`,
`digitalSourceType=trainedAlgorithmicMedia`, created `2026-12-01T15:48:16Z`.

## Scansione artefatti resto mappa — 2026-12-01

Esito sintetico: nessun secondo artefatto ad alta confidence fuori dal cluster centro-destro
già battezzato. Candidati deboli/ambiguous:

1. `x1320–1600, y40–220` — acqua aperta alto-destra: patch chiara e pennellate orizzontali,
   ma senza seam duro né residuo caldo; probabile variazione di profondità/stile globale.
2. `x300–560, y70–230` — acqua aperta alto-sinistra: alcune bande orizzontali lunghe
   (massima linea rilevata `x322–439, y109`), integrate però nella texture globale.
3. `x1450–1600, y620–730` — alone/ombra liscia sotto lo spuntone roccioso: plausibile
   estensione del cluster principale più che artefatto indipendente.
4. `x740–1050, y760–839` — masse scure subacquee angolari/flat in basso; più probabilmente
   ombre/profondità intenzionali, non errore.

Controlli automatici: nessun duplicato non-locale significativo di patch 32×32 né nella
sola acqua né nell'intera immagine; quindi nessuna evidenza di clone-stamp/copy-paste.

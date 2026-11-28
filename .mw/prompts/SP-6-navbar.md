# SP-6 — Navbar Night 11 + footprint spec (PRIORITÀ per il reframe mappa)

Prerequisito: leggi ed applica `.mw/prompts/_COMMON.md`. La tua riga board è SP-6.

## Perché questa lane è prioritaria
Director 2026-11-27: la navbar va sostituita PRIMA del reframe mare+cielo —
la sua silhouette decide quanta mappa resta visibile in basso. Il deliverable
critico è la FOOTPRINT SPEC congelata che il filone mappa userà per il fit.

## Spec da PLAN-137 passo 3
- Estremità fogliate affusolate, sedi tonde, medaglione-città centrale dominante.
- Separare smalto da oro/gemme; usare lo SMALTO SMERALDO DELLA NAV ESISTENTE
  (campione pre-sostituzione obbligatorio; riferimento mediana Lab
  18.7 / −19.1 / 4.7 da `context/mockup-pipeline-profile.md`), non la lacca
  petrolio né schiarite su tutta la barra.
- CONSERVARE: destinazioni, label accessibili, locked, active, shortcut —
  anche se il mockup mostra meno testo.

## Sequenza
1. Inventario nav attuale + campione smalto PRE-sostituzione (misura numerica).
2. Estrazione da Night 11: pipeline slice crop/ricetta/hash → pezzi versionati
   in `.mw/specs/hud-real/` → prova isolata. Niente testo rasterizzato.
3. Montaggio reale: comportamento invariato; stati socket riusando la matrice
   incremento 1 (read-only).
4. FOOTPRINT SPEC — `.mw/specs/hud-real/navbar-footprint.json` + maschera
   visiva: profilo di altezza della nuova navbar in coordinate viewport a
   1672×941, 1440×900, 1280×720, per x chiave (estremità, sedi, medaglione).
   Documenta quanto il medaglione sporge verticalmente oltre la barra.
5. Test permanenti destinazioni/shortcut/locked/active + hit-area sedi tonde.
6. Witness headless `/game`: 1672×941, 1440×900, 1280×720, 2000×1024;
   confronto a pari scala con Night 11 e col prima; misura smalto post nella
   fascia profilo materiale; verifica silhouette/alpha/clipping; leggi inline.

## Non fare
- Non toccare Voce, trio, stash, Time, Risorse, mappa/cielo/mare.
- Non cambiare destinazioni né aggiungere/togliere voci.
- Non illuminare la nav in base alla fase del giorno.

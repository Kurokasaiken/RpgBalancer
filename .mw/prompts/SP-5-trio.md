# SP-5 — Trio bottom-right: capsula orizzontale a tre dischi (Night 11)

Prerequisito: leggi ed applica `.mw/prompts/_COMMON.md`. La tua riga board è SP-5.

## Task
Sostituire il trio di controlli all'estremo inferiore destro (`data-hud-corner`)
con la capsula orizzontale a tre dischi di Night 11. Attenzione: è la capsula
orizzontale, NON la lista verticale sopra visibile nel mockup.

## Spec da PLAN-137 passo 3
- Riprendere sagoma, filetto e ritmo della capsula Night 11.
- CONSERVARE invariati: menu, Director condizionale, mostra/nascondi HUD,
  scorciatoie. Non fingere che un pin sia il comando Director.
- Testare configurazione a due e a tre pulsanti, e recupero a HUD nascosta.
- Stati dei dischi: riusare la matrice socket incremento 1 (round
  hover/pressed/selected + pennoncello, focus distinto) — read-only, non modificare.

## Sequenza
1. Inventario componente attuale: struttura, comandi mappati, stati, shortcut.
2. Estrazione da Night 11: capsula, dischi, filetto — pipeline slice
   crop/ricetta/hash → pezzi versionati in `.mw/specs/hud-real/` → prova isolata.
   Alpha pulito su sagome organiche, niente testo rasterizzato.
3. Montaggio reale mantenendo comportamento e comandi esistenti.
4. Test permanenti: menu/shortcut/hide-HUD/due-e-tre pulsanti — verdi o
   red-first dove applicabile.
5. Witness headless `/game` (localhost:5173): 1672×941, 1440×900, 1280×720,
   giorno/notte; confronto a pari scala con Night 11 e col prima; verifica
   hit-area, clipping dischi, stati hover/selected; leggi inline tutto.

## Non fare
- Non toccare Voce, navbar, stash, Time, Risorse, mappa/cielo/mare.
- Non cambiare quali comandi esistono né le loro regole.

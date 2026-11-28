# SP-7 — Stash S1–S9: PREPARAZIONE gate (nessuna implementazione)

Prerequisito: leggi ed applica `.mw/prompts/_COMMON.md`. La tua riga board è SP-7.

## Attenzione al perimetro
Le decisioni stash S1–S9 NON sono battezzate. Questo subplan prepara il
materiale per il ruling del Director e basta. NON implementare nulla nello
stash di produzione. Il tuo deliverable sono tavole decisionali.

## Task
Per ogni riga S1–S9 di PLAN-137 (tabella in testa al piano) e per i
sottopezzi separabili di S2/S3, produrre:

1. **Crop attuale**: dal witness `/game` dello stash aperto (PLAN-136 baseline
   `test-results/plan136-stash-round-sockets/witness-game-stash-panel.png` se
   valido, altrimenti ricattura headless da `/game` localhost:5173 stash aperto).
2. **Crop target**: la zona corrispondente da `.mw/specs/hud-real/refs/ref-hud-night-11.png`.
3. **Tavole quadrate 2×2 per riga**, alla stessa scala ottica (non pixel
   assoluti: le due composizioni hanno scala diversa), con etichette.
4. Per ogni riga: la proposta del piano (porta/tieni/prova), cosa si
   dovrebbe verificare, e spazio per la decisione del Director
   (porta / tieni attuale / riprova).

Output in `test-results/plan137-stash-gate/` + un indice
`test-results/plan137-stash-gate/INDEX.md` che elenca le tavole per riga
con i link, pronto per essere sfogliato dal Director in una sola passata.

## Sequenza
1. Leggi la tabella S1–S9 in PLAN-137 e il gate stash descritto dopo la tabella.
2. Verifica lo stato attuale dello stash in `/game` (headless): se il witness
   PLAN-136 non è più rappresentativo, ricattura.
3. Costruisci le tavole. Leggi inline ogni tavola: se un crop non si legge
   o la scala non è confrontabile, rifallo prima di consegnare.
4. Handoff: cosa manca per rendere il ruling immediato, eventuali righe
   ambigue che richiedono una domanda specifica al Director.

## Non fare
- Nessuna modifica a codice stash, asset, skinScope.css.
- Nessuna decisione sulle righe: prepari il materiale, decide il Director.

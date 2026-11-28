# COMMON — regole condivise di ogni subplan parallelo (PLAN-135/PLAN-137)

Repo: /Users/faustoboni/progetti_personali/RPG

## PROTOCOLLO BOARD (prima cosa da fare)
1. Leggi `plans/SUBPLAN-BOARD.md` — incluse le "Regole batch parallelo chrome".
2. Aggiorna SOLO la tua riga: stato `in corso`, run/sessione, data.
   Non toccare altre righe, non riscrivere il file.
3. A lavoro finito: riga a `da testare` — MAI `completato` (solo Director).
4. Produci `.mw/runs/<tuo-run>/HANDOFF.md`.
5. NON modificare PLAN-135/PLAN-137/RICHIESTE.md/plans/INDEX.md.

## CONFINI LAVORO PARALLELO
Più sessioni girano in parallelo. Invalicabile:
- NON toccare `.mw/specs/mappa2-apron/`, `scripts/plan135/`,
  `src/ui/idleVillage/pixiSpike/finalCompositionTransform.ts` (filonemappa);
- NON toccare i file delle altre lane chrome (ogni lane ha i suoi);
- NON revertare modifiche non commesse esistenti nel worktree (sono di
  sessioni precedenti/parallele);
- `skinScope.css` append-only in blocco marcato `/* === SP-N nome === */`;
- socket condivisi (`HudRealRoundButton` ecc.) read-only: riusa, non modificare;
- `game-mappa2.tsx` minimal-touch chirurgico;
- dev server canonical localhost:5173: se attivo RIUSALO, mai uccidere
  processi altrui, mai seconda istanza sulla stessa porta.

## DOCUMENTI DA LEGGERE
1. AGENTS.md, CANON.md, RICHIESTE.md (R-392)
2. plans/PLAN-137-hud-night-11.md — passi 1-3, 7 e verifiche comuni
3. context/MOCKUP-TO-PRODUCTION-PIPELINE.md
4. .mw/specs/hud-real/MOCKUP-TO-ASSET-GUIDE.md
5. context/recurring-traps.md — T-04, T-05, T-13, T-30, T-33
6. `.mw/runs/*/HANDOFF.md` delle lane chrome già finite, se esistono
   (riuso ricette estrazione)

## VINCOLI
- NON usare run_subagent/subagent. Tutto headless/background.
- NON committare/pushare. Config-first, i18n, PersistenceService.
- Nessuna generazione AI implicita: estrazione/pulizia da arte battezzata;
  se un pezzo non è estraibile pulito STOP e segnala.
- Ogni artefatto visivo letto inline con `read` prima di presentarlo.
- Tavole comparative quadrate 2×2/3×3, mai strisce orizzontali.
- Riferimento battezzato: `.mw/specs/hud-real/refs/ref-hud-night-11.png`
  (leggilo inline all'inizio).

## HANDOFF OBBLIGATORIO — .mw/runs/<tuo-run>/HANDOFF.md
1. ricette estrazione/montaggio riusabili dalle altre lane;
2. problemi incontrati e soluzioni;
3. cosa resta aperto / non verificato;
4. file modificati;
5. output specifici richiesti dal tuo prompt (footprint, misure, ecc.).

## VERIFICHE MINIME
- `npm run lint -- <scope>` · `npm run test -- <test della superficie>` · `npm run build:check`
- Debiti preesistenti closure/governance: documenta, non fixare fuori scope.

## OUTPUT FINALE (italiano)
1. cosa fatto e qualità raggiunta; 2. witness inline con verdetto;
3. test/comandi con esito; 4. path HANDOFF.md;
5. conferma riga board a `da testare`; 6. cosa non verificato.

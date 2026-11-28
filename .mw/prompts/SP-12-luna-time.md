# SP-12 — Disco Luna Night 11 nel quadrante Time

Prerequisito: leggi ed applica `.mw/prompts/_COMMON.md`. La tua riga board è SP-12.

## Perché questa lane
Pattern appreso: le estrazioni piccole e controllate riescono, i trapianti
pittorici grandi falliscono. Questa è un'estrazione piccola: sostituire SOLO
il layer `moonUrl` del quadrante Time con il disco con falce luminosa e
stelle di Night 11. La miniatura-ruota del cielo è morta col cielo
parcheggiato — questo task NON dipende da essa.

## Spec da PLAN-137 passo 4
- Derivare proprio il disco con falce luminosa e stelle in alto a sinistra
  del mockup Night 11, non un'icona equivalente o disegnata da zero.
- Sostituire il livello `moonUrl` in entrambe le geometrie usate (slim e
  normale): il config è `src/balancing/config/idleVillage/gameFrameConfig.ts`
  (`timeOfDay.dial.moonUrl`, due voci — aggiornale entrambe).
- NON toccare: sole (`sunUrl`), cornice, clock, controlli pausa/velocità,
  geometrie, logica di fase.
- NON toccare la logica `skyWheel` in `HudRealTime.tsx` (prototipo cielo,
  lane parcheggiata): il tuo scope è solo l'asset del disco luna.

## Sequenza
1. Leggi `HudRealTime.tsx` e `gameFrameConfig.ts` per capire come il disco
   viene montato: dimensioni reali a runtime (DIAL.disc/r), cosa c'è dietro
   (well smaltato, tick crown), come avviene lo swap sole/luna.
2. Nel riferimento `.mw/specs/hud-real/refs/ref-hud-night-11.png` il disco è
   in alto a sinistra: falce luminosa + stelle su fondo scuro dentro sede
   rotonda. Leggilo inline prima di croppare.
3. Estrazione pipeline slice: crop/ricetta/hash → asset versionato NUOVO
   (es. `moon-night11-v1.webp` in `public/assets/ui/hud-real/time/`),
   mai overwrite di `moon.webp` esistente. Alpha/maschera coerente con come
   il layer viene disegnato: verifica se serve alpha tondo o quadrato con
   fondo trasparente — decidi dalla lettura del codice, non a caso.
   Attenzione scala: il disco nel mockup è molto più grande di come apparirà
   nel quadrante (~da DIAL.disc): verifica leggibilità della falce e delle
   stelle alla dimensione reale, non solo nel crop grande. Se a dimensione
   reale le stelle diventano rumore illeggibile, documentalo e proponi nel
   report una variante semplificata — ma non deciderla da solo.
4. Registra il pezzo in `.mw/specs/hud-real/refs/REGISTERED.md` con sha256
   e provenance (stessa forma delle entry esistenti).
5. Montaggio: punta `moonUrl` al nuovo asset nelle due voci config.
   Verifica entrambe le geometrie (barra normale e slim).
6. Test: la suite owner del Time deve restare verde; se esiste un test che
   asserisce il path `moon.webp` aggiornalo come B-amend citando R-392.
7. Witness headless `/game` (localhost:5173): `?tod=night` e `?tod=day` a
   1672×941 e 1440×900, crop ravvicinato del quadrante a pari scala contro
   il mockup e contro il prima. Verifica inline: falce leggibile a dimensione
   reale, niente alone/bordo rettangolare, swap sole/luna senza salti,
   coerenza col clock (la fase giusta mostra il disco giusto).

## Non fare
- Non ridisegnare sole, cornice, tick, controlli.
- Non implementare la miniatura-ruota o qualsiasi logica cielo.
- Non toccare Voce/trio/navbar/stash/mappa.

# Prompt di ripresa — dipinto barra Eventi (PLAN-138 r021, 2026-11-30)

Copia tutto il blocco qui sotto in una nuova sessione aperta su `/Users/faustoboni/progetti_personali/RPG`.
(Sostituisce il prompt di ripresa del 2026-11-28, superato.)

```text
Riprendi PLAN-138 r021 (R-393): il dipinto della barra Eventi di /game. Leggi prima `plans/PLAN-138-events-composition-system.md` §R21, poi `.mw/specs/composition-system/hero-prompt-guide.md` e `.mw/specs/hud-eventi/painter-mount-guide.md`, insieme ad `AGENTS.md` e `context/recurring-traps.md`.

BASE APPROVATA (non rifarla)
- Body: il componente battezzato `.mw/specs/hud-real/refs/body-golden/body-v2.png`, girato per Eventi, in proporzioni native, posato «pannello su pannello» come in `.mw/specs/hud-eventi/sagoma/body-montato.png`.
- Golden corretto: `.mw/specs/hud-eventi/sagoma/golden-corretto.png` = body + Castle Siege con la sagoma. Approvato dal Director il 2026-11-30.
- Sagoma e allegati: rigenerabili con `python3 scripts/hud-real/build-eventi-sagoma.py`.

PIPELINE PER UN EVENTO NUOVO
1. Scheda dalla fiction (`.mw/specs/composition-system/hero-schede-eventi.md`), approvata da me.
2. Prompt da `.mw/specs/hud-eventi/sagoma/gemini/prompts/base.txt`; deve dare PASS a `python3 scripts/check-scene-prompt.py --profile eventi-sagoma <prompt>`. Pronti: `00-vuoto-villaggio.txt`, `01-invasion.txt`.
3. Io genero su Gemini (chat nuova per evento) con gli allegati in ordine: `gemini/01-forma.png`, `gemini/02-esempio-consegna.png`, `gemini/03-risultato-montato.png`, più sorgente/stile del tema. Gemini dipinge SOLO la scena su magenta, mai la barra.
4. Montaggio: `python3 scripts/hud-real/mount-eventi-painting.py <risposta.png> <cartella>` (calibrazione automatica; correzioni `--scala --dx --dy`).
5. Controllo a occhio con zoom contro il golden corretto: entrata dal buio, scena sul filo d'oro basso senza striscia verde, fine del body coperta dalla massa senza taglio netto, fumo e pennellate interi, nessun resto di cornice. Poi witness su /game a misura reale.

NON FARE
- Non stirare il body, non far disegnare la barra a Gemini, non allegare composti diversi da quelli elencati.
- Non montare in produzione senza il mio ok; non toccare `public/assets/ui/hud-real/events/bar-battle-empty.webp`.
- Niente finestre in primo piano: solo headless/background.
- Non presentare candidati con difetti noti: prima correggi (stessa chat per i dettagli, chat nuova per la geometria).

FATTO = evento montato con body + livello, report di calibrazione, confronto zoomato con il golden corretto e witness su /game; poi aspetti il mio giudizio.
```

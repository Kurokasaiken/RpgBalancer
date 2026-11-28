# Hero bars — produzione eventi reali (2026-11-28)

Schede approvate dal Director: `../hero-schede-eventi.md`. Guida prompt:
`../hero-prompt-guide.md`. I 7 prompt in `prompts/` passano
`check-scene-prompt.py --profile hero-bar` (PASS su tutte le righe).

## Per ogni barra: una chat Gemini

Allegati sempre in quest'ordine, poi il prompt del file come primo messaggio:

| barra | allegato 1 | allegato 2 | allegato 3 | allegato 4 |
|---|---|---|---|---|
| 00-vuoto | half-template | golden magenta | zones-clean | `src/assets/mood/rude-beauty/villaggio.png` (dipinto sorgente) |
| 01-invasion | half-template | golden magenta | zones-clean | `src/assets/mood/rude-beauty/assalto-goblin.jpg` (style ref) |
| 02-wolves | half-template | golden magenta | zones-clean | — |
| 03-expedition | half-template | golden magenta | zones-clean | `public/assets/scene-library/marcia-crinale-v2.png` (sorgente) |
| 04-granary | half-template | golden magenta | zones-clean | `src/assets/mood/rude-beauty/villaggio.png` (style ref) |
| 05-harvest | half-template | golden magenta | zones-clean | `src/assets/mood/rude-beauty/villaggio.png` (style ref) |
| 06-caravan | half-template | golden magenta | zones-clean | `public/assets/scene-library/viaggio-andata.jpg` (sorgente) |

- half-template = `.mw/specs/composition-system/half/hero-half-template-magenta.png`
- golden magenta = `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg`
- zones-clean = `.mw/specs/composition-system/half/hero-half-zones-clean.png` (zone numerate 1–6
  con sagome-segnaposto del contenuto; il prompt nomina ogni riquadro per numero e colore — attachabile)
- MAI allegare `hero-half-zones.png` (ha scritte).

**Secondo messaggio, nella stessa chat** (dopo la versione magenta buona):

```text
Same image, change nothing else: replace only the magenta background with flat pure black #000000.
```

## Al ritorno delle immagini

```bash
python3 scripts/check-scene-art.py --profile hero-bar \
  --template .mw/specs/composition-system/half/hero-half-template-magenta.png \
  <immagine-magenta.png>
```

poi lettura a occhio sulla checklist §10 della guida. Metà sinistra
ridisegnata o composizione sbagliata → chat nuova (gli edit non spostano la
geometria).

## Stato

| barra | scheda | prompt | gate prompt | immagine | gate art |
|---|---|---|---|---|---|
| 00-vuoto | ✓ appr. | ✓ | PASS | — | — |
| 01-invasion | ✓ appr. | ✓ | PASS | — | — |
| 02-wolves | ✓ appr. | ✓ | PASS | — | — |
| 03-expedition | ✓ appr. | ✓ | PASS | — | — |
| 04-granary | ✓ appr. | ✓ | PASS | — | — |
| 05-harvest | ✓ appr. | ✓ | PASS | — | — |
| 06-caravan | ✓ appr. | ✓ | PASS | — | — |

Mock di direzione (stand-in scene-library, NON arte generata):
`test-results/plan138-direction/mock-event-bars/` — script
`scripts/plan138/mock-event-hero-bars.py`.

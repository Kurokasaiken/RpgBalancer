# Visual fork — nav roster R-417 / PLAN-142 T-002

Date: 2026-12-03  
Board: `visual-fork-card.png`  
Scope: choose the painted roster navbar icon that replaces the current engraved/generic roster glyph. The winner must be coherent with the approved painted stash chest (`nav-stash-ground-128.webp`) and readable at real nav size (~27px glyph).

## Provenance

The four candidates come from the canonical 2026-11-24 nav-icon generation run (`.mw/runs/20261124-poi-nav-icone/gen/navleg2/`) plus the already extracted production cut-out `nav-group-128.webp`. This is not a silent reuse: the fork re-opens the choice because R-417 explicitly supersedes the later “roster stays engraved” direction for this one icon.

| option | artifact | sha256 | evaluation |
|---|---|---|---|
| A | `public/assets/ui/nav/nav-group-128.webp` | `cf297a03a3e4a766…` | Massa piena, parente diretta del baule stash; già derivata dal candidato r2-group battezzato nel programma nav. |
| B | `.mw/runs/20261124-poi-nav-icone/gen/navleg2/r2-banner.png` | `2dd1230059b80413…` | Più “compagnia/gilda”, ma verticale e sottile: rischio sparizione a 27px. |
| C | `.mw/runs/20261124-poi-nav-icone/gen/navleg2/r2-duo.png` | `c7b5b76e05ea3453…` | Narrativa roster forte, ma due soggetti dettagliati competono in piccolo. |
| D | `.mw/runs/20261124-poi-nav-icone/gen/navleg2/r-trio-full.png` | `751fe223a46a353d…` | Leggibile come villaggio/popolazione, troppo affollata per un socket nav da 27px. |

## Ruling conditions

- Choose exactly one baseline: A, B, C or D.
- No implementation before Director ruling.
- If A is chosen, the production asset already exists as `public/assets/ui/nav/nav-group-128.webp`; implementation only wires it and records the superseding decision.
- If B/C/D is chosen, a transparent extraction/cut-out pass is required before wiring.

## Agent recommendation (non-binding)

A is the strongest baseline: it is the only option already in the same solid-gold silhouette family as the approved stash chest, and it survives the 27px simulation with the least detail loss.

visual-fork: .mw/specs/icons/nav-roster/VISUAL_FORK.md

## Director ruling

2026-12-03 — Director selected **A — solid group**. This is the binding baseline for PLAN-142 T-003. Implementation wires the existing production cut-out `public/assets/ui/nav/nav-group-128.webp` through the standard `HudGlyph company` asset path and removes the roster-specific engraved override.

---

## Reopening — Director 2026-12-03 (message 143)

The Director rejected the implemented nav roster icon: **«Icona nav roster: no, devi crearlo con il riferimento dello stash (nn della nav bar, ma dello stash)»**.

Binding interpretation: the reference visual is the PAINTED chest emblem seated in the stash panel medallion (`emblem-chest` inside `stash-frame-no-grid.webp`) — wood-brown volumes, gold metal, deep green enamel — NOT the flat gold line-art lineage of the navbar, and NOT the prior solid-group silhouette. The previous ruling «A — solid group» is superseded.

New candidates are generated with the painted stash chest as the attached style reference:

| option | concept | artifact |
|---|---|---|
| A | party busts — hooded ranger flanked by knight and elder | `.mw/runs/r417-nav-roster-fork/A-party-busts.png` |
| B | company banner — green enamel pennant, gold trio sigil | `.mw/runs/r417-nav-roster-fork/B-banner-company.png` |
| C | shield party — heater shield with three embossed figures | `.mw/runs/r417-nav-roster-fork/C-shield-party.png` |
| D | helms trio — knight helm + scout hood + wizard hat | `.mw/runs/r417-nav-roster-fork/D-helms-trio.png` |

Status: generation in progress (Gemini image API rate-limited 2026-12-03, backoff retry running). No implementation before the new Director ruling.

---

## Fork round 2 — painterly, stash-chest derived (2026-12-02, R-417)

**Baseline Director**: l'icona roster nav deve essere painterly nella famiglia del baule dipinto dello stash (`stash-frame-roster-emblem.webp` chest in medallion), NON la line-art flat della navbar. Fork round 1 «A — solid group» SUPERSEDED.

**Transport**: ChatGPT web (CDP background, Director login) — API Gemini/OpenAI/OpenRouter/NIM tutte esaurite nel giorno. Ref di stile allegata: crop del medaglione baule stash (`/tmp/stash-emblem-crop.png`).

| cand | concept | sha256 (16) | file |
|---|---|---|---|
| A | party busts (knight/ranger/mage group portrait) | `972d678d954eb6e9` | `.mw/runs/r417-nav-roster-fork/A-party-busts.png` |
| B | company banner (heraldic cloth, 3 shields) | `f9e4458d8c9c76a5` | `.mw/runs/r417-nav-roster-fork/B-banner-company.png` |
| C | shield + figures (framed party in heater shield) | `e49bd9bc58ab4a4d` | `.mw/runs/r417-nav-roster-fork/C-shield-party.png` |
| D | helmet trio — **NON GENERATO**: quota giornaliera immagini ChatGPT Free esaurita al 4° prompt | — | — |

Fork card con test a dimensione reale nav (27px / 2x): `test-results/r417-nav-roster-fork-card.png`.

**In attesa di ruling Director.** D rigenerabile dopo reset quota o via Gemini web (reset 18:01 CET) se il Director vuole il quarto concetto.

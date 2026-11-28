# Resources slim end-cap reference (R-379)

- Preserved live slim Resources art before the direction correction: `ref-resources-slim-pre-time-finial.webp` (758x124, sha256 `2a5c4c7ac48055cbf4a023e6e8a5801b9549d45ca897a932050afe54ecc20cc8`).
- Ruling: Director 2026-11-24 — the Time terminal is the component to keep; the ornate pointed Resources caps are the piece to discard.
- Recipe: `tools/hud-real/venv/bin/python scripts/hud-real/adapt-resources-finial.py --output public/assets/ui/hud-real/resources/bar-slim.webp`; `--check` verifies dimensions, deterministic output, untouched middle, and changed end caps.
- Evidence: `.mw/runs/20261124-resources-finial/witness/`.

# Baptized slim/full Resources bar (R-392 addenda, Director 2026-11-28 «approvo, battezza»)

- `ref-resources-slim-baptized-20261128.png` — slim `/game`: tre alcove uguali, punte foglia+smeraldo (R-379) su lacca teal (R-396), contenuti centrati sulla pillola visibile.
- `ref-resources-slim-baptized-danger-20261128.png` — slim `/game` con `food=0`: danger = keyline cella + hairline vermiglia sotto gran parte della pillola (socket incluso), valore avorio, nessun triangolo.
- `ref-resources-full-baptized-danger-20261128.png` — full bar `/hud-compose` in danger: stessi segni + clessidra sulla riga label.
- Reproduzione: `python3 scripts/hud-real/build-slim-bars.py` (pipeline unica: resize → match_gold → teal_lacquer → graft_time_finials → narrow_center_pill → painted_pill_slots → emit); socket `events-filter-round.webp`; regressioni in `tests/unit/idleVillage/hudRealLegibility.test.tsx`.

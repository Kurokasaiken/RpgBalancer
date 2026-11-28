#!/usr/bin/env python3
"""PLAN-138 direction — offline placement versions of the full golden banner on /game.

Inputs: the headless /game capture without the Events bar
(`test-results/plan138-direction/game-no-events.png`, from capture-game-top.mjs)
and the full 1584x672 golden pair (magenta matte + black-backed colors), keyed with
the same helpers as `scripts/hud-real/build-events-battle-empty.py`.
Output: `test-results/plan138-direction/placement-versions.png` (real size + x2 zoom).
Mockup only: baked golden copy is kept, nothing is mounted in production.
"""
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/plan138-direction'
spec = importlib.util.spec_from_file_location('bbe', ROOT / 'scripts/hud-real/build-events-battle-empty.py')
bbe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bbe)

magenta = np.array(Image.open(bbe.SRC_ALPHA).convert('RGB'))
black = np.array(Image.open(bbe.SRC_COLOR).convert('RGB'))
alpha = bbe.alpha_from_magenta(magenta)
rgb = bbe.colors_from_black_reference(black, alpha)
golden = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')

base_no = Image.open(OUT / 'game-no-events.png').convert('RGBA')
base_with = Image.open(OUT / 'game-with-events.png').convert('RGBA')

# Production mapping: crop y=180 of the 1584-wide golden sits at css (972.5, 12.08), width 419.5.
S = 419.5 / 1584
X0, Y_CROP = 972.5, 12.08
GY0 = Y_CROP - 180 * S  # full-golden origin at current placement


def place(scale_mul: float, dy: float, anchor_right: bool = True) -> Image.Image:
    s = S * scale_mul
    g = golden.resize((round(1584 * s), round(672 * s)), Image.LANCZOS)
    canvas = base_no.copy()
    # keep the right edge of the bar where it is today when scaling up
    x = X0 + 419.5 - 1584 * s if anchor_right else X0
    y = Y_CROP + dy - 180 * s
    canvas.alpha_composite(g, (round(x), round(y)))
    return canvas


versions = [
    ('A — oggi: ritaglio in produzione (il fumo sopra è tagliato)', base_with),
    ('B — immagine intera, stessa posizione: il fumo arriva al bordo schermo', place(1.0, 0)),
    ('C — immagine intera, barra abbassata di 14 px', place(1.0, 14)),
    ('D — immagine intera, barra +25% e abbassata di 22 px', place(1.25, 22)),
]

CROP = (520, 0, 1440, 190)
rows = []
for label, im in versions:
    real = im.crop(CROP).convert('RGB')
    zoom = im.crop((900, 0, 1440, 150)).convert('RGB').resize((1080, 300), Image.LANCZOS)
    rows.append((label, real, zoom))

pad, lab = 16, 26
W = max(r.width for _, r, _ in rows) + pad * 2
H = sum(lab + r.height + 10 + z.height + pad for _, r, z in rows) + pad
board = Image.new('RGB', (W, H), (22, 24, 27))
d = ImageDraw.Draw(board)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 17)
except OSError:
    font = ImageFont.load_default()
y = pad
for label, real, zoom in rows:
    d.text((pad, y), label + '   (sopra: misura reale 1440×900 · sotto: zoom ×2)', fill=(240, 220, 120), font=font)
    y += lab
    board.paste(real, (pad, y)); y += real.height + 10
    board.paste(zoom, (pad, y)); y += zoom.height + pad
board.save(OUT / 'placement-versions.png')
print(OUT / 'placement-versions.png', board.size)

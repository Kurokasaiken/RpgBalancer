#!/usr/bin/env python3
"""PLAN-138 — show a built hero bar at the symmetric seat on /game (real size + zoom x2).
Usage: preview-on-game.py <bar.png> <out.png> <label> [frameY_in_crop]
Needs test-results/plan138-direction/game-no-events.png (capture-game-top.mjs).
Mockup only. frameY_in_crop = row of the frame top inside the bar png (default 73)."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
D = ROOT / 'test-results/plan138-direction'
bar, out, label = sys.argv[1:4]
fyc = int(sys.argv[4]) if len(sys.argv) > 4 else 73
geo = json.loads((D / 'hero-template-geometry.json').read_text())
ppc, fx = geo['pxPerCss'], geo['frameRect'][0]
base = Image.open(D / 'game-no-events.png').convert('RGBA')
h = Image.open(bar).convert('RGBA')
x0, y0 = 962.5 - fx / ppc, geo['screen']['barTopCss'] - fyc / ppc
S = 2
big = base.resize((base.width * S, base.height * S), Image.LANCZOS)
hs = h.resize((round(h.width / ppc * S), round(h.height / ppc * S)), Image.LANCZOS)
big.alpha_composite(hs, (round(x0 * S), round(y0 * S)))
real = big.resize(base.size, Image.LANCZOS).crop((0, 0, 1440, 110)).convert('RGB')
zoom = big.crop((1700, 0, 2880, 200)).convert('RGB')
f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
b = Image.new('RGB', (1440, 260), (22, 24, 27))
ImageDraw.Draw(b).text((8, 4), f'{label} — sopra misura reale, sotto zoom x2', fill=(240, 220, 120), font=f)
b.paste(real, (0, 30))
b.paste(zoom.resize((1180, 200)), (0, 140))
b.save(out)
print(out)

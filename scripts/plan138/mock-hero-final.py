#!/usr/bin/env python3
"""PLAN-138 — final-look mockup of a hero bar on /game (NOT production).

Puts a built hero bar at the symmetric seat and draws what the live component would
add: the title (Marcellus, HUD text colour) and the countdown on a second line in the
event family colour, plus the gem recoloured to the family (danger = ruby) to show the
semantic gem layer. Real size + zoom x2, and the golden at the same scale for reference.
Usage: mock-hero-final.py <bar.png> <out.png> "<title>" "<countdown>" [family]
"""
import colorsys
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
D = ROOT / 'test-results/plan138-direction'
bar_path, out, title, countdown = sys.argv[1:5]
family = sys.argv[5] if len(sys.argv) > 5 else 'danger'
FAMILY = {'danger': {'hue': 0.0, 'text': (232, 104, 72)}, 'quest': {'hue': 0.60, 'text': (120, 170, 235)}, 'neutral': {'hue': None, 'text': (120, 200, 150)}}[family]

geo = json.loads((D / 'hero-template-geometry.json').read_text())
ppc, fx = geo['pxPerCss'], geo['frameRect'][0]
FYC = 73  # frame top row inside the bar png
S = 4     # supersampling (css px -> 4 px)
base = Image.open(D / 'game-no-events.png').convert('RGBA')
bar = Image.open(bar_path).convert('RGBA')

# gem recolour (mock of the semantic gem layer): emerald pixels of the gem terminal
if FAMILY['hue'] is not None:
    a = np.asarray(bar).astype(np.float64) / 255.0
    gem_end = round(fx + 45 * ppc)
    reg = a[:, :gem_end]
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    emerald = (g > r + 0.06) & (g > b - 0.02) & (reg[..., 3] > 0.5)
    for y, x in zip(*np.where(emerald)):
        h, l, s = colorsys.rgb_to_hls(r[y, x], g[y, x], b[y, x])
        rr, gg, bb = colorsys.hls_to_rgb(FAMILY['hue'], l, min(1.0, s * 1.05))
        reg[y, x, :3] = (rr, gg, bb)
    a[:, :gem_end] = reg
    bar = Image.fromarray((a * 255).round().clip(0, 255).astype(np.uint8))

big = base.resize((base.width * S, base.height * S), Image.LANCZOS)
bar_left, bar_top = 962.5, geo['screen']['barTopCss']
hs = bar.resize((round(bar.width / ppc * S), round(bar.height / ppc * S)), Image.LANCZOS)
big.alpha_composite(hs, (round((bar_left - fx / ppc) * S), round((bar_top - FYC / ppc) * S)))

# live text: two lines on the lacquer (title + countdown), between the gem and the emergence
fnt_t = ImageFont.truetype(str(ROOT / 'public/fonts/marcellus-latin-400-normal.woff2'), round(13.5 * S))
fnt_c = ImageFont.truetype(str(ROOT / 'public/fonts/cardo-latin-700-normal.woff2'), round(10.5 * S))
txt = Image.new('RGBA', big.size, (0, 0, 0, 0))
d = ImageDraw.Draw(txt)
tx = (bar_left + 50) * S
d.text((tx, (bar_top + 8) * S), title, font=fnt_t, fill=(243, 234, 208, 255))
d.text((tx, (bar_top + 27) * S), countdown, font=fnt_c, fill=FAMILY['text'] + (255,))
shadow = txt.split()[3].filter(ImageFilter.GaussianBlur(2 * S))
sh = Image.new('RGBA', big.size, (3, 26, 30, 0))
sh.putalpha(shadow.point(lambda v: int(v * 0.85)))
big.alpha_composite(sh, (0, S))
big.alpha_composite(txt)
title_w = d.textlength(title, font=fnt_t) / S

real = big.resize(base.size, Image.LANCZOS).crop((0, 0, 1440, 110)).convert('RGB')
zoom = big.resize((base.width * 2, base.height * 2), Image.LANCZOS).crop((1700, 0, 2880, 220)).convert('RGB')
f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
board = Image.new('RGB', (1440, 280), (22, 24, 27))
ImageDraw.Draw(board).text((8, 4), f'MOCKUP finale — "{title}" + "{countdown}", gemma {family} — sopra misura reale, sotto zoom x2', fill=(240, 220, 120), font=f)
board.paste(real, (0, 30))
board.paste(zoom, (0, 140))
board.save(out)
print(out, 'title width css', round(title_w, 1))

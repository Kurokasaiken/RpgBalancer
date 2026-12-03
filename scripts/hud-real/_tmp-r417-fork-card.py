#!/usr/bin/env python3
"""R-417 nav roster visual fork card — 2x2 grid of candidates at real nav size + large."""
import sys
from PIL import Image, ImageDraw, ImageFont

CANDS = [
    ('A', '.mw/runs/r417-nav-roster-fork/A-party-busts.png', 'A - party busts'),
    ('B', '.mw/runs/r417-nav-roster-fork/B-banner-company.png', 'B - company banner'),
    ('C', '.mw/runs/r417-nav-roster-fork/C-shield-party.png', 'C - shield + figures'),
    ('D', '.mw/runs/r417-nav-roster-fork/D-helmet-trio.png', 'D - helmet trio'),
]
CELL = 340      # large preview per candidate
NAV = 54        # nav real-size strip (icon is 27px, show 2x for legibility)
PAD = 24
LABELH = 34

W = CELL * 2 + PAD * 3
H = (CELL + LABELH + NAV + PAD) * 2 + PAD * 2
card = Image.new('RGB', (W, H), (18, 22, 18))
dr = ImageDraw.Draw(card)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia Bold.ttf', 20)
    small = ImageFont.truetype('/System/Library/Fonts/Supplemental/Georgia.ttf', 14)
except Exception:
    font = small = ImageFont.load_default()

for idx, (key, path, label) in enumerate(CANDS):
    col, row = idx % 2, idx // 2
    x0 = PAD + col * (CELL + PAD)
    y0 = PAD + row * (CELL + LABELH + NAV + PAD)
    dr.text((x0, y0), label, fill=(220, 200, 150), font=font)
    try:
        im = Image.open(path).convert('RGB').resize((CELL, CELL), Image.LANCZOS)
        card.paste(im, (x0, y0 + LABELH))
        # nav-size strip: 27px and 54px versions on dark nav-like bg
        ny = y0 + LABELH + CELL + 8
        dr.rectangle([x0, ny, x0 + 200, ny + NAV], fill=(30, 34, 30))
        for s, xo in ((27, 10), (54, 60)):
            icon = im.resize((s, s), Image.LANCZOS)
            card.paste(icon, (x0 + xo, ny + (NAV - s) // 2))
        dr.text((x0 + 125, ny + NAV // 2 - 8), '27px / 2x', fill=(140, 130, 100), font=small)
    except FileNotFoundError:
        dr.text((x0, y0 + LABELH + 10), 'MISSING', fill=(200, 80, 80), font=font)

dr.text((PAD, H - 22), 'R-417 nav roster fork - style ref: stash chest emblem - candidates via ChatGPT web transport', fill=(110, 105, 85), font=small)
card.save('test-results/r417-nav-roster-fork-card.png')
print('card saved')

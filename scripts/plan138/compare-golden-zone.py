#!/usr/bin/env python3
"""PLAN-138 — golden vs a built hero bar over the painted half (100-430 css), same scale,
css ruler. Usage: compare-golden-zone.py <bar.png> <out.png> [frameY_in_bar=73]"""
import sys
from PIL import Image, ImageDraw, ImageFont
BG = (16, 22, 26)
k = 2.6
def norm(path, frame):
    im = Image.open(path).convert('RGBA'); fx, fy, fw, fh = frame
    s = 419.5 * k / fw
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    bg = Image.new('RGBA', im.size, BG + (255,)); bg.alpha_composite(im)
    return bg.convert('RGB'), (fx * s, fy * s)
fyb = int(sys.argv[3]) if len(sys.argv) > 3 else 73
g, (gx, gy) = norm('.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg', (113, 228, 1284, 212))
o, (ox, oy) = norm(sys.argv[1], (40, fyb, 1280, 165))
crop = lambda im, x, y: im.crop((round(x + 100 * k), max(0, round(y - 26 * k)), round(x + 430 * k), min(im.height, round(y + 70 * k))))
a, b = crop(g, gx, gy), crop(o, ox, oy)
f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 16)
W = max(a.width, b.width)
board = Image.new('RGB', (W, a.height + b.height + 60), (30, 30, 30)); d = ImageDraw.Draw(board)
d.text((6, 4), 'GOLDEN 100-430 css', fill=(240, 220, 120), font=f); board.paste(a, (0, 24))
d.text((6, a.height + 30), 'NOSTRA ' + sys.argv[1].split('/')[-1], fill=(240, 220, 120), font=f); board.paste(b, (0, a.height + 54))
for css in range(100, 431, 50):
    x = round((css - 100) * k); d.text((x + 2, a.height + 12), str(css), fill=(200, 200, 0), font=f)
board.save(sys.argv[2]); print(sys.argv[2])

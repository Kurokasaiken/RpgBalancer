#!/usr/bin/env python3
"""PLAN-138 — show the symmetric seat of the Events hero on /game at real size.

Draws, on the headless /game capture without the Events bar, the mirrored Time
slim shell at the position symmetric to the Time bar (right margin = Time left
margin, same top), plus the hero composition zones translated to screen css.
Geometry: hero-template-geometry.json + hud-top-rects.json. Mockup only.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/plan138-direction'
geo = json.loads((OUT / 'hero-template-geometry.json').read_text())
rects = json.loads((OUT / 'hud-top-rects.json').read_text())
shell = ImageOps.mirror(Image.open(ROOT / geo['shell']).convert('RGBA'))
ppc = geo['pxPerCss']
fx, fy = geo['frameRect'][0], geo['frameRect'][1]
COLORS = {
    'liveText': (120, 220, 255), 'transitionSilhouette': (255, 200, 60), 'subject': (255, 90, 60),
    'brushEnd': (200, 160, 255), 'topBand': (120, 255, 140), 'bottomSpill': (255, 140, 0),
}


def seat(vp_key: str, base_path: Path) -> Image.Image:
    vp_w = int(vp_key.split('x')[0])
    t = rects[vp_key]['slots']['time']
    bar_w, bar_h = geo['screen']['barCss']
    x0 = vp_w - t['x'] - bar_w
    y0 = t['y']
    base = Image.open(base_path).convert('RGBA')
    if base.width != vp_w:
        return None
    scale = 2
    big = base.resize((base.width * scale, base.height * scale), Image.LANCZOS)
    sh = shell.resize((round(bar_w * scale), round(bar_h * scale)), Image.LANCZOS)
    # only the locked part of the frame is real; the rest will be painted
    cut = round((geo['templateCutX'] - fx) / ppc * scale)
    big.alpha_composite(sh.crop((0, 0, cut, sh.height)), (round(x0 * scale), round(y0 * scale)))
    ov = Image.new('RGBA', big.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for k, c in COLORS.items():
        zx, zy, zw, zh = geo['zones'][k]
        cx, cy = (zx - fx) / ppc, (zy - fy) / ppc
        r = (round((x0 + cx) * scale), round((y0 + cy) * scale), round((x0 + cx + zw / ppc) * scale), round((y0 + cy + zh / ppc) * scale))
        d.rectangle(r, outline=c + (255,), width=2, fill=c + (55,))
    big.alpha_composite(ov)
    return big.crop((0, 0, big.width, 130 * scale)).convert('RGB')


rows = []
for key, path in [('1440x900', OUT / 'game-no-events.png')]:
    im = seat(key, path)
    if im is not None:
        rows.append((key, im))
font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 22)
W = max(r.width for _, r in rows)
board = Image.new('RGB', (W, sum(r.height + 40 for _, r in rows)), (22, 24, 27))
d = ImageDraw.Draw(board)
y = 0
for key, im in rows:
    d.text((10, y + 8), f'{key} — zoom ×2 · Tempo a sinistra, Eventi nel posto simmetrico (cornice vera + zone del dipinto)', fill=(240, 220, 120), font=font)
    board.paste(im, (0, y + 40)); y += im.height + 40
board.save(OUT / 'seat-symmetric-1440.png')
print(OUT / 'seat-symmetric-1440.png', board.size)

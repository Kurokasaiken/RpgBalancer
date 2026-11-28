#!/usr/bin/env python3
"""PLAN-138 hero pipeline — stage 4 gate board.

Composites each pilot hero bar (RGBA, cropped by build-hero-bar.py) onto the
headless /game captures without the Events slot, at the seat symmetric to the
Time bar: bar box 419.5x54 css at y=19.3, right margin 58 css — the painting
overhangs like the Time sun dial (top<=16, bottom<=15, right<=34 css).

Outputs a square comparison board (Director ruling 2026-11-20: N items -> grid):
rows = bars, cols = viewports; each cell has the real-size top band and a x2
zoom of the hero seat. Geometry: hero-template-geometry.json + hud-top-rects.

Usage: python3 scripts/plan138/compose-hero-gate.py \
  --bar villaggio=test-results/plan138-direction/hero-villaggio.webp \
  [--bar assedio=...] --out test-results/plan138-direction/gate-hero.png
"""
import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/plan138-direction'
geo = json.loads((OUT / 'hero-template-geometry.json').read_text())
fx, fy, fw, fh = geo['frameRect']
ppc = geo['pxPerCss']
BAR_W, BAR_H = geo['screen']['barCss']
BAR_TOP = geo['screen']['barTopCss']
RIGHT_MARGIN = geo['screen']['barRightMarginCss']
CROP_TOP = fy - round(geo['screen']['overhangCss']['top'] * ppc)  # 205
CROP_LEFT = 0
FONT = '/System/Library/Fonts/Supplemental/Arial.ttf'


def seat_image(bar: Image.Image, vp_w: int, base: Image.Image) -> Image.Image:
    """Return the capture with the hero bar pasted at its symmetric seat."""
    x0 = vp_w - RIGHT_MARGIN - BAR_W              # bar left edge, css
    px_w = round(bar.width / ppc)                  # asset css size
    px_h = round(bar.height / ppc)
    scaled = bar.resize((px_w, px_h), Image.LANCZOS)
    ax = round(x0 + (CROP_LEFT - fx) / ppc)        # asset left vs bar left
    ay = round(BAR_TOP + (CROP_TOP - fy) / ppc)    # asset top vs bar top
    out = base.copy()
    out.alpha_composite(scaled, (ax, ay))
    return out


def cell(base: Image.Image, bar: Image.Image, vp_w: int) -> Image.Image:
    img = seat_image(bar, vp_w, base)
    real = img.crop((0, 0, vp_w, 100))                          # 1:1 top band
    zx0 = int(max(vp_w - RIGHT_MARGIN - BAR_W - 90, 0))
    zoom = img.crop((zx0, 0, vp_w, 95)).resize(
        ((vp_w - zx0) * 2, 190), Image.LANCZOS)                  # x2 hero seat
    c = Image.new('RGB', (zoom.width, real.height + zoom.height + 6), (18, 20, 23))
    c.paste(real.convert('RGB'), (0, 0))
    c.paste(zoom.convert('RGB'), (0, real.height + 6))
    return c


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--bar', action='append', required=True,
                    help='name=/path/bar.png (repeatable)')
    ap.add_argument('--out', required=True)
    args = ap.parse_args()
    bars = [(b.split('=', 1)[0], Image.open(b.split('=', 1)[1]).convert('RGBA'))
            for b in args.bar]
    vps = [(1440, OUT / 'game-no-events.png'),
           (2000, OUT / 'game-no-events-2000x1024.png')]
    font = ImageFont.truetype(FONT, 20)
    cells, labels = [], []
    for vp, path in vps:
        base = Image.open(path).convert('RGBA')
        if base.width != vp:
            print(f'skip {path.name}: width {base.width} != {vp}')
            continue
        for name, bar in bars:
            cells.append((name, vp, cell(base, bar, vp)))
    if not cells:
        raise SystemExit('no cells')
    cols = sorted({vp for _, vp, _ in cells})
    rows = [n for n, _ in bars]
    cw = max(c.width for _, _, c in cells) + 16
    ch = max(c.height for _, _, c in cells) + 46
    board = Image.new('RGB', (len(cols) * cw, len(rows) * ch), (22, 24, 27))
    d = ImageDraw.Draw(board)
    for name, vp, c in cells:
        r, q = rows.index(name), cols.index(vp)
        d.text((q * cw + 10, r * ch + 10), f'{name} — {vp}px · reale + zoom x2',
               fill=(240, 220, 120), font=font)
        board.paste(c, (q * cw + 8, r * ch + 40))
    out = Path(args.out)
    board.save(out)
    print(out, board.size)


if __name__ == '__main__':
    main()

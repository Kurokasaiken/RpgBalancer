#!/usr/bin/env python3
"""PLAN-138 — golden reference vs a hero pilot bar, same scale, measured.

Rows: golden (keyed from the registered magenta/black pair), pilot bar, and the
luminance profile across the bar (css px from the left end of the frame), so the
«emerges gradually vs appears from nothing» difference is visible as a number.
Also prints the overhang of each (css, top/bottom/right of the frame).
Usage: compare-golden-pilot.py <pilot.png> <out.png> [frameX,frameY,frameW,frameH]
"""
import importlib.util
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('bbe', ROOT / 'scripts/hud-real/build-events-battle-empty.py')
bbe = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bbe)

BAR_CSS = 419.5
SCALE = 2.0  # board px per css px
BG = (16, 22, 26)


def golden():
    mag = np.array(Image.open(bbe.SRC_ALPHA).convert('RGB'))
    blk = np.array(Image.open(bbe.SRC_COLOR).convert('RGB'))
    al = bbe.alpha_from_magenta(mag)
    rgb = bbe.colors_from_black_reference(blk, al)
    im = Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')
    return im, (113, 203, 1284, 225)  # frame rect in full golden (shell-frame-rect + crop y180)


def pilot(path):
    frame = (40, 49, 1280, 165)  # default: hero-template frame after the old crop
    if len(sys.argv) > 3:
        frame = tuple(int(v) for v in sys.argv[3].split(','))  # e.g. 40,73,1280,165
    return Image.open(path).convert('RGBA'), frame


def to_board(im, frame):
    fx, fy, fw, fh = frame
    k = BAR_CSS * SCALE / fw
    small = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return small, (fx * k, fy * k, fw * k, fh * k)


def profile(im, frame):
    a = np.asarray(im).astype(float)
    lum = (0.2126 * a[:, :, 0] + 0.7152 * a[:, :, 1] + 0.0722 * a[:, :, 2]) / 255 * (a[:, :, 3] / 255)
    fx, fy, fw, fh = frame
    band = lum[int(fy + fh * 0.3):int(fy + fh * 0.7), :]
    xs = np.arange(int(fx), int(fx + fw))
    return (xs - fx) / fw * BAR_CSS, band[:, xs].mean(0)


def overhang(im, frame):
    al = np.asarray(im)[:, :, 3]
    ys, xs = np.where(al > 90)
    fx, fy, fw, fh = frame
    ppc = fw / BAR_CSS
    return round((fy - ys.min()) / ppc, 1), round((ys.max() - fy - fh) / ppc, 1), round((xs.max() - fx - fw) / ppc, 1)


def main():
    pilot_path, out = Path(sys.argv[1]), Path(sys.argv[2])
    rows = [('GOLDEN', *golden()), (pilot_path.stem.upper(), *pilot(pilot_path))]
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 18)
    left = 60
    W = int(left + (BAR_CSS + 70) * SCALE)
    tiles, profs = [], []
    for name, im, fr in rows:
        b, bfr = to_board(im, fr)
        tiles.append((name, b, bfr, overhang(im, fr)))
        profs.append((name, *profile(im, fr)))
    ph = 220
    H = sum(t[1].height + 40 for t in tiles) + ph + 60
    board = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(board)
    y = 10
    for name, b, (bx, by, bw, bh), oh in tiles:
        d.text((10, y), f'{name}   sporgenza css  sopra {oh[0]} · sotto {oh[1]} · destra {oh[2]}', fill=(240, 220, 120), font=font)
        y += 28
        ox = left - bx
        board.paste(b, (int(ox), y), b)
        for css in range(0, 420, 50):
            x = left + css * SCALE
            d.line((x, y + b.height - 4, x, y + b.height + 2), fill=(90, 90, 90))
        y += b.height + 12
    # luminance profile
    d.text((10, y), 'Luminosità al centro della barra (0 = lacca nera, 1 = bianco) lungo la barra, css px', fill=(200, 200, 200), font=font)
    y += 26
    y0 = y + ph
    for css in range(0, 420, 50):
        x = left + css * SCALE
        d.line((x, y, x, y0), fill=(45, 50, 55))
        d.text((x - 8, y0 + 4), str(css), fill=(150, 150, 150), font=font)
    for v in (0.25, 0.5, 0.75):
        d.line((left, y0 - v * ph, left + BAR_CSS * SCALE, y0 - v * ph), fill=(45, 50, 55))
    colors = [(240, 200, 90), (110, 200, 255)]
    for (name, xs, ls), c in zip(profs, colors):
        k = max(1, len(xs) // 400)
        xs_s = xs[::k]
        ls_s = np.convolve(ls, np.ones(9) / 9, mode='same')[::k]
        pts = [(left + x * SCALE, y0 - l * ph) for x, l in zip(xs_s, ls_s)]
        d.line(pts, fill=c, width=3)
        d.text((left + BAR_CSS * SCALE + 8, pts[-1][1] - 10), name, fill=c, font=font)
    board.save(out)
    print(out, board.size)
    for name, b, fr, oh in tiles:
        print(name, 'overhang css top/bottom/right', oh)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Composite a sky strip onto the v7 recomposed candidate and emit boards.

Usage: python3 scripts/plan135/compose-sky-test.py <strip.webp> <out-prefix> [--compare-mockup]
Produces: <out-prefix>-4phases.png (2x2 board: alba/giorno/tramonto/notte)
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
V7 = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v7-skya'

WINDOW = 0.18
SKY_TOP = 135.0
SKY_HORIZON = 330.0
PHASES = [(0.02, 'alba'), (0.32, 'giorno'), (0.62, 'tramonto'), (0.85, 'notte')]


def sample_strip(strip, w, h, t_center):
    sh, sw = strip.shape[:2]
    span = WINDOW * sw
    x0 = t_center * sw - span / 2
    xx = (x0 + np.arange(w) * (span / w)) % sw
    yn = np.clip((np.arange(h) - SKY_TOP) / (SKY_HORIZON - SKY_TOP), 0, 1)
    yf = yn * (sh - 1)
    y0i = np.floor(yf).astype(int); y1i = np.clip(y0i + 1, 0, sh - 1)
    fy = (yf - y0i).astype(np.float32)
    x0i = np.floor(xx).astype(int) % sw; x1i = (x0i + 1) % sw
    fx = (xx - np.floor(xx)).astype(np.float32)
    a00 = strip[y0i[:, None], x0i[None, :]].astype(np.float32)
    a01 = strip[y0i[:, None], x1i[None, :]].astype(np.float32)
    a10 = strip[y1i[:, None], x0i[None, :]].astype(np.float32)
    a11 = strip[y1i[:, None], x1i[None, :]].astype(np.float32)
    fxv = fx[None, :, None]; fyv = fy[:, None, None]
    return (a00 * (1 - fxv) + a01 * fxv) * (1 - fyv) + (a10 * (1 - fxv) + a11 * fxv) * fyv


def main():
    strip_path, out_prefix = sys.argv[1], sys.argv[2]
    strip = np.array(Image.open(strip_path).convert('RGB')).astype(np.float32)
    v7 = np.array(Image.open(V7 / 'mappa2-recomposed-candidate.webp').convert('RGB')).astype(np.float32)
    mask = np.array(Image.open(V7 / 'diagnostic-skyAlpha.png').convert('L')).astype(np.float32) / 255
    h, w = v7.shape[:2]
    m = mask[..., None]
    frames = []
    for t, label in PHASES:
        sky = sample_strip(strip, w, h, t)
        comp = np.clip(v7 * (1 - m) + sky * m, 0, 255).astype(np.uint8)
        frames.append((Image.fromarray(comp), label))
    cellw, cellh = 940, 560
    board = Image.new('RGB', (cellw * 2, cellh * 2), (14, 17, 23))
    d = ImageDraw.Draw(board)
    for i, (im, label) in enumerate(frames):
        c = im.copy(); c.thumbnail((cellw - 16, cellh - 36), Image.Resampling.LANCZOS)
        cx, cy = (i % 2) * cellw, (i // 2) * cellh
        d.text((cx + 10, cy + 8), label, fill=(240, 220, 160))
        board.paste(c, (cx + 8, cy + 30))
    out = f'{out_prefix}-4phases.png'
    board.save(out)
    print('saved', out)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""SUPERSEDED (Director 2026-11-28): the canonical source is
`controls/round-socket-normal.webp` — use
`scripts/hud-real/build-time-socket-canonical.py`. Kept as reference.

Build the time-control socket assets from the Gemini redraw (Director
2026-11-28: «fattelo ridisegnare da gemini partendo da quello d prima, questo
buttalo via — senza il cerchio verde attorno»).

The painted socket extracted from bar-slim.webp kept a dark keyline and a
green ambient ring past the gold rim that no alpha cut could remove cleanly.
Gemini redrew the same socket (thick gold ring, dark glass dome) ending AT
the gold edge on a flat magenta plate — raw in
`.mw/specs/hud-real/refs/plan136-socket-gemini/raw/`.

This script keys the magenta plate out, extends the rim's own colour into
the AA band (gold→transparent, never dark→transparent), remaps the disc so
the rim outer edge sits at r35.5 of a 90px tile — the same 71/90 fraction the
painted asset had, so `HudRealTime.rowD = 35.5/(71/90)` stays valid — and
emits the three state variants by deterministic brightness modulation.
"""
from pathlib import Path
import hashlib, json
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RAW = ROOT / '.mw/specs/hud-real/refs/plan136-socket-gemini/raw/socket-redraw-chatgpt.png'
CONTROLS = ROOT / 'public/assets/ui/hud-real/controls'
OUT = ROOT / '.mw/specs/hud-real/refs/plan136-socket-gemini/build-report.json'
TILE = 90                       # output tile, asset px (bar assets are 2x design)
R_OUT = 35.5                    # rim outer edge in tile px → fraction 71/90
FEATHER = 0.7                   # alpha AA at the rim edge, tile px
VARIANTS = [('round-time-socket', 1.0), ('round-time-socket-hover', 1.12), ('round-time-socket-pressed', 0.88)]
MAGENTA = np.array([255, 0, 255], np.float32)

def main():
    src = cv2.imread(str(RAW), cv2.IMREAD_COLOR).astype(np.float32)  # BGR
    H, W = src.shape[:2]
    dist = np.sqrt(((src - MAGENTA[::-1]) ** 2).sum(2))              # BGR vs magenta B,G,R
    obj = dist > 60
    ys, xs = np.nonzero(obj)
    cx, cy = xs.mean(), ys.mean()
    ang = np.degrees(np.arctan2(ys - cy, xs - cx))
    dd_all = np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2)
    radii = [dd_all[(ang >= a) & (ang < a + 10)].max() for a in range(-180, 180, 10)]
    r_src = float(np.median(radii))

    # rim colour extended into the contaminated band → edge fades gold, not magenta/dark
    yy, xx = np.mgrid[0:H, 0:W]
    dd = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    band = (dd > r_src - 3.0) & (dd < r_src + 40.0)   # past the alpha tail so it never fades over magenta
    sx = np.clip(np.round(cx + (xx - cx) * (r_src - 3.0) / np.maximum(dd, 1)).astype(int), 0, W - 1)
    sy = np.clip(np.round(cy + (yy - cy) * (r_src - 3.0) / np.maximum(dd, 1)).astype(int), 0, H - 1)
    src2 = src.copy()
    src2[band] = src[sy[band], sx[band]]

    # alpha: filled disc at r_src (the real rim edge), feathered
    alpha = np.zeros((H, W), np.float32)
    cv2.circle(alpha, (int(round(cx)), int(round(cy))), int(round(r_src)), 1.0, -1)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)

    # remap: source rim radius → R_OUT on a TILE×TILE canvas centred
    s = R_OUT / r_src
    M = np.float32([[s, 0, TILE / 2 - s * cx], [0, s, TILE / 2 - s * cy]])
    rgb = cv2.warpAffine(src2, M, (TILE, TILE), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 0, 255))
    a = cv2.warpAffine(alpha, M, (TILE, TILE), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    a = cv2.GaussianBlur(a, (0, 0), FEATHER)

    base = np.dstack([rgb, np.clip(a * 255, 0, 255)]).astype(np.uint8)
    base = cv2.cvtColor(base, cv2.COLOR_BGRA2RGBA)
    report = []
    for name, k in VARIANTS:
        v = base.astype(np.float32)
        v[:, :, :3] = np.clip(v[:, :, :3] * k, 0, 255)
        p = CONTROLS / f'{name}.webp'
        Image.fromarray(v.astype(np.uint8)).save(p, 'WEBP', quality=100, method=6)
        report.append({'artifact': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
    OUT.write_text(json.dumps({
        'plan': 'PLAN-136', 'ruling': 'Director 2026-11-28: Gemini redraw, no green/dark ring past the gold rim',
        'source': str(RAW.relative_to(ROOT)), 'srcRimPx': r_src, 'tile': TILE, 'rimOutPx': R_OUT,
        'artifacts': report}, indent=2) + '\n')
    print(json.dumps({'srcRim': r_src, 'artifacts': [a['artifact'] for a in report]}, indent=2))

if __name__ == '__main__':
    main()

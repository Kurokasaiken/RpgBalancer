#!/usr/bin/env python3
"""Build the time-control socket assets from the CANONICAL round socket
(Director 2026-11-28: «B è quello canonico da usare» —
`controls/round-socket-normal.webp`, the smooth generated gold ring + dark
glass dome registered in `.mw/specs/hud-real/specs/round-socket.json`).

The Gemini/ChatGPT redraws (`build-time-socket-gemini.py`) are superseded:
the canonical asset is already keyed RGBA, so this pipeline only has to
(1) measure the gold rim's outer edge, (2) extend the rim colour into the
thin dark keyline so the sprite ends ON gold — never on a dark/green ring,
(3) remap the disc so the rim outer edge sits at r35.5 of a 90px tile — the
same 71/90 fraction the painted socket had, so `HudRealTime.rowD = 45`
keeps rendering a Ø35.5 design-px rim — and (4) emit the three state
variants by deterministic brightness modulation.
"""
from pathlib import Path
import hashlib, json
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'public/assets/ui/hud-real/controls/round-socket-normal.webp'
CONTROLS = ROOT / 'public/assets/ui/hud-real/controls'
OUT = ROOT / '.mw/specs/hud-real/refs/plan136-socket-gemini/build-report.json'
TILE = 90                       # output tile, asset px (bar assets are 2x design)
R_OUT = 35.5                    # rim outer edge in tile px → fraction 71/90
FEATHER = 0.7                   # alpha AA at the rim edge, tile px
VARIANTS = [('round-time-socket', 1.0), ('round-time-socket-hover', 1.12), ('round-time-socket-pressed', 0.88)]

def main():
    im = np.array(Image.open(SRC).convert('RGBA')).astype(np.float32)  # RGBA
    H, W = im.shape[:2]
    cx = cy = W / 2
    yy, xx = np.mgrid[0:H, 0:W]
    dd = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    r, g, b, a = im[..., 0], im[..., 1], im[..., 2], im[..., 3]

    # rim outer edge: the metal band ends where the sprite's own alpha does;
    # the thin painted keyline (r42-43.4) is part of the rim's edge design.
    # r_rim = last annulus with essentially full alpha, minus the AA fade.
    r_rim = float(np.percentile(dd[a > 128], 99.5)) - 0.5   # outer metal edge, AA fade excluded
    assert r_rim > 30, 'rim edge not found'

    # extend the rim's own colour outward over the dark keyline band → the
    # sprite ends on gold, never on the dark/green ring past it
    src = im[:, :, :3].copy()
    band = (dd > r_rim - 3.0) & (dd < r_rim + 10.0)
    sx = np.clip(np.round(cx + (xx - cx) * (r_rim - 3.0) / np.maximum(dd, 1)).astype(int), 0, W - 1)
    sy = np.clip(np.round(cy + (yy - cy) * (r_rim - 3.0) / np.maximum(dd, 1)).astype(int), 0, H - 1)
    src[band] = src[sy[band], sx[band]]

    # alpha: filled disc at the real rim edge, feathered
    alpha = np.zeros((H, W), np.float32)
    cv2.circle(alpha, (int(round(cx)), int(round(cy))), int(round(r_rim)), 1.0, -1)
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)

    # remap: source rim radius → R_OUT on a TILE×TILE canvas centred
    s = R_OUT / r_rim
    M = np.float32([[s, 0, TILE / 2 - s * cx], [0, s, TILE / 2 - s * cy]])
    rgb = cv2.warpAffine(src, M, (TILE, TILE), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0))
    a2 = cv2.warpAffine(alpha, M, (TILE, TILE), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    a2 = cv2.GaussianBlur(a2, (0, 0), FEATHER)

    base = np.dstack([rgb, np.clip(a2 * 255, 0, 255)]).astype(np.uint8)
    report = []
    for name, k in VARIANTS:
        v = base.astype(np.float32)
        v[:, :, :3] = np.clip(v[:, :, :3] * k, 0, 255)
        p = CONTROLS / f'{name}.webp'
        Image.fromarray(v.astype(np.uint8)).save(p, 'WEBP', quality=100, method=6)
        report.append({'artifact': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
    OUT.write_text(json.dumps({
        'plan': 'PLAN-136',
        'ruling': 'Director 2026-11-28: round-socket-normal.webp is the canonical round HUD socket — time sockets derived from it, AI redraws discarded',
        'source': str(SRC.relative_to(ROOT)), 'srcRimPx': r_rim, 'tile': TILE, 'rimOutPx': R_OUT,
        'artifacts': report}, indent=2) + '\n')
    print(json.dumps({'srcRim': r_rim, 'artifacts': [x['artifact'] for x in report]}, indent=2))

if __name__ == '__main__':
    main()

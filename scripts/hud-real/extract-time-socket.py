#!/usr/bin/env python3
"""Extract the painted time-control socket from the slim-bar mockup (Director 2026-11-28).

The shared round-socket webp (r0-34 glass, r35-41 thin ring on 116px) reads
smaller than the painted seats on bar-slim.webp, whose gold rim is a thick
bright band. Instead of simulating the look with CSS, the seat is extracted
verbatim from the mockup: 90x90 crop around socket0 (center 430.5,51.5 image
px, rim r~35.5), alpha re-masked at r=40 with 1.2px feather. Hover/pressed
variants are deterministic brightness modulations of the same crop so all
states keep the painted rim.
"""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'public/assets/ui/hud-real/time/bar-slim.webp'
CONTROLS = ROOT / 'public/assets/ui/hud-real/controls'
OUT = ROOT / '.mw/specs/hud-real/refs/plan136-time-socket-extract.json'
CX, CY = 430.5, 51.5          # socket0 centre on bar-slim.webp (image px)
BOX = 90                       # crop edge, image px
R_CUT, FEATHER = 35.5, 0.7     # alpha cut inside the rim's dark outer lip — the socket ends on the gold (Director 2026-11-28: «c'è ancora qualcosa dopo il ring di scuro»)
VARIANTS = [('round-time-socket', 1.0), ('round-time-socket-hover', 1.12), ('round-time-socket-pressed', 0.88)]

def main():
    a = np.array(Image.open(SRC).convert('RGBA'))
    h = w = BOX
    crop = a[int(CY - h / 2):int(CY + h / 2), int(CX - w / 2):int(CX + w / 2)].copy()
    # Extend the rim's gold outward before the alpha cut: the dark outer lip
    # under a partial alpha reads as a jagged dark ring; fading gold→enamel
    # instead gives a clean painted edge.
    yy, xx = np.mgrid[0:h, 0:w]
    dd = np.sqrt((xx - w / 2) ** 2 + (yy - h / 2) ** 2)
    edge = (dd > R_CUT - 2.5) & (dd < R_CUT + 4)
    src_x = np.clip(np.round(w / 2 + (xx - w / 2) * (R_CUT - 2.5) / np.maximum(dd, 1)).astype(int), 0, w - 1)
    src_y = np.clip(np.round(h / 2 + (yy - h / 2) * (R_CUT - 2.5) / np.maximum(dd, 1)).astype(int), 0, h - 1)
    crop[:, :, :3] = np.where(edge[:, :, None], crop[src_y, src_x, :3], crop[:, :, :3])
    mask = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(mask)
    d.ellipse((w / 2 - R_CUT, h / 2 - R_CUT, w / 2 + R_CUT, h / 2 + R_CUT), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(FEATHER))
    crop[:, :, 3] = np.minimum(crop[:, :, 3], np.array(mask))
    base = crop.astype(float)
    report = []
    for name, k in VARIANTS:
        v = base.copy()
        v[:, :, :3] = np.clip(v[:, :, :3] * k, 0, 255)
        p = CONTROLS / f'{name}.webp'
        Image.fromarray(v.astype(np.uint8)).save(p, 'WEBP', quality=100, method=6)
        report.append({'artifact': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
    OUT.write_text(json.dumps({'plan': 'PLAN-136', 'ruling': 'Director 2026-11-28: painted seat verbatim — thick bright rim, same glass dome',
                               'source': str(SRC.relative_to(ROOT)), 'centre': [CX, CY], 'box': BOX,
                               'cut': {'r': R_CUT, 'featherPx': FEATHER}, 'artifacts': report}, indent=2) + '\n')
    print(json.dumps(report, indent=2))

if __name__ == '__main__':
    main()

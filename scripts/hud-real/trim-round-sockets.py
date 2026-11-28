#!/usr/bin/env python3
"""Trim the round-socket controls to the brass rim (Director ruling 2026-11-28).

The extracted 116px socket (r0-34 glass dome, r35-41 brass ring) carries a dark
annulus out to r~55 that reads as a second dark circle behind the button on the
Time bar and every surface mounting it. The approved reference keeps the rim
near the edge with only a thin dark keyline — alpha is re-masked at r=43 with a
1.5px feather (second pass 2026-11-28: the r=45 keyline still overflowed the
bar's inner field once the sockets were scaled back to the painted Ø~43.5).
All eight round-* variants are trimmed in place, deterministic, hash-registered.
"""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
CONTROLS = ROOT / 'public/assets/ui/hud-real/controls'
OUT = ROOT / '.mw/specs/hud-real/refs/plan136-round-socket-trim.json'
CENTER = (58, 58)
R_CUT = 43
FEATHER = 1.5
VARIANTS = [
    'round-socket-normal', 'round-socket-normal-emerald',
    'round-hover', 'round-hover-emerald',
    'round-pressed', 'round-pressed-emerald',
]

def main():
    report = []
    for name in VARIANTS:
        p = CONTROLS / f'{name}.webp'
        im = Image.open(p).convert('RGBA')
        w, h = im.size
        mask = Image.new('L', (w, h), 0)
        d = ImageDraw.Draw(mask)
        x0, y0, x1, y1 = CENTER[0] - R_CUT, CENTER[1] - R_CUT, CENTER[0] + R_CUT, CENTER[1] + R_CUT
        d.ellipse((x0, y0, x1, y1), fill=255)
        mask = mask.filter(ImageFilter.GaussianBlur(FEATHER))
        a = np.array(im)
        a[:, :, 3] = np.minimum(a[:, :, 3], np.array(mask))
        Image.fromarray(a).save(p, 'WEBP', quality=100, method=6)
        report.append({'artifact': str(p.relative_to(ROOT)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest()})
    OUT.write_text(json.dumps({'plan': 'PLAN-136', 'ruling': 'Director 2026-11-28: rim to edge, thin dark keyline, no dark annulus',
                               'cut': {'center': CENTER, 'r': R_CUT, 'featherPx': FEATHER}, 'artifacts': report}, indent=2) + '\n')
    print(json.dumps(report, indent=2))

if __name__ == '__main__':
    main()

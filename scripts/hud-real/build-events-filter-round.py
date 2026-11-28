#!/usr/bin/env python3
"""Extract only the circular Events filter component (no outer socket/shadow).

Input: public/assets/ui/hud-real/events/panel-bodytop.webp
Output: public/assets/ui/hud-real/controls/events-filter-round.webp
Deterministic: first filter slot, centre corrected by fitting the painted gold rim.
"""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'public/assets/ui/hud-real/events/panel-bodytop.webp'
OUT = ROOT / 'public/assets/ui/hud-real/controls/events-filter-round.webp'
PROV = ROOT / '.mw/specs/hud-real/refs/plan137-events-filter-round-provenance.json'
# Rim fit on the 2x source: centre ≈ (335.15, 66.22), gold-rim centreline r≈40.8.
# The original (334.5, 68) centre sat ~1.8px too low and pulled dark panel pixels
# into the lower/right edge; those read as black specks once the CSS glow is lit.
BOX = (290, 21, 380, 111)  # 90×90, centred on integer source pixel (335, 66)
MASK_RADIUS = 44.2
FEATHER = 0.9

def main() -> None:
    im = Image.open(SRC).convert('RGBA')
    crop = im.crop(BOX)
    size = crop.size[0]
    yy, xx = np.mgrid[0:size, 0:size]
    centre = (size - 1) / 2
    r = np.sqrt((xx - centre) ** 2 + (yy - centre) ** 2)
    alpha = np.clip((MASK_RADIUS - r) / FEATHER + 0.5, 0, 1)
    out_arr = np.array(crop).copy()
    out_arr[..., 3] = np.round(alpha * 255).astype(np.uint8)
    out = Image.fromarray(out_arr, 'RGBA')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.save(OUT, 'WEBP', quality=100, method=6)
    sha = hashlib.sha256(OUT.read_bytes()).hexdigest()
    PROV.parent.mkdir(parents=True, exist_ok=True)
    PROV.write_text(json.dumps({
        'artifact': str(OUT.relative_to(ROOT)),
        'sha256': sha,
        'source': str(SRC.relative_to(ROOT)),
        'crop': BOX,
        'mask': f'circle radius {MASK_RADIUS}px around fitted rim centre (335,66), feather {FEATHER}px; excludes outer socket shadow and panel specks',
        'reference': '.mw/specs/hud-eventi/refs/ref-eventi-panel-aperto-2026-11-26.jpg',
        'plan': 'PLAN-137',
    }, indent=2) + '\n')
    print(f'{OUT.relative_to(ROOT)} {out.size} sha256={sha}')

if __name__ == '__main__':
    main()

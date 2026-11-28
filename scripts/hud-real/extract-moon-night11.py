#!/usr/bin/env python3
"""Extract the Night 11 moon disc as a versioned runtime asset.

Deterministic crop from the baptized HUD reference; no generative fill and no
pixel invention. The runtime component already clips the layer to a circle, but
the asset keeps a real circular alpha so its corners cannot rectangularize over
the painted well/sky layers.
"""
from __future__ import annotations

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11.png'
SPEC_DIR = ROOT / '.mw/specs/hud-real/time'
RUNTIME = ROOT / 'public/assets/ui/hud-real/time/moon-night11-v1.webp'
MASTER = SPEC_DIR / 'moon-night11-extraction-v1.png'
RECIPE = SPEC_DIR / 'moon-night11-recipe-v1.json'
PROOF = ROOT / '.mw/runs/sp12-luna-time-20261127-devin/work/moon-night11-proof.png'

# Measured on the 1672×941 reference. The crop is 76×76 source px; its centre
# (118.5, 68.5) is the centre of the round moon seat. Radius 36.5 stops inside
# the painted gold bezel/ornaments, extracting only the night disc content.
CROP_BOX = (81, 31, 157, 107)
CENTER_IN_CROP = (37.5, 37.5)
SOURCE_RADIUS = 36.5
OUT_SIZE = 164
OUT_RADIUS = 79.0


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def circular_alpha(size: int, radius: float, supersample: int = 4) -> Image.Image:
    hi = size * supersample
    mask = Image.new('L', (hi, hi), 0)
    d = ImageDraw.Draw(mask)
    c = hi / 2
    r = radius * supersample
    d.ellipse((c - r, c - r, c + r, c + r), fill=255)
    return mask.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    src = Image.open(SRC).convert('RGBA')
    piece = src.crop(CROP_BOX).resize((OUT_SIZE, OUT_SIZE), Image.Resampling.LANCZOS)
    alpha = circular_alpha(OUT_SIZE, OUT_RADIUS)
    # Slightly feather the outermost pixel only; the disc must meet the runtime
    # circular clip like the previous moon asset, without showing square corners.
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.35))
    piece.putalpha(alpha)

    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    RUNTIME.parent.mkdir(parents=True, exist_ok=True)
    PROOF.parent.mkdir(parents=True, exist_ok=True)
    piece.save(MASTER)
    piece.save(RUNTIME, 'WEBP', lossless=True, quality=100, method=6)

    # Real-size legibility proof: slim diameter 59px and normal diameter 36px,
    # plus nearest-neighbour zooms, over the same deep-navy family as the well.
    bg = (3, 18, 28, 255)
    board = Image.new('RGBA', (620, 260), bg)
    d = ImageDraw.Draw(board)
    labels = [('slim 59px', 59), ('normal 36px', 36), ('slim ×4', 59), ('normal ×4', 36)]
    x_positions = [30, 130, 230, 410]
    for (label, diameter), x in zip(labels, x_positions):
        scaled = piece.resize((diameter, diameter), Image.Resampling.LANCZOS)
        zoom = 1 if '×4' not in label else 4
        shown = scaled.resize((diameter * zoom, diameter * zoom), Image.Resampling.NEAREST if zoom > 1 else Image.Resampling.LANCZOS)
        y = 55 if zoom == 1 else 35
        board.alpha_composite(shown, (x, y))
        d.text((x, 12), label, fill=(241, 216, 138, 255))
    d.text((30, 224), 'source crop 76×76 → circular alpha; sizes are runtime CSS diameters before HUD scale', fill=(210, 220, 225, 255))
    board.save(PROOF)

    recipe = {
        'id': 'moon-night11-v1',
        'source': {
            'path': str(SRC.relative_to(ROOT)),
            'sha256': sha256(SRC),
            'size': list(src.size),
            'authority': 'R-392 / PLAN-137 passo 4 — ref-hud-night-11.png battezzato dal Director',
        },
        'measurement': {
            'cropBox': list(CROP_BOX),
            'centerInCrop': list(CENTER_IN_CROP),
            'sourceRadiusPx': SOURCE_RADIUS,
            'note': 'radius stops inside the painted gold bezel; no overlapping astrolabe ornament enters the circular extraction',
        },
        'output': {
            'runtimePath': str(RUNTIME.relative_to(ROOT)),
            'masterPath': str(MASTER.relative_to(ROOT)),
            'size': [OUT_SIZE, OUT_SIZE],
            'alpha': 'circular, feathered edge; runtime also clips to border-radius 50%',
            'radiusPx': OUT_RADIUS,
            'runtimeSha256': sha256(RUNTIME),
            'masterSha256': sha256(MASTER),
        },
        'process': [
            'crop exact source pixels',
            'Lanczos resize 76×76 → 164×164',
            'apply circular alpha; no inpainting, cloning, generative fill, or drawn replacement',
        ],
        'runtimeSizesCssPx': {'slimDiameter': 59.0, 'normalDiameter': 36.0},
    }
    RECIPE.write_text(json.dumps(recipe, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps({'runtime': str(RUNTIME), 'sha256': recipe['output']['runtimeSha256'], 'proof': str(PROOF)}, indent=2))


if __name__ == '__main__':
    main()

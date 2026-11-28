#!/usr/bin/env python3
"""Extract the Night 11 narrator bust (R-392) from the baptised reference.

Deterministic recipe: source crop -> rembg/isnet foreground in matte+binary modes ->
hybrid alpha (opaque medallion core, matted outer hair/ornaments) -> measured negative
regions/despeckle -> candidate pieces + 2x production canvas. No generative inpainting:
every pixel comes from the approved reference; rembg is used only as a segmentation/cutout tool.
"""
from pathlib import Path
import hashlib
import json
import sys
import types

coverage = types.ModuleType("coverage")
coverage.types = types.SimpleNamespace(Tracer=object)  # numba/coverage py3.14 shim
sys.modules["coverage"] = coverage

import cv2
import numpy as np
from PIL import Image
from rembg import new_session, remove

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11.png'
SPEC_OUT = ROOT / '.mw/specs/hud-real/voce-night11'
ASSET_OUT = ROOT / 'public/assets/ui/hud-real/voce-night11'
WORK = ROOT / '.mw/runs/r392-voce-night11/work'

CROP = {'x': 0, 'y': 548, 'w': 370, 'h': 393}
PIECE_CROP = {'x': 0, 'y': 20, 'w': 300, 'h': 345}
PRODUCTION = {'w': 704, 'h': 806, 'designW': 352, 'designH': 403, 'asset2x': True}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def hybrid_cutout(crop: Image.Image) -> np.ndarray:
    session = new_session('isnet-general-use')
    matte = np.array(remove(crop, session=session, alpha_matting=True,
                            alpha_matting_foreground_threshold=240,
                            alpha_matting_background_threshold=20,
                            alpha_matting_erode_size=10).convert('RGBA'))
    binary = np.array(remove(crop, session=session).convert('RGBA'))
    h, w = matte.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    central = ((xx - 140) ** 2 / (134 ** 2) + (yy - 164) ** 2 / (138 ** 2) <= 1)
    ma = matte[:, :, 3].astype(np.float32)
    lo, hi = 70, 205
    ma = (np.clip((ma - lo) / (hi - lo), 0, 1) ** 1.3) * 255
    core = (binary[:, :, 3] > 0) & central
    alpha = np.where(core, 255, ma).astype(np.uint8)
    rgb = np.where(core[:, :, None], binary[:, :, :3], matte[:, :, :3])

    # Measured negative regions: foreground tree leaves at the top, island/sea noise
    # beyond the right rim, and cloud tail outside the signed ornament.
    alpha[(xx < 143) & (yy < 55)] = 0
    alpha[(xx > 267) & (yy < 215)] = 0
    alpha[xx > 290] = 0
    alpha[yy > 365] = 0

    # Despeckle isolated islands; keep the coronet tip even when separated by anti-aliasing.
    mask = (alpha > 12).astype('uint8')
    count, labels, stats, cents = cv2.connectedComponentsWithStats(mask, 8)
    keep = np.zeros_like(mask)
    for i in range(1, count):
        x, y, ww, hh, area = stats[i]
        cx, cy = cents[i]
        crown = (140 <= cx <= 160 and 20 <= cy <= 60)
        if area >= 24 or crown:
            keep[labels == i] = 1
    alpha = (alpha * keep).astype(np.uint8)
    return np.dstack([rgb, alpha])


def alpha_polygon(shape, points):
    mask = np.zeros(shape[:2], dtype=np.uint8)
    cv2.fillPoly(mask, [np.array(points, dtype=np.int32)], 255)
    return mask


def save_candidates(composite: np.ndarray) -> dict:
    SPEC_OUT.mkdir(parents=True, exist_ok=True)
    ASSET_OUT.mkdir(parents=True, exist_ok=True)
    comp = Image.fromarray(composite)
    comp.save(SPEC_OUT / 'voce-night11-composite-v1.png')

    alpha = composite[:, :, 3]
    # Region candidates. They are evidentiary extractions of the visible signed pieces;
    # the production bust uses the composite because the pieces overlap pictorially.
    arch_mask = np.zeros_like(alpha)
    yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]
    outer = ((xx - 140) ** 2 / (136 ** 2) + (yy - 164) ** 2 / (141 ** 2) <= 1)
    inner = ((xx - 140) ** 2 / (101 ** 2) + (yy - 164) ** 2 / (106 ** 2) <= 1)
    arch_mask[(outer & ~inner) | ((xx < 72) & (yy > 105) & (yy < 275))] = 255
    arch = composite.copy(); arch[:, :, 3] = np.minimum(alpha, arch_mask)
    Image.fromarray(arch).crop((0, 24, 292, 318)).save(SPEC_OUT / 'gold-arch-v1.png')

    drape_mask = alpha_polygon(alpha.shape, [(113,232),(204,232),(207,326),(159,360),(110,326)])
    drape = composite.copy(); drape[:, :, 3] = np.minimum(alpha, drape_mask)
    Image.fromarray(drape).crop((102, 218, 216, 368)).save(SPEC_OUT / 'tree-drape-v1.png')

    # Portrait region: head/hair/torso, retaining overlaps that are pictorially in front.
    portrait_mask = alpha_polygon(alpha.shape, [(0,92),(55,52),(145,50),(216,96),(221,188),(244,251),(205,330),(55,326),(0,270)])
    portrait = composite.copy(); portrait[:, :, 3] = np.minimum(alpha, portrait_mask)
    Image.fromarray(portrait).crop((0, 30, 248, 340)).save(SPEC_OUT / 'portrait-profile-crown-v1.png')

    # Production canvas: exact design aspect 352x403 at 2x, no text, no generative pixels.
    piece = comp.crop((PIECE_CROP['x'], PIECE_CROP['y'], PIECE_CROP['x'] + PIECE_CROP['w'], PIECE_CROP['y'] + PIECE_CROP['h']))
    scaled = piece.resize((700, PRODUCTION['h']), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (PRODUCTION['w'], PRODUCTION['h']), (0, 0, 0, 0))
    canvas.alpha_composite(scaled, (0, 0))
    prod = ASSET_OUT / 'bust-night11-v1.webp'
    canvas.save(prod, 'WEBP', lossless=True)
    return {
        'source': {'path': str(SRC.relative_to(ROOT)), 'sha256': sha256(SRC), 'size': [1672, 941]},
        'crop': CROP,
        'pieceCrop': PIECE_CROP,
        'production': PRODUCTION,
        'outputs': {
            'composite': str((SPEC_OUT / 'voce-night11-composite-v1.png').relative_to(ROOT)),
            'arch': str((SPEC_OUT / 'gold-arch-v1.png').relative_to(ROOT)),
            'drape': str((SPEC_OUT / 'tree-drape-v1.png').relative_to(ROOT)),
            'portrait': str((SPEC_OUT / 'portrait-profile-crown-v1.png').relative_to(ROOT)),
            'runtime': str(prod.relative_to(ROOT)),
        },
        'hashes': {
            'composite': sha256(SPEC_OUT / 'voce-night11-composite-v1.png'),
            'arch': sha256(SPEC_OUT / 'gold-arch-v1.png'),
            'drape': sha256(SPEC_OUT / 'tree-drape-v1.png'),
            'portrait': sha256(SPEC_OUT / 'portrait-profile-crown-v1.png'),
            'runtime': sha256(prod),
        },
    }


def main():
    WORK.mkdir(parents=True, exist_ok=True)
    src = Image.open(SRC).convert('RGB')
    crop = src.crop((CROP['x'], CROP['y'], CROP['x'] + CROP['w'], CROP['y'] + CROP['h']))
    crop.save(WORK / 'voce-src-crop.png')
    composite = hybrid_cutout(crop)
    Image.fromarray(composite).save(WORK / 'voce-night11-cutout.png')
    recipe = save_candidates(composite)
    recipe['segmentation'] = {
        'tool': 'rembg/isnet-general-use',
        'modes': ['alpha_matting(fg=240,bg=20,erode=10)', 'binary'],
        'hybrid': 'binary opaque medallion core inside ellipse center(140,164) radii(134,138); remapped matte outside (lo=70,hi=205,gamma=1.3)',
        'negativeRegions': ['x<143,y<55', 'x>267,y<215', 'x>290', 'y>365'],
        'despeckle': 'connected components area>=24, coronet tip preserved x140..160/y20..60',
        'note': 'no generative fill/inpaint; segmentation only',
    }
    (SPEC_OUT / 'extraction-recipe-v1.json').write_text(json.dumps(recipe, indent=2), encoding='utf-8')
    print(json.dumps({'ok': True, 'runtime': recipe['outputs']['runtime'], 'sha256': recipe['hashes']['runtime']}, indent=2))


if __name__ == '__main__':
    sys.exit(main())

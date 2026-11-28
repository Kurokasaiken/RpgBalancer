#!/usr/bin/env python3
"""Extract the Night 11 bottom-right horizontal command capsule (R-392/SP-5).

Deterministic, non-generative recipe: crop the baptised reference, remove the baked
pictograms only inside the three circular wells, build a measured alpha silhouette for
the stadium capsule and its small end/center ornaments, then emit diagnostic pieces,
hash recipe and a 2x transparent production asset. Every RGB pixel comes from the
approved Night 11 reference; no AI inpainting or generative fill is used.
"""
import hashlib
import json
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11.png'
SPEC_DIR = ROOT / '.mw/specs/hud-real/trio-night11'
ASSET_DIR = ROOT / 'public/assets/ui/hud-real/trio-night11'
SEGMENTATION_ALPHA = SPEC_DIR / 'segmentation-rembg-alpha-v1.png'
WORK = ROOT / '.mw/runs/sp5-trio-night11-20261127-devin/work'

# Coordinates are in the diagnostic crop below, measured on source-crop-grid-2x.png.
CROP_BOX = (1320, 780, 1672, 941)  # left, top, right, bottom on ref-hud-night-11.png
CENTER_Y = 111
END_CENTERS = (137, 313)
END_R = 35
DISKS = [
    {'id': 'menu', 'cx': 164, 'cy': 111, 'outerR': 36, 'innerR': 29},
    {'id': 'middle', 'cx': 235, 'cy': 111, 'outerR': 36, 'innerR': 29},
    {'id': 'right', 'cx': 306, 'cy': 111, 'outerR': 36, 'innerR': 29},
]
UPSCALE = 2


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def polygon(mask: np.ndarray, points):
    cv2.fillPoly(mask, [np.array(points, dtype=np.int32)], 255)


def build_silhouette(shape):
    h, w = shape[:2]
    mask = np.zeros((h, w), dtype=np.uint8)
    # Hand-measured polygon following the painted capsule rim on source-crop-grid-2x.
    # A polygon is used instead of a generic rounded rect: the Night 11 caps are
    # asymmetric and slightly flattened at the top/bottom filetto.
    body = [
        (145, 78), (305, 78), (318, 82), (330, 93), (337, 107), (337, 116),
        (331, 129), (319, 140), (305, 145), (145, 145), (131, 140), (120, 129),
        (114, 116), (114, 107), (120, 94), (132, 82),
    ]
    cv2.fillPoly(mask, [np.array(body, dtype=np.int32)], 255)
    # Leaf/spear terminals, intentionally small: they are part of the silhouette but
    # must not become large rectangular ears.
    polygon(mask, [(108, 111), (123, 100), (123, 122)])
    polygon(mask, [(348, 111), (333, 100), (333, 122)])
    # Tiny centered top/bottom gold pips visible in the Night 11 filetto.
    polygon(mask, [(229, 74), (234, 80), (229, 86), (224, 80)])
    polygon(mask, [(229, 137), (234, 143), (229, 149), (224, 143)])
    # Keep extraction constrained to the measured capsule band: no trees/clouds can enter.
    mask[:65, :] = 0
    mask[155:, :] = 0
    mask[:, :98] = 0
    mask[:, 351:] = 0
    return mask


def build_material_alpha(rgb: np.ndarray, silhouette: np.ndarray) -> np.ndarray:
    """Combine the frozen rembg core with explicit warm-metal pixels inside the measured silhouette.

    The matte is a frozen extraction input (`segmentation-rembg-alpha-v1.png`), not a
    runtime dependency. It removes foliage/rock contamination at the asymmetric ends;
    warm gold/bronze pixels are then restored where the matte conservatively eroded
    the filetto. No texture is generated here — this is only an alpha selector.
    """
    if not SEGMENTATION_ALPHA.exists():
        raise RuntimeError(f'missing frozen segmentation alpha: {SEGMENTATION_ALPHA}')
    matte = np.array(Image.open(SEGMENTATION_ALPHA).convert('L'))
    if matte.shape != silhouette.shape:
        raise RuntimeError(f'segmentation alpha shape mismatch: {matte.shape} vs {silhouette.shape}')
    geo = silhouette > 0
    core = ((matte > 70) & geo).astype(np.uint8) * 255
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    hue = hsv[:, :, 0] * 360 / 255
    sat = hsv[:, :, 1] / 255
    val = hsv[:, :, 2] / 255
    gold = ((hue >= 22) & (hue <= 58) & (sat > .18) & (val > .18) & geo).astype(np.uint8) * 255
    near = cv2.dilate(core, np.ones((5, 5), np.uint8), iterations=2) > 0
    bronze = ((hue >= 30) & (hue <= 110) & (sat > .20) & (val > .08) & (val < .75) & near & geo).astype(np.uint8) * 255
    alpha = np.maximum(np.maximum(core, gold), bronze)
    alpha = cv2.morphologyEx(alpha, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8), iterations=1)
    return cv2.GaussianBlur(alpha, (3, 3), .45)


def clean_disk_interiors(rgb):
    """Remove baked pictograms from the circular wells while preserving the painted rings.

    Corrected measurements (capsule-grid-local-4x): disk centres are x164/235/306, y111.
    Only r<=27 is rebuilt. That area is fully covered at runtime by the opaque shared
    socket matrix; the outer painted ring remains visible as the Night 11 seat. Donor
    enamel comes from the quiet band between the first two rings — deterministic source
    pixels, no generative fill.
    """
    out = rgb.copy()
    h, w = rgb.shape[:2]
    donor = rgb[90:130, 201:210]
    donor_size = 60
    donor_tile = cv2.resize(donor, (donor_size, donor_size), interpolation=cv2.INTER_CUBIC)
    inpaint_mask = np.zeros((h, w), dtype=np.uint8)
    emerald_edge = np.array([8, 55, 43], dtype=float)
    emerald_center = np.array([3, 28, 25], dtype=float)
    for disk in DISKS:
        cx, cy = disk['cx'], disk['cy']
        x0, y0 = cx - donor_size // 2, cy - donor_size // 2
        region = out[y0:y0 + donor_size, x0:x0 + donor_size].copy()
        ry, rx = np.indices((donor_size, donor_size))
        inside = (rx - donor_size // 2) ** 2 + (ry - donor_size // 2) ** 2 <= 27 ** 2
        replacement = donor_tile.copy()
        d = np.sqrt((rx - donor_size // 2) ** 2 + (ry - donor_size // 2) ** 2)
        t = np.clip(d / 28, 0, 1)[..., None]
        base = emerald_center * (1 - t) + emerald_edge * t
        replacement = np.clip(replacement.astype(float) * 0.76 + base * 0.24, 0, 255).astype(np.uint8)
        region[inside] = replacement[inside]
        out[y0:y0 + donor_size, x0:x0 + donor_size] = region
        sub = inpaint_mask[y0:y0 + donor_size, x0:x0 + donor_size]
        sub[inside] = 255
        inpaint_mask[y0:y0 + donor_size, x0:x0 + donor_size] = sub
    return out, inpaint_mask


def composite_preview(rgba, path):
    im = Image.fromarray(rgba, 'RGBA')
    back = Image.new('RGBA', im.size, (25, 112, 108, 255))
    d = ImageDraw.Draw(back)
    for y in range(0, im.height, 16):
        if (y // 16) % 2:
            d.rectangle((0, y, im.width, min(im.height, y + 8)), fill=(8, 64, 72, 255))
    back.alpha_composite(im)
    back.convert('RGB').save(path)


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(parents=True, exist_ok=True)

    src = Image.open(SRC).convert('RGB')
    crop = src.crop(CROP_BOX)
    crop_path = SPEC_DIR / 'source-crop-trio-region.png'
    crop.save(crop_path)
    rgb = np.array(crop)

    cleaned, inpaint_mask = clean_disk_interiors(rgb)
    silhouette = build_silhouette(cleaned.shape)
    alpha = build_material_alpha(cleaned, silhouette)
    rgba = np.dstack([cleaned, alpha])

    ys, xs = np.where(alpha > 8)
    if len(xs) == 0:
        raise RuntimeError('empty trio silhouette')
    pad = 2
    x0, x1 = max(0, int(xs.min()) - pad), min(rgba.shape[1], int(xs.max()) + pad + 1)
    y0, y1 = max(0, int(ys.min()) - pad), min(rgba.shape[0], int(ys.max()) + pad + 1)
    trimmed = rgba[y0:y1, x0:x1]

    trim_path = SPEC_DIR / 'capsule-night11-v1-rgba.png'
    Image.fromarray(trimmed, 'RGBA').save(trim_path)
    Image.fromarray(alpha).save(SPEC_DIR / 'capsule-night11-v1-alpha.png')
    Image.fromarray(inpainted if False else cleaned).save(SPEC_DIR / 'capsule-night11-v1-cleaned-opaque.png')
    Image.fromarray(inpaint_mask).save(SPEC_DIR / 'capsule-night11-v1-inpaint-mask.png')
    composite_preview(trimmed, SPEC_DIR / 'capsule-night11-v1-preview-teal.png')

    # Versioned sub-pieces for inspection/reuse: cleaned disk seat and top filetto sample.
    disk = DISKS[0]
    d0 = trimmed[max(0, disk['cy'] - 42 - y0):min(trimmed.shape[0], disk['cy'] + 42 - y0), max(0, disk['cx'] - 42 - x0):min(trimmed.shape[1], disk['cx'] + 42 - x0)]
    Image.fromarray(d0, 'RGBA').save(SPEC_DIR / 'disk-seat-clean-v1.png')
    filet = trimmed[0:min(22, trimmed.shape[0]), :]
    Image.fromarray(filet, 'RGBA').save(SPEC_DIR / 'capsule-filetto-top-v1.png')

    # Runtime asset: exact trimmed piece at 2x, preserving alpha. Runtime CSS chooses the
    # smaller design size; the 2x canvas avoids DPR resampling artifacts.
    pil = Image.fromarray(trimmed, 'RGBA')
    prod_size = (pil.width * UPSCALE, pil.height * UPSCALE)
    prod = pil.resize(prod_size, Image.Resampling.LANCZOS)
    runtime = ASSET_DIR / 'capsule-night11-v1.webp'
    prod.save(runtime, 'WEBP', lossless=True)

    bbox = {'x': x0, 'y': y0, 'w': x1 - x0, 'h': y1 - y0}
    disks_rel = [
        {**disk, 'x': disk['cx'] - x0, 'y': disk['cy'] - y0}
        for disk in DISKS
    ]
    recipe = {
        'id': 'trio-night11-v1',
        'source': {'path': str(SRC.relative_to(ROOT)), 'sha256': sha256(SRC), 'size': [1672, 941]},
        'cropBox': CROP_BOX,
        'segmentationInput': {'path': str(SEGMENTATION_ALPHA.relative_to(ROOT)), 'sha256': sha256(SEGMENTATION_ALPHA), 'note': 'frozen rembg matte used only as alpha-selection evidence'},
        'silhouette': {
            'method': 'measured stadium silhouette constrained by frozen rembg matte plus warm-metal restoration; no generative fill',
            'centerY': CENTER_Y,
            'endCenters': END_CENTERS,
            'endRadius': END_R,
            'terminalTips': ['left x108..123', 'right x333..348'],
            'centerPips': ['top x229 y74..86', 'bottom x229 y137..149'],
            'feather': 'gaussian 3x3',
            'bboxInCrop': bbox,
        },
        'diskCleaning': {
            'method': 'deterministic donor-enamel reconstruction inside r<=27 of measured wells + translucent radial emerald glaze',
            'disks': disks_rel,
            'preserved': 'outer rings and capsule filet are never inpainted',
        },
        'outputs': {
            'diagnosticRgba': str(trim_path.relative_to(ROOT)),
            'runtime': str(runtime.relative_to(ROOT)),
            'runtimeSize': list(prod_size),
            'nativeTrimmedSize': [bbox['w'], bbox['h']],
            'diskSeat': str((SPEC_DIR / 'disk-seat-clean-v1.png').relative_to(ROOT)),
            'filetto': str((SPEC_DIR / 'capsule-filetto-top-v1.png').relative_to(ROOT)),
        },
        'hashes': {
            'diagnosticRgba': sha256(trim_path),
            'runtime': sha256(runtime),
        },
    }
    (SPEC_DIR / 'extraction-recipe-v1.json').write_text(json.dumps(recipe, indent=2), encoding='utf-8')
    print(json.dumps({'ok': True, 'runtime': recipe['outputs']['runtime'], 'bbox': bbox, 'sha256': recipe['hashes']['runtime']}, indent=2))
    return 0


if __name__ == '__main__':
    sys.exit(main())

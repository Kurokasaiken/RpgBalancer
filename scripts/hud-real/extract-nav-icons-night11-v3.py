#!/usr/bin/env python3
"""Extract corrected Night 11 navbar pictograms as transparent icons v3.

v2 dropped any bright connected component whose centroid sat above the seat centre.
That heuristic removed ring sparks, but it also removed the central head of the
roster pictogram: the live icon was literally a headless central figure. v3 keeps
the extraction non-generative, restricts the sampling radius instead, and applies
no vertical veto.
"""
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11.png'
CROP_BOX = (390, 710, 1285, 941)
SPEC_DIR = ROOT / '.mw/specs/hud-real/nav-icons-night11-v3'
ICON_DIR = ROOT / 'public/assets/ui/hud-real/nav/icons-night11-v3'
SEATS = [
    {'id': 'village', 'cx': 252.5, 'cy': 148.5, 'sampleRadius': 24},
    {'id': 'map', 'cx': 334.5, 'cy': 159.5, 'sampleRadius': 24},
    {'id': 'roster', 'cx': 560.5, 'cy': 159.5, 'sampleRadius': 24},
    {'id': 'stash', 'cx': 639.5, 'cy': 150.5, 'sampleRadius': 24},
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def extract_icon(rgb: np.ndarray, seat: dict) -> tuple[np.ndarray, dict]:
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255
    yy, xx = np.indices(rgb.shape[:2])
    cx, cy, radius = seat['cx'], seat['cy'], seat['sampleRadius']
    dx, dy = xx - cx, yy - cy
    distance = np.sqrt(dx * dx + dy * dy)
    warm_light = (V >= .34) & (((H >= 12) & (H <= 72) & (S >= .12)) | ((S < .28) & (V >= .48)))
    mask = ((distance <= radius) & warm_light).astype(np.uint8) * 255

    # Keep connected pictogram fragments near the centre. Unlike v2 there is no
    # upper-half rejection: the roster central head legitimately sits there.
    n, cc, stats, centroids = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), connectivity=8)
    keep = np.zeros_like(mask)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < 2:
            continue
        cdx, cdy = centroids[i][0] - cx, centroids[i][1] - cy
        if cdx * cdx + cdy * cdy <= (radius - 1) ** 2:
            keep[cc == i] = 255
    mask = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1)
    alpha = cv2.GaussianBlur(mask, (3, 3), 0)

    size = 64
    x0, y0 = int(cx - size / 2), int(cy - size / 2)
    icon = np.dstack([rgb[y0:y0 + size, x0:x0 + size], alpha[y0:y0 + size, x0:x0 + size]])
    ys, xs = np.where(icon[..., 3] > 20)
    if not len(xs):
        raise RuntimeError(f'no pictogram alpha extracted for {seat["id"]}')
    pad = 4
    xa, xb = max(0, xs.min() - pad), min(size, xs.max() + pad + 1)
    ya, yb = max(0, ys.min() - pad), min(size, ys.max() + pad + 1)
    crop_icon = icon[ya:yb, xa:xb]
    scale = min(88 / max(xb - xa, 1), 88 / max(yb - ya, 1))
    nw, nh = max(1, round((xb - xa) * scale)), max(1, round((yb - ya) * scale))
    crop_icon = cv2.resize(crop_icon, (nw, nh), interpolation=cv2.INTER_LANCZOS4)
    canvas = np.zeros((96, 96, 4), dtype=np.uint8)
    ox, oy = (96 - nw) // 2, (96 - nh) // 2
    canvas[oy:oy + nh, ox:ox + nw] = crop_icon
    return canvas, {
        'sampleRadius': radius,
        'sourceCrop': [int(x0), int(y0), int(x0 + size), int(y0 + size)],
        'contentCrop': [int(xa), int(ya), int(xb), int(yb)],
        'canvasContent': [int(ox), int(oy), int(ox + nw), int(oy + nh)],
        'alphaPixels': int((canvas[..., 3] > 20).sum()),
    }


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    source = Image.open(SRC).convert('RGB')
    crop = source.crop(CROP_BOX)
    crop.save(SPEC_DIR / 'source-crop-navbar-region.png')
    rgb = np.array(crop)

    outputs = {}
    for seat in SEATS:
        icon, meta = extract_icon(rgb, seat)
        path = ICON_DIR / f"{seat['id']}.webp"
        Image.fromarray(icon, 'RGBA').save(path, 'WEBP', quality=95, method=6)
        outputs[seat['id']] = {
            'path': str(path.relative_to(ROOT)),
            'sha256': sha256(path),
            **meta,
        }

    cell = 112
    sheet = Image.new('RGBA', (cell * 4, cell), (4, 22, 20, 255))
    for i, seat in enumerate(SEATS):
        im = Image.open(ROOT / outputs[seat['id']]['path']).convert('RGBA').resize((96, 96))
        sheet.alpha_composite(im, (cell * i + 8, 8))
    sheet_path = SPEC_DIR / 'icons-contact-sheet.png'
    sheet.convert('RGB').save(sheet_path)

    recipe = {
        'id': 'nav-icons-night11-v3',
        'source': str(SRC.relative_to(ROOT)),
        'source_sha256': sha256(SRC),
        'crop_box': CROP_BOX,
        'fix': 'remove v2 upper-ring-fragment vertical veto that discarded the roster central head; constrain sample radius instead',
        'outputs': outputs,
        'contact_sheet': str(sheet_path.relative_to(ROOT)),
    }
    (SPEC_DIR / 'recipe.json').write_text(json.dumps(recipe, indent=2, ensure_ascii=False))
    print(json.dumps({'outputs': outputs, 'contact_sheet': recipe['contact_sheet']}, indent=2))


if __name__ == '__main__':
    main()

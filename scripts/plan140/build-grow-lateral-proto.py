#!/usr/bin/env python3
"""Director 2026-12-01: grow ONLY non-continental land (islands, archipelagos,
corner cliffs) in place around own centroids, coastal sea glued; continent and
open sea pixel-identical. Extended canvas (+560 sides, +200 top, PLAN-135 apron
measures) so pieces can grow past the old border into the zoom-out margins.
Apron base fill = edge replication (mockup only) — the eye judges composition.
"""
import json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
W, H = 2752, 1536

def load(p):
    return np.array(Image.open(p))

def over(dst, src_rgb, src_a):
    a = src_a[..., None]
    dst[...] = dst * (1 - a) + src_rgb * a
    return dst

def build(scale, mx, my, out_dir, halo=60, feather=18):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    base = load(BASE / 'layers/base_flat.nocanopy.v2.webp')[..., :3].astype(np.float32)
    mare = load(BASE / 'layers/Mare.v2.webp').astype(np.float32)
    canonical = base.copy()
    a = mare[..., 3:4] / 255.0
    canonical[:] = canonical * (1 - a) + mare[..., :3] * a

    land = load(BASE / 'masks/land_mask.webp')
    land = (land[..., 3] if land.ndim == 3 else land) > 128

    W2, H2 = W + 2 * mx, H + my
    # extended canvas: canonical pasted at (mx, my), apron = edge replication
    ext = np.zeros((H2, W2, 3), np.float32)
    ext[my:my + H, mx:mx + W] = canonical
    if my > 0:
        ext[:my, mx:mx + W] = canonical[0:1]  # top strip = first row
    if mx > 0:
        ext[:, :mx] = ext[:, mx:mx + 1]       # left = first col
        ext[:, mx + W:] = ext[:, mx + W - 1:mx + W]  # right = last col

    # land components on the ORIGINAL canvas; continent = largest -> excluded
    n, lab, stats, cents = cv2.connectedComponentsWithStats(
        cv2.dilate(land.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.uint8), 8)
    biggest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    comp = ext.copy()
    grown_any = np.zeros((H2, W2), bool)
    order = sorted((i for i in range(1, n) if i != biggest),
                   key=lambda i: -stats[i, cv2.CC_STAT_AREA])
    pieces = 0
    for i in order:
        if stats[i, cv2.CC_STAT_AREA] < 40:
            continue
        cx, cy = cents[i]
        cx2, cy2 = cx + mx, cy + my  # centroid in extended coords
        cm = (lab == i) & land
        cm2 = np.zeros((H2, W2), bool)
        cm2[my:my + H, mx:mx + W] = cm
        land2 = np.zeros((H2, W2), bool)
        land2[my:my + H, mx:mx + W] = land
        cdist = cv2.distanceTransform((~cm2).astype(np.uint8), cv2.DIST_L2, 5)
        ca = np.clip((halo - cdist) / feather, 0, 1).astype(np.float32)
        ca[cm2] = 1.0
        other = land2 & ~cm2
        odist = cv2.distanceTransform((~other).astype(np.uint8), cv2.DIST_L2, 5)
        ca[cdist > odist] = 0.0
        # never grow INTO the continent's own coastal water: zero alpha where
        # continent coast is nearer than open-sea feather reach... (continent is
        # 'other' already, so its land is protected; its water is not — accepted
        # seam risk, flagged in the report)
        # never sample outside the original painting
        valid = np.zeros((H2, W2), bool)
        valid[my:my + H, mx:mx + W] = True
        ca[~valid] = 0.0
        if ca.max() <= 0:
            continue
        Ml = np.array([[scale, 0, cx2 - cx2 * scale], [0, scale, cy2 - cy2 * scale]], np.float32)
        wca = cv2.warpAffine(ca, Ml, (W2, H2), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        wr = cv2.warpAffine(ext * ca[..., None], Ml, (W2, H2), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        safew = np.maximum(wca, 1e-4)[..., None]
        wrgb = np.clip(wr / safew, 0, 255)
        over(comp, wrgb, np.clip(wca, 0, 1))
        grown_any |= wca > 0.5
        pieces += 1

    comp8 = np.clip(comp, 0, 255).astype(np.uint8)
    Image.fromarray(comp8).save(out / 'composite-ext.png')
    # crop back the original canvas region for comparison with canonical
    crop = comp8[my:my + H, mx:mx + W]
    Image.fromarray(crop).save(out / 'composite-inner.png')
    Image.fromarray(np.clip(canonical, 0, 255).astype(np.uint8)).save(out / 'canonical.png')
    # diff inside the original canvas: how much of the continent zone changed
    diff = np.abs(crop.astype(np.float32) - np.clip(canonical, 0, 255)).mean(axis=2)
    changed = float((diff > 2).mean()) * 100
    # apron coverage: fraction of apron pixels painted by grown pieces vs edge-replicate
    apron = np.ones((H2, W2), bool)
    apron[my:my + H, mx:mx + W] = False
    cover = float((grown_any & apron).sum() / max(apron.sum(), 1)) * 100
    (out / 'provenance.json').write_text(json.dumps({
        'method': 'lateral-only in-place growth, coast glued, extended canvas',
        'scale': scale, 'margins': [mx, my], 'halo': halo, 'feather': feather,
        'pieces': pieces, 'innerChangedPct': round(changed, 1), 'apronCoverPct': round(cover, 1),
    }, indent=2))
    print(json.dumps({'out': str(out), 'pieces': pieces, 'innerChangedPct': round(changed, 1), 'apronCoverPct': round(cover, 1)}))

if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('--scale', type=float, default=1.3)
    ap.add_argument('--mx', type=int, default=560)
    ap.add_argument('--my', type=int, default=200)
    ap.add_argument('--out-dir', required=True)
    a = ap.parse_args()
    build(a.scale, a.mx, a.my, a.out_dir)

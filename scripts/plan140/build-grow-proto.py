#!/usr/bin/env python3
"""Inverse-direction prototype (Director, 2026-12-01): instead of shrinking the
continent, GROW land pieces WITH their coastal water glued on — land+coast as
one piece per landmass — over the untouched canonical sea. Growing covers sea
instead of vacating it; coast correspondence inside each piece is automatic.
Measures residual holes (vacated land still visible). Offline run only.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
W, H = 2752, 1536


def load(path):
    return np.array(Image.open(path))


def over(dst, src_rgb, src_a):
    a = src_a[..., None]
    dst[...] = dst * (1 - a) + src_rgb * a
    return dst


def build(pivot, scale, dy, out_dir, halo=60, feather=18, mode='global'):
    import types
    args = types.SimpleNamespace(mode=mode)
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    base = load(BASE / 'layers/base_flat.nocanopy.v2.webp')[..., :3].astype(np.float32)
    mare = load(BASE / 'layers/Mare.v2.webp').astype(np.float32)
    canonical = base.copy()
    a = mare[..., 3:4] / 255.0
    canonical[:] = canonical * (1 - a) + mare[..., :3] * a

    land = load(BASE / 'masks/land_mask.webp')
    land = (land[..., 3] if land.ndim == 3 else land) > 128
    # foreground occupies bottom corners — its land stays fixed, exclude from growth
    fg = load(BASE / 'layers/Foreground.webp').astype(np.float32)
    fh = fg.shape[0]
    fg_a = np.zeros((H, W), np.float32)
    fg_a[H - fh:, :W] = fg[..., 3] / 255.0
    fg_zone = fg_a > 0.05

    grow_land = land & ~fg_zone
    fg_rgb = np.zeros((H, W, 3), np.float32)
    fg_rgb[H - fh:, :W] = fg[..., :3]

    # piece layer = land + coastal water halo glued (canonical pixels), feathered edge
    dil = cv2.dilate(grow_land.astype(np.uint8),
                     cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (halo * 2 + 1,) * 2)) > 0
    piece_mask = dil & ~fg_zone
    dist = cv2.distanceTransform((~grow_land).astype(np.uint8), cv2.DIST_L2, 5)
    alpha = np.clip((halo - dist) / feather, 0, 1)
    alpha[grow_land] = 1.0
    alpha[~piece_mask] = 0.0

    piece_rgb = canonical * alpha[..., None]

    if args.mode == 'inplace':
        # every landmass grows about its OWN centroid: the grown copy always
        # covers the original completely — no vacated land, no duplication.
        n, lab, stats, cents = cv2.connectedComponentsWithStats(
            cv2.dilate(grow_land.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.uint8), 8)
        comp = canonical.copy()
        grown_cover = np.zeros((H, W), bool)
        order = sorted(range(1, n), key=lambda i: -stats[i, cv2.CC_STAT_AREA])
        acc_rgb = np.zeros_like(canonical)
        acc_a = np.zeros((H, W), np.float32)
        for i in order:
            if stats[i, cv2.CC_STAT_AREA] < 40:
                continue
            cx, cy = cents[i]
            cm = (lab == i) & grow_land
            # component halo: piece pixels belonging to this landmass
            cdist = cv2.distanceTransform((~cm).astype(np.uint8), cv2.DIST_L2, 5)
            ca = np.clip((halo - cdist) / feather, 0, 1)
            ca[cm] = 1.0
            # exclude halo pixels owned by a nearer other landmass
            other = grow_land & ~cm
            odist = cv2.distanceTransform((~other).astype(np.uint8), cv2.DIST_L2, 5)
            ca[cdist > odist] = 0.0
            ca[fg_zone] = 0.0  # never sample the Foreground strip: canonical is empty there
            if ca.max() <= 0:
                continue
            Ml = np.array([[scale, 0, cx - cx * scale], [0, scale, cy - cy * scale + dy]], np.float32)
            wca = cv2.warpAffine(ca.astype(np.float32), Ml, (W, H), flags=cv2.INTER_LINEAR,
                                 borderMode=cv2.BORDER_CONSTANT)
            wr = cv2.warpAffine(canonical * ca[..., None], Ml, (W, H), flags=cv2.INTER_LINEAR,
                                borderMode=cv2.BORDER_CONSTANT)
            safew = np.maximum(wca, 1e-4)[..., None]
            wrgb = np.clip(wr / safew, 0, 255)
            over(comp, wrgb, np.clip(wca, 0, 1))
            grown_cover |= wca > 0.5
        comp[:] = comp * (1 - fg_a[..., None]) + fg_rgb * fg_a[..., None]
        holes = grow_land & ~grown_cover & ~fg_zone
        hole_px = int(holes.sum())
        comp8 = np.clip(comp, 0, 255).astype(np.uint8)
        canon8 = np.clip(canonical, 0, 255).astype(np.uint8)
        Image.fromarray(comp8).save(out / 'composite.png')
        Image.fromarray(canon8).save(out / 'canonical.png')
        diag = np.zeros((H, W, 3), np.uint8)
        diag[grown_cover] = (60, 160, 255)
        diag[holes] = (255, 40, 200)
        Image.fromarray(diag).save(out / 'diag-coverage.png')
        (out / 'provenance.json').write_text(json.dumps({
            'method': 'in-place growth per landmass, coast glued, sea untouched',
            'scale': scale, 'dy': dy, 'halo': halo, 'feather': feather, 'holePx': hole_px,
        }, indent=2))
        print(json.dumps({'out': str(out), 'holePx': hole_px}))
        return

    # global scale about pivot + dy
    px, py = pivot
    M = np.array([[scale, 0, px - px * scale], [0, scale, py - py * scale + dy]], np.float32)
    wa = cv2.warpAffine(alpha.astype(np.float32), M, (W, H), flags=cv2.INTER_LINEAR,
                        borderMode=cv2.BORDER_CONSTANT)
    num = cv2.warpAffine(piece_rgb, M, (W, H), flags=cv2.INTER_LINEAR,
                         borderMode=cv2.BORDER_CONSTANT)
    safe = np.maximum(wa, 1e-4)[..., None]
    wrgb = np.clip(num / safe, 0, 255)

    comp = canonical.copy()
    over(comp, wrgb, np.clip(wa, 0, 1))
    # foreground back on top, unchanged
    comp[:] = comp * (1 - fg_a[..., None]) + fg_rgb * fg_a[..., None]

    # --- measurements ---
    # holes: canonical land (minus fg) still visible = not covered by grown pieces
    covered = wa > 0.5
    holes = grow_land & ~covered & ~fg_zone
    # vacated visible-land test on final comp: pixels where comp still equals canonical land
    hole_px = int(holes.sum())
    comp8 = np.clip(comp, 0, 255).astype(np.uint8)
    canon8 = np.clip(canonical, 0, 255).astype(np.uint8)
    Image.fromarray(comp8).save(out / 'composite.png')
    Image.fromarray(canon8).save(out / 'canonical.png')
    diag = np.zeros((H, W, 3), np.uint8)
    diag[covered] = (60, 160, 255)
    diag[holes] = (255, 40, 200)
    Image.fromarray(diag).save(out / 'diag-coverage.png')
    (out / 'provenance.json').write_text(json.dumps({
        'method': 'grow land+coast glued over untouched sea',
        'pivot': list(pivot), 'scale': scale, 'dy': dy, 'halo': halo, 'feather': feather,
        'holePx': hole_px,
    }, indent=2))
    print(json.dumps({'out': str(out), 'holePx': hole_px}))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--pivot', default='1376,768')
    ap.add_argument('--scale', type=float, default=1.1)
    ap.add_argument('--dy', type=float, default=0.0)
    ap.add_argument('--out-dir', required=True)
    ap.add_argument('--mode', default='global', choices=['global', 'inplace'])
    args = ap.parse_args()
    px, py = [float(v) for v in args.pivot.split(',')]
    build((px, py), args.scale, args.dy, args.out_dir, mode=args.mode)

#!/usr/bin/env python3
"""Sea-warp prototype (Director idea, 2026-12-01): warp the WHOLE canonical sea
with the same continent transform (s=0.91 about centre, dy=+75), then paste the
canonical sea back around the unmoved landmasses (islands, corner masses) and
in the border frame the contraction leaves uncovered. Residual gaps are filled
by inpainting in deep water. Offline run only — nothing touches public/.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
CAND = ROOT / '.mw/specs/mappa2-apron/r400-cand-s0.91c'
OUT = ROOT / '.mw/runs/plan140/sea-warp-proto'
W, H = 2752, 1536
CX, CY, S, DY = 1376.0, 768.0, 0.91, 75.0

PIECES = ('layer-continent.png', 'layer-left-corner.png', 'layer-right-corner.png')
FG_PIECES = ('layer-foreground-left-corner.png', 'layer-foreground-right-corner.png')


def load(path):
    return np.array(Image.open(path))


def over(dst, src_rgba):
    a = src_rgba[..., 3:4].astype(np.float32) / 255.0
    dst[...] = dst * (1 - a) + src_rgba[..., :3].astype(np.float32) * a
    return dst


def warp_premult(rgb, alpha, M):
    a = cv2.warpAffine(alpha.astype(np.float32), M, (W, H), flags=cv2.INTER_AREA,
                       borderMode=cv2.BORDER_CONSTANT)
    num = cv2.warpAffine(rgb.astype(np.float32) * alpha[..., None], M, (W, H),
                         flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    safe = np.maximum(a, 1e-4)[..., None]
    return np.clip(num / safe, 0, 255), np.clip(a, 0, 1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--halo-radius', type=float, default=130.0,
                    help='distanza dalla terra ferma entro cui il mare canonico vince sul warp')
    ap.add_argument('--feather', type=float, default=16.0)
    ap.add_argument('--out-dir', default=str(OUT))
    args = ap.parse_args()
    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)

    # --- canonical composite (v2, what /game shows) ---
    base = load(BASE / 'layers/base_flat.nocanopy.v2.webp')[..., :3].astype(np.float32)
    mare = load(BASE / 'layers/Mare.v2.webp').astype(np.float32)
    sea_a = mare[..., 3] / 255.0
    canonical = base.copy()
    over(canonical, mare)

    # --- warp the whole visible sea with the continent transform ---
    # NOTE: Mare.v2 alpha covers only part of the visible sea — the rest is
    # painted inside base_flat itself. The semantic sea_mask is the real extent.
    M = np.array([[S, 0, CX - CX * S], [0, S, CY - CY * S + DY]], np.float32)
    smask = load(BASE / 'masks/sea_mask.webp')
    smask = ((smask[..., 3] if smask.ndim == 3 else smask) > 128).astype(np.float32)
    sea_a = smask  # visible-sea extent for warp + canonical authority
    sea_rgb = canonical * sea_a[..., None]
    wsea_rgb, wsea_a = warp_premult(sea_rgb, sea_a, M)

    # --- unmoved land = every land component except the biggest (continent) ---
    land = load(BASE / 'masks/land_mask.webp')
    land = (land[..., 3] if land.ndim == 3 else land) > 128
    n, lab, stats, _ = cv2.connectedComponentsWithStats(land.astype(np.uint8), 8)
    big = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    unmoved = land & (lab != big)
    # distance from unmoved land, on the sea side
    dist_unmoved = cv2.distanceTransform((~unmoved).astype(np.uint8), cv2.DIST_L2, 5)
    z = np.clip((args.halo_radius - dist_unmoved) / max(args.feather, 1.0), 0, 1)
    z = cv2.GaussianBlur(z, (0, 0), args.feather / 2.5)

    # frame: where the contraction does not cover the canvas, canonical deep sea fills in
    wones = cv2.warpAffine(np.ones((H, W), np.float32), M, (W, H), flags=cv2.INTER_AREA,
                           borderMode=cv2.BORDER_CONSTANT)
    zframe = np.clip((0.55 - wones) / 0.2, 0, 1)
    ztotal = np.maximum(z, zframe)

    # --- blend: canonical authority A, warp authority B ---
    A = sea_a * ztotal                  # canonical wins near unmoved land + frame
    B = wsea_a * (1 - ztotal)           # warped sea everywhere else
    total = A + B
    cov = total > 0.30
    sea_final = np.zeros_like(canonical)
    nz = total > 1e-4
    sea_final[nz] = (canonical[nz] * A[nz, None] + wsea_rgb[nz] * B[nz, None]) / total[nz, None]

    # --- sea needed in the final composition = not covered by land pieces / fg ---
    cover = np.zeros((H, W), np.float32)
    pieces = []
    for name in PIECES + FG_PIECES:
        piece = load(CAND / name).astype(np.float32)
        pieces.append(piece)
        cover = np.maximum(cover, piece[..., 3] / 255.0)
    needed = cover < 0.985  # semi-transparent halo water must have correct sea beneath
    gap = needed & ~cov
    gap_px = int(gap.sum())

    # --- fill residual gaps: diffusion + nearest-texture inpaint (deep water) ---
    fill_note = 'none'
    if gap_px:
        # harmonic diffusion only: telea smears bright coast colours into deep
        # water; diffusion keeps the local colour family, just flat.
        small = cv2.resize(sea_final, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
        valid = cv2.resize((cov & ~gap).astype(np.uint8), (W // 8, H // 8),
                           interpolation=cv2.INTER_AREA) > 0.5
        diff = small.copy()
        diff[~valid] = small[valid].mean(axis=0)
        for _ in range(600):
            blur = cv2.GaussianBlur(diff, (0, 0), 1.2)
            diff[~valid] = blur[~valid]
        diff = cv2.resize(diff, (W, H), interpolation=cv2.INTER_CUBIC)
        # micro-texture: high-frequency residual borrowed from nearby covered sea,
        # so the fill is not dead-flat against the painted waves around it
        hf_src = sea_final - cv2.GaussianBlur(sea_final, (0, 0), 6)
        hf_small = cv2.resize(hf_src, (W // 8, H // 8), interpolation=cv2.INTER_AREA)
        hf_valid = cv2.resize((cov & ~gap).astype(np.float32), (W // 8, H // 8),
                              interpolation=cv2.INTER_AREA)
        hf_w = np.maximum(hf_valid, 1e-3)[..., None]
        hf_norm = np.clip(hf_small / hf_w, -30, 30)
        hf_diff = hf_norm.copy()
        hf_diff[~(hf_valid[..., 0] > 0.5)] = 0
        for _ in range(300):
            blur = cv2.GaussianBlur(hf_diff, (0, 0), 1.0)
            hf_diff[~(hf_valid[..., 0] > 0.5)] = blur[~(hf_valid[..., 0] > 0.5)]
        hf_up = cv2.resize(hf_diff, (W, H), interpolation=cv2.INTER_CUBIC)
        sea_final[gap] = np.clip(diff[gap] + hf_up[gap] * 0.8, 0, 255)
        fill_note = f'diffusion+hf, gap px {gap_px}'

    # --- composite: base + sea + pieces + foreground ---
    comp = canonical.copy()
    sea_zone = cov | gap
    comp[sea_zone] = sea_final[sea_zone]
    for piece in pieces:
        over(comp, piece)
    comp8 = np.clip(comp, 0, 255).astype(np.uint8)
    canon8 = np.clip(canonical, 0, 255).astype(np.uint8)

    Image.fromarray(comp8).save(out / 'composite.png')
    Image.fromarray(canon8).save(out / 'canonical.png')

    # --- diagnostics ---
    diag = np.zeros((H, W, 3), np.uint8)
    diag[z > 0.5] = (255, 200, 60)      # paste-back canonical zone
    diag[(B > A) & (B > 0.3)] = (60, 160, 255)   # warped sea zone
    diag[gap] = (255, 40, 200)          # inpainted gaps
    Image.fromarray(diag).save(out / 'diag-ownership.png')

    # --- comparison board: stacked full maps + 2x zoom crops grid ---
    def crop(img, x, y, s=560):
        return img[y:y + s // 2, x:x + s]

    spots = {
        'north-peaks-coast': (1050, 60),
        'east-channel': (1900, 620),
        'sw-islands': (240, 950),
        'nw-archipelago': (60, 40),
    }
    scale = 0.5
    full_c = cv2.resize(canon8, (int(W * scale), int(H * scale)), interpolation=cv2.INTER_AREA)
    full_p = cv2.resize(comp8, (int(W * scale), int(H * scale)), interpolation=cv2.INTER_AREA)
    labelbar = np.full((34, full_c.shape[1], 3), 24, np.uint8)
    rows = []
    for img, lab in ((full_c, 'CANONICAL v2'), (full_p, 'PROTO sea-warp')):
        bar = labelbar.copy()
        cv2.putText(bar, lab, (12, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)
        rows.append(np.vstack([bar, img]))
    board = np.vstack(rows)
    Image.fromarray(board).save(out / 'board-stacked.png')

    cells = []
    for name, (x, y) in spots.items():
        pair = []
        for img, lab in ((canon8, 'canon'), (comp8, 'proto')):
            c = crop(img, x, y)
            c = cv2.resize(c, (c.shape[1] * 2, c.shape[0] * 2), interpolation=cv2.INTER_NEAREST)
            bar = np.full((30, c.shape[1], 3), 24, np.uint8)
            cv2.putText(bar, f'{name} — {lab} 2x', (10, 22), cv2.FONT_HERSHEY_SIMPLEX,
                        0.7, (255, 255, 255), 2)
            pair.append(np.vstack([bar, c]))
        cells.append(np.vstack(pair))
    grid = np.hstack([cells[0], cells[1]])
    grid2 = np.hstack([cells[2], cells[3]])
    zoom = np.vstack([grid, grid2])
    Image.fromarray(zoom).save(out / 'board-zoom-2x.png')

    def sha(p):
        return hashlib.sha256(Path(p).read_bytes()).hexdigest()[:16]

    provenance = {
        'method': 'whole-sea warp + canonical paste-back around unmoved land',
        'transform': {'s': S, 'cx': CX, 'cy': CY, 'dy': DY},
        'haloRadius': args.halo_radius, 'feather': args.feather,
        'gapPx': gap_px, 'gapFill': fill_note,
        'inputs': {f: sha(BASE / 'layers' / f) for f in
                   ('base_flat.nocanopy.v2.webp', 'Mare.v2.webp')},
        'pieces': {f: sha(CAND / f) for f in PIECES + FG_PIECES},
    }
    (out / 'provenance.json').write_text(json.dumps(provenance, indent=2))
    print(json.dumps({'gapPx': gap_px, 'out': str(out)}, indent=2))


if __name__ == '__main__':
    main()

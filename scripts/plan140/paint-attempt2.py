#!/usr/bin/env python3
"""PLAN-140 F3 — paint attempt 2 (Director ruling 2026-11-30: «ridipingi»).

Repairs the two painted-level defects flagged at the F3 eye gate, keeping the
approved composition identical (same CAND layers, same pieces, same masks):

  a) SEAM BACKING — `diffuse_fill` produces a harmonic (texture-free) sea in
     the vacated strip: a flat rect against textured painted sea. Fix: after
     the harmonic fill, inject a high-frequency detail field built from the
     canonical painted sea itself (tiled HF residual, luminance-normalised to
     the local fill), so the synth zone carries painterly texture and the
     boundary dissolves (noise-modulated feather, no straight/smooth edge).

  b) CORALLI — coral shallows near the moved coast sit inside the continent
     piece's sea apron: warp at s=0.91 blurred them («sbriciolati»). Fix:
     re-paste the canonical painted sea (base-over-Mare composite) at IDENTITY
     over the coral/high-detail sea zones that ended up under a moved piece's
     apron. Clipped against the rc target land mask so nothing lands on terrain.

Writes ONLY to .mw/runs/plan140/paint2/ (frozen attempt-1 assets untouched).
Repoint `.mw/runs/plan140/staging/layers/rc_*.webp` symlinks at the output.

Usage: python3 scripts/plan140/paint-attempt2.py [--out .mw/runs/plan140/paint2]
"""
import argparse, importlib.util, json, os
import numpy as np
import cv2
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
spec = importlib.util.spec_from_file_location(
    'pack', os.path.join(ROOT, 'scripts/plan135/build-recomposed-pack.py'))
pack = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pack)

BASE = pack.BASE
CAND = pack.CAND
W, H = pack.W, pack.H
load, over = pack.load, pack.over
mask_alpha = pack.mask_alpha
diffuse_fill = pack.diffuse_fill


def canonical_painted():
    """base nocanopy under Mare — the canonical painted sea incl. corals."""
    b0 = load(BASE / 'layers/base_flat.nocanopy.webp').astype(np.float32)
    m = load(BASE / 'layers/Mare.webp').astype(np.float32)
    p = over(b0.copy(), m)
    return np.clip(p, 0, 255)


def sea_detail_field(canon_rgb, sea_mask):
    """Tiled residual of canonical painted sea — a seam-free detail field.

    The residual cutoff is sigma=20 (was 3.0): brushwork lives in the mid
    bands (canon sea p95: fine 9.9 / mid 14.3 / coarse 16.8) — a sigma-3
    residual carried only the fine band and the fill read as flat plastic.
    Field = overlap-quilted 192px patches sampled from random open-sea centers
    (a single inscribed-circle tile lands in the flattest basin — residual
    p95 3.4 — and a percentile rect contains land/island pixels). Each patch
    carries genuine painted brushwork; 50% linear-feathered overlap kills
    seams; random centers give spatial variety instead of a repeated tile."""
    g = canon_rgb.astype(np.float32)
    det = g - cv2.GaussianBlur(g, (0, 0), 20.0)
    land = mask_alpha('land_mask.webp') > 127
    dist_land = cv2.distanceTransform((~land).astype(np.uint8), cv2.DIST_L2, 5)
    # mappa2's sea never exceeds ~240px from land — gate on the far quartile
    open_thr = float(np.percentile(dist_land[sea_mask], 70))
    open_sea = (sea_mask & (dist_land > max(120.0, open_thr))).astype(np.uint8)
    d_in = cv2.distanceTransform(open_sea, cv2.DIST_L2, 5)
    half = int(min(96, d_in.max() * 0.45))  # adaptive: open sea is a narrow band
    step = half
    ys, xs = np.where(d_in > half)
    edge = (ys >= half) & (ys < H - half) & (xs >= half) & (xs < W - half)
    ys, xs = ys[edge], xs[edge]
    rng = np.random.default_rng(1403)
    wy = np.clip(np.minimum(np.arange(2 * half) + 1, np.arange(2 * half)[::-1] + 1)
                 / (half * 0.6), 0, 1).astype(np.float32)
    wp = np.outer(wy, wy)[..., None]
    field = np.zeros((H, W, 3), np.float32)
    wsum = np.zeros((H, W, 1), np.float32)
    for y in range(0, H, step):
        for x in range(0, W, step):
            i = int(rng.integers(len(ys)))
            cy, cx = int(ys[i]), int(xs[i])
            patch = det[cy - half:cy + half, cx - half:cx + half]
            y1, x1 = min(y + 2 * half, H), min(x + 2 * half, W)
            field[y:y1, x:x1] += patch[:y1 - y, :x1 - x] * wp[:y1 - y, :x1 - x]
            wsum[y:y1, x:x1] += wp[:y1 - y, :x1 - x]
    return field / np.maximum(wsum, 1e-6)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(ROOT, '.mw/runs/plan140/paint2'))
    ap.add_argument('--detail-gain', type=float, default=0.85)
    ap.add_argument('--feather', type=float, default=18.0)
    args = ap.parse_args()
    out_dir = os.path.join(args.out, 'layers')
    os.makedirs(out_dir, exist_ok=True)
    diag_dir = os.path.join(args.out, 'diag')
    os.makedirs(diag_dir, exist_ok=True)

    mx, my, owned, own = pack.piecewise_inverse_maps()
    mxe, mye, served_moved = pack.extend_maps_to_sea(mx, my, own)
    orig_land = mask_alpha('land_mask.webp') > 127
    orig_sea = mask_alpha('sea_mask.webp') > 127
    moved_cont_src, moved_isl_src = pack.moved_land_sources(own, orig_land)
    moved_src = moved_cont_src | moved_isl_src
    k = np.ones((501, 501), np.uint8)
    apron_was = cv2.dilate(moved_src.astype(np.uint8), k) > 0

    sea = load(CAND / 'layer-sea-backing.png')[..., :3].astype(np.float32)
    covered = np.zeros((H, W), np.float32)
    for name in ('layer-continent.png', 'layer-left-corner.png',
                 'layer-right-corner.png', 'layer-manual-island.png'):
        lp = CAND / name
        if lp.exists():
            covered = np.maximum(covered, load(lp)[..., 3].astype(np.float32) / 255.0)
    shows_backing = (covered < 0.9).astype(np.uint8)
    n, lab = cv2.connectedComponents(shows_backing)
    border_lab = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    interior = shows_backing.astype(bool) & ~np.isin(lab, border_lab)
    interior_holes = cv2.dilate(interior.astype(np.uint8), np.ones((81, 81), np.uint8)) > 0
    removal_path = CAND / 'diagnostic-removal.png'
    if removal_path.exists():
        rem = load(removal_path)
        removal = (rem[..., 3] if rem.ndim == 3 else rem) > 127
        if rem.ndim == 3 and rem.shape[2] == 3:
            removal = rem.max(axis=2) > 127
    else:
        removal = apron_was
    fill_region = (shows_backing > 0) & removal & ~interior_holes

    # ---------- FIX A: textured fill + dissolved boundary ----------
    canon = canonical_painted()
    detail = sea_detail_field(canon, orig_sea)
    fill = diffuse_fill(sea, fill_region | orig_land)
    # Calibrate gain on the sigma-20 residual itself: p95 of the all-sea tile
    # vs canonical open sea measured the same way — same-source ratio lands
    # gain near 1.0 = native brushwork strength.
    g = canon.astype(np.float32)
    canon_det = g - cv2.GaussianBlur(g, (0, 0), 20.0)
    dist_land0 = cv2.distanceTransform((~orig_land).astype(np.uint8), cv2.DIST_L2, 5)
    open_sea0 = orig_sea & (dist_land0 > max(120.0, float(np.percentile(dist_land0[orig_sea], 70))))
    sea_det_p95 = float(np.percentile(np.abs(canon_det[open_sea0]), 95))
    det_p95 = float(np.percentile(np.abs(detail[fill_region]), 95)) if fill_region.any() else 1.0
    # overlap-averaging attenuates the residual ~4x — the cap must allow the
    # renormalization (needed gain ~3.7, was clipped at 1.5 → flat fill)
    gain = float(np.clip(args.detail_gain * sea_det_p95 / max(det_p95, 1e-6), 0.3, 5.0))
    textured = np.clip(fill + detail * gain, 0, 255)
    # Low-frequency equalization: the harmonic interior settles at a cyan-shifted
    # mean vs the boundary ring (the A1 lighter-rect seam: -15R/+10B). A constant
    # per-channel shift preserves the Laplace gradient while fixing the mean —
    # ring = dilated fill boundary minus interior, so the shift is local-anchored.
    outer = cv2.dilate(fill_region.astype(np.uint8), np.ones((121, 121), np.uint8)) > 0
    inner = cv2.dilate(fill_region.astype(np.uint8), np.ones((21, 21), np.uint8)) > 0
    ring = (outer & ~inner) & orig_sea if fill_region.any() else np.zeros((H, W), bool)
    if ring.any() and fill_region.any():
        shift = (canon[ring].mean(axis=0) - fill[fill_region].mean(axis=0))
        soft = cv2.GaussianBlur(fill_region.astype(np.float32), (0, 0), args.feather)[..., None]
        textured = np.clip(textured + shift[None, None] * soft, 0, 255)
    # boundary: wider feather modulated by deterministic noise — no straight edge
    rng = np.random.default_rng(1402)
    nmask = cv2.GaussianBlur(rng.uniform(0, 1, (H // 8, W // 8)).astype(np.float32),
                             (0, 0), 2.0)
    nmask = cv2.resize(nmask, (W, H), interpolation=cv2.INTER_CUBIC)
    vmask = cv2.GaussianBlur(fill_region.astype(np.float32), (0, 0), args.feather)
    vmask = np.clip(vmask + (nmask - 0.5) * 0.6, 0, 1)[..., None]
    sea = sea * (1 - vmask) + textured * vmask

    base = sea.copy()
    for name in ('layer-continent.png', 'layer-left-corner.png',
                 'layer-right-corner.png', 'layer-manual-island.png'):
        layer_path = CAND / name
        if not layer_path.exists():
            continue
        base = over(base, load(layer_path).astype(np.float32))

    # ---------- FIX B: coral/detail re-paste at identity ----------
    rc_land = mask_alpha('land_mask.webp') > 127  # canonical; target land below
    try:
        tgt_land = load(ROOT + '/public/assets/world/mappa2/rc/masks/land_mask.webp')[..., 3] > 127
    except Exception:
        tgt_land = cv2.remap(orig_land.astype(np.uint8), mxe, mye,
                             cv2.INTER_NEAREST, borderMode=cv2.BORDER_CONSTANT) > 0
    canon_hf_abs = np.abs(g - cv2.GaussianBlur(g, (0, 0), 3.0)).max(axis=2)
    local = canon_hf_abs
    thr = float(np.percentile(local[orig_sea], 82))
    dist_land = cv2.distanceTransform((~orig_land).astype(np.uint8), cv2.DIST_L2, 5)
    preserve = (orig_sea & (local > thr) & apron_was &
                (dist_land > 45) & ~tgt_land & (covered > 0.4))
    # grow into whole clusters so a reef doesn't half-fade
    preserve = cv2.dilate(preserve.astype(np.uint8), np.ones((41, 41), np.uint8)) > 0
    preserve &= orig_sea & ~tgt_land & (covered > 0.4) & (dist_land > 30)
    pm = cv2.GaussianBlur(preserve.astype(np.float32), (0, 0), 9)
    pm = np.clip(pm + (nmask - 0.5) * 0.35, 0, 1)[..., None]
    base = base * (1 - pm) + canon * pm

    base_rgb = np.clip(base, 0, 255).astype(np.uint8)

    def save(rgb, name, q=88):
        Image.fromarray(rgb).save(os.path.join(out_dir, name), 'WEBP', quality=q, method=4)

    save(base_rgb, 'rc_base_flat.nocanopy.v2.webp')
    save(base_rgb, 'rc_base_flat.v2.webp')
    save(np.clip(sea, 0, 255).astype(np.uint8), 'rc_Mare.v2.webp')
    # Foreground strip: unchanged in attempt-2 — byte-copy attempt-1's file
    # (RGBA must be preserved; an RGB save makes its transparent band opaque).
    import shutil
    shutil.copyfile(BASE / 'layers/rc_Foreground.webp', os.path.join(out_dir, 'rc_Foreground.webp'))

    Image.fromarray((fill_region.astype(np.uint8) * 255)).save(os.path.join(diag_dir, 'fill-region.png'))
    Image.fromarray((preserve.astype(np.uint8) * 255)).save(os.path.join(diag_dir, 'preserve-coral.png'))
    Image.fromarray(np.clip(vmask[..., 0] * 255, 0, 255).astype(np.uint8)).save(os.path.join(diag_dir, 'vmask.png'))
    Image.fromarray(base_rgb).save(os.path.join(diag_dir, 'composite.png'))
    meta = {'attempt': 3, 'fixes': ['multi-band textured fill sigma20 (gain %.3f)' % gain,
                                    'coral preserve identity paste', 'noise-modulated boundary',
                                    'open-sea-masked gain calibration'],
            'fillRegionPx': int(fill_region.sum()), 'preservePx': int(preserve.sum()),
            'detailGain': float(gain), 'seaDetP95': sea_det_p95, 'detP95': det_p95}
    json.dump(meta, open(os.path.join(args.out, 'meta.json'), 'w'), indent=1)
    print(json.dumps(meta))


if __name__ == '__main__':
    main()

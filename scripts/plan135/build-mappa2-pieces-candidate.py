#!/usr/bin/env python3
"""PLAN-135 prova "a pezzi" (2026-11-27, richiesta Director).

Tre pezzi di terra ricomposti sopra un fondo di mare unico NON scalato;
nel ruling §17 il continente scala 0.90/+58 mentre gli angoli restano fermi:

- angolo sinistro  (poligono Director piece-1 + meta sinistra di Foreground): scala attorno a (0, H)
- angolo destro    (poligono Director piece-2 + meta destra di Foreground):  scala attorno a (W, H)
- continente       (tutto il resto): scala attorno al centro canvas + dy

Ogni pezzo porta con se un alone di acqua bassa (halo). Il fondo di mare viene
ripulito di terra + alone originali (niente coste fantasma) e riempito con
campo colore a bassa risoluzione + dettaglio ad alta frequenza preso dal mare
dipinto reale (non rumore sintetico).

Solo terra e mare: niente cielo, nuvole, grade, notte, POI. Output non
distruttivo in una cartella candidata; il pack canonico non viene toccato.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
SPEC_PATH = ROOT / '.mw/specs/mappa2-apron/final-composition-spec.json'


def load_rgba(path):
    return np.array(Image.open(path).convert('RGBA'))


def over(dst_rgb, src_rgb, a):
    a = a[..., None].astype(np.float32)
    return dst_rgb * (1 - a) + src_rgb * a


def save_rgba_layer(path, rgb, alpha):
    rgba = np.zeros((*alpha.shape, 4), np.uint8)
    rgba[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    Image.fromarray(rgba).save(path)


def disk(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def dilate(mask, r):
    return cv2.dilate(mask.astype(np.uint8), disk(r)) > 0 if r > 0 else mask.copy()


def soft(mask, blur):
    m = mask.astype(np.float32)
    return cv2.GaussianBlur(m, (0, 0), blur) if blur > 0 else m


def affine(scale, ax, ay, dx=0.0, dy=0.0):
    # p' = a + (p - a) * s + d
    return np.array([[scale, 0, ax - ax * scale + dx], [0, scale, ay - ay * scale + dy]], dtype=np.float32)


def warp_premult(rgb, alpha, M, w, h):
    a = cv2.warpAffine(alpha.astype(np.float32), M, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    num = cv2.warpAffine(rgb.astype(np.float32) * alpha[..., None], M, (w, h), flags=cv2.INTER_AREA,
                         borderMode=cv2.BORDER_CONSTANT)
    safe = np.maximum(a, 1e-4)[..., None]
    return np.clip(num / safe, 0, 255), np.clip(a, 0, 1)


def shift_sample(img, ox, oy):
    """Sample img at (x + ox, y + oy) for every output pixel; invalid donors are zeroed."""
    h, w = img.shape[:2]
    out = np.zeros_like(img)
    valid = np.zeros((h, w), bool)
    x0 = max(0, -ox)
    x1 = min(w, w - ox)
    y0 = max(0, -oy)
    y1 = min(h, h - oy)
    if x1 <= x0 or y1 <= y0:
        return out, valid
    out[y0:y1, x0:x1] = img[y0 + oy:y1 + oy, x0 + ox:x1 + ox]
    valid[y0:y1, x0:x1] = True
    return out, valid



def diffuse_colour_fill(painted, valid_mask, sw=344, sh=192, iterations=600):
    """Smoothly diffuse sparse open-sea colours through unknown pixels.

    OpenCV inpainting is boundary-following: beside sandy island shallows it emits
    long yellow beams into a continent-sized hole. This diffusion instead treats
    only strict open-sea donors as pinned data and relaxes a harmonic colour field
    through the unknown area, then upsamples it. It is intentionally low-frequency;
    painted-wave detail is added separately.
    """
    h, w = painted.shape[:2]
    src = np.clip(painted, 0, 255).astype(np.float32)
    mask_f = valid_mask.astype(np.float32)
    weights = cv2.resize(mask_f, (sw, sh), interpolation=cv2.INTER_AREA)
    weighted = cv2.resize(src * mask_f[..., None], (sw, sh), interpolation=cv2.INTER_AREA)
    valid_small = weights > 0.18
    small = np.zeros_like(weighted)
    nz = weights > 1e-4
    small[nz] = weighted[nz] / weights[nz, None]
    if not valid_small.any():
        fallback = cv2.resize(src, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
        return fallback, {
            'size': [sw, sh], 'iterations': 0, 'validCoverage': 0.0,
        }
    mean = small[valid_small].mean(axis=0)
    fill = small.copy()
    fill[~valid_small] = mean
    for _ in range(iterations):
        blur = cv2.GaussianBlur(fill, (0, 0), 1.2)
        fill[~valid_small] = blur[~valid_small]
    up = cv2.resize(fill, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    return up, {
        'size': [sw, sh], 'iterations': iterations,
        'validCoverage': round(float(valid_small.mean()), 4),
        'donorMeanRGB': [round(float(x), 2) for x in mean],
    }


def best_donor_square(mask, size):
    """Return the square of side `size` with the largest donor coverage."""
    h, w = mask.shape
    size = min(size, h, w)
    ii = mask.astype(np.int32).cumsum(0).cumsum(1)
    best_score, best_xy = -1, (0, 0)
    step = 8
    for y in range(0, h - size + 1, step):
        for x in range(0, w - size + 1, step):
            score = int(ii[y + size - 1, x + size - 1]
                        - (ii[y - 1, x + size - 1] if y else 0)
                        - (ii[y + size - 1, x - 1] if x else 0)
                        + (ii[y - 1, x - 1] if x and y else 0))
            if score > best_score:
                best_score, best_xy = score, (x, y)
    return best_xy, best_score / float(size * size)


def mirror_tile(patch):
    """Make a seamlessly tileable 2× patch by mirroring; used only for zero-mean sea detail."""
    top = np.concatenate([patch, patch[:, ::-1]], axis=1)
    bottom = np.concatenate([patch[::-1], patch[::-1, ::-1]], axis=1)
    return np.concatenate([top, bottom], axis=0)


def tiled_detail(shape, patch, phase=(0, 0)):
    h, w = shape[:2]
    tile = mirror_tile(patch)
    th, tw = tile.shape[:2]
    py, px = phase
    yy = (np.arange(h) + py) % th
    xx = (np.arange(w) + px) % tw
    return tile[yy[:, None], xx[None, :]]


def donor_square_candidates(mask, size, step=16, threshold=0.985):
    h, w = mask.shape
    ii = mask.astype(np.int32).cumsum(0).cumsum(1)
    out = []
    for y in range(0, h - size + 1, step):
        for x in range(0, w - size + 1, step):
            score = int(ii[y + size - 1, x + size - 1]
                        - (ii[y - 1, x + size - 1] if y else 0)
                        - (ii[y + size - 1, x - 1] if x else 0)
                        + (ii[y - 1, x - 1] if x and y else 0))
            if score / float(size * size) >= threshold:
                out.append((x, y, score / float(size * size)))
    return out


def blended_patch_detail(hp, donor_mask, patch_size=192, spacing=128, seed=13527):
    """Non-periodic zero-mean sea detail by overlap-blending random real-sea patches.

    A single mirrored tile is seamless but visibly periodic on a continent-sized
    hole. Here every output grid node receives a random strict-open-sea patch
    (with random rotation/reflection) and patches are blended with triangular
    weights. Because the detail is zero-mean, overlap blending does not create
    colour seams; it only softens wave amplitude, which the caller can compensate.
    """
    h, w = hp.shape[:2]
    candidates = donor_square_candidates(donor_mask, patch_size, step=16, threshold=0.985)
    if not candidates:
        return None, {'patchSize': patch_size, 'spacing': spacing, 'candidateSquares': 0, 'nodes': 0}
    rng = np.random.default_rng(seed)
    acc = np.zeros_like(hp)
    wacc = np.zeros((h, w), np.float32)
    axis = np.arange(patch_size, dtype=np.float32)
    tri1 = 1.0 - np.abs((axis + 0.5) / patch_size * 2.0 - 1.0)
    tri1 = np.clip(tri1, 0, 1) ** 0.75
    weight2 = tri1[:, None] * tri1[None, :]
    nodes = 0
    for cy in range(-patch_size // 2, h + patch_size // 2, spacing):
        for cx in range(-patch_size // 2, w + patch_size // 2, spacing):
            x0c, y0c = cx - patch_size // 2, cy - patch_size // 2
            x0, y0 = max(0, x0c), max(0, y0c)
            x1, y1 = min(w, x0c + patch_size), min(h, y0c + patch_size)
            if x1 <= x0 or y1 <= y0:
                continue
            sx, sy, _ = candidates[int(rng.integers(0, len(candidates)))]
            patch = hp[sy:sy + patch_size, sx:sx + patch_size].copy()
            rot = int(rng.integers(0, 4))
            if rot:
                patch = np.rot90(patch, rot)
            if rng.random() < 0.5:
                patch = patch[:, ::-1]
            if rng.random() < 0.5:
                patch = patch[::-1]
            px0, py0 = x0 - x0c, y0 - y0c
            px1, py1 = px0 + (x1 - x0), py0 + (y1 - y0)
            ww = weight2[py0:py1, px0:px1]
            acc[y0:y1, x0:x1] += patch[py0:py1, px0:px1] * ww[..., None]
            wacc[y0:y1, x0:x1] += ww
            nodes += 1
    detail = np.zeros_like(hp)
    ok = wacc > 1e-5
    detail[ok] = acc[ok] / wacc[ok, None]
    return detail, {
        'patchSize': patch_size, 'spacing': spacing,
        'candidateSquares': len(candidates), 'nodes': nodes,
        'coverage': round(float(ok.mean()), 4),
    }


def match_donor_rms(detail, source, donor_mask, cap=4.0):
    """Scale synthesized zero-mean detail back to the RMS of its real donor texture."""
    src = source[donor_mask]
    if src.size == 0:
        return detail, {'rmsScale': 1.0, 'capped': False}
    src_rms = float(np.sqrt((src ** 2).mean()))
    out_rms = float(np.sqrt((detail ** 2).mean()))
    if out_rms < 1e-5:
        return detail, {'rmsScale': 1.0, 'capped': False}
    raw_scale = src_rms / out_rms
    scale = min(raw_scale, cap)
    return detail * scale, {
        'rmsScale': round(scale, 4), 'rawRmsScale': round(raw_scale, 4),
        'capped': bool(raw_scale > cap), 'donorRms': round(src_rms, 4),
        'synthRmsBefore': round(out_rms, 4),
    }


def smoothstep(edge0, edge1, x):
    t = np.clip((x - edge0) / max(edge1 - edge0, 1e-5), 0, 1)
    return (t * t * (3 - 2 * t)).astype(np.float32)


def transformed_land_mask(owner, fg_alpha, transforms):
    """Approximate the final visible coastline before compositing the pieces.

    The sea backing is synthesized before the pieces are drawn, but shallow/deep
    colour must be spatially aware of where the coasts will be after the 0.90/+58
    continent transform. This mask is used only for colour modulation, never to
    erase or redraw land.
    """
    h, w = owner.shape
    target = np.zeros((h, w), np.float32)
    for code in sorted(transforms):
        own = (owner == code).astype(np.float32)
        warped = cv2.warpAffine(own, transforms[code], (w, h), flags=cv2.INTER_AREA,
                                borderMode=cv2.BORDER_CONSTANT)
        target = np.maximum(target, warped)
    for code, xs in ((2, slice(0, w // 2)), (3, slice(w // 2, w))):
        fa = np.zeros((h, w), np.float32)
        fa[:, xs] = fg_alpha[:, xs]
        warped = cv2.warpAffine(fa, transforms[code], (w, h), flags=cv2.INTER_AREA,
                                borderMode=cv2.BORDER_CONSTANT)
        target = np.maximum(target, warped)
    return target > 0.18


def build_backdrop(painted, removal, detail_src_mask, detail_strength=0.85, donor_lowfreq=False, mid_strength=0.55,
                   spatial_sea=None, patch_size=192, patch_spacing=128, stable_sea_mask=None, detail_mode='patch'):
    """Sea backdrop: holes refilled with medium-res colour plus real painted-sea frequency content.

    v8 used a 229×128 inpaint as the colour field: robust, but visibly flatter and
    less turquoise than the painted sea. v9 keeps the same deterministic idea but
    separates three bands: medium-res inpaint for boundary-coherent colour, donor
    low-frequency colour for broad marine variation, and donor high-frequency
    detail from the real painting. Donors never come from land-contaminated pixels.
    """
    h, w = removal.shape
    color, diffusion_meta = diffuse_colour_fill(painted, detail_src_mask)

    low_detail = cv2.GaussianBlur(painted, (0, 0), 10)
    hp = painted - low_detail
    mid = low_detail - cv2.GaussianBlur(painted, (0, 0), 44)
    low_broad_src = cv2.GaussianBlur(painted, (0, 0), 42)
    detail = np.zeros_like(hp)
    mid_offset = np.zeros_like(mid)
    low_sum = np.zeros_like(hp)
    low_count = np.zeros((h, w), np.float32)
    filled_mask = np.zeros((h, w), bool)
    offsets = [(431, 97), (-389, 211), (263, -347), (-517, -143), (619, 389),
               (-241, 523), (157, 701), (-733, 307), (811, -59), (-97, -811), (977, 541)]
    yy, xx = np.mgrid[0:h, 0:w]
    used = 0
    for ox, oy in offsets:
        hp_shift, bounds = shift_sample(hp, ox, oy)
        mid_shift, _ = shift_sample(mid, ox, oy)
        low_shift, _ = shift_sample(low_broad_src, ox, oy)
        donor_shift, _ = shift_sample(detail_src_mask.astype(np.uint8), ox, oy)
        ok = bounds & (donor_shift > 0)
        if ok.any():
            used += 1
        low_sum[ok] += low_shift[ok]
        low_count[ok] += 1
        first = ok & ~filled_mask
        detail[first] = hp_shift[first]
        mid_offset[first] = mid_shift[first]
        filled_mask |= ok
    detail = cv2.GaussianBlur(detail, (0, 0), 0.8)
    mid_offset = cv2.GaussianBlur(mid_offset, (0, 0), 0.8)
    offset_detail = detail.copy()
    offset_mid = mid_offset.copy()
    coverage = float(filled_mask[removal].mean()) if removal.any() else 1.0

    # Translation donors cannot cover a continent-sized hole without either
    # reusing coastal pixels (ghost contours) or leaving flat gaps. Fill the
    # remaining gaps with a mirrored tile of zero-mean detail cropped from the
    # largest genuinely open-sea square. Colour still comes only from the
    # boundary-coherent inpaint; copying broad donor colour was the source of
    # rectangular/soft blobs in early v9 probes.
    sq_xy, sq_coverage = best_donor_square(detail_src_mask, 200)
    sx, sy = sq_xy
    patch = hp[sy:sy + 200, sx:sx + 200].copy()
    tiled = tiled_detail((h, w), patch, phase=(137, 291))
    # Use non-periodic blended real-sea patches where possible; the mirrored tile
    # remains only as a fallback if no sufficiently clean donor square exists.
    patch_detail, patch_meta = blended_patch_detail(hp, detail_src_mask, patch_size=patch_size, spacing=patch_spacing)
    if detail_mode == 'offset':
        detail = offset_detail
        missing = ~filled_mask
        if patch_detail is not None:
            detail[missing] = patch_detail[missing]
        else:
            detail[missing] = tiled[missing]
    elif patch_detail is not None:
        detail = patch_detail
    else:
        detail = tiled
    detail, detail_rms_meta = match_donor_rms(detail, hp, detail_src_mask)
    mid_detail, mid_patch_meta = blended_patch_detail(mid, detail_src_mask, patch_size=patch_size, spacing=patch_spacing, seed=53135)
    if detail_mode == 'offset':
        if mid_detail is None:
            mid_detail = offset_mid
        else:
            mid_detail[filled_mask] = offset_mid[filled_mask]
    if mid_detail is None:
        mid_detail = np.zeros_like(mid)
        mid_rms_meta = {'rmsScale': 0.0}
    else:
        mid_detail, mid_rms_meta = match_donor_rms(mid_detail, mid, detail_src_mask, cap=3.0)
    coverage = 1.0

    has_donor = low_count > 0
    if donor_lowfreq:
        donor_low = np.zeros_like(color)
        donor_low[has_donor] = low_sum[has_donor] / low_count[has_donor][..., None]
        coarse_color = cv2.GaussianBlur(color, (0, 0), 32)
        coarse = coarse_color.copy()
        coarse[has_donor] = (0.55 * coarse_color[has_donor] + 0.45 * donor_low[has_donor])
    else:
        coarse = color

    spatial_meta = {'enabled': False}
    spatial_gain = None
    shelf_delta = 0.0
    deep_delta = 0.0
    tonal_delta = 0.0
    if spatial_sea is not None:
        target_land = spatial_sea.get('target_land')
        shelf_strength = float(spatial_sea.get('shelf_strength', 0.0))
        deep_strength = float(spatial_sea.get('deep_strength', 0.0))
        broad_strength = float(spatial_sea.get('broad_strength', 0.0))
        detail_boost = float(spatial_sea.get('detail_boost', 0.0))
        if target_land is not None and any(abs(v) > 1e-6 for v in (shelf_strength, deep_strength, broad_strength, detail_boost)):
            dist = cv2.distanceTransform((~target_land).astype(np.uint8), cv2.DIST_L2, 5).astype(np.float32)
            # Painted sea is not simply brighter everywhere near land: the first
            # few pixels carry foam/shadow, the saturated shelf peaks after that,
            # and distant basins become deep blue. The band therefore rises after
            # the immediate surf line and fades before basin centres.
            shelf = smoothstep(8, 30, dist) * (1.0 - smoothstep(95, 165, dist))
            deep = smoothstep(110, 210, dist)

            luminance = (painted[..., 0] * 0.2126 + painted[..., 1] * 0.7152 +
                         painted[..., 2] * 0.0722).astype(np.float32)
            broad_src = (cv2.GaussianBlur(luminance, (0, 0), 12) -
                         cv2.GaussianBlur(luminance, (0, 0), 64)).astype(np.float32)
            broad3 = np.repeat(broad_src[..., None], 3, axis=2)
            broad_patch, broad_patch_meta = blended_patch_detail(
                broad3, detail_src_mask, patch_size=224, spacing=168, seed=64127)
            if broad_patch is None:
                tonal = np.zeros((h, w), np.float32)
                broad_rms_meta = {'rmsScale': 0.0}
            else:
                tonal = broad_patch[..., 0].copy()
                tonal, broad_rms_meta = match_donor_rms(tonal, broad_src, detail_src_mask, cap=3.0)
            tonal_amp = float(np.percentile(np.abs(tonal[removal]), 90)) if removal.any() else 0.0
            tonal_norm = np.clip(tonal / max(tonal_amp, 1.0), -1, 1)
            shelf_mod = shelf * np.clip(0.78 + 0.32 * tonal_norm, 0.45, 1.15)
            deep_mod = deep * np.clip(0.78 - 0.22 * tonal_norm, 0.50, 1.10)

            spatial_gain = 1.0 + detail_boost * shelf_mod
            spatial_mid_gain = 1.0 + detail_boost * 0.7 * shelf_mod
            shelf_delta = (np.array([3.0, 20.0, 18.0], np.float32) *
                           (shelf_mod * shelf_strength)[..., None])
            deep_delta = (np.array([0.0, -18.0, -25.0], np.float32) *
                          (deep_mod * deep_strength)[..., None])
            tonal_delta = ((tonal * broad_strength)[..., None] *
                           np.array([0.15, 0.75, 1.0], np.float32))
            spatial_meta = {
                'enabled': True,
                'shelfStrength': shelf_strength,
                'deepStrength': deep_strength,
                'broadStrength': broad_strength,
                'detailBoost': detail_boost,
                'distancePxInRemoval': {
                    'p10': round(float(np.percentile(dist[removal & ~target_land], 10)), 2),
                    'p50': round(float(np.percentile(dist[removal & ~target_land], 50)), 2),
                    'p90': round(float(np.percentile(dist[removal & ~target_land], 90)), 2),
                    'max': round(float(dist[removal & ~target_land].max()), 2),
                },
                'shelfBandPx': [8, 30, 95, 165],
                'deepBandPx': [110, 210],
                'tonalP90': round(tonal_amp, 4),
                'broadPatches': broad_patch_meta,
                'broadRms': broad_rms_meta,
                'colourModel': 'shelf +[3,20,18]; deep -[0,18,25]; tonal donor residual direction [0.15,0.75,1.0]',
            }

    if spatial_gain is None:
        filled = coarse + detail * detail_strength + mid_detail * mid_strength
    else:
        filled = (coarse + detail * detail_strength * spatial_gain[..., None] +
                  mid_detail * mid_strength * spatial_mid_gain[..., None] +
                  shelf_delta + deep_delta + tonal_delta)
    # Outside direct translation donors the tiled detail is valid texture too;
    # only the colour base distinguishes uncovered pixels.

    a = soft(removal, 14)
    stable_meta = {'enabled': False}
    if stable_sea_mask is not None:
        preserve = np.clip(soft(stable_sea_mask, 10), 0, 1)
        a = a * (1.0 - preserve)
        stable_meta = {
            'enabled': True,
            'coverageInRemoval': round(float((stable_sea_mask & removal).mean()), 4),
            'coverageCanvas': round(float(stable_sea_mask.mean()), 4),
            'feather': 10,
        }
    out = over(painted, filled, a)
    return np.clip(out, 0, 255), {
        'detailDonorOffsetsUsed': used,
        'detailCoverageInRemoval': round(coverage, 4),
        'detailStrength': detail_strength,
        'colourDiffusion': diffusion_meta,
        'donorLowfreq': bool(donor_lowfreq),
        'detailTile': {'source': [sx, sy, 200, 200], 'sourceCoverage': round(sq_coverage, 4), 'mirrorTiled': True},
        'detailPatches': patch_meta,
        'detailRms': detail_rms_meta,
        'midDetail': {'strength': mid_strength, 'patches': mid_patch_meta, 'rms': mid_rms_meta},
        'spatialSea': spatial_meta,
        'stableSea': stable_meta,
        'patchSize': patch_size,
        'patchSpacing': patch_spacing,
        'detailMode': detail_mode,
    }


def sanitize_land_mask(painted, land):
    """Remove the known D4 north-mask sea intrusion without touching canonical assets.

    The defect is a straight triangular/vertical intrusion over sea-coloured pixels
    above the northern mountain ridge. We only clear pixels that are both inside the
    north review window and chromatically sea-like; snow/rock remain land even when
    bluish. This is a composer-local sanitation, not a canonical mask rewrite.
    """
    h, w = land.shape
    hsv = cv2.cvtColor(np.clip(painted, 0, 255).astype(np.uint8), cv2.COLOR_RGB2HSV)
    yy, xx = np.mgrid[0:h, 0:w]
    sea_like = ((hsv[..., 1] > 150) & (hsv[..., 0] >= 84) & (hsv[..., 0] <= 104))
    review = (yy < 270) & (xx > 850) & (xx < 1900)
    removed = land & sea_like & review
    sanitized = land & ~removed

    # The canonical land mask misses the highest snow caps, while the D4
    # sanitizer can also eat blue shadowed rock. Infer only the largest
    # contiguous non-sea northern landmass connected to the existing continent,
    # then close small chromatic holes so snow/rock travel as solid land. This
    # remains composer-local evidence; canonical masks are not rewritten.
    nonsea = (review & ~sea_like).astype(np.uint8)
    closed = cv2.morphologyEx(nonsea, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
    count, labels, stats, _ = cv2.connectedComponentsWithStats(closed, 8)
    seed = cv2.dilate(sanitized.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21))) > 0
    best = None
    for i in range(1, count):
        comp = labels == i
        area = int(stats[i, cv2.CC_STAT_AREA])
        intersection = int((comp & seed).sum())
        if area > 1000 and intersection > 0:
            score = (area, intersection, i)
            if best is None or score > best:
                best = score
    inferred = np.zeros_like(land)
    if best is not None:
        component = labels == best[2]
        component = cv2.morphologyEx(component.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0
        inferred = component & review & ~sanitized
    sanitized = sanitized | inferred
    return sanitized, {
        'd4SeaLikePixelsRemoved': int(removed.sum()),
        'reviewWindow': [850, 0, 1900, 270],
        'northSnowcapInferredPixels': int(inferred.sum()),
        'northSnowcapComponent': int(best[2]) if best is not None else None,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out-dir', default='.mw/specs/mappa2-apron/recomposed-candidate-v9')
    ap.add_argument('--scale', type=float, default=0.9)
    ap.add_argument('--corner-scale', type=float, default=None, help='scala degli angoli; 1.0 = angoli fermi (PLAN-135 §16.1/§17)')
    ap.add_argument('--center-dy', type=float, default=58.0)
    ap.add_argument('--halo', type=int, default=44)
    ap.add_argument('--removal-extra', type=int, default=22)
    ap.add_argument('--feather', type=float, default=22.0)
    ap.add_argument('--edge-taper', type=float, default=120.0)
    ap.add_argument('--submerged-extra', type=int, default=36, help='estensione extra della ripulitura del fondo oltre terra+alone, per ombre sommerse D2')
    ap.add_argument('--donor-margin', type=int, default=10, help='margine anti-terra per i donatori di texture marina')
    ap.add_argument('--detail-strength', type=float, default=0.85)
    ap.add_argument('--mid-strength', type=float, default=0.55, help='ampiezza della banda media 10–44 px presa da mare reale')
    ap.add_argument('--inner-shelf-strength', type=float, default=0.0, help='micro-fork mare interno: intensità scaffale turchese legato alla distanza dalla costa finale')
    ap.add_argument('--inner-deep-strength', type=float, default=0.0, help='micro-fork mare interno: intensità bacini profondi lontani dalla costa finale')
    ap.add_argument('--inner-broad-strength', type=float, default=0.0, help='micro-fork mare interno: intensità variazione tonale ampia da donatori reali')
    ap.add_argument('--inner-detail-boost', type=float, default=0.0, help='micro-fork mare interno: boost locale del dettaglio/mid nel shelf costiero')
    ap.add_argument('--donor-lowfreq', action='store_true', help='legacy: mix broad donor colour into the inpainted base (known to create patch seams)')
    ap.add_argument('--detail-mode', choices=['patch', 'offset'], default='patch', help='patch=quilting random real-sea; offset=donatori traslati coerenti con fallback patch')
    ap.add_argument('--patch-size', type=int, default=192, help='lato patch real-sea per dettaglio backing')
    ap.add_argument('--patch-spacing', type=int, default=128, help='spacing griglia overlap patch real-sea')
    ap.add_argument('--stable-sea-source-margin', type=int, default=0, help='se >0 preserva mare originale lontano dalla terra mobile sorgente')
    ap.add_argument('--stable-sea-target-margin', type=int, default=36, help='margine dalla terra finale per stable-sea preservation')
    ap.add_argument('--continent-centroids', default='', help='override semantico ownership: lista x,y separata da punto-e-virgola; i componenti land corrispondenti viaggiano col continente')
    ap.add_argument('--manual-piece-centroid', default='', help='componente land da estrarre come layer manuale: x,y nel source canvas')
    ap.add_argument('--manual-piece-translate', default='0,0', help='translation manuale dx,dy applicata al componente estratto')
    args = ap.parse_args()

    spec = json.loads(SPEC_PATH.read_text())
    base = load_rgba(BASE / 'layers/base_flat.webp')[..., :3].astype(np.float32)
    sea_layer = load_rgba(BASE / 'layers/Mare.webp')
    painted = over(base, sea_layer[..., :3].astype(np.float32), sea_layer[..., 3] / 255.0)
    h, w = painted.shape[:2]
    land_raw = load_rgba(BASE / 'masks/land_mask.webp')[..., 3] > 128
    sea = load_rgba(BASE / 'masks/sea_mask.webp')[..., 3] > 128
    land, d4meta = sanitize_land_mask(painted, land_raw)

    fg = load_rgba(BASE / 'layers/Foreground.webp').astype(np.float32)
    fh = fg.shape[0]
    fg_full = np.zeros((h, w, 4), dtype=np.float32)
    fg_full[h - fh:] = fg
    fg_alpha = fg_full[..., 3] / 255.0

    # --- piece ownership by connected component vs Director polygons ---
    poly = {}
    for piece in spec['fixedSemanticZones']['pieces']:
        m = np.zeros((h, w), np.uint8)
        pts = np.array([[(round(p['x']), round(p['y'])) for p in piece['polygon']]], np.int32)
        cv2.fillPoly(m, pts, 1)
        cx = np.mean([p['x'] for p in piece['polygon']])
        poly['left' if cx < w / 2 else 'right'] = m > 0
    merged = dilate(land, 3)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(merged.astype(np.uint8), 8)
    owner = np.zeros((h, w), np.uint8)  # 0 none, 1 continent, 2 left, 3 right
    counts = {'continent': 0, 'left': 0, 'right': 0}
    ownership_rows = []
    for i in range(1, n):
        comp = labels == i
        area = stats[i, cv2.CC_STAT_AREA]
        fl = (comp & poly['left']).sum() / area
        fr = (comp & poly['right']).sum() / area
        code, name = (2, 'left') if fl > 0.5 else (3, 'right') if fr > 0.5 else (1, 'continent')
        owner[comp & land] = code
        counts[name] += 1
        ownership_rows.append({'component': int(i), 'owner': code, 'area': int(area), 'centroid': [float((comp.nonzero()[1]).mean()), float((comp.nonzero()[0]).mean())]})

    manual_continent = []
    if args.continent_centroids.strip():
        parsed = []
        for item in args.continent_centroids.split(';'):
            if not item.strip():
                continue
            x_text, y_text = item.split(',')
            parsed.append((float(x_text), float(y_text)))
        for requested in parsed:
            best = None
            for row in ownership_rows:
                cx, cy = row['centroid']
                dist = ((cx - requested[0]) ** 2 + (cy - requested[1]) ** 2) ** 0.5
                if best is None or dist < best[0]:
                    best = (dist, row)
            if best is None or best[0] > 30.0:
                raise SystemExit(f'continent centroid override {requested} has no land component within 30px')
            row = best[1]
            i = row['component']
            comp = labels == i
            previous = int(owner[comp & land][0]) if (comp & land).any() else 0
            owner[comp & land] = 1
            row['owner'] = 1
            manual_continent.append({
                'requested': [requested[0], requested[1]], 'component': int(i),
                'matchedCentroid': [round(row['centroid'][0], 2), round(row['centroid'][1], 2)],
                'distance': round(float(best[0]), 3), 'previousOwner': previous, 'area': row['area'],
            })
        counts = {
            'continent': int(sum(1 for row in ownership_rows if row['owner'] == 1)),
            'left': int(sum(1 for row in ownership_rows if row['owner'] == 2)),
            'right': int(sum(1 for row in ownership_rows if row['owner'] == 3)),
        }

    manual_piece = None
    manual_dx = manual_dy = 0.0
    if args.manual_piece_translate.strip():
        manual_dx, manual_dy = [float(v) for v in args.manual_piece_translate.split(',')]
    if args.manual_piece_centroid.strip():
        x_text, y_text = args.manual_piece_centroid.split(',')
        requested = (float(x_text), float(y_text))
        best = None
        for row in ownership_rows:
            cx, cy = row['centroid']
            dist = ((cx - requested[0]) ** 2 + (cy - requested[1]) ** 2) ** 0.5
            if best is None or dist < best[0]:
                best = (dist, row)
        if best is None or best[0] > 30.0:
            raise SystemExit(f'manual piece centroid {requested} has no land component within 30px')
        row = best[1]
        i = row['component']
        comp = labels == i
        previous = int(owner[comp & land][0]) if (comp & land).any() else 0
        owner[comp & land] = 4
        row['owner'] = 4
        manual_piece = {
            'requested': [requested[0], requested[1]], 'component': int(i),
            'matchedCentroid': [round(row['centroid'][0], 2), round(row['centroid'][1], 2)],
            'distance': round(float(best[0]), 3), 'previousOwner': previous,
            'area': row['area'], 'translate': [manual_dx, manual_dy],
        }
        counts = {
            'continent': int(sum(1 for row in ownership_rows if row['owner'] == 1)),
            'left': int(sum(1 for row in ownership_rows if row['owner'] == 2)),
            'right': int(sum(1 for row in ownership_rows if row['owner'] == 3)),
            'manual': int(sum(1 for row in ownership_rows if row['owner'] == 4)),
        }

    S = args.scale
    CSc = S if args.corner_scale is None else args.corner_scale
    transforms = {
        1: affine(S, w / 2, h / 2, 0, args.center_dy),
        2: affine(CSc, 0, h),
        3: affine(CSc, w, h),
    }
    if manual_piece is not None:
        transforms[4] = affine(1.0, 0, 0, manual_dx, manual_dy)

    # --- backdrop: remove only the pieces that actually move ---
    # v8 erased every landmass plus a 66 px ring. With the archipelago this covered
    # ~85% of the canvas, so almost all painted sea was replaced by the synthetic
    # fill (D3) while fixed corners were needlessly rebuilt. In the ruling geometry
    # the corners are identity: the only source pixels that can ghost are the
    # continent and the shallow/submerged fringe travelling with it.
    moving_land = owner == 1
    if manual_piece is not None:
        moving_land |= owner == 4
    if CSc != 1.0:
        moving_land |= (owner == 2) | (owner == 3)
    removal_radius = args.halo + args.removal_extra + args.submerged_extra
    removal = dilate(moving_land, removal_radius)
    if CSc != 1.0:
        removal |= fg_alpha > 0.05
    donor_sea = sea & ~dilate(land, args.donor_margin) & ~(fg_alpha > 0.05)
    spatial_values = (args.inner_shelf_strength, args.inner_deep_strength,
                      args.inner_broad_strength, args.inner_detail_boost)
    spatial_sea = None
    if any(abs(v) > 1e-6 for v in spatial_values):
        spatial_sea = {
            'target_land': transformed_land_mask(owner, fg_alpha, transforms),
            'shelf_strength': args.inner_shelf_strength,
            'deep_strength': args.inner_deep_strength,
            'broad_strength': args.inner_broad_strength,
            'detail_boost': args.inner_detail_boost,
        }
    stable_mask = None
    if args.stable_sea_source_margin > 0:
        target_land = transformed_land_mask(owner, fg_alpha, transforms)
        source_safe = sea & ~dilate(moving_land, args.stable_sea_source_margin) & ~(fg_alpha > 0.05)
        target_safe = ~dilate(target_land, args.stable_sea_target_margin)
        stable_mask = source_safe & target_safe
    out, bmeta = build_backdrop(painted, removal, donor_sea, detail_strength=args.detail_strength, donor_lowfreq=args.donor_lowfreq, mid_strength=args.mid_strength, spatial_sea=spatial_sea, patch_size=args.patch_size, patch_spacing=args.patch_spacing, stable_sea_mask=stable_mask, detail_mode=args.detail_mode)
    sea_backing = out.copy()
    bmeta.update({
        'removalCoverage': round(float(removal.mean()), 4),
        'removalRadius': removal_radius,
        'movingPiecesOnly': True,
        'donorMargin': args.donor_margin,
    })

    # --- pieces: land + halo, excluding other pieces' land ---
    pieces_meta = {}
    piece_layers = {}
    land_out = np.zeros((h, w), np.float32)
    order = [1, 2, 3]  # continent first, corners (frame) above
    if manual_piece is not None:
        order.insert(1, 4)
    for code in order:
        own = owner == code
        others = (owner > 0) & ~own
        halo_mask = dilate(own, args.halo) & ~dilate(others, 6)
        a = np.clip(soft(halo_mask, args.feather) * 1.15, 0, 1)
        a = np.maximum(a, own.astype(np.float32))
        a[dilate(others, 2)] = 0
        # taper toward source canvas edges that would become straight cuts once scaled:
        # corners keep their own anchored edges (side + bottom) and fade only at the top;
        # the continent fades on all four edges.
        yy = np.arange(h, dtype=np.float32)[:, None]
        xx = np.arange(w, dtype=np.float32)[None, :]
        T = float(args.edge_taper)
        if code in (1, 4):
            edge = np.minimum(np.minimum(yy, h - 1 - yy), np.minimum(xx, w - 1 - xx))
        elif CSc != 1.0:
            edge = np.broadcast_to(yy, (h, w))
        else:
            edge = np.full((h, w), T, np.float32)  # fixed corners: no cut to hide
        ramp = np.clip(edge / T, 0, 1)
        a = a * (ramp * ramp * (3 - 2 * ramp))
        # Edge taper exists to hide sea/halo cuts, not to make solid painted
        # land translucent. Restore full opacity for owned land after tapering;
        # this is what keeps the northern snow caps solid near the source top.
        a = np.maximum(a, own.astype(np.float32))
        rgb, al = warp_premult(painted, a, transforms[code], w, h)
        piece_layers[code] = (rgb, al)
        out = over(out, rgb, al)
        _, la = warp_premult(painted, own.astype(np.float32), transforms[code], w, h)
        land_out = np.maximum(land_out, la)
        pieces_meta[code] = {'pixels': int(own.sum())}

    # --- Foreground split in two halves, each with its corner transform ---
    foreground_layers = {}
    for code, xs in ((2, slice(0, w // 2)), (3, slice(w // 2, w))):
        fa = np.zeros((h, w), np.float32)
        fa[:, xs] = fg_alpha[:, xs]
        rgb, al = warp_premult(fg_full[..., :3], fa, transforms[code], w, h)
        foreground_layers[code] = (rgb, al)
        out = over(out, rgb, al)
        land_out = np.maximum(land_out, al)

    # original composite (same layers, no transform) for side-by-side
    orig = over(painted, fg_full[..., :3], fg_alpha)

    out_dir = ROOT / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(out_dir / 'candidate.png')
    Image.fromarray(np.clip(orig, 0, 255).astype(np.uint8)).save(out_dir / 'original-same-layers.png')
    Image.fromarray(np.clip(sea_backing, 0, 255).astype(np.uint8)).save(out_dir / 'layer-sea-backing.png')
    piece_names = {1: 'continent', 2: 'left-corner', 3: 'right-corner', 4: 'manual-island'}
    for code, (rgb, al) in piece_layers.items():
        save_rgba_layer(out_dir / f'layer-{piece_names[code]}.png', rgb, al)
    for code, (rgb, al) in foreground_layers.items():
        save_rgba_layer(out_dir / f'layer-foreground-{piece_names[code]}.png', rgb, al)
    vis = np.zeros((h, w, 3), np.uint8)
    vis[owner == 1] = (230, 210, 150)
    vis[owner == 2] = (90, 200, 120)
    vis[owner == 3] = (200, 90, 200)
    vis[owner == 4] = (255, 120, 40)
    Image.fromarray(vis).save(out_dir / 'diagnostic-owner.png')
    Image.fromarray((removal.astype(np.uint8) * 255)).save(out_dir / 'diagnostic-removal.png')
    Image.fromarray((land_raw.astype(np.uint8) * 255)).save(out_dir / 'diagnostic-landmask-raw.png')
    Image.fromarray((land.astype(np.uint8) * 255)).save(out_dir / 'diagnostic-landmask-sanitized.png')
    Image.fromarray(np.clip(land_out * 255, 0, 255).astype(np.uint8)).save(out_dir / 'land-out.png')
    meta = {
        'schema': 'mappa2-pieces-candidate/v2',
        'scale': S, 'cornerScale': CSc,
        'anchors': {'continent': [w / 2, h / 2, 0, args.center_dy], 'left': [0, h], 'right': [w, h]},
        'halo': args.halo, 'removalExtra': args.removal_extra, 'submergedExtra': args.submerged_extra,
        'feather': args.feather, 'edgeTaper': args.edge_taper,
        'components': counts, 'manualContinentCentroids': manual_continent, 'manualPiece': manual_piece, 'backdrop': bmeta, 'stableSeaMargins': {'source': args.stable_sea_source_margin, 'target': args.stable_sea_target_margin}, 'd4Decision': {
            'composerLocalSanitize': True,
            'canonicalMaskTouched': False,
            **d4meta,
        },
        'layers': {
            'seaBacking': 'layer-sea-backing.png',
            'continent': 'layer-continent.png',
            'leftCorner': 'layer-left-corner.png',
            'rightCorner': 'layer-right-corner.png',
            'foregroundLeft': 'layer-foreground-left-corner.png',
            'foregroundRight': 'layer-foreground-right-corner.png',
        },
        'inputs': ['layers/base_flat.webp', 'layers/Mare.webp', 'layers/Foreground.webp',
                   'masks/land_mask.webp', 'masks/sea_mask.webp', 'final-composition-spec.json#fixedSemanticZones'],
        'notIncluded': ['sky', 'clouds', 'grade', 'night', 'POI', 'canopy split', 'derived masks'],
    }
    (out_dir / 'candidate-meta.json').write_text(json.dumps(meta, indent=2))
    print(json.dumps({'out': str(out_dir), 'components': counts, 'backdrop': bmeta}))


if __name__ == '__main__':
    main()

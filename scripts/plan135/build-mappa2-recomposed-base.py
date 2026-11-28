#!/usr/bin/env python3
"""Compose a non-destructive mappa2 candidate for PLAN-135 §16 + R-392 northern sky."""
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


def load_rgb(path):
    return np.array(Image.open(path).convert('RGB'))


def alpha_over(dst, src):
    a = src[..., 3:4].astype(np.float32) / 255.0
    out = dst.copy()
    out[..., :3] = (src[..., :3].astype(np.float32) * a + dst[..., :3].astype(np.float32) * (1 - a)).astype(np.uint8)
    out[..., 3] = np.maximum(dst[..., 3], src[..., 3])
    return out


def fixed_polygon_mask(spec, shape):
    h, w = shape
    mask = np.zeros((h, w), dtype=np.uint8)
    for piece in spec['fixedSemanticZones']['pieces']:
        pts = np.array([[(int(round(p['x'])), int(round(p['y']))) for p in piece['polygon']]], dtype=np.int32)
        cv2.fillPoly(mask, pts, 255)
    return mask > 0


def inverse_maps(spec):
    canvas = spec['canvas']
    w, h = canvas['width'], canvas['height']
    t = spec['centerTransform']
    cx, cy = t['scaleAbout']['x'], t['scaleAbout']['y']
    dx, dy = t['postTranslate']['dx'], t['postTranslate']['dy']
    scale = t['scale']
    xs, ys = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    sx = cx + (xs - dx - cx) / scale
    sy = cy + (ys - dy - cy) / scale
    return sx, sy


def transform_point(point, spec):
    t = spec['centerTransform']
    cx, cy = t['scaleAbout']['x'], t['scaleAbout']['y']
    dx, dy = t['postTranslate']['dx'], t['postTranslate']['dy']
    scale = t['scale']
    return (
        cx + (point[0] - cx) * scale + dx,
        cy + (point[1] - cy) * scale + dy,
    )


def feathered(mask, erode_px=0, blur_px=9):
    m = mask.astype(np.uint8) * 255
    if erode_px > 0:
        k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (erode_px * 2 + 1, erode_px * 2 + 1))
        m = cv2.erode(m, k)
    if blur_px > 0:
        m = cv2.GaussianBlur(m, (blur_px * 2 + 1, blur_px * 2 + 1), 0)
    return m.astype(np.float32) / 255.0


def dilated(mask, radius_px):
    radius_px = max(0, int(radius_px))
    if radius_px == 0:
        return mask.copy()
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (radius_px * 2 + 1, radius_px * 2 + 1))
    return cv2.dilate(mask.astype(np.uint8) * 255, k) > 0


def remap_premultiplied(rgb, alpha, sx, sy):
    """Remap straight-color RGB through a premultiplied alpha path.

    This avoids the black-transparent bleed that produced the hard horizontal
    seam in v4 when cv2.remap sampled outside the source canvas.
    """
    src_alpha = np.clip(alpha.astype(np.float32), 0.0, 1.0)
    out_alpha = cv2.remap(src_alpha, sx, sy, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    out_alpha = np.clip(out_alpha, 0.0, 1.0)
    num = np.zeros((rgb.shape[0], rgb.shape[1], 3), dtype=np.float32)
    for channel in range(3):
        num[..., channel] = cv2.remap(
            rgb[..., channel].astype(np.float32) * src_alpha,
            sx,
            sy,
            interpolation=cv2.INTER_LINEAR,
            borderMode=cv2.BORDER_CONSTANT,
        )
    safe_alpha = np.maximum(out_alpha, 1e-4)
    out_rgb = np.clip(num / safe_alpha[..., None], 0, 255)
    out_rgb[out_alpha < 0.004] = 0
    return out_rgb.astype(np.float32), out_alpha.astype(np.float32)


def smoothstep(edge0, edge1, value):
    denom = edge1 - edge0
    t = np.clip((value - edge0) / denom, 0.0, 1.0).astype(np.float32)
    return t * t * (3.0 - 2.0 * t)



def median_filter1d(values, radius=4):
    values = np.asarray(values, dtype=np.float32)
    pad = np.pad(values, radius, mode='edge')
    windows = np.lib.stride_tricks.sliding_window_view(pad, radius * 2 + 1)
    return np.median(windows, axis=1).astype(np.float32)


def gaussian_filter1d(values, sigma=3.0):
    values = np.asarray(values, dtype=np.float32)
    radius = max(1, int(round(sigma * 3)))
    x = np.arange(-radius, radius + 1, dtype=np.float32)
    kernel = np.exp(-(x * x) / (2 * sigma * sigma))
    kernel /= np.sum(kernel)
    pad = np.pad(values, radius, mode='edge')
    return np.convolve(pad, kernel, mode='valid').astype(np.float32)

def noise1d(width, seed, cells=(18, 47, 131), weights=(0.55, 0.3, 0.15)):
    rng = np.random.default_rng(seed)
    acc = np.zeros(width, dtype=np.float32)
    for cell_count, weight in zip(cells, weights):
        grid = rng.normal(0.0, 1.0, int(cell_count)).astype(np.float32)[None, :]
        up = cv2.resize(grid, (width, 1), interpolation=cv2.INTER_CUBIC)[0]
        acc += up * weight
    std = float(np.std(acc))
    return acc / std if std > 1e-6 else acc


def noise2d(shape, seed, cells=((10, 6, 0.45), (23, 13, 0.3), (61, 35, 0.18), (149, 83, 0.07))):
    h, w = shape
    rng = np.random.default_rng(seed)
    acc = np.zeros((h, w), dtype=np.float32)
    for nx, ny, weight in cells:
        grid = rng.normal(0.0, 1.0, (int(ny), int(nx))).astype(np.float32)
        up = cv2.resize(grid, (w, h), interpolation=cv2.INTER_CUBIC)
        acc += up * weight
    std = float(np.std(acc))
    return acc / std if std > 1e-6 else acc


def build_sea_backing(painted_rgb, land, sea, margin_px=22, feather_px=8):
    """Build a sea-only backing from existing sea pixels.

    The color field is solved at low resolution so large landmasses do not turn
    into the polygonal Telea artifacts seen when inpainting directly at full
    resolution. Painterly high-frequency variation is then reintroduced with
    deterministic multi-octave noise only inside reconstructed pixels.
    """
    h, w = land.shape
    removal = dilated(land, margin_px)
    small_w, small_h = 344, 192
    small_img = cv2.resize(painted_rgb, (small_w, small_h), interpolation=cv2.INTER_AREA)
    small_mask = cv2.resize((removal.astype(np.uint8) * 255), (small_w, small_h), interpolation=cv2.INTER_NEAREST)
    small_sea = cv2.inpaint(small_img, small_mask, 3, cv2.INPAINT_TELEA)
    color_field = cv2.resize(small_sea, (w, h), interpolation=cv2.INTER_CUBIC)
    color_field = cv2.GaussianBlur(color_field, (15, 15), 0)

    broad = noise2d((h, w), 13516, cells=((9, 5, 0.5), (21, 12, 0.3), (55, 31, 0.2)))
    ripple_noise = noise2d((h, w), 13517, cells=((91, 51, 0.68), (181, 101, 0.32)))
    ripple_phase = (np.arange(w, dtype=np.float32)[None, :] * 0.045 + np.arange(h, dtype=np.float32)[:, None] * 0.018)
    ripples = np.sin(ripple_phase + ripple_noise * 2.4).astype(np.float32)
    detail = broad * 5.2 + ripples * 2.1
    detail -= np.mean(detail)
    synth = color_field.astype(np.float32) + detail[..., None] * np.array([0.45, 0.8, 1.0], dtype=np.float32)
    synth = np.clip(synth, 0, 255).astype(np.float32)

    removal_soft = feathered(removal, 0, feather_px)[..., None]
    backing = painted_rgb.astype(np.float32) * (1 - removal_soft) + synth * removal_soft
    return np.clip(backing, 0, 255).astype(np.uint8), removal_soft[..., 0], detail


def largest_component(mask):
    binary = mask.astype(np.uint8)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(binary, 8)
    if count <= 1:
        return np.zeros_like(mask, dtype=bool), None
    areas = stats[1:, cv2.CC_STAT_AREA]
    largest = int(np.argmax(areas)) + 1
    return labels == largest, {
        'area': int(stats[largest, cv2.CC_STAT_AREA]),
        'x': int(stats[largest, cv2.CC_STAT_LEFT]),
        'y': int(stats[largest, cv2.CC_STAT_TOP]),
        'width': int(stats[largest, cv2.CC_STAT_WIDTH]),
        'height': int(stats[largest, cv2.CC_STAT_HEIGHT]),
    }


def transformed_region_bounds(manifest, spec, region_id):
    region = next((r for r in manifest.get('regions', []) if r.get('id') == region_id), None)
    if region is None:
        return None
    b = region['bounds']
    x0, y0 = transform_point((b['x'], b['y']), spec)
    x1, y1 = transform_point((b['x'] + b['width'], b['y'] + b['height']), spec)
    return x0, y0, x1, y1


def build_sky_ownership(spec, central_land_alpha, crest_land_alpha, fixed_poly, fixed_land, manifest, horizon_sea_px=28, feather_px=7, seed=13527):
    """Build the R-392 sky ownership mask from the transformed mountain crest.

    The old sky-wheel-mask is deliberately not used here: it is a sea-only mask
    in the old geometry, so warping it turns islands into holes and produces the
    triangular ghost seen in v4. This mask instead follows the northern skyline
    of the largest transformed central landmass inside the snow-peaks domain,
    then relaxes to a narrow noisy sea horizon outside that domain. Fixed side
    polygons suppress the sky so corner islands remain anchored in sea.
    """
    h, w = fixed_poly.shape
    t = spec['centerTransform']
    top_y = t['scaleAbout']['y'] + (0 - t['scaleAbout']['y']) * t['scale'] + t['postTranslate']['dy']

    land_binary = central_land_alpha > 0.45
    main_land, main_stats = largest_component(land_binary)
    crest_binary = crest_land_alpha > 0.35
    xs = np.arange(w, dtype=np.float32)
    land_top = np.full(w, np.nan, dtype=np.float32)
    for x in range(w):
        ys = np.flatnonzero(crest_binary[:, x])
        if len(ys):
            land_top[x] = float(ys[0])
    known = np.flatnonzero(np.isfinite(land_top))
    horizon_noise = noise1d(w, seed + 1) * 7.0
    horizon = top_y + float(horizon_sea_px) + horizon_noise
    if len(known) >= 2:
        interpolated = np.interp(xs, xs[known], land_top[known])
        # Median first kills isolated peaks/holes caused by mask rasterisation;
        # the small Gaussian pass keeps the crest painted rather than staircase-like.
        median = median_filter1d(interpolated, radius=4)
        crest = gaussian_filter1d(median, sigma=3.0)
        # Do not extrapolate the crest sideways into open sea. Crest ownership
        # exists only in columns occupied by, or very close to, the transformed
        # central landmass; otherwise the horizon remains a sea horizon.
        known_row = np.isfinite(land_top).astype(np.uint8)[None, :]
        unknown_row = (1 - known_row).astype(np.uint8)
        distance_to_land_column = cv2.distanceTransform(unknown_row, cv2.DIST_L2, 3)[0]
        column_presence = 1.0 - smoothstep(3.0, 18.0, distance_to_land_column)
    else:
        crest = horizon.copy()
        column_presence = np.zeros(w, dtype=np.float32)

    snow_bounds = transformed_region_bounds(manifest, spec, 'snow_peaks')
    if snow_bounds:
        sx0, _, sx1, _ = snow_bounds
    else:
        sx0, sx1 = 960.0, 1775.0
    edge = 90.0
    snow_weight = smoothstep(sx0 - edge, sx0 + edge * 0.35, xs) * (1.0 - smoothstep(sx1 - edge * 0.35, sx1 + edge, xs))
    # Crest-following fades out where the northern silhouette descends too
    # far into the coast; lower coasts keep a sea horizon instead of becoming
    # vertical sky shafts.
    crest_northness = 1.0 - smoothstep(horizon + 82.0, horizon + 168.0, crest)
    mountain_weight = np.clip(snow_weight * column_presence * crest_northness, 0.0, 1.0)

    skyline = horizon * (1.0 - mountain_weight) + crest * mountain_weight
    skyline += noise1d(w, seed + 2) * (1.2 + 2.8 * mountain_weight)
    skyline = np.clip(skyline, 0, h - 1)

    # Preserve a sea anchor around the actual fixed lateral land, not around
    # the coarse semantic polygons. The distance field follows the authored
    # coastlines, so the transition is organic and the islands never float in
    # the sky; open sea farther from those masses may recede into the horizon.
    outside_fixed_land = (~fixed_land).astype(np.uint8)
    distance_from_fixed_land = cv2.distanceTransform(outside_fixed_land, cv2.DIST_L2, 3)
    domain = smoothstep(42.0, 126.0, distance_from_fixed_land)

    yy = np.arange(h, dtype=np.float32)[:, None]
    skyline_img = np.repeat(skyline[None, :], h, axis=0)
    crest_weight_img = np.repeat(mountain_weight[None, :], h, axis=0)
    # Crisp at the painted crest, wide and atmospheric at the open-sea horizon.
    feather_img = np.maximum(float(feather_px), 1.0) + (1.0 - crest_weight_img) * 42.0
    vertical = np.clip((skyline_img + feather_img - yy) / (2.0 * feather_img), 0.0, 1.0).astype(np.float32)
    alpha = np.clip(vertical * domain, 0.0, 1.0).astype(np.float32)
    diagnostics = {
        'skyline': skyline,
        'horizon': horizon,
        'mountainWeight': mountain_weight,
        'domain': domain,
        'mainLand': main_land,
        'mainLandStats': main_stats,
        'snowBounds': snow_bounds,
        'topY': top_y,
    }
    return alpha, diagnostics


def tile_sky_backing(sky_src_rgb, shape, skyline):
    """Native-width horizontal tile with a vertical gradient anchored to the skyline.

    The source wheel tile is darkest at the top and pale near its horizon. A
    static candidate must compress that gradient into the exposed sky band;
    simply clipping rows makes the whole north flat pale blue.
    """
    h, w = shape
    tile_h, tile_w = sky_src_rgb.shape[:2]
    xx = np.mod(np.arange(w), tile_w)[None, :]
    yy = np.arange(h, dtype=np.float32)[:, None]
    # Color must be continuous across columns. Anchoring the gradient to the
    # per-column crest creates vertical stripes even when the alpha mask is
    # correct, so the static backing uses one horizon scale for the whole sky.
    denom = np.full((1, w), 210.0, dtype=np.float32)
    normalized = np.clip(yy / denom, 0.0, 1.0)
    row = 55.0 + normalized * 445.0
    row0 = np.floor(row).astype(np.int32)
    frac = (row - row0).astype(np.float32)
    row0 = np.clip(row0, 0, tile_h - 2)
    row1 = row0 + 1
    xx_rep = np.repeat(xx, h, axis=0)
    top = sky_src_rgb[row0, xx_rep].astype(np.float32)
    bottom = sky_src_rgb[row1, xx_rep].astype(np.float32)
    return top * (1.0 - frac[..., None]) + bottom * frac[..., None]


def compose_candidate(spec, fixed_protect_px=26, horizon_sea_px=28, sky_feather_px=7, seed=13527, mode='geometric'):
    canvas = spec['canvas']
    w, h = canvas['width'], canvas['height']
    base = load_rgba(BASE / 'layers/base_flat.nocanopy.webp')
    sea_layer = load_rgba(BASE / 'layers/Mare.webp')
    painted_rgba = alpha_over(base, sea_layer)
    painted = painted_rgba[..., :3].astype(np.uint8)

    land = load_rgba(BASE / 'masks/land_mask.webp')[..., 3] > 0
    sea = load_rgba(BASE / 'masks/sea_mask.webp')[..., 3] > 0
    fixed_poly = fixed_polygon_mask(spec, (h, w))
    fixed_land = land & fixed_poly
    central_land = land & ~fixed_poly

    fixed_protect = dilated(fixed_land, fixed_protect_px) & fixed_poly
    fixed_alpha = feathered(fixed_protect, 0, 4).astype(np.float32)

    sea_backing, sea_reconstruct_alpha, sea_detail = build_sea_backing(painted, land, sea)

    # The fixed lateral masses are cut out of the source before warping. v4
    # warped them with the continent and then pasted them again at identity,
    # leaving a smaller ghost copy under the preserved one.
    source_alpha = 1.0 - feathered(fixed_protect, 0, 5).astype(np.float32)
    # The source canvas edge is not paintable world: when shifted downward its
    # sea pixels become a perfectly straight horizontal edge line. Cut only sea
    # near the canvas borders; land is preserved so the northern snow crest is
    # not clipped.
    yy_src = np.arange(h, dtype=np.float32)[:, None]
    xx_src = np.arange(w, dtype=np.float32)[None, :]
    edge_x = smoothstep(3.0, 30.0, xx_src) * (1.0 - smoothstep(w - 30.0, w - 3.0, xx_src))
    edge_y = smoothstep(3.0, 34.0, yy_src) * (1.0 - smoothstep(h - 30.0, h - 3.0, yy_src))
    edge_keep = np.repeat(edge_x, h, axis=0) * np.repeat(edge_y, 1, axis=1)
    edge_cut = (1.0 - edge_keep) * (~land).astype(np.float32)
    source_alpha = np.clip(source_alpha * (1.0 - edge_cut), 0.0, 1.0)
    sx, sy = inverse_maps(spec)
    central_rgb, central_alpha = remap_premultiplied(painted, source_alpha, sx, sy)
    central_land_warped = cv2.remap((central_land.astype(np.uint8) * 255), sx, sy, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT).astype(np.float32) / 255.0

    manifest = json.loads((BASE / 'manifest.json').read_text())
    geometric_mode = mode == 'geometric'
    skya_mode = mode == 'skya'
    snow_region = next((r for r in manifest.get('regions', []) if r.get('id') == 'snow_peaks'), None)
    if snow_region:
        b = snow_region['bounds']
        yy0, yy1 = int(b['y']), int(b['y'] + b['height'])
        xx0, xx1 = int(b['x']), int(b['x'] + b['width'])
        snow_source = np.zeros_like(central_land, dtype=bool)
        snow_source[yy0:yy1, xx0:xx1] = central_land[yy0:yy1, xx0:xx1]
    else:
        snow_source = central_land
    crest_land_warped = cv2.remap((snow_source.astype(np.uint8) * 255), sx, sy, interpolation=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT).astype(np.float32) / 255.0

    def build_skya_ownership(top_y, seed=13527):
        """Variant A first-pass: sky fills the vacated strip and continues down
        behind the snowy massif with a broad, noisy, heavily-smoothed horizon.
        No per-column crest following: the contact detail comes from the
        semantic land mask keeping terrain opaque over the sky backing."""
        h, w = fixed_poly.shape
        xs = np.arange(w, dtype=np.float32)
        # broad crest trend: per-column top of snow land, then aggressive smoothing
        land_binary = crest_land_warped > 0.35
        col_top = np.full(w, np.nan, dtype=np.float32)
        for x in range(w):
            ys = np.flatnonzero(land_binary[:, x])
            if len(ys):
                col_top[x] = float(ys[0])
        known = np.flatnonzero(np.isfinite(col_top))
        horizon = np.full(w, top_y + 34.0, dtype=np.float32)
        if len(known) >= 8:
            interp = np.interp(xs, xs[known], col_top[known])
            trend = gaussian_filter1d(median_filter1d(interp, 6), sigma=26.0)
            # weight: full inside snow bbox columns, fading far outside
            x0k, x1k = float(xs[known[0]]), float(xs[known[-1]])
            wgt = smoothstep(x0k - 260.0, x0k + 60.0, xs) * (1.0 - smoothstep(x1k - 60.0, x1k + 260.0, xs))
            # sky ends a bit above the crest trend; crest details come from the land mask
            horizon = horizon * (1.0 - wgt) + (trend - 6.0) * wgt
        horizon += noise1d(w, seed + 5) * 9.0
        yy = np.arange(h, dtype=np.float32)[:, None]
        himg = np.repeat(horizon[None, :], h, axis=0)
        feather = 26.0
        alpha = np.clip((himg + feather - yy) / (2.0 * feather), 0.0, 1.0).astype(np.float32)
        # keep sky out of the fixed lateral masses' sea anchor organically
        outside_fixed_land = (~fixed_land).astype(np.uint8)
        dist = cv2.distanceTransform(outside_fixed_land, cv2.DIST_L2, 3)
        alpha *= smoothstep(30.0, 110.0, dist)
        return np.clip(alpha, 0.0, 1.0).astype(np.float32), horizon
    if skya_mode:
        t = spec['centerTransform']
        top_y = t['scaleAbout']['y'] + (0 - t['scaleAbout']['y']) * t['scale'] + t['postTranslate']['dy']
        sky_alpha, skya_horizon = build_skya_ownership(top_y, seed=seed)
        sky_diag = {'topY': top_y, 'skyline': skya_horizon, 'mainLandStats': None, 'snowBounds': None,
                    'mountainWeight': np.zeros_like(skya_horizon), 'domain': sky_alpha, 'mainLand': np.zeros_like(fixed_poly)}
    else:
        sky_alpha, sky_diag = build_sky_ownership(
            spec,
            central_land_warped,
            crest_land_warped,
            fixed_poly,
            fixed_land,
            manifest,
            horizon_sea_px=horizon_sea_px,
            feather_px=sky_feather_px,
            seed=seed,
        )

    sky_src = load_rgb(BASE / 'fx/sky/sky-wheel-base.webp')
    top_y = sky_diag['topY']
    # Keep the painted sky at native scale and tile it horizontally, as the
    # runtime TilingSprite does. v4 stretched the 1024px tile to 2752px.
    sky_canvas = tile_sky_backing(sky_src, (h, w), sky_diag['skyline'])

    out = sea_backing.astype(np.float32)
    central_land_preserve = feathered(dilated(central_land_warped > 0.28, 7), 0, 3).astype(np.float32)
    if geometric_mode:
        # Geometry-only candidate: no sky at all. The vacated northern strip
        # stays real alpha-0 so the sky slice can composite behind it later.
        central_alpha_composite = central_alpha
    elif skya_mode:
        sa = sky_alpha[..., None]
        out = sky_canvas * sa + out * (1.0 - sa)
        # erase northern sea in sky ownership, keep land opaque via semantic mask
        central_alpha_composite = central_alpha * (1.0 - sky_alpha * (1.0 - central_land_preserve))
    else:
        # Sky is a backing layer, not an overlay clipped by a one-dimensional
        # skyline. Central terrain is then painted back over it using the warped
        # semantic land mask, so the visible contact follows the actual painted
        # land silhouette instead of producing vertical sky shafts.
        sa = sky_alpha[..., None]
        out = sky_canvas * sa + out * (1.0 - sa)
        central_alpha_composite = central_alpha * (1.0 - sky_alpha * (1.0 - central_land_preserve))
    ca = np.clip(central_alpha_composite, 0.0, 1.0)[..., None]
    out = central_rgb * ca + out * (1.0 - ca)
    fa = fixed_alpha[..., None]
    out = painted.astype(np.float32) * fa + out * (1.0 - fa)
    out = np.clip(out, 0, 255).astype(np.uint8)

    final_alpha = np.full((h, w), 255, dtype=np.uint8)
    empty_strip = np.zeros((h, w), dtype=bool)
    if geometric_mode and not skya_mode:
        yy = np.arange(h, dtype=np.float32)[:, None]
        t = spec['centerTransform']
        top_y = t['scaleAbout']['y'] + (0 - t['scaleAbout']['y']) * t['scale'] + t['postTranslate']['dy']
        covered = (central_alpha > 0.01) | (fixed_alpha > 0.01)
        empty_strip = (yy < top_y) & ~covered
        final_alpha[empty_strip] = 0
    out_rgba = np.dstack([out, final_alpha])

    # Layer outputs are written separately below; keeping construction explicit
    # makes the runtime ownership readable instead of hiding it in one flat file.
    central_layer = np.zeros((h, w, 4), dtype=np.uint8)
    central_layer[..., :3] = np.clip(central_rgb, 0, 255).astype(np.uint8)
    central_layer[..., 3] = np.clip(np.clip(central_alpha_composite, 0.0, 1.0) * 255, 0, 255).astype(np.uint8)
    fixed_layer = np.zeros((h, w, 4), dtype=np.uint8)
    fixed_layer[..., :3] = painted
    fixed_layer[..., 3] = np.clip(fixed_alpha * 255, 0, 255).astype(np.uint8)
    sky_layer = np.zeros((h, w, 4), dtype=np.uint8)
    sky_layer[..., :3] = np.clip(sky_canvas, 0, 255).astype(np.uint8)
    sky_layer[..., 3] = np.clip(sky_alpha * 255, 0, 255).astype(np.uint8)

    skyline_visual = np.zeros((h, w), dtype=np.uint8)
    for x, y in enumerate(sky_diag['skyline']):
        yi = int(round(y))
        if 0 <= yi < h:
            skyline_visual[max(0, yi - 1):min(h, yi + 2), x] = 255

    diagnostics = {
        'fixedLand': (fixed_land.astype(np.uint8) * 255),
        'fixedProtect': (fixed_protect.astype(np.uint8) * 255),
        'centralAlpha': np.clip(np.clip(central_alpha_composite, 0.0, 1.0) * 255, 0, 255).astype(np.uint8),
        'skyAlpha': np.clip(sky_alpha * 255, 0, 255).astype(np.uint8),
        'skyline': skyline_visual,
        'seaReconstructAlpha': np.clip(sea_reconstruct_alpha * 255, 0, 255).astype(np.uint8),
        'seaDetail': np.clip((sea_detail - sea_detail.min()) / max(1e-6, float(sea_detail.max() - sea_detail.min())) * 255, 0, 255).astype(np.uint8),
        'transformedCentralLand': np.clip(central_land_warped * 255, 0, 255).astype(np.uint8),
        'emptyStrip': (empty_strip.astype(np.uint8) * 255) if geometric_mode else np.zeros((h, w), dtype=np.uint8),
    }
    layers = {
        'sea-backing': sea_backing,
        'central-transformed': central_layer,
        'fixed-identity': fixed_layer,
        'sky-backing': sky_layer,
    }
    meta = {
        'schema': 'mappa2-recomposed-candidate/v2',
        'sourceSpec': '.mw/specs/mappa2-apron/final-composition-spec.json',
        'inputs': [
            'layers/base_flat.nocanopy.webp',
            'layers/Mare.webp',
            'masks/land_mask.webp',
            'masks/sea_mask.webp',
            'manifest.json#regions/snow_peaks',
            'fx/sky/sky-wheel-base.webp',
        ],
        'mode': mode,
        'fixedProtectPx': fixed_protect_px,
        'horizonSeaPx': horizon_sea_px,
        'skyFeatherPx': sky_feather_px,
        'seed': seed,
        'transformedTopY': float(top_y),
        'mainCentralLandComponent': sky_diag['mainLandStats'],
        'snowPeaksTransformedBounds': sky_diag['snowBounds'],
        'interpretation': 'sea backing reconstructed from sea pixels; fixed land excluded from warp and reapplied once at identity; central content scales 0.90/+58; sky ownership follows the transformed crest and is suppressed inside fixed side ownership',
        'caveat': 'visual candidate for T16-C/D quality gate, not production integration; dynamic wheel/stars remain runtime layers and are not baked',
    }
    return out_rgba, diagnostics, layers, meta


def write_image(path, array):
    if array.ndim == 2:
        Image.fromarray(array).save(path)
    elif array.shape[2] == 4:
        Image.fromarray(array, 'RGBA').save(path)
    else:
        Image.fromarray(array).save(path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--out-dir', default='.mw/specs/mappa2-apron/recomposed-candidate')
    parser.add_argument('--fixed-protect-px', type=int, default=26)
    parser.add_argument('--horizon-sea-px', type=float, default=28)
    parser.add_argument('--sky-feather-px', type=float, default=7)
    parser.add_argument('--seed', type=int, default=13527)
    parser.add_argument('--mode', choices=['geometric', 'sky', 'skya'], default='geometric')
    args = parser.parse_args()
    out_dir = ROOT / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)
    spec = json.loads(SPEC_PATH.read_text())
    candidate, diagnostics, layers, meta = compose_candidate(
        spec,
        fixed_protect_px=args.fixed_protect_px,
        horizon_sea_px=args.horizon_sea_px,
        sky_feather_px=args.sky_feather_px,
        seed=args.seed,
        mode=args.mode,
    )
    Image.fromarray(candidate, 'RGBA').save(out_dir / 'mappa2-recomposed-candidate.webp', quality=92)
    for name, arr in diagnostics.items():
        write_image(out_dir / f'diagnostic-{name}.png', arr)
    for name, arr in layers.items():
        write_image(out_dir / f'layer-{name}.webp', arr)
    (out_dir / 'candidate-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(json.dumps({'out': str(out_dir), 'topY': meta['transformedTopY'], 'fixedProtectPx': args.fixed_protect_px, 'horizonSeaPx': args.horizon_sea_px}))


if __name__ == '__main__':
    main()

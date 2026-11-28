#!/usr/bin/env python3
"""Extract the Night 11 lower navbar as a versioned transparent production asset.

Recipe (no generative step): crop the baptised reference, separate the painted
navbar from clouds/map with a spatial envelope + material classifier, keep the
city medallion and enamel/seat interiors opaque, remove baked pictograms only
inside seat wells, and regrade emerald enamel towards the project nav material
(median Lab 18.7/-19.1/4.7 measured by material_palette.py).

Outputs are diagnostic artifacts in .mw/specs/hud-real/nav-night11/ and the
production asset public/assets/ui/hud-real/nav/bar-night11-v1.webp.
"""
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11.png'
SPEC_DIR = ROOT / '.mw/specs/hud-real/nav-night11'
OUT = ROOT / 'public/assets/ui/hud-real/nav/bar-night11-v1.webp'
CROP_BOX = (390, 710, 1285, 941)  # left, top, right, bottom on ref-hud-night-11.png
TARGET_SIZE = (1027, 263)  # same canvas as nav v1 assets; crop aspect differs by <1%
# Seat centres/radii in crop coordinates, measured on source-crop-grid.png.
SEATS = [
    {'id': 'left_outer', 'cx': 258, 'cy': 137, 'r': 38},
    {'id': 'left_inner', 'cx': 330, 'cy': 140, 'r': 36},
    {'id': 'right_inner', 'cx': 568, 'cy': 140, 'r': 36},
    {'id': 'right_outer', 'cx': 647, 'cy': 137, 'r': 38},
]
MEDALLION = {'cx': 450, 'cy': 132, 'r': 76}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def srgb_to_lab(rgb):
    m = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    w = np.array([0.95047, 1.0, 1.08883])
    c = rgb.astype(np.float64) / 255.0
    lin = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    xyz = lin @ m.T / w
    f = np.where(xyz > 216 / 24389, np.cbrt(xyz), (24389 / 27 * xyz + 16) / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def lab_to_rgb(lab):
    m = np.array([[0.4124564, 0.3575761, 0.1804375], [0.2126729, 0.7151522, 0.0721750], [0.0193339, 0.1191920, 0.9503041]])
    w = np.array([0.95047, 1.0, 1.08883])
    fy = (lab[..., 0] + 16) / 116
    f = np.stack([fy + lab[..., 1] / 500, fy, fy - lab[..., 2] / 200], -1)
    xyz = np.where(f ** 3 > 216 / 24389, f ** 3, (116 * f - 16) / (24389 / 27)) * w
    lin = np.clip(xyz @ np.linalg.inv(m).T, 0, 1)
    c = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)
    return np.clip(np.round(c * 255), 0, 255).astype(np.uint8)


def polygon_mask(shape, pts):
    m = np.zeros(shape, dtype=np.uint8)
    cv2.fillPoly(m, [np.array(pts, dtype=np.int32)], 255)
    return m.astype(bool)


def build_mask(rgb):
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255

    # Broad silhouette envelope: keeps sea/land/sky out before material classification.
    envelope = polygon_mask((h, w), [
        (55, 145), (76, 128), (105, 111), (132, 96), (165, 99), (202, 94),
        (365, 86), (391, 72), (405, 58), (426, 49), (450, 48), (475, 55),
        (496, 74), (520, 86), (704, 90), (748, 96), (786, 111), (821, 132),
        (842, 149), (823, 169), (790, 165), (755, 176), (710, 184), (526, 177),
        (497, 190), (475, 215), (451, 222), (428, 212), (407, 188), (382, 176),
        (178, 180), (132, 171), (96, 178), (69, 165),
    ])

    # Opaque interior shapes: medallion art is part of the signed piece; the enamel band
    # and round seats remain continuous even where baked pictograms are later cleaned.
    opaque = np.zeros((h, w), dtype=bool)
    cx, cy, r = MEDALLION['cx'], MEDALLION['cy'], MEDALLION['r']
    opaque |= (xx - cx) ** 2 + (yy - cy) ** 2 <= r ** 2
    for seat in SEATS:
        opaque |= (xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2 <= (seat['r'] - 2) ** 2
    # Curved enamel body: dense polygons follow the gold rim measured on the crop.
    # They are deliberately below the background city skyline: that skyline is map
    # behind the mockup bar, not navbar art, and must not be extracted.
    left_body = [(158, 128), (172, 118), (184, 114), (220, 110), (270, 108), (330, 108), (382, 109), (397, 114), (394, 154), (380, 165), (330, 173), (270, 177), (220, 173), (180, 166), (154, 154), (146, 142)]
    right_body = [(518, 109), (570, 108), (630, 108), (680, 110), (716, 115), (728, 120), (742, 128), (765, 143), (748, 154), (700, 170), (640, 176), (580, 174), (525, 166), (505, 157), (503, 114)]
    opaque |= polygon_mask((h, w), left_body)
    opaque |= polygon_mask((h, w), right_body)

    gold = (H >= 18) & (H <= 62) & (S >= .25) & (V >= .20)
    emerald = (H >= 75) & (H <= 178) & (S >= .20) & (V >= .08) & (V < .90)
    dark_material = (V < .28) & (S > .12)
    bright_gem = (H >= 75) & (H <= 175) & (S >= .30) & (V >= .55)
    strong_gold = (H >= 24) & (H <= 55) & (S >= .48) & (V >= .34)
    strong_emerald = (H >= 78) & (H <= 168) & (S >= .34) & (V >= .12)
    material = envelope & (gold | emerald | dark_material | bright_gem)
    # Outside the dense body/medallion core, accept only saturated ornament material.
    # This is the skyline guard: dull/dark castle pixels may touch the gold rim in the
    # mockup, but they are world background and cannot ride into the navbar alpha.
    outside_core = ~opaque
    material &= ~(outside_core & ~(strong_gold | strong_emerald | bright_gem))
    # Do not let dark sea/rock above the bar leak in: dark material is accepted only in
    # the lower silhouette or very close to already-opaque painted shapes.
    opaque_dist = cv2.distanceTransform((~opaque).astype(np.uint8), cv2.DIST_L2, 3)
    material &= ~(dark_material & (yy < 92) & (opaque_dist > 5))
    # Along the two long enamel spans the only material allowed above the opaque body
    # is the gold rim itself (±5 px around the measured rim centreline). This removes
    # the map city skyline while keeping rim highlights and small studs.
    rim_l_x = np.array([180, 220, 270, 330, 382], dtype=float)
    rim_l_y = np.array([109, 105, 103, 103, 104], dtype=float)
    rim_r_x = np.array([518, 570, 630, 680, 720], dtype=float)
    rim_r_y = np.array([104, 103, 103, 105, 110], dtype=float)
    rim_y = np.full_like(yy, 999, dtype=float)
    in_l = (xx >= 180) & (xx <= 382)
    in_r = (xx >= 518) & (xx <= 720)
    rim_y[in_l] = np.interp(xx[in_l], rim_l_x, rim_l_y)
    rim_y[in_r] = np.interp(xx[in_r], rim_r_x, rim_r_y)
    central_spans = in_l | in_r
    near_or_below_rim = (yy >= rim_y - 5)
    material &= ~(central_spans & outside_core & ~near_or_below_rim)
    # Leafy tips sit against clouds, not against the skyline: there the full material
    # classifier is safe and preserves thin branches that the strict skyline guard
    # would otherwise amputate.
    endpoint_zone = envelope & (yy >= 95) & ((xx <= 185) | (xx >= 715))
    material |= endpoint_zone & (gold | emerald | dark_material | bright_gem)

    mask = opaque | material
    # Keep the dominant connected silhouette; small cloud/land specks cannot survive.
    n, cc, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    keep = np.zeros_like(mask)
    if n > 1:
        main = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        keep = cc == main
        # Reattach small painted fragments very close to the main silhouette (leaf veins/gems).
        for i in range(1, n):
            if i != main and stats[i, cv2.CC_STAT_AREA] > 12:
                frag = cc == i
                dist = cv2.distanceTransform((~keep).astype(np.uint8), cv2.DIST_L2, 3)
                if (frag & (dist <= 2)).any():
                    keep |= frag
    mask = keep
    # Close pinholes in painted material, but do not fill intentional negative spaces wholesale.
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    mask = cv2.morphologyEx(mask.astype(np.uint8), cv2.MORPH_CLOSE, kernel, iterations=1).astype(bool)
    return mask, {'envelope': envelope, 'opaque': opaque, 'material': material}


def fill_enamel_body(rgb):
    """Rebuild the long enamel spans with the project emerald material.

    Night 11's dark glass is translucent enough that the map city behind the mockup
    would otherwise be baked into the extracted asset. This deterministic fill keeps
    the painted grain scale (seeded blurred noise) and the approved project enamel
    ramp; gold rims/gems, seat wells and the city medallion are excluded.
    """
    out = rgb.copy()
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    left_body = [(158, 128), (172, 118), (184, 114), (220, 110), (270, 108), (330, 108), (382, 109), (397, 114), (394, 154), (380, 165), (330, 173), (270, 177), (220, 173), (180, 166), (154, 154), (146, 142)]
    right_body = [(518, 109), (570, 108), (630, 108), (680, 110), (716, 115), (728, 120), (742, 128), (765, 143), (748, 154), (700, 170), (640, 176), (580, 174), (525, 166), (505, 157), (503, 114)]
    body = polygon_mask((h, w), left_body) | polygon_mask((h, w), right_body)
    body = cv2.erode(body.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1).astype(bool)
    cx, cy, r = MEDALLION['cx'], MEDALLION['cy'], MEDALLION['r']
    body &= ~((xx - cx) ** 2 + (yy - cy) ** 2 <= (r + 5) ** 2)
    for seat in SEATS:
        body &= ~((xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2 <= (seat['r'] + 3) ** 2)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255
    gold_detail = (H >= 20) & (H <= 60) & (S >= .42) & (V >= .34)
    gem_detail = (H >= 75) & (H <= 170) & (S >= .42) & (V >= .55)
    body &= ~(gold_detail | gem_detail)

    # Project enamel ramp from material-palette-nav: shadow #01110a, median #063427,
    # light #00462f. Vertical falloff + broad horizontal curvature, then fine grain.
    shadow = np.array([1, 17, 10], dtype=float)
    mid = np.array([6, 52, 39], dtype=float)
    light = np.array([0, 70, 47], dtype=float)
    yn = np.clip((yy - 108) / 68, 0, 1)[..., None]
    xn = np.clip(np.abs(xx - 450) / 390, 0, 1)[..., None]
    crown = np.clip(1 - yn, 0, 1) * (0.68 + 0.32 * (1 - xn))
    base = mid * (0.78 + 0.34 * crown) + shadow * (0.22 * yn)
    base = base * (1 - 0.20 * xn) + light * (0.16 * crown)
    rng = np.random.default_rng(13711)
    noise = rng.normal(0, 1, (h, w, 1))
    noise = cv2.GaussianBlur(noise, (0, 0), 5).reshape(h, w, 1)
    noise = noise / max(float(np.std(noise)), 1e-6)
    fine = rng.normal(0, 1, (h, w, 1))
    fine = cv2.GaussianBlur(fine, (0, 0), 1.2).reshape(h, w, 1)
    fine = fine / max(float(np.std(fine)), 1e-6)
    grain = 1 + noise * 0.055 + fine * 0.018
    enamel = np.clip(base * grain, 0, 255)
    out[body] = enamel[body].astype(np.uint8)
    return out, body


def clean_seats(rgb, alpha):
    """Remove baked pictograms from seat wells while preserving rings and enamel texture.

    The pictograms are light/warm. They are inpainted only inside r-9 of each seat;
    the annulus itself is left untouched. A faint radial enamel glaze then re-centres
    the well so live DOM glyphs sit on quiet material rather than on inpaint texture.
    """
    out = rgb.copy()
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    inpaint_mask = np.zeros((h, w), dtype=np.uint8)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255
    for seat in SEATS:
        d2 = (xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2
        inner = d2 <= (seat['r'] - 6) ** 2
        # Clean the whole interior disk, not just detected light pixels: low-saturation
        # parchment/figure pixels are baked pictograms too. The annulus and outer ring stay source pixels.
        inpaint_mask[inner] = 255
    inpaint_mask = cv2.dilate(inpaint_mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1)
    bgr = cv2.cvtColor(out, cv2.COLOR_RGB2BGR)
    inpainted = cv2.cvtColor(cv2.inpaint(bgr, inpaint_mask, 3, cv2.INPAINT_TELEA), cv2.COLOR_BGR2RGB)
    out[inpaint_mask > 0] = inpainted[inpaint_mask > 0]

    # Quiet lacquer interior: the pictogram is fully removed, not merely dimmed. The
    # seat well is built as a radial petrol lacquer disc (profile #07161f → #030d0f),
    # with a restrained emerald cast so it belongs to the bar without becoming a glow.
    center_col = np.array([11, 32, 32], dtype=float)
    edge_col = np.array([3, 13, 15], dtype=float)
    for seat in SEATS:
        d = np.sqrt((xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2)
        inner = (d <= seat['r'] - 6) & (alpha > 0)
        t = np.clip(d / max(seat['r'] - 6, 1), 0, 1)[..., None]
        vertical = np.clip((yy - (seat['cy'] - seat['r'])) / max(seat['r'] * 2, 1), 0, 1)[..., None]
        base = center_col * (1 - t) + edge_col * t
        base = base * (0.88 + 0.20 * (1 - vertical))
        blend = 0.88
        out[inner] = np.clip(out[inner].astype(float) * (1 - blend) + base[inner] * blend, 0, 255).astype(np.uint8)

    # Rebuild the thin seat rings as a clean annulus. The baked pictograms touch the
    # lower annulus in the source; copying it would keep fragments of castle/scroll/
    # figures alive. The ring remains extracted in scale and placement, while its
    # metal is a deterministic angular bronze ramp with a warm upper-left highlight.
    for seat in SEATS:
        d = np.sqrt((xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2)
        ring = (d > seat['r'] - 6) & (d <= seat['r'] - 1) & (alpha > 0)
        t = np.clip((d - (seat['r'] - 6)) / 5, 0, 1)[..., None]
        angle = np.arctan2(yy - seat['cy'], xx - seat['cx'])[..., None]
        highlight = (np.cos(angle + 2.35) + 1) / 2
        bronze = np.array([80, 48, 12], dtype=float)
        gold = np.array([197, 139, 52], dtype=float)
        cream = np.array([241, 216, 138], dtype=float)
        band = bronze * (1 - t) + gold * t
        band = band * (0.76 + 0.28 * highlight) + cream * (0.16 * np.sin(np.pi * t) * highlight)
        out[ring] = np.clip(band[ring], 0, 255).astype(np.uint8)
    return out, inpaint_mask


def regrade_enamel(rgb, mask):
    """Move green enamel medians towards the project nav enamel without touching gold/gems."""
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255
    enamel = mask & (H >= 78) & (H <= 170) & (S >= .18) & (V >= .07) & (V < .72)
    # Exclude bright gem spikes: high value/high saturation pixels stay as gems.
    enamel &= ~((V > .52) & (S > .48))
    lab = srgb_to_lab(rgb)
    before = lab[enamel]
    if len(before) == 0:
        return rgb, enamel, None
    target = np.array([18.7, -19.1, 4.7])
    current = np.median(before, axis=0)
    shift = target - current
    lab2 = lab.copy()
    # Full median correction on a/b, partial L correction so the source's contrast envelope survives.
    lab2[..., 0] = np.clip(lab2[..., 0] + shift[0] * 0.82, 0, 100)
    lab2[..., 1] = lab2[..., 1] + shift[1]
    lab2[..., 2] = lab2[..., 2] + shift[2]
    graded = lab_to_rgb(lab2)
    out = rgb.copy()
    out[enamel] = graded[enamel]
    after_lab = srgb_to_lab(out)
    report = {
        'pixels': int(enamel.sum()),
        'before_median_lab': [round(float(v), 2) for v in current],
        'after_median_lab': [round(float(v), 2) for v in np.median(after_lab[enamel], axis=0)],
        'before_L_p5_p95': [round(float(v), 2) for v in np.percentile(before[:, 0], [5, 95])],
        'after_L_p5_p95': [round(float(v), 2) for v in np.percentile(after_lab[enamel][:, 0], [5, 95])],
    }
    return out, enamel, report


def composite_preview(rgba, path, bg=(18, 78, 78)):
    im = Image.fromarray(rgba, 'RGBA')
    back = Image.new('RGBA', im.size, (*bg, 255))
    # checker-ish diagnostic: horizontal dark/light teal stripes expose halos without hiding silhouette.
    d = ImageDraw.Draw(back)
    for y in range(0, im.height, 16):
        d.rectangle((0, y, im.width, min(im.height, y + 8)), fill=(*bg, 255))
        d.rectangle((0, min(im.height, y + 8), im.width, min(im.height, y + 16)), fill=(42, 104, 96, 255))
    back.alpha_composite(im)
    back.convert('RGB').save(path)


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    src = Image.open(SRC).convert('RGB')
    crop = src.crop(CROP_BOX)
    crop_path = SPEC_DIR / 'source-crop-navbar-region.png'
    if not crop_path.exists():
        crop.save(crop_path)
    rgb = np.array(crop)
    enamel_filled, body_fill_mask = fill_enamel_body(rgb)
    pre_alpha = np.full(rgb.shape[:2], 255, dtype=np.uint8)
    cleaned, baked_mask = clean_seats(enamel_filled, pre_alpha)
    mask, layers = build_mask(cleaned)
    alpha = (mask.astype(np.uint8) * 255)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    alpha_hard = (alpha > 20).astype(np.uint8) * 255

    graded, enamel_mask, enamel_report = regrade_enamel(cleaned, alpha_hard > 0)

    rgba_crop = np.dstack([graded, alpha])
    # Resize the whole crop once; source and target aspect differ by less than 1%.
    rgba = cv2.resize(rgba_crop, TARGET_SIZE, interpolation=cv2.INTER_LANCZOS4)
    # Avoid translucent matte pollution at edges: alpha stays feathered, RGB is untouched.
    Image.fromarray(rgba, 'RGBA').save(OUT, 'WEBP', quality=95, method=6)

    # Diagnostics in spec dir (crop-scale, easier to inspect).
    rgba_diag = np.dstack([graded, alpha])
    Image.fromarray(rgba_diag, 'RGBA').save(SPEC_DIR / 'navbar-night11-v1-crop-rgba.png')
    Image.fromarray(alpha).save(SPEC_DIR / 'navbar-night11-v1-alpha.png')
    Image.fromarray((layers['material'].astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v1-material-mask.png')
    Image.fromarray((enamel_mask.astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v1-enamel-mask.png')
    Image.fromarray((body_fill_mask.astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v1-body-fill-mask.png')
    composite_preview(rgba_diag, SPEC_DIR / 'navbar-night11-v1-preview-teal.png')
    composite_preview(rgba, SPEC_DIR / 'navbar-night11-v1-production-preview.png')

    recipe = {
        'id': 'nav-night11-v1',
        'source': str(SRC.relative_to(ROOT)),
        'source_sha256': sha256(SRC),
        'crop_box': CROP_BOX,
        'target_size': TARGET_SIZE,
        'seats_crop_px': SEATS,
        'medallion_crop_px': MEDALLION,
        'classification': 'spatial envelope + opaque medallion/seat interiors + gold/emerald/dark material classifier; dominant connected component; 1px close; gaussian feather 3x3',
        'seat_cleanup': 'interior disks inpainted then rebuilt as radial petrol lacquer inside r-8; rings untouched',
        'enamel_regrade': enamel_report,
        'body_enamel_fill': 'deterministic project-emerald gradient + seeded blurred grain; excludes gold/gems, medallion and seat wells; removes translucent baked map skyline',
        'outputs': {
            'production': str(OUT.relative_to(ROOT)),
            'production_sha256': sha256(OUT),
            'spec_preview': '.mw/specs/hud-real/nav-night11/navbar-night11-v1-preview-teal.png',
            'alpha': '.mw/specs/hud-real/nav-night11/navbar-night11-v1-alpha.png',
        },
    }
    (SPEC_DIR / 'navbar-night11-v1-recipe.json').write_text(json.dumps(recipe, indent=2, ensure_ascii=False))
    print(json.dumps(recipe['outputs'] | {'enamel': enamel_report}, indent=2))


if __name__ == '__main__':
    main()

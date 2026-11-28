#!/usr/bin/env python3
"""Extract Night 11 navbar v2: closer lens silhouette + separate seat pictograms.

v1 flattened the ribbon into a nearly straight horizontal band and discarded the
warm skyline/crown material that makes the mockup silhouette read as Night 11.
v2 keeps the signed curved ribbon envelope, admits the warm city-crown fragments
above it, and exports the four baked pictograms as transparent reusable icons
before the seat wells are cleaned. No generative step.
"""
import hashlib
import importlib.util
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
V1_PATH = ROOT / 'scripts/hud-real/extract-nav-night11.py'
spec = importlib.util.spec_from_file_location('nav_v1', V1_PATH)
v1 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(v1)

SRC = v1.SRC
SPEC_DIR = ROOT / '.mw/specs/hud-real/nav-night11-v2'
OUT = ROOT / 'public/assets/ui/hud-real/nav/bar-night11-v2.webp'
ICON_DIR = ROOT / 'public/assets/ui/hud-real/nav/icons-night11-v2'
CROP_BOX = v1.CROP_BOX
TARGET_SIZE = v1.TARGET_SIZE
SEATS = [
    {'id': 'left_outer', 'cx': 252.5, 'cy': 148.5, 'r': 38},
    {'id': 'left_inner', 'cx': 334.5, 'cy': 159.5, 'r': 35},
    {'id': 'right_inner', 'cx': 560.5, 'cy': 159.5, 'r': 35},
    {'id': 'right_outer', 'cx': 639.5, 'cy': 150.5, 'r': 38},
]
v1.SEATS = SEATS
MEDALLION = v1.MEDALLION
ICON_IDS = ['village', 'map', 'roster', 'stash']

# Curved lens body measured on source-crop-grid.png. v1 used a mostly flat top at
# y≈108; the signed ribbon rises towards the medallion and falls again into the tips.
LEFT_BODY = [
    (148, 143), (166, 127), (190, 116), (220, 108), (260, 101), (305, 95),
    (350, 93), (390, 95), (405, 105), (405, 154), (388, 168), (350, 179),
    (300, 184), (250, 181), (205, 175), (170, 164),
]
RIGHT_BODY = [
    (495, 105), (510, 95), (550, 93), (595, 95), (640, 101), (680, 108),
    (710, 116), (734, 127), (752, 143), (730, 164), (695, 175), (650, 181),
    (600, 184), (550, 179), (512, 168), (495, 154),
]
# Warm city crown behind/above the ribbon. It is part of the signed bottom
# silhouette in the mockup; blue sea and white clouds remain excluded materially.
CROWN_ZONE = [
    (225, 109), (244, 88), (275, 72), (315, 58), (360, 55), (398, 42),
    (430, 42), (450, 40), (472, 42), (505, 45), (545, 55), (590, 58),
    (630, 75), (665, 91), (684, 109), (650, 119), (250, 119),
]


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def polygon_mask(shape, pts):
    return v1.polygon_mask(shape, pts)


def body_mask(shape):
    return polygon_mask(shape, LEFT_BODY) | polygon_mask(shape, RIGHT_BODY)


def fill_enamel_body_v2(rgb):
    """Rebuild only the curved enamel lens, preserving gold rims/gems/medallion/seats."""
    out = rgb.copy()
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    body = body_mask((h, w))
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

    shadow = np.array([1, 17, 10], dtype=float)
    mid = np.array([6, 52, 39], dtype=float)
    light = np.array([0, 70, 47], dtype=float)
    yn = np.clip((yy - 96) / 82, 0, 1)[..., None]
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
    enamel = np.clip(base * (1 + noise * 0.055 + fine * 0.018), 0, 255)
    out[body] = enamel[body].astype(np.uint8)
    return out, body


def build_mask_v2(rgb):
    """Classifier for v2: curved ribbon + medallion + leafy tips + warm city crown."""
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255

    envelope = polygon_mask((h, w), [
        (55, 145), (76, 128), (105, 111), (132, 96), (165, 99), (202, 94),
        (225, 108), (244, 88), (275, 72), (315, 58), (360, 55), (398, 42),
        (430, 42), (450, 40), (472, 42), (505, 45), (545, 55), (590, 58),
        (630, 75), (665, 91), (684, 108), (704, 90), (748, 96), (786, 111),
        (821, 132), (842, 149), (823, 169), (790, 165), (755, 176), (710, 184),
        (526, 177), (497, 190), (475, 215), (451, 222), (428, 212), (407, 188),
        (382, 176), (178, 180), (132, 171), (96, 178), (69, 165),
    ])

    opaque = body_mask((h, w))
    cx, cy, r = MEDALLION['cx'], MEDALLION['cy'], MEDALLION['r']
    opaque |= (xx - cx) ** 2 + (yy - cy) ** 2 <= r ** 2
    for seat in SEATS:
        opaque |= (xx - seat['cx']) ** 2 + (yy - seat['cy']) ** 2 <= (seat['r'] - 2) ** 2

    gold = (H >= 18) & (H <= 62) & (S >= .25) & (V >= .20)
    emerald = (H >= 75) & (H <= 178) & (S >= .20) & (V >= .08) & (V < .90)
    dark_material = (V < .28) & (S > .12)
    bright_gem = (H >= 75) & (H <= 175) & (S >= .30) & (V >= .55)
    strong_gold = (H >= 24) & (H <= 55) & (S >= .48) & (V >= .34)
    strong_emerald = (H >= 78) & (H <= 168) & (S >= .34) & (V >= .12)
    material = envelope & (gold | emerald | dark_material | bright_gem)

    # City crown: warm/dark architectural pixels only. Blue water and low-saturation
    # clouds are excluded; gaps remain transparent instead of baking the mockup sea.
    crown_zone = polygon_mask((h, w), CROWN_ZONE)
    warm_architecture = (H >= 8) & (H <= 70) & (S >= .18) & (V >= .10)
    dark_architecture = (H >= 0) & (H <= 80) & (S >= .10) & (V < .30)
    # Keep the crown architectural, not atmospheric: pale/low-saturation skyline-shaped
    # background forms a translucent rectangular haze around the medallion when composited
    # over the live sea (Director rejection 2026-11-27). Only saturated warm/dark built
    # matter is signed; gaps stay transparent rather than becoming a square patch.
    crown_material = crown_zone & (warm_architecture | dark_architecture | strong_gold)
    material |= crown_material

    # In the long spans, material above the curved body must either belong to the
    # crown zone or be a strong rim/stud ornament; this still blocks sea/rock noise.
    outside_core = ~opaque
    curved_core = body_mask((h, w))
    above_lens = envelope & ~curved_core & ~crown_zone & (yy < 112) & (xx > 175) & (xx < 725)
    material &= ~(above_lens & outside_core & ~(strong_gold | strong_emerald | bright_gem))

    endpoint_zone = envelope & (yy >= 95) & ((xx <= 185) | (xx >= 715))
    bright_cloud = (S < .22) & (V > .55)
    weak_warm_leaf = (H >= 0) & (H <= 80) & (S >= .06) & (V >= .08) & ~bright_cloud
    dark_neutral_leaf = (V < .35) & (S >= .03) & ~((S < .08) & (V > .24))
    endpoint_material = endpoint_zone & (gold | emerald | dark_material | bright_gem | weak_warm_leaf | dark_neutral_leaf)
    endpoint_material = cv2.morphologyEx(endpoint_material.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1).astype(bool)
    material |= endpoint_material

    mask = opaque | material
    # Crown material was spatially classified already; keep thin spires even when
    # anti-aliased one-pixel gaps detach them from the ribbon component.
    mask |= crown_material
    mask |= endpoint_material
    # Cloud contamination guard: the leafy tips often cross bright clouds in the
    # mockup. Low-saturation bright pixels in the endpoint wedge are backdrop,
    # never metal leaf; remove them before feathering or they read as white blobs.
    cloud_like = (S < .18) & (V > .32)
    mask &= ~(endpoint_zone & cloud_like)
    n, cc, stats, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8), connectivity=8)
    keep = np.zeros_like(mask)
    if n > 1:
        main = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        keep = cc == main
        for i in range(1, n):
            if i != main and stats[i, cv2.CC_STAT_AREA] > 12:
                frag = cc == i
                dist = cv2.distanceTransform((~keep).astype(np.uint8), cv2.DIST_L2, 3)
                if (frag & (dist <= 2)).any():
                    keep |= frag
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    mask = cv2.morphologyEx(keep.astype(np.uint8), cv2.MORPH_CLOSE, kernel, iterations=1).astype(bool)
    return mask, {'envelope': envelope, 'opaque': opaque, 'material': material, 'crown_zone': crown_zone}


def extract_icons(rgb):
    """Extract the four warm pictograms before the seat interiors are cleaned."""
    ICON_DIR.mkdir(parents=True, exist_ok=True)
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255
    yy, xx = np.indices(rgb.shape[:2])
    outputs = {}
    for seat, icon_id in zip(SEATS, ICON_IDS):
        cx, cy = seat['cx'], seat['cy']
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        inner = d <= 27
        warm_light = (V >= .34) & (((H >= 12) & (H <= 72) & (S >= .12)) | ((S < .28) & (V >= .48)))
        mask = (inner & warm_light).astype(np.uint8) * 255
        # Keep only components close to the pictogram centre; this rejects ring sparks.
        n, cc, stats, centroids = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), connectivity=8)
        keep = np.zeros_like(mask)
        for i in range(1, n):
            if stats[i, cv2.CC_STAT_AREA] < 2:
                continue
            dx, dy = centroids[i][0] - cx, centroids[i][1] - cy
            # The inner annulus leaves bright crescents/sparks in the upper half of
            # every well. Pictograms are centred lower (their mass crosses the seat
            # centre); upper-ring fragments have strongly negative centroids.
            upper_ring_fragment = dy < -7
            if not upper_ring_fragment and dx * dx + dy * dy <= 24 ** 2:
                keep[cc == i] = 255
        mask = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)), iterations=1)
        alpha = cv2.GaussianBlur(mask, (3, 3), 0)
        size = 64
        x0, y0 = int(cx - size / 2), int(cy - size / 2)
        icon = np.dstack([rgb[y0:y0 + size, x0:x0 + size], alpha[y0:y0 + size, x0:x0 + size]])
        # Trim the empty well around the pictogram, then re-centre on a square canvas.
        # Without this the live seat renders mostly transparent padding and the icon reads tiny.
        ys, xs = np.where(icon[..., 3] > 20)
        if len(xs):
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
            icon = canvas
        else:
            icon = cv2.resize(icon, (96, 96), interpolation=cv2.INTER_LANCZOS4)
        path = ICON_DIR / f'{icon_id}.webp'
        Image.fromarray(icon, 'RGBA').save(path, 'WEBP', quality=95, method=6)
        outputs[icon_id] = {'path': str(path.relative_to(ROOT)), 'sha256': sha256(path), 'alphaPixels': int((alpha > 20).sum())}
    return outputs


def icon_contact_sheet(outputs):
    """Diagnostic sheet of extracted pictograms on dark enamel."""
    cell = 112
    sheet = Image.new('RGBA', (cell * 4, cell), (4, 22, 20, 255))
    for i, icon_id in enumerate(ICON_IDS):
        im = Image.open(ROOT / outputs[icon_id]['path']).convert('RGBA').resize((96, 96))
        sheet.alpha_composite(im, (cell * i + 8, 8))
    path = SPEC_DIR / 'navbar-night11-v2-icons-sheet.png'
    sheet.convert('RGB').save(path)
    return str(path.relative_to(ROOT))


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    src = Image.open(SRC).convert('RGB')
    crop = src.crop(CROP_BOX)
    crop.save(SPEC_DIR / 'source-crop-navbar-region.png')
    rgb = np.array(crop)

    icons = extract_icons(rgb)
    enamel_filled, body_fill_mask = fill_enamel_body_v2(rgb)
    pre_alpha = np.full(rgb.shape[:2], 255, dtype=np.uint8)
    cleaned, baked_mask = v1.clean_seats(enamel_filled, pre_alpha)
    mask, layers = build_mask_v2(cleaned)
    alpha = (mask.astype(np.uint8) * 255)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    alpha_hard = (alpha > 20).astype(np.uint8) * 255

    graded, enamel_mask, enamel_report = v1.regrade_enamel(cleaned, alpha_hard > 0)
    rgba_crop = np.dstack([graded, alpha])
    rgba = cv2.resize(rgba_crop, TARGET_SIZE, interpolation=cv2.INTER_LANCZOS4)
    Image.fromarray(rgba, 'RGBA').save(OUT, 'WEBP', quality=95, method=6)

    rgba_diag = np.dstack([graded, alpha])
    Image.fromarray(rgba_diag, 'RGBA').save(SPEC_DIR / 'navbar-night11-v2-crop-rgba.png')
    Image.fromarray(alpha).save(SPEC_DIR / 'navbar-night11-v2-alpha.png')
    Image.fromarray((layers['material'].astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v2-material-mask.png')
    Image.fromarray((layers['crown_zone'].astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v2-crown-zone.png')
    Image.fromarray((enamel_mask.astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v2-enamel-mask.png')
    Image.fromarray((body_fill_mask.astype(np.uint8) * 255)).save(SPEC_DIR / 'navbar-night11-v2-body-fill-mask.png')
    v1.composite_preview(rgba_diag, SPEC_DIR / 'navbar-night11-v2-preview-teal.png')
    v1.composite_preview(rgba, SPEC_DIR / 'navbar-night11-v2-production-preview.png')
    icon_sheet = icon_contact_sheet(icons)

    recipe = {
        'id': 'nav-night11-v2',
        'source': str(SRC.relative_to(ROOT)),
        'source_sha256': sha256(SRC),
        'crop_box': CROP_BOX,
        'target_size': TARGET_SIZE,
        'seats_crop_px': SEATS,
        'medallion_crop_px': MEDALLION,
        'shape_revision': 'curved lens body polygons + warm city-crown material zone; v1 flat band rejected by Director',
        'left_body_polygon': LEFT_BODY,
        'right_body_polygon': RIGHT_BODY,
        'crown_zone_polygon': CROWN_ZONE,
        'classification': 'curved opaque lens + medallion/seat interiors + material classifier + warm/dark architecture inside crown zone; leaf endpoints with cloud contamination guard; dominant connected component plus classified crown/endpoint material; 1px close; gaussian feather 3x3',
        'seat_cleanup': 'pictograms extracted first as standalone transparent icons, then interiors inpainted/rebuilt as radial petrol lacquer; rings rebuilt as deterministic bronze annuli',
        'icons': icons,
        'icon_sheet': icon_sheet,
        'enamel_regrade': enamel_report,
        'outputs': {
            'production': str(OUT.relative_to(ROOT)),
            'production_sha256': sha256(OUT),
            'spec_preview': '.mw/specs/hud-real/nav-night11-v2/navbar-night11-v2-preview-teal.png',
            'alpha': '.mw/specs/hud-real/nav-night11-v2/navbar-night11-v2-alpha.png',
        },
    }
    (SPEC_DIR / 'navbar-night11-v2-recipe.json').write_text(json.dumps(recipe, indent=2, ensure_ascii=False))
    print(json.dumps(recipe['outputs'] | {'enamel': enamel_report, 'icons': icons}, indent=2))


if __name__ == '__main__':
    main()

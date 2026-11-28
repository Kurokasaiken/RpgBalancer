"""V3 palette grade — value-dependent hue shift (Director: "i colori sono ancora sbagliati").

Why: Tempo's lacquer is petrol in the shadows (h169) going green in the lights (h153);
the Voce plaque was INVERTED (green shadows h155, cyan lights h178). A uniform hue shift
cannot fix an inverted distribution — the shift must depend on pixel value.

Measured deltas (plaque-only-v1 vs time/bar-controlless.webp, hue per value bin):
  dark  v~0.115: +13.4    mid v~0.185: +2.5    bright v~0.27: -14.3    v~0.4+: -24 (clamped -20)
Piecewise-linear on v, clamped outside the measured range. Gold: +3.2 hue, sat x1.05 — small.

Inputs: piece-v2.webp (already uniform-graded), bust-night11-v2.webp. Outputs v3/v2-plaque assets.
Deterministic LUT-style grade, no inpainting, no generated detail.
"""
import numpy as np
from PIL import Image
import colorsys, hashlib, json

def rgb_to_hsv_arr(rgb):
    flat = rgb.reshape(-1, 3) / 255.0
    return np.array([colorsys.rgb_to_hsv(*p) for p in flat]).reshape(*rgb.shape)

def hsv_to_rgb_arr(hsv):
    flat = hsv.reshape(-1, 3)
    out = np.array([colorsys.hsv_to_rgb(*p) for p in flat]).reshape(*hsv.shape)
    return (out * 255.0).round().clip(0, 255).astype(np.uint8)

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def hue_membership(h, center, half_width, feather):
    d = np.abs((h - center + 180) % 360 - 180)
    return 1 - smoothstep(half_width, half_width + feather, d)

# value-dependent hue shift control points (v, delta), linear interpolation, clamped at ends
VPOINTS = [(0.0, 13.4), (0.115, 13.4), (0.185, 2.5), (0.27, -14.3), (0.45, -20.0), (1.0, -20.0)]

def vshift(v):
    xs = [p[0] for p in VPOINTS]; ys = [p[1] for p in VPOINTS]
    return np.interp(v, xs, ys)

def grade(src, dst, gold_shift=3.2, gold_sat_scale=1.05, band_rows_2x=None, feather_rows=4, medallion=None):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).copy()
    alpha = a[..., 3].astype(np.float32) / 255.0
    rgb = a[..., :3].astype(np.float32)
    hsv = rgb_to_hsv_arr(rgb)
    h = hsv[..., 0] * 360.0; s = hsv[..., 1]; v = hsv[..., 2]

    greenw = hue_membership(h, 150, 40, 12) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
    goldw = hue_membership(h, 40, 18, 8) * smoothstep(0.3, 0.5, s) * smoothstep(0.05, 0.2, alpha)
    if medallion is not None:
        yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
        cx, cy, rx, ry = medallion
        inside = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.0
        goldw = np.where(inside, goldw * smoothstep(0.5, 0.75, v), goldw)
        greenw = greenw * 0  # bust greens already matched

    hn = (h + vshift(v) * greenw + gold_shift * goldw) % 360
    sn = s * (1 - goldw * (1 - gold_sat_scale))
    out = hsv_to_rgb_arr(np.stack([hn / 360.0, sn.clip(0, 1), v], -1))
    a[..., :3] = out
    if band_rows_2x is not None:
        top, bot = band_rows_2x
        H = alpha.shape[0]
        yy = np.arange(H)
        mask = np.clip((yy - (top - feather_rows)) / feather_rows, 0, 1) * np.clip(((bot + feather_rows) - yy) / feather_rows, 0, 1)
        a[..., 3] = (a[..., 3].astype(np.float32) * mask[:, None]).round().astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(dst, 'WEBP', quality=92, method=6)
    return hashlib.sha256(open(dst, 'rb').read()).hexdigest()

hashes = {}
hashes['plaque-only-v2'] = grade('public/assets/ui/hud-real/voce/piece-v2.webp',
                                 'public/assets/ui/hud-real/voce-night11/plaque-only-v2.webp',
                                 band_rows_2x=(92, 278))
hashes['bust-night11-v3'] = grade('public/assets/ui/hud-real/voce-night11/bust-night11-v2.webp',
                                  'public/assets/ui/hud-real/voce-night11/bust-night11-v3.webp',
                                  medallion=(280, 328, 268, 276))
json.dump({'vshiftPoints': VPOINTS, 'goldShift': 3.2, 'hashes': hashes},
          open('.mw/specs/hud-real/voce-night11/time-palette-v3-recipe.json', 'w'), indent=2)
for k, h in hashes.items(): print(k, h[:16])

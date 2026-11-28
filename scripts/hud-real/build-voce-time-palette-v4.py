"""V4 grade — after v3 fixed the hue inversion, the enamel still reads too luminous/vivid vs
Tempo's dark muted petrol. Adds value-dependent darkening + desaturation of the green band.
Vectorized (fast-hsv.py) — seconds instead of minutes. Same band mask as v3 for the plaque."""
import numpy as np
from PIL import Image
import hashlib, json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from fast_hsv import rgb_to_hsv, hsv_to_rgb  # type: ignore

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def hue_membership(h, center, half_width, feather):
    d = np.abs((h - center + 180) % 360 - 180)
    return 1 - smoothstep(half_width, half_width + feather, d)

VPOINTS = [(0.0, 13.4), (0.115, 13.4), (0.185, 2.5), (0.27, -14.3), (0.45, -20.0), (1.0, -20.0)]
# value damping: keep shadows, compress lights toward Tempo's darker petrol distribution
VDAMP = [(0.0, 1.0), (0.12, 1.0), (0.2, 0.88), (0.35, 0.78), (1.0, 0.72)]
# saturation damping: mute the vivid emerald toward petrol
SDAMP = [(0.0, 1.0), (0.12, 0.95), (0.2, 0.85), (0.35, 0.78), (1.0, 0.75)]

def grade(src, dst, gold_shift=3.2, gold_sat_scale=1.05, band_rows_2x=None, feather_rows=4, medallion=None):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im).copy()
    alpha = a[..., 3].astype(np.float32) / 255.0
    hsv = rgb_to_hsv(a[..., :3].astype(np.float32) / 255.0)
    h = hsv[..., 0] * 360.0; s = hsv[..., 1]; v = hsv[..., 2]

    greenw = hue_membership(h, 150, 40, 12) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
    goldw = hue_membership(h, 40, 18, 8) * smoothstep(0.3, 0.5, s) * smoothstep(0.05, 0.2, alpha)
    if medallion is not None:
        yy, xx = np.mgrid[0:v.shape[0], 0:v.shape[1]]
        cx, cy, rx, ry = medallion
        inside = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.0
        goldw = np.where(inside, goldw * smoothstep(0.5, 0.75, v), goldw)
        greenw = greenw * 0

    xs = [p[0] for p in VPOINTS]; ys = [p[1] for p in VPOINTS]
    shift = np.interp(v, xs, ys)
    vd = np.interp(v, [p[0] for p in VDAMP], [p[1] for p in VDAMP])
    sd = np.interp(v, [p[0] for p in SDAMP], [p[1] for p in SDAMP])

    hn = (h + shift * greenw + gold_shift * goldw) % 360
    sn = s * (1 - goldw * (1 - gold_sat_scale)) * (1 - greenw * (1 - sd))
    vn = v * (1 - greenw * (1 - vd))
    out = (hsv_to_rgb(np.stack([hn / 360.0, sn.clip(0, 1), vn.clip(0, 1)], -1)) * 255.0).round().clip(0, 255).astype(np.uint8)
    a[..., :3] = out
    if band_rows_2x is not None:
        top, bot = band_rows_2x
        yy = np.arange(alpha.shape[0])
        mask = np.clip((yy - (top - feather_rows)) / feather_rows, 0, 1) * np.clip(((bot + feather_rows) - yy) / feather_rows, 0, 1)
        a[..., 3] = (a[..., 3].astype(np.float32) * mask[:, None]).round().astype(np.uint8)
    Image.fromarray(a, 'RGBA').save(dst, 'WEBP', quality=92, method=6)
    return hashlib.sha256(open(dst, 'rb').read()).hexdigest()

# inputs are the ORIGINAL graded sources (piece-v2/bust-v2) — v4 replaces v3 outputs
hashes = {}
hashes['plaque-only-v2'] = grade('public/assets/ui/hud-real/voce/piece-v2.webp',
                                 'public/assets/ui/hud-real/voce-night11/plaque-only-v2.webp',
                                 band_rows_2x=(92, 278))
hashes['bust-night11-v3'] = grade('public/assets/ui/hud-real/voce-night11/bust-night11-v2.webp',
                                  'public/assets/ui/hud-real/voce-night11/bust-night11-v3.webp',
                                  medallion=(280, 328, 268, 276))
json.dump({'vshiftPoints': VPOINTS, 'vdamp': VDAMP, 'sdamp': SDAMP, 'goldShift': 3.2, 'hashes': hashes},
          open('.mw/specs/hud-real/voce-night11/time-palette-v4-recipe.json', 'w'), indent=2)
for k, h in hashes.items(): print(k, h[:16])

"""Retouch Voce painted assets toward the Time bar palette (Director: uniform gold + lacquered green).

Targets measured on time/bar-controlless.webp:
  gold   hue ~44, sat ~0.56 (Voce piece gold h38/s0.65, bust gold h30/s0.61 — too orange)
  lacquer green hue ~160-167, deep sea-teal (Voce piece green h139-149 — pure emerald; bust greens already aligned)

Output (versioned, originals untouched):
  public/assets/ui/hud-real/voce/piece-v2.webp
  public/assets/ui/hud-real/voce-night11/bust-night11-v2.webp
"""
import numpy as np
from PIL import Image
import colorsys, hashlib, json

def rgb_to_hsv_arr(rgb):
    flat = rgb.reshape(-1, 3) / 255.0
    out = np.array([colorsys.rgb_to_hsv(*p) for p in flat]).reshape(*rgb.shape)
    return out

def hsv_to_rgb_arr(hsv):
    flat = hsv.reshape(-1, 3)
    out = np.array([colorsys.hsv_to_rgb(*p) for p in flat]).reshape(*hsv.shape)
    return (out * 255.0).round().clip(0, 255).astype(np.uint8)

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def hue_membership(h, center, half_width, feather):
    """circular distance-based membership in a hue band (h in degrees 0-360)"""
    d = np.abs((h - center + 180) % 360 - 180)
    return 1 - smoothstep(half_width, half_width + feather, d)

def retouch(src, dst, gold_shift, gold_sat_scale, green_shift, green_v_scale, medallion_center=None, medallion_radii=None):
    im = Image.open(src).convert('RGBA')
    a = np.asarray(im)
    rgb = a[..., :3].astype(np.float32)
    alpha = a[..., 3].astype(np.float32) / 255.0
    hsv = rgb_to_hsv_arr(rgb)
    h = hsv[..., 0] * 360.0; s = hsv[..., 1]; v = hsv[..., 2]

    # gold band: warm hues 20-55, saturated
    goldw = hue_membership(h, 37, 17, 8) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
    # green/teal lacquer band: hues 110-180
    greenw = hue_membership(h, 145, 35, 10) * smoothstep(0.15, 0.35, s) * smoothstep(0.05, 0.2, alpha)

    if medallion_center is not None:
        # bust: inside the portrait medallion the skin shares the gold hue — only bright metal shifts there
        yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
        cx, cy = medallion_center; rx, ry = medallion_radii
        inside = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.0
        inner_weight = smoothstep(0.5, 0.75, v)  # bright metal only
        goldw = np.where(inside, goldw * inner_weight, goldw)
        greenw = greenw * 0  # bust greens already match Time — no shift

    hn = (h + gold_shift * goldw + green_shift * greenw) % 360
    sn = s * (1 - goldw * (1 - gold_sat_scale))
    vn = v * (1 - greenw * (1 - green_v_scale))
    out = hsv_to_rgb_arr(np.stack([hn / 360.0, sn.clip(0, 1), vn.clip(0, 1)], -1))
    res = np.dstack([out, a[..., 3]])
    Image.fromarray(res, 'RGBA').save(dst, 'WEBP', quality=92, method=6)
    return hashlib.sha256(open(dst, 'rb').read()).hexdigest()

recipe = {'targets': {'goldHue': 44, 'goldSat': 0.56, 'lacquerHue': '160-167'}, 'outputs': {}}
h1 = retouch('public/assets/ui/hud-real/voce/piece.webp',
             'public/assets/ui/hud-real/voce/piece-v2.webp',
             gold_shift=6, gold_sat_scale=0.86, green_shift=18, green_v_scale=0.88)
recipe['outputs']['piece-v2'] = h1
# bust: medallion center/radii in 2x px — design center(140,164) radii(134,138) x2
h2 = retouch('public/assets/ui/hud-real/voce-night11/bust-night11-v1.webp',
             'public/assets/ui/hud-real/voce-night11/bust-night11-v2.webp',
             gold_shift=12, gold_sat_scale=0.9, green_shift=0, green_v_scale=1,
             medallion_center=(280, 328), medallion_radii=(268, 276))
recipe['outputs']['bust-night11-v2'] = h2
open('.mw/specs/hud-real/voce-night11/retouch-time-palette-v1.json', 'w').write(json.dumps(recipe, indent=2))
print('piece-v2', h1[:16]); print('bust-v2 ', h2[:16])

"""Final grading of the v2 re-extracted Voce bust (fill-holes structure) toward the Time palette.
Chains the exact two passes the old bust received: (1) gold +12 medallion-protected
(retouch-time-palette-v1), (2) v4 value-dependent green grading + gold +3.2.
Input: .mw/specs/hud-real/voce-night11/bust-raw-v2.png
Output: public/assets/ui/hud-real/voce-night11/bust-night11-v4.webp
"""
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

MED = (280, 328, 268, 276)  # cx, cy, rx, ry — same canvas geometry as v1

im = Image.open('.mw/specs/hud-real/voce-night11/bust-raw-v2.png').convert('RGBA')
a = np.asarray(im).copy()

# hole-fill (Director 2026-11-28): the ring band is continuous bronze-olive metal in the
# reference — extraction keyed out the darker inlay texture (confused with jungle/sea).
# NO constant fill: sample the TRUE texture from the reference painting itself, mapped
# asset -> pieceCrop (/2.347) -> crop (+0,+20) -> ref (+0,+548). Covers both fully-keyed
# holes and semi-transparent matte residue (annulus r 222-308 around 352,380).
from scipy import ndimage as _ndi
_ref = np.asarray(Image.open('.mw/specs/hud-real/refs/ref-hud-night-11.png').convert('RGB')).astype(np.float32)
_alpha = a[:, :, 3].astype(np.int32)
_H, _W = _alpha.shape
_yy, _xx = np.mgrid[0:_H, 0:_W]
_r = np.sqrt((_xx - 352.0) ** 2 + (_yy - 380.0) ** 2)
_damaged = (_alpha < 250) & (_r > 222) & (_r < 308)
_sc = 704 / 300.0
_rx = np.clip((_xx / _sc).round().astype(int), 0, _ref.shape[1] - 1)
_ry = np.clip((_yy / _sc + 20 + 548).round().astype(int), 0, _ref.shape[0] - 1)
print('ring damaged px restored from reference', int(_damaged.sum()))
for _c in range(3):
    a[:, :, _c] = np.where(_damaged, _ref[_ry, _rx, _c], a[:, :, _c])
a[:, :, 3] = np.where(_damaged, 255, a[:, :, 3])
alpha = a[..., 3].astype(np.float32) / 255.0
yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]
cx, cy, rx, ry = MED
inside = ((xx - cx) / rx) ** 2 + ((yy - cy) / ry) ** 2 < 1.0

def hsv_of(rgb):
    hsv = rgb_to_hsv(rgb.astype(np.float32) / 255.0)
    return hsv[..., 0] * 360.0, hsv[..., 1], hsv[..., 2]

def back(hn, sn, vn):
    return (hsv_to_rgb(np.stack([hn / 360.0, sn.clip(0, 1), vn.clip(0, 1)], -1)) * 255.0).round().clip(0, 255).astype(np.uint8)

# pass 1 — gold +12, sat x0.9, medallion-protected bright metal only; greens untouched
h, s, v = hsv_of(a[..., :3])
goldw = hue_membership(h, 37, 17, 8) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
goldw = np.where(inside, goldw * smoothstep(0.5, 0.75, v), goldw)
hn = (h + 12.0 * goldw) % 360
sn = s * (1 - goldw * (1 - 0.9))
a[..., :3] = back(hn, sn, v)

# pass 2 — v4 recipe exactly as build-voce-time-palette-v4.py
h, s, v = hsv_of(a[..., :3])
VPOINTS = [(0.0, 13.4), (0.115, 13.4), (0.185, 2.5), (0.27, -14.3), (0.45, -20.0), (1.0, -20.0)]
VDAMP = [(0.0, 1.0), (0.12, 1.0), (0.2, 0.88), (0.35, 0.78), (1.0, 0.72)]
SDAMP = [(0.0, 1.0), (0.12, 0.95), (0.2, 0.85), (0.35, 0.78), (1.0, 0.75)]
greenw = hue_membership(h, 150, 40, 12) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
goldw = hue_membership(h, 40, 18, 8) * smoothstep(0.3, 0.5, s) * smoothstep(0.05, 0.2, alpha)
goldw = np.where(inside, goldw * smoothstep(0.5, 0.75, v), goldw)
greenw = greenw * 0  # medallion=None path in original script zeroed greenw for bust — wait, original passed medallion so greenw=0
# NOTE: original v4 bust call zeroed greenw entirely (bust greens already aligned) — keep same behavior
xs = [p[0] for p in VPOINTS]; ys = [p[1] for p in VPOINTS]
shift = np.interp(v, xs, ys)
vd = np.interp(v, [p[0] for p in VDAMP], [p[1] for p in VDAMP])
sd = np.interp(v, [p[0] for p in SDAMP], [p[1] for p in SDAMP])
hn = (h + shift * greenw + 3.2 * goldw) % 360
sn = s * (1 - goldw * (1 - 1.05)) * (1 - greenw * (1 - sd))
vn = v * (1 - greenw * (1 - vd))
a[..., :3] = back(hn, sn, vn)

dst = 'public/assets/ui/hud-real/voce-night11/bust-night11-v4.webp'
Image.fromarray(a, 'RGBA').save(dst, 'WEBP', quality=92, method=6)
h256 = hashlib.sha256(open(dst, 'rb').read()).hexdigest()
json.dump({'input': 'bust-raw-v2.png', 'chain': ['retouch-v1 bust pass (gold+12 med-protected)', 'v4 grade medallion path'],
           'output': {'path': dst, 'sha256': h256}},
          open('.mw/specs/hud-real/voce-night11/bust-v4-grade-recipe.json', 'w'), indent=2)
print('bust-night11-v4', h256[:16])

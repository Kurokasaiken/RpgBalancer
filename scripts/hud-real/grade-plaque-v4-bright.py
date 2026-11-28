"""Plaque v4-bright (Director 2026-11-28: "anche la bandiera è scurita? riportala cm era"):
same hue alignment toward Tempo as the v4 chain (value-dependent green hue + gold shift)
but NO value/saturation damping — the original luminosity is preserved end to end.
Input: original public/assets/ui/hud-real/voce/piece.webp (untouched source).
Applies both alpha cuts: plaque rows (92-278 2x, feather 4) + x<310 (design 155, feather 16)."""
import numpy as np
from PIL import Image
import hashlib, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from fast_hsv import rgb_to_hsv, hsv_to_rgb  # type: ignore

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0, 1)
    return t * t * (3 - 2 * t)

def hue_membership(h, center, half_width, feather):
    d = np.abs((h - center + 180) % 360 - 180)
    return 1 - smoothstep(half_width, half_width + feather, d)

im = Image.open('public/assets/ui/hud-real/voce/piece.webp').convert('RGBA')
a = np.asarray(im).copy()
alpha = a[..., 3].astype(np.float32) / 255.0
hsv = rgb_to_hsv(a[..., :3].astype(np.float32) / 255.0)
h = hsv[..., 0] * 360.0; s = hsv[..., 1]; v = hsv[..., 2]

greenw = hue_membership(h, 150, 40, 12) * smoothstep(0.25, 0.45, s) * smoothstep(0.05, 0.2, alpha)
goldw = hue_membership(h, 40, 18, 8) * smoothstep(0.3, 0.5, s) * smoothstep(0.05, 0.2, alpha)
VPOINTS = [(0.0, 13.4), (0.115, 13.4), (0.185, 2.5), (0.27, -14.3), (0.45, -20.0), (1.0, -20.0)]
shift = np.interp(v, [p[0] for p in VPOINTS], [p[1] for p in VPOINTS])
hn = (h + shift * greenw + 9.2 * goldw) % 360  # gold pass1+pass2 combined, hue only
out = (hsv_to_rgb(np.stack([hn / 360.0, s, v], -1)) * 255.0).round().clip(0, 255).astype(np.uint8)
a[..., :3] = out

# alpha cut 1: plaque rows only (2x rows 92-278, feather 4)
yy = np.arange(alpha.shape[0])
rows = np.clip((yy - (92 - 4)) / 4, 0, 1) * np.clip(((278 + 4) - yy) / 4, 0, 1)
# alpha cut 2: PLAN-110 portrait erase, x<310 asset px (design 155), feather 16
xx = np.arange(alpha.shape[1])
colmask = np.clip((xx - 310) / 16, 0, 1)
a[..., 3] = (a[..., 3].astype(np.float32) * rows[:, None] * colmask[None, :]).round().astype(np.uint8)

# alpha cut 3 (Director 2026-11-28: "questo pezzo della bandiera va eliminato, ritaglialo
# correttamente"): floating leaf ornament above the band's top frame line — leftover of the
# erased portrait decoration. The frame ridge is the ONLY continuous horizontal gold run:
# pick the row in 120-160 with the longest goldish run across x300-620, then erase every
# opaque pixel above it per column (6px feather at the boundary).
rgb3 = a[:, :, :3].astype(np.float32) / 255.0
mx = rgb3.max(axis=2)
goldish = (mx > 0.45) & ((rgb3[:, :, 0] - rgb3[:, :, 2]) > 0.10) & (a[:, :, 3] > 200)
X0, X1 = 300, 620
counts = goldish[100:116, X0:X1].sum(axis=1)
frame_row = 100 + int(np.argmax(counts))
assert counts.max() > 100, f"frame ridge not found (max run {counts.max()}) — refuse to cut blind"
for cx in range(X0, X1):
    top = frame_row - 2
    col = a[:top, cx, 3].astype(np.float32)
    yy = np.arange(top)
    fade = np.clip((yy - (top - 6)) / 5.0, 0, 1)
    a[:top, cx, 3] = (col * fade).round().astype(np.uint8)
# hard-zero above the tolerance rows: the feather leaves a ghost semi-transparent line
# of the foliage's lower edge at the boundary — anything above frame_row-2 must not exist
a[:frame_row - 2, X0:X1, 3] = 0

# alpha cut 3b (Director 2026-11-28: "deve essere identica ma con il frame disegnato correttamente"):
# leaf fragments contaminate the frame rows themselves (frame_row-2..frame_row) in x300-545.
# The frame line is horizontally uniform, so copy those rows from clean donor columns +200px
# to the right (x500-745 is foliage-free in the original art). Runs AFTER the erase so the
# donor columns are already clean; rows below frame_row are never touched.
_src = a.copy()
for cx in range(X0, 545):
    donor = cx + 200
    if donor >= 760:
        break
    for ry in range(frame_row - 2, frame_row + 1):
        a[ry, cx, :3] = _src[ry, donor, :3]
        a[ry, cx, 3] = _src[ry, donor, 3]

dst = 'public/assets/ui/hud-real/voce-night11/plaque-only-v4.webp'
Image.fromarray(a, 'RGBA').save(dst, 'WEBP', quality=92, method=6)
print('plaque-only-v4', hashlib.sha256(open(dst, 'rb').read()).hexdigest()[:16])

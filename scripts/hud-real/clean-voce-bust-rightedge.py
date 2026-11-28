"""Surgical cleanup of the jungle foliage clump hanging outside the arch ring's right edge
(Director 2026-11-28: "questo pezzo va eliminato" — pasted fragment of olive foliage).
Zone x600-704 y460-600 asset px: everything except the ring's vivid gold (h28-62 s>.42 v>.48,
plus 2px dilation for its rim) is jungle remnant — erased. Interior backing and vine scrollwork
live at x<600 and are untouched. Runs after extract-voce-night11-v2.py, before grading."""
import numpy as np
import scipy.ndimage as ndi
from PIL import Image
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from fast_hsv import rgb_to_hsv  # type: ignore

p = '.mw/specs/hud-real/voce-night11/bust-raw-v2.png'
raw = np.asarray(Image.open(p).convert('RGBA')).copy()
rgb = raw[..., :3].astype(np.float32) / 255.0
hsv = rgb_to_hsv(rgb)
h = hsv[..., 0] * 360; s = hsv[..., 1]; v = hsv[..., 2]
al = raw[..., 3].astype(np.float32)

goldv = (h > 28) & (h < 62) & (s > 0.42) & (v > 0.48) & (al > 100)
keep = ndi.binary_dilation(goldv, iterations=2)
Y0, Y1, X0, X1 = 460, 600, 600, 704
sub = al[Y0:Y1, X0:X1]
subkeep = keep[Y0:Y1, X0:X1]
killed = int((sub * ~subkeep).sum() / 255)
sub[:] = np.where(subkeep, sub, sub * 0.0)
al[Y0:Y1, X0:X1] = sub
raw[..., 3] = al.round().astype(np.uint8)
Image.fromarray(raw, 'RGBA').save(p)
print(f'rightedge cleanup: killed ~{killed} px-equivalents')

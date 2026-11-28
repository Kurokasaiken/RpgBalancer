#!/usr/bin/env python3
"""integrate-plaque-gemini.py — deterministic integration of the Gemini-regenerated plaque
banner into the production asset shape (880x461, alpha-correct):
1. crop the in-page render margins (black card + Gemini UI buttons)
2. flood-fill black-keying from the borders -> alpha (interior darks preserved)
3. scale preserving aspect to height 461, right-align into the 880-wide canvas
   (left cap is hidden behind the bust in game; right cap flourish stays visible)
"""
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = '.mw/runs/r392-voce-night11/gemini-gen/gen-2.png'
DST = 'public/assets/ui/hud-real/voce-night11/plaque-only-v4.webp'

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
H, W = im.shape[:2]
# 1. crop to the banner: gold pixels are the anchor (page bg is white, card black —
#    neither contains the gold hue)
r_, g_, b_ = im[:, :, 0], im[:, :, 1], im[:, :, 2]
gold = (r_ > 120) & (g_ > 90) & (b_ < 120) & (r_ > b_ + 40)
ys, xs = np.where(gold)
y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
print('crop box', x0, y0, x1, y1)
im = im[y0:y1+1, x0:x1+1]
H, W = im.shape[:2]

# 2. flood-fill black keying: alpha 0 only for black CONNECTED to the border
black = (im.max(axis=2) < 28)
lab, n = ndimage.label(black)
border_labels = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
outside = np.isin(lab, list(border_labels))
alpha = np.where(outside, 0, 255).astype(np.uint8)
# soften edge: 1px alpha feather on the boundary
edge = ndimage.binary_dilation(outside, iterations=1) & ~outside
alpha[edge] = 128

rgba = np.dstack([im.clip(0,255).astype(np.uint8), alpha])

# 3. the production band occupies asset rows 92-278 (186px tall) of the 880x461 canvas.
# Scale preserving aspect to the band HEIGHT, then compose at full width by stretching
# only the uniform middle section (flat frame lines + enamel — no ornament, so the
# stretch is artifact-free); the end-cap volutes keep their exact proportions.
BAND_TOP, BAND_H = 92, 186
H2, W2 = rgba.shape[:2]
sc = BAND_H / H2
nw = int(round(W2 * sc))
pim = Image.fromarray(rgba).resize((nw, BAND_H), Image.LANCZOS)
arr = np.asarray(pim)
CAP = max(1, int(round(nw * 0.26)))  # cap width fraction carrying the volutes
left_cap = arr[:, :CAP]
right_cap = arr[:, nw - CAP:]
middle = arr[:, CAP:nw - CAP]
target_mid = 880 - 2 * CAP
mid_img = Image.fromarray(middle).resize((target_mid, BAND_H), Image.LANCZOS)
canvas = np.zeros((461, 880, 4), np.uint8)
canvas[BAND_TOP:BAND_TOP + BAND_H, :CAP] = left_cap
canvas[BAND_TOP:BAND_TOP + BAND_H, CAP:CAP + target_mid] = np.asarray(mid_img)
canvas[BAND_TOP:BAND_TOP + BAND_H, CAP + target_mid:] = right_cap

Image.fromarray(canvas).save(DST, lossless=False, quality=92)
import hashlib
print('written', DST, hashlib.sha256(open(DST,'rb').read()).hexdigest()[:16])

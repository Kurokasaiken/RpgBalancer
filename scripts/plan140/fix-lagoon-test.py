#!/usr/bin/env python3
"""Lagoon seam repair test: patch the milky/smeared caustic area in the hi-res
raw source with the GPT-generated caustic texture donor, color-matched and
feather-blended. Offline prototype — before/after board for the Director's eye.
"""
import sys
import numpy as np
from PIL import Image, ImageFilter
import cv2

BASE = 'public/assets/world/mappa2/base'
RUN = '.mw/runs/plan135/apron-dipinto-intero'
X0, Y0, X1, Y1 = 3800, 1800, 5100, 2900  # hi-res crop zone (2x canvas coords)

raw = np.array(Image.open(f'{BASE}/layers/base_flat.nocanopy.hiraw.webp'))[..., :3].astype(np.float32)
donor = np.array(Image.open(f'{RUN}/caustiche-gen-v1.jpeg').convert('RGB')).astype(np.float32)
zone = raw[Y0:Y1, X0:X1].copy()
zh, zw = zone.shape[:2]

scale = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
# resize donor so its caustic cells roughly match canonical scale
dw, dh = int(zw * 1.3), int(zh * 1.3)
d = cv2.resize(donor, (int(dw * scale), int(dh * scale)), interpolation=cv2.INTER_AREA)
# tile donor to cover the zone if needed
def tile_to(img, h, w):
    rep = np.zeros((h, w, 3), np.float32)
    ih, iw = img.shape[:2]
    for y in range(0, h, ih):
        for x in range(0, w, iw):
            yy, xx = min(ih, h - y), min(iw, w - x)
            rep[y:y+yy, x:x+xx] = img[:yy, :xx]
    return rep
dt = tile_to(d, zh, zw)

# damage mask: hand ellipse covering the milky/smeared center-right + the yellow
# stain area; feathered wide so the patch fades organically
mask = np.zeros((zh, zw), np.float32)
cv2.ellipse(mask, (int(zw*0.56), int(zh*0.42)), (int(zw*0.34), int(zh*0.30)), 0, 0, 360, 1, -1)
cv2.ellipse(mask, (int(zw*0.42), int(zh*0.62)), (int(zw*0.20), int(zh*0.18)), 0, 0, 360, 1, -1)
mask = cv2.GaussianBlur(mask, (0, 0), 60)
mask = np.clip(mask * 1.6, 0, 1)

# protect coasts/land: pixels much darker/redder than water stay untouched.
# cheap water test: blue-ish and bright (B>R in RGB space-ish)
r, g, b = zone[..., 0], zone[..., 1], zone[..., 2]
waterish = (b > r + 8) & (g > r) & ((r + g + b) > 350)
mask *= waterish.astype(np.float32)

# color-match donor to the healthy water just outside the mask ring
ring = cv2.GaussianBlur(mask, (0, 0), 30)
healthy = (ring > 0.05) & (ring < 0.6) & waterish
if healthy.sum() > 500:
    for ch in range(3):
        src = dt[..., ch][healthy]
        dst = zone[..., ch][healthy]
        dt[..., ch] = (dt[..., ch] - dt[..., ch].mean()) * (dst.std() / max(src.std(), 1)) + dst.mean()

out = zone * (1 - mask[..., None]) + dt * mask[..., None]
out8 = np.clip(out, 0, 255).astype(np.uint8)
zone8 = np.clip(zone, 0, 255).astype(np.uint8)
# board: before | after | mask visualization
mviz = zone8.copy()
mviz[mask > 0.4] = (mviz[mask > 0.4] * 0.5 + np.array([255, 0, 255]) * 0.5).astype(np.uint8)
half = 0.62
def rs(im): return cv2.resize(im, (int(zw*half), int(zh*half)), interpolation=cv2.INTER_AREA)
board = np.hstack([rs(zone8), rs(out8)])
cv2.imwrite(f'{RUN}/fix-lagoon-board.png', cv2.cvtColor(board, cv2.COLOR_RGB2BGR))
Image.fromarray(out8).save(f'{RUN}/fix-lagoon-after.png')
print('before|after salvati — scale', scale)

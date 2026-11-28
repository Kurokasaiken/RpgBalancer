#!/usr/bin/env python3
"""PLAN-138 T0 step 2 — extraction spike (Mode A feasibility instrumentation).

Extract one element from an opaque scene-library JPEG via cv2 polygon mask,
composite it OVER the Events shell raster at real render scale, and measure
halo/contamination at DPR 1 and 2. Output feeds {GO-A|GO-B-only} for the
successor decision only — Mode B production does not depend on this.
"""
import json, time
import numpy as np
import cv2

SRC = 'public/assets/scene-library/totem-goblin.jpg'
SHELL = 'public/assets/ui/hud-real/events/bar-battle-empty.webp'
OUT = 'test-results/plan138-t0-spike'

t0 = time.time()
img = cv2.imread(SRC, cv2.IMREAD_COLOR)  # BGR 3168x1344
shell = cv2.imread(SHELL, cv2.IMREAD_UNCHANGED)  # BGRA 1534x250
H, W = img.shape[:2]

# Polygon mask around the totem (mask head + pole + red banners + spears).
# Coordinates in the 3168x1344 raster.
poly = np.array([
    [1420, 40], [1560, 0], [1760, 30],    # pole & mask head top
    [1980, 130], [2060, 300],            # right ear + feathers
    [2010, 620], [2090, 750],            # right spears fan
    [1980, 1000], [1900, 1180],
    [1760, 1343], [1330, 1343],
    [1240, 1050], [1180, 800],           # left rope/banner edge
    [1050, 700], [1150, 480],
    [1330, 300],
], np.int32)
mask = np.zeros((H, W), np.uint8)
cv2.fillPoly(mask, [poly], 255)

# GrabCut refinement: polygon interior = probable-FG, exterior dilated
# margin = sure-BG. This is the real test for Mode A: can cv2 alone turn
# a coarse region into an element-precise alpha on an opaque painting.
gc = np.full((H, W), cv2.GC_BGD, np.uint8)
poly_er = cv2.erode(mask, np.ones((9, 9), np.uint8), iterations=1)
gc[poly_er > 0] = cv2.GC_PR_FGD
gc_seed = cv2.erode(mask, np.ones((31, 31), np.uint8), iterations=3)
gc[gc_seed > 0] = cv2.GC_FGD
bgd = np.zeros((1, 65), np.float64)
fgd = np.zeros((1, 65), np.float64)
cv2.grabCut(img, gc, None, bgd, fgd, 5, cv2.GC_INIT_WITH_MASK)
fg = np.isin(gc, [cv2.GC_FGD, cv2.GC_PR_FGD]).astype(np.uint8) * 255
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
alpha = fg.astype(np.float32) / 255.0
alpha = cv2.GaussianBlur(alpha, (0, 0), 1.6)
alpha = np.clip(alpha, 0, 1)
mask_er = fg

cutout = np.dstack([img, (alpha * 255).astype(np.uint8)])  # BGRA
ys, xs = np.where(alpha > 0.01)
bb = (xs.min(), ys.min(), xs.max(), ys.max())
elem = cutout[bb[1]:bb[3] + 1, bb[0]:bb[2] + 1]
cv2.imwrite(f'{OUT}/cutout-totem.png', elem)

# Composite over the shell raster: element scaled so its painted height is
# ~90% of the bar raster height, anchored bottom-center-right of the scene
# area, top protruding above the frame top rail (y=23).
eh, ew = elem.shape[:2]
target_h = int(250 * 0.9)
scale = target_h / eh
ew2, eh2 = int(ew * scale), int(eh * scale)
elem_s = cv2.resize(elem, (ew2, eh2), interpolation=cv2.INTER_AREA)

comp = shell.copy()
ox, oy = 950, 23 + 225 - eh2 + int(0.12 * 225)  # bottom overlaps frame interior
y0, y1 = max(0, oy), min(comp.shape[0], oy + eh2)
x0, x1 = max(0, ox), min(comp.shape[1], ox + ew2)
sy0, sy1 = y0 - oy, y1 - oy
sx0, sx1 = x0 - ox, x1 - ox
region = comp[y0:y1, x0:x1].astype(np.float32)
a = (elem_s[sy0:sy1, sx0:sx1, 3:4].astype(np.float32) / 255.0)
region[:, :, :3] = (region[:, :, :3] * (1 - a)
                    + elem_s[sy0:sy1, sx0:sx1, :3].astype(np.float32) * a)
region[:, :, 3] = 255
comp[y0:y1, x0:x1] = region.astype(comp.dtype)
cv2.imwrite(f'{OUT}/composite-raster.png', comp)

# Render at real scale: shell mounts at 419.5x68.35 design px.
for dpr, wpx in ((1, 419), (2, 839)):
    hpx = round(wpx * 250 / 1534)
    r = cv2.resize(comp, (wpx, hpx), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{OUT}/composite-dpr{dpr}-{wpx}px.png', r)

# Halo metric: on the extracted element's alpha edge band (0.05<a<0.95),
# measure luminance ratio of edge pixels vs their interior neighbor — a
# halo shows as a systematic light/dark rim (ratio far from 1).
ea = elem[:, :, 3].astype(np.float32) / 255.0
band = (ea > 0.05) & (ea < 0.95)
lum = cv2.cvtColor(elem[:, :, :3], cv2.COLOR_BGR2GRAY).astype(np.float32)
dil = cv2.dilate((ea > 0.95).astype(np.uint8), np.ones((3, 3), np.uint8))
inner = dil.astype(bool) & band
inner_lum = np.where(inner, lum, np.nan)
edge_lum = np.where(band, lum, np.nan)
halo_ratio = float(np.nanmean(edge_lum) / (np.nanmean(inner_lum) + 1e-6))
halo_px = int(band.sum())

metrics = {
    "src": SRC, "srcSize": [W, H], "maskPoly": poly.tolist(),
    "elementBBox": [int(v) for v in bb], "elementSize": [int(ew), int(eh)],
    "compositeScale": round(scale, 4), "compositeOffset": [int(ox), int(oy)],
    "haloRatio": round(halo_ratio, 4), "edgeBandPx": halo_px,
    "elapsedSec": round(time.time() - t0, 1),
    "note": "haloRatio ~1.0 = no systematic rim; >1.15 or <0.85 = visible halo",
}
open(f'{OUT}/metrics.json', 'w').write(json.dumps(metrics, indent=1))
print(json.dumps(metrics, indent=1))

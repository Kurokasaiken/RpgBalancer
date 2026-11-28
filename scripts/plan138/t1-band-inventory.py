#!/usr/bin/env python3
"""PLAN-138 T1 — candidate 6:1 band inventory for the composition system.

For each scene-library painting, score 6:1 windows (~1534x256, W_min bound:
downscale to 419.5 design px must be >= ~0.27x of the reference) by edge
content at the top 15% / bottom 25% of the band (strabordo potential) and
bakeability (content continuity across the band edge — can the window
extend past the silhouette in one raster?). Pick top-2 diverse windows per
painting. Outputs materials-inventory.json + 2x2 contact sheets.
"""
import json, os, math
import numpy as np
import cv2

SRC_DIR = 'public/assets/scene-library'
OUT_DIR = 'test-results/plan138-t1-inventory'
os.makedirs(OUT_DIR, exist_ok=True)

WIN_W, WIN_H = 1534, 256          # 6:1 window matching the reference scale
TOP_FRAC, BOT_FRAC = 0.15, 0.25   # D5 rubric bands

def edges(gray):
    return cv2.Canny(gray, 60, 160) / 255.0

def band_metrics(img, x, y, w, h):
    """edgeTop/edgeBottom = structure energy touching the band edges.
    bakeTop/bakeBottom = continuity if the window extends beyond the edge."""
    band = img[y:y+h, x:x+w]
    g = cv2.cvtColor(band, cv2.COLOR_BGR2GRAY)
    e = edges(g)
    top_e = float(e[:int(h*TOP_FRAC)].mean())
    bot_e = float(e[int(h*(1-BOT_FRAC)):].mean())
    # bakeability: extend the window up/down by 20% and measure whether
    # content continues (edge energy + color continuity just outside)
    def cont(dy):
        o = img[max(0, y+dy):max(0, y+dy)+h, x:x+w]
        if o.shape[0] < h*0.8: return 0.0
        ge = cv2.cvtColor(o, cv2.COLOR_BGR2GRAY)
        strip_e = edges(ge)[:24].mean() if dy < 0 else edges(ge)[-24:].mean()
        edge_row_b = g[0] if dy < 0 else g[-1]
        edge_row_o = ge[h-1] if dy < 0 else ge[0]
        col = 1 - min(1, np.abs(edge_row_b.astype(float)-edge_row_o.astype(float)).mean()/80)
        return float(0.6*min(1, strip_e*6) + 0.4*col)
    return dict(edgeTop=round(top_e,4), edgeBottom=round(bot_e,4),
                bakeTop=round(cont(-int(h*0.3)),3), bakeBottom=round(cont(int(h*0.3)),3))

def score(m):
    st = min(1, m['edgeTop']*8) * m['bakeTop']
    sb = min(1, m['edgeBottom']*8) * m['bakeBottom']
    return st, sb

results = []
files = sorted(f for f in os.listdir(SRC_DIR) if f.endswith(('.jpg','.png')))
for f in files:
    path = os.path.join(SRC_DIR, f)
    img = cv2.imread(path, cv2.IMREAD_COLOR)
    if img is None: continue
    H, W = img.shape[:2]
    ww = min(WIN_W, W); wh = ww // 6
    cands = []
    # candidate windows: 3 x-positions x grid of y positions
    for fx in (0.0, 0.25, 0.5):
        x = int((W - ww) * fx)
        for fy in np.linspace(0.05, 0.75, 12):
            y = int((H - wh) * fy)
            m = band_metrics(img, x, y, ww, wh)
            st, sb = score(m)
            cands.append(dict(x=x, y=y, w=ww, h=wh,
                              scoreTop=round(st,3), scoreBottom=round(sb,3),
                              **m))
    # pick best top-edge window and best bottom-edge window (diverse)
    best_t = max(cands, key=lambda c: c['scoreTop'])
    rest = [c for c in cands if abs(c['y']-best_t['y']) > wh//2 or abs(c['x']-best_t['x']) > ww//3]
    rest = [c for c in rest if c['y'] != best_t['y'] or c['x'] != best_t['x']] or rest
    best_b = max(rest or cands, key=lambda c: c['scoreBottom'])
    sel = sorted([best_t, best_b], key=lambda c: -(c['scoreTop']+c['scoreBottom']))
    rec = dict(file=f, size=[W,H], windows=[])
    for i, c in enumerate(sel):
        band = img[c['y']:c['y']+c['h'], c['x']:c['x']+c['w']]
        ref = f"{OUT_DIR}/band-{f.rsplit('.',1)[0]}-w{i}.jpg"
        cv2.imwrite(ref, band, [cv2.IMWRITE_JPEG_QUALITY, 85])
        horizon = 'strong' if max(c['scoreTop'], c['scoreBottom']) >= 0.30 else \
                  ('weak' if max(c['scoreTop'], c['scoreBottom']) >= 0.15 else 'none')
        rec['windows'].append(dict(bandRef=f"{f}#w{i}@{c['x']},{c['y']}",
            region=[c['x'],c['y'],c['w'],c['h']], edgeTop=c['edgeTop'],
            edgeBottom=c['edgeBottom'], bakeTop=c['bakeTop'], bakeBottom=c['bakeBottom'],
            scoreTop=c['scoreTop'], scoreBottom=c['scoreBottom'],
            horizonScore=horizon, evidenceRef=ref))
    results.append(rec)
    print(f"{f}: w0 sT={sel[0]['scoreTop']} sB={sel[0]['scoreBottom']} | w1 sT={sel[1]['scoreTop']} sB={sel[1]['scoreBottom']}")

json.dump(results, open(f'{OUT_DIR}/materials-inventory-raw.json','w'), indent=1)
print('files:', len(results))

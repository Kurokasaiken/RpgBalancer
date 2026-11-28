#!/usr/bin/env python3
"""Build the frozen Night 11 navbar footprint consumed by the map-reframe lane.

Input: the live witness measurements produced by scripts/probes/nav-night11-witness.mjs
and public/assets/ui/hud-real/nav/bar-dark-medallion-v2.webp. Output JSON is viewport-space;
`profile` rows are normalized asset/design x plus the measured viewport y interval of
the visible alpha silhouette at that x.
"""
import json
from hashlib import sha256
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
ASSET = ROOT / 'public/assets/ui/hud-real/nav/bar-dark-medallion-v2.webp'
MEASUREMENTS = ROOT / 'test-results/sp6-navbar-final/nav-night11-measurements.json'
OUT = ROOT / '.mw/specs/hud-real/navbar-footprint.json'
MASK = ROOT / '.mw/specs/hud-real/navbar-footprint-mask-2x2.png'
ALPHA_THRESHOLD = 8

asset = Image.open(ASSET).convert('RGBA')
alpha = asset.getchannel('A')
aw, ah = asset.size
# Per asset column, visible alpha interval in normalized asset coordinates.
cols = []
for x in range(aw):
    ys = [y for y in range(ah) if alpha.getpixel((x, y)) > ALPHA_THRESHOLD]
    cols.append((min(ys) / ah, max(ys) / ah) if ys else None)

def interval_at(u: float):
    x = max(0, min(aw - 1, round(u * (aw - 1))))
    # Median of a tiny column window: leaf filigree is thin and one-column sampling is noisy.
    vals = [cols[xx] for xx in range(max(0, x - 1), min(aw, x + 2)) if cols[xx]]
    if not vals:
        return None
    return (sum(v[0] for v in vals) / len(vals), sum(v[1] for v in vals) / len(vals))

def vp_interval(nav, u):
    iv = interval_at(u)
    if iv is None:
        return None
    return {
        'x': round(nav['x'] + u * nav['w'], 3),
        'top': round(nav['y'] + iv[0] * nav['h'], 3),
        'bottom': round(nav['y'] + iv[1] * nav['h'], 3),
        'height': round((iv[1] - iv[0]) * nav['h'], 3),
    }

# Frozen NAV_BAR geometry in design px; u is design-x / 513.4.
seat_us = [(45.66 + 54.4 / 2) / 513.4, (129.84 + 54.4 / 2) / 513.4, (328.76 + 54.4 / 2) / 513.4, (412.94 + 54.4 / 2) / 513.4]
medallion_u = 256.5 / 513.4
key_us = {
    'leftTip': next((i / aw for i, c in enumerate(cols) if c), 0),
    'leftOuterSeat': seat_us[0],
    'leftInnerSeat': seat_us[1],
    'medallionCenter': medallion_u,
    'rightInnerSeat': seat_us[2],
    'rightOuterSeat': seat_us[3],
    'rightTip': next((i / aw for i in range(aw - 1, -1, -1) if cols[i]), 1),
}
# Main upper/lower enamel envelope beside the medallion. The central seats occupy most of
# the non-medallion width, so 0.35/0.65 are the nearest stable bar/seat-rim references;
# sampling inside the medallion horizontal span would understate its protrusion.
bar_refs = [interval_at(0.35), interval_at(0.65)]
bar_top_norm = sum(v[0] for v in bar_refs if v) / len([v for v in bar_refs if v])
bar_bottom_norm = sum(v[1] for v in bar_refs if v) / len([v for v in bar_refs if v])
med_iv = interval_at(medallion_u)

measurements = json.loads(MEASUREMENTS.read_text())
viewports = []
for row in measurements:
    nav = row['nav']
    keys = {name: vp_interval(nav, u) for name, u in key_us.items()}
    med_top = nav['y'] + med_iv[0] * nav['h']
    med_bottom = nav['y'] + med_iv[1] * nav['h']
    bar_top = nav['y'] + bar_top_norm * nav['h']
    bar_bottom = nav['y'] + bar_bottom_norm * nav['h']
    samples = []
    for i in range(65):
        u = i / 64
        iv = vp_interval(nav, u)
        if iv:
            samples.append({'u': round(u, 4), **iv})
    viewports.append({
        'viewport': {'width': row['viewport']['width'], 'height': row['viewport']['height'], 'name': row['viewport']['name']},
        'navBoxViewport': {k: round(nav[k], 3) for k in ('x', 'y', 'w', 'h', 'bottom')},
        'keyPointsViewport': keys,
        'medallionExtensionVsMainEnvelopePx': {
            'above': round(bar_top - med_top, 3),
            'below': round(med_bottom - bar_bottom, 3),
            'totalDiameter': round(med_bottom - med_top, 3),
        },
        'profile': samples,
    })

doc = {
    'spec': 'hud-real/navbar-footprint',
    'version': 2,
    'asset': 'public/assets/ui/hud-real/nav/bar-dark-medallion-v2.webp',
    'assetSha256': sha256(ASSET.read_bytes()).hexdigest(),
    'alphaThreshold': ALPHA_THRESHOLD,
    'coordinateSystem': 'CSS viewport pixels, origin top-left; profile.u is normalized horizontal position inside the rendered nav image.',
    'consumption': 'For any viewport, interpolate profile rows by u. y intervals already include /game HUD scaling and bottom placement. The map fit must keep essential terrain above keyPointsViewport.medallionCenter.top unless intentional overlap is designed.',
    'normalizedReference': {
        'medallionU': round(medallion_u, 6),
        'seatU': [round(u, 6) for u in seat_us],
        'mainEnvelopeTopUHeight': round(bar_top_norm, 6),
        'mainEnvelopeBottomUHeight': round(bar_bottom_norm, 6),
        'mainEnvelopeReferenceU': [0.35, 0.65],
        'medallionTopUHeight': round(med_iv[0], 6),
        'medallionBottomUHeight': round(med_iv[1], 6),
    },
    'viewports': viewports,
}
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps(doc, indent=2) + '\n')

# 2×2 silhouette mask board at the real viewport proportions (scaled down uniformly per cell).
cell_w, cell_h, label_h = 620, 390, 28
board = Image.new('RGB', (cell_w * 2, (cell_h + label_h) * 2), '#101010')
draw = ImageDraw.Draw(board)
for idx, row in enumerate(measurements):
    vpw, vph = row['viewport']['width'], row['viewport']['height']
    scale = min(cell_w / vpw, cell_h / vph)
    ox, oy = (idx % 2) * cell_w, (idx // 2) * (cell_h + label_h) + label_h
    frame_w, frame_h = vpw * scale, vph * scale
    fx, fy = ox + (cell_w - frame_w) / 2, oy + (cell_h - frame_h) / 2
    draw.rectangle((fx, fy, fx + frame_w, fy + frame_h), fill='#061820', outline='#4c3a18')
    nav = row['nav']
    nw, nh = nav['w'] * scale, nav['h'] * scale
    nx, ny = fx + nav['x'] * scale, fy + nav['y'] * scale
    sil = asset.resize((max(1, round(nw)), max(1, round(nh))))
    red = Image.new('RGBA', sil.size, (232, 68, 68, 210))
    board_rgba = board.convert('RGBA')
    board_rgba.paste(red, (round(nx), round(ny)), sil.getchannel('A').point(lambda a: a if a > ALPHA_THRESHOLD else 0))
    board = board_rgba.convert('RGB')
    draw = ImageDraw.Draw(board)
    draw.text((ox + 10, oy - label_h + 6), f"{row['viewport']['name']}  alpha>8", fill='#f1d88a')
MASK.parent.mkdir(parents=True, exist_ok=True)
board.save(MASK)
print(json.dumps({'json': str(OUT), 'mask': str(MASK), 'medallionExtensions': [v['medallionExtensionVsMainEnvelopePx'] for v in viewports]}, indent=2))

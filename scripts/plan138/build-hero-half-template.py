#!/usr/bin/env python3
"""PLAN-138 — inputs for the «right half» route (Director 2026-11-28).

The left part of the Events hero bar (gem terminal, lacquer panel, live text well) is
fixed and ours; Gemini paints only from the seam to the right: the scene and the way the
frame lines enter it and end. This script builds, on the 1584x672 canvas of the pipeline:

- hero-half-template-magenta.png  (attach to Gemini) the real left part of the bar
  (Tempo slim mirrored) cut hard at SEAM_CSS, everything else pure magenta #FF00FF;
- hero-half-zones.png             (for the Director only, never attach) the zones of
  the prompt guide drawn with their canvas percentages;
- hero-half-geometry.json         every number of the guide, in css / px / % of canvas.

All numbers come from hero-template-geometry.json (bar 419.5x54 css on /game) and from
the measurements of the golden reference (R-393, 2026-11-28).
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.mw/specs/composition-system/half'  # tracked: the prompt guide attaches these files
GEO = json.loads((ROOT / 'test-results/plan138-direction/hero-template-geometry.json').read_text())
SHELL = ROOT / GEO['shell']
W, H = GEO['canvas']
FX, FY, FW, FH = GEO['frameRect']
PPC = GEO['pxPerCss']
SEAM_CSS = 200.0

px_x = lambda css: FX + css * PPC
px_y = lambda css: FY + css * PPC
pct_x = lambda px: round(100 * px / W, 1)
pct_y = lambda py: round(100 * py / H, 1)

# zones, css relative to the frame (x from the gem tip, y from the frame top; frame = 419.5 x 54)
ZONES = {
    'fixedLeft':     {'x': (-14, SEAM_CSS), 'y': (-5, 59), 'it': 'parte fissa (nostra): gemma, pannello, testo'},
    'darkStart':     {'x': (SEAM_CSS, 268), 'y': (0, 54), 'it': 'dentro la cornice: quasi nero, sagome in controluce'},
    'firstElement':  {'x': (268, 300), 'y': (14, 54), 'it': 'primo elemento che affiora (ancora in parte nel buio)'},
    'subject':       {'x': (300, 420), 'y': (0, 54), 'it': 'soggetto pieno e illuminato'},
    'top':           {'x': (200, 420), 'y': (-24, 0), 'it': 'sopra: elemento con significato, pieno, pennacchi'},
    'bottomMass':    {'x': (330, 440), 'y': (40, 69), 'it': 'sotto: massa pesante nitida che straborda'},
    'brushEnd':      {'x': (415, 472), 'y': (-20, 66), 'it': 'destra: pennellate secche pergamena'},
}
LIMITS = {'topCss': -24, 'bottomCss': 54 + 15, 'rightCss': 419.5 + 53}


def zone_px(z):
    (x0, x1), (y0, y1) = z['x'], z['y']
    return [round(px_x(x0)), round(px_y(y0)), round(px_x(x1)), round(px_y(y1))]


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    shell = ImageOps.mirror(Image.open(SHELL).convert('RGBA')).resize((FW, FH), Image.LANCZOS)
    seam_px = round(px_x(SEAM_CSS))
    tpl = Image.new('RGBA', (W, H), (255, 0, 255, 255))
    tpl.alpha_composite(shell.crop((0, 0, seam_px - FX, FH)), (FX, FY))
    tpl.convert('RGB').save(OUT / 'hero-half-template-magenta.png')

    geo = {
        'canvas': [W, H],
        'frameRectPx': [FX, FY, FW, FH],
        'pxPerCss': PPC,
        'barCss': [419.5, 54],
        'seam': {'css': SEAM_CSS, 'px': seam_px, 'pctX': pct_x(seam_px)},
        'frame': {'topPctY': pct_y(FY), 'bottomPctY': pct_y(FY + FH), 'heightPctY': round(100 * FH / H, 1),
                  'leftPctX': pct_x(FX), 'rightPctX': pct_x(FX + FW)},
        'limits': {'topPx': round(px_y(LIMITS['topCss'])), 'topPctY': pct_y(px_y(LIMITS['topCss'])),
                   'bottomPx': round(px_y(LIMITS['bottomCss'])), 'bottomPctY': pct_y(px_y(LIMITS['bottomCss'])),
                   'rightPx': round(px_x(LIMITS['rightCss'])), 'rightPctX': pct_x(px_x(LIMITS['rightCss']))},
        'zones': {},
    }
    for k, z in ZONES.items():
        p = zone_px(z)
        geo['zones'][k] = {'css': {'x': z['x'], 'y': z['y']}, 'px': p,
                           'pct': {'x': [pct_x(p[0]), pct_x(p[2])], 'y': [pct_y(p[1]), pct_y(p[3])]}, 'it': z['it']}
    (OUT / 'hero-half-geometry.json').write_text(json.dumps(geo, indent=1, ensure_ascii=False))

    # zones guide (Director only)
    guide = tpl.copy()
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 15)
    font_num = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 30)
    colors = {'fixedLeft': (255, 255, 255), 'darkStart': (60, 200, 255), 'firstElement': (255, 215, 50), 'subject': (255, 70, 50),
              'top': (110, 255, 140), 'bottomMass': (255, 150, 0), 'brushEnd': (205, 165, 255)}
    # number + colour name per zone — the prompt names each frame ("frame 4 (green)…")
    NUM = {'darkStart': 1, 'firstElement': 2, 'subject': 3, 'top': 4, 'bottomMass': 5, 'brushEnd': 6}
    GREY = (80, 80, 80, 200)

    def glyph(k, x0, y0, x1, y1):
        # faint grey placeholder shapes: what KIND of content goes in the frame,
        # not real content (the prompt tells the model never to paint them)
        if k == 'darkStart':
            d.rectangle((x0, y0, x1, y1), fill=(20, 20, 20, 140))
        elif k == 'firstElement':
            d.polygon([(x0, y1), (x0 + 8, y0 + (y1 - y0) * 0.55), (x0 + (x1 - x0) * 0.55, y0 + (y1 - y0) * 0.35),
                       (x1 - 10, y0 + (y1 - y0) * 0.6), (x1, y1)], fill=GREY)
        elif k == 'subject':
            w = x1 - x0
            d.polygon([(x0, y1), (x0 + w * 0.06, y0 + (y1 - y0) * 0.55), (x0 + w * 0.22, y0 + (y1 - y0) * 0.30),
                       (x0 + w * 0.40, y0 + (y1 - y0) * 0.52), (x0 + w * 0.58, y0 + (y1 - y0) * 0.28),
                       (x0 + w * 0.75, y0 + (y1 - y0) * 0.48), (x0 + w * 0.90, y0 + (y1 - y0) * 0.62),
                       (x1, y1)], fill=GREY)
        elif k == 'top':
            w = x1 - x0
            for i, (cx, rr) in enumerate([(x0 + w * 0.09, 46), (x0 + w * 0.28, 36), (x0 + w * 0.48, 30),
                                          (x0 + w * 0.68, 23), (x0 + w * 0.86, 17)]):
                d.ellipse((cx - rr, y1 - 2 * rr, cx + rr, y1), fill=GREY)
        elif k == 'bottomMass':
            w = x1 - x0
            d.polygon([(x0, y0), (x0 + w * 0.35, y0 + 2), (x0 + w * 0.55, y0 + (y1 - y0) * 0.30), (x0 + w * 0.85, y0 + 4),
                       (x1, y0 + (y1 - y0) * 0.25), (x1 - 15, y0 + (y1 - y0) * 0.70), (x0 + w * 0.60, y1),
                       (x0 + w * 0.20, y0 + (y1 - y0) * 0.85), (x0, y0 + (y1 - y0) * 0.45)], fill=GREY)
        elif k == 'brushEnd':
            for i, (yy, ln) in enumerate([(y0 + (y1 - y0) * 0.32, 150), (y0 + (y1 - y0) * 0.48, 125),
                                          (y0 + (y1 - y0) * 0.62, 100), (y0 + (y1 - y0) * 0.78, 75)]):
                d.line((x0 + 12, yy, x0 + 12 + ln, yy - 8), fill=GREY, width=7)

    # clean overlay: right-side zones only — the fixedLeft box over our locked
    # half may read as "redraw this area" to the model.
    # NB: ImageDraw on RGBA replaces pixels (no blending) — fills first, then
    # glyphs on top, then outlines and numbers, or the fills erase the glyphs.
    for k, z in geo['zones'].items():
        if k == 'fixedLeft':
            continue
        x0, y0, x1, y1 = z['px']
        d.rectangle((x0, y0, x1, y1), fill=colors[k] + (26,))
    for k, z in geo['zones'].items():
        if k == 'fixedLeft':
            continue
        glyph(k, *z['px'])
    for k, z in geo['zones'].items():
        if k == 'fixedLeft':
            continue
        x0, y0, x1, y1 = z['px']
        c = colors[k]
        d.rectangle((x0, y0, x1, y1), outline=c + (255,), width=3)
        d.text((x0 + 6, y0 + 5), str(NUM[k]), fill=c + (255,), font=font_num, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    d.line((seam_px, 0, seam_px, H), fill=(255, 255, 255, 200), width=2)
    # clean twin (no labels, no fixedLeft, no limits box) — attachable to Gemini
    clean = tpl.copy()
    clean.alpha_composite(ov)
    clean.convert('RGB').save(OUT / 'hero-half-zones-clean.png')
    lim = geo['limits']
    d.rectangle((0, lim['topPx'], lim['rightPx'], lim['bottomPx']), outline=(255, 255, 255, 120), width=1)
    d.rectangle(geo['zones']['fixedLeft']['px'], outline=colors['fixedLeft'] + (255,), width=3, fill=colors['fixedLeft'] + (34,))
    labels = {'fixedLeft': (0, -22), 'darkStart': (4, 4), 'firstElement': (4, 30), 'subject': (4, 4), 'top': (4, -20),
              'bottomMass': (4, 50), 'brushEnd': (4, -20)}
    for k, z in geo['zones'].items():
        x0, y0, x1, y1 = z['px']
        dx, dy = labels[k]
        txt = f"{NUM[k]} · {z['it']}" if k in NUM else z['it']
        d.text((x0 + dx, (y0 if dy >= 0 else y0) + dy), txt, fill=colors[k] + (255,), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    d.text((seam_px + 4, 8), "taglio: da qui dipinge Gemini", fill=(255, 255, 255, 255), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
    guide.alpha_composite(ov)
    guide.convert('RGB').save(OUT / 'hero-half-zones.png')
    print(json.dumps({k: v for k, v in geo.items() if k != 'zones'}, indent=1))
    for k, z in geo['zones'].items():
        print(k, z['pct'])


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""PLAN-138 — direction mockups of the real event hero bars (NOT production, NOT generated art).

Composes each event's STAND-IN painting (scene-library / mood asset) into the hero-bar
silhouette on the half-template, mimicking the guide anatomy: dark emergence after the
cut, first element at 2/3, subject in the last third, meaning above, heavy mass below,
dry brushstrokes at the right end. Then mounts the bar on the /game seat with live
title/countdown and the family-coloured gem.

Purpose: show the Director the per-event direction (subject + palette + gem) BEFORE
spending Gemini generations. The stand-ins are NOT the final paintings — Gemini will
paint each scene from the approved schede (`.mw/specs/composition-system/hero-schede-eventi.md`).

Usage: python3 scripts/plan138/mock-event-hero-bars.py [outdir]
Outputs: mock-event-bars-stacked.png (7 bars stacked, real anatomy) and
         mock-event-bars-ongame.png (2 bars on /game, real size + zoom x2).
"""
import colorsys
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
GEO = json.loads((ROOT / '.mw/specs/composition-system/half/hero-half-geometry.json').read_text())
TEMPLATE = ROOT / '.mw/specs/composition-system/half/hero-half-template-magenta.png'
GAME = ROOT / 'test-results/plan138-direction/game-no-events.png'
OUTDIR = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'test-results/plan138-direction/mock-event-bars'
OUTDIR.mkdir(parents=True, exist_ok=True)

CW, CH = GEO['canvas']                       # 1584x672 canvas px
PPC = GEO['pxPerCss']                        # 3.0513 canvas px per css px
FX, FY, FW, FH = GEO['frameRectPx']          # 40,254,1280,165
CUT = GEO['seam']['px']                      # 650 — where our half ends
SUBJECT_X = GEO['zones']['subject']['px']    # 955..1322
BRUSH = GEO['zones']['brushEnd']['px']       # 1306..1480
TOP_LIM = GEO['limits']['topPx']             # 181
BOT_LIM = GEO['limits']['bottomPx']          # 465
BOT_ZONE = GEO['zones']['bottomMass']['px']  # 1047..1383

# /game seat (symmetric-to-Time ruling 2026-11-28): frame maps x FX -> 962.5 css, FY -> 24.3 css
SEAT_X, SEAT_Y = 962.5, 24.3

EVENTS = [
    dict(id='00-vuoto', title="Nessun evento all'orizzonte", countdown='', family='neutral',
         src='src/assets/mood/rude-beauty/villaggio.png', cropY=0.42, plume=1.0),
    dict(id='01-invasion', title="L'orda goblin raggiunge il villaggio", countdown='15g', family='danger',
         src='public/assets/scene-library/assalto-goblin.jpg', cropY=0.45, plume=1.1),
    dict(id='02-wolves', title='Lupi avvistati vicino al bosco antico', countdown='2g', family='danger',
         src='public/assets/scene-library/bosco-occhi-teal.png', cropY=0.55, plume=0.7),
    dict(id='03-expedition', title='La spedizione torna dal nord', countdown='3g', family='neutral',
         src='public/assets/scene-library/marcia-crinale-v2.png', cropY=0.5, plume=0.9),
    dict(id='04-granary', title='Granaio completato', countdown='1g', family='neutral',
         src='public/assets/scene-library/viaggio-ritorno.jpg', cropY=0.62, plume=0.7),
    dict(id='05-harvest', title='Raccolto di grano pronto', countdown='4g', family='neutral',
         src='public/assets/scene-library/ritorno-v2.png', cropY=0.72, plume=0.75),
    dict(id='06-caravan', title='Arriva una carovana di mercanti', countdown='7g', family='neutral',
         src='public/assets/scene-library/mercante-strada.jpg', cropY=0.55, plume=0.85),
]
FAMILY_HUE = {'danger': 0.0, 'quest': 0.60}
FAMILY_TEXT = {'danger': (232, 104, 72), 'quest': (120, 170, 235), 'neutral': (120, 200, 150)}
LACQUER = np.array([14, 32, 28], dtype=np.float64)

rng = np.random.default_rng(138)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def build_bar(ev):
    """Stand-in painting shaped into the hero-bar anatomy on the half-template. Returns RGBA."""
    tpl = Image.open(TEMPLATE).convert('RGB')
    canvas = np.asarray(tpl).astype(np.float64)
    art = Image.open(ROOT / ev['src']).convert('RGB')

    # band crop ~2.95:1 with per-event vertical bias, resized to the painted region
    tw, th = 840, 284
    sw, sh = art.size
    ch = min(sh, int(sw / 2.95))
    cy = int((sh - ch) * ev['cropY'])
    band = art.crop((0, cy, sw, cy + ch)).resize((tw, th), Image.LANCZOS)
    px0, py0 = 640, TOP_LIM                       # painted region origin in canvas px
    paint = np.asarray(band).astype(np.float64)

    ys = np.arange(th)[:, None] + py0
    xs = np.arange(tw)[None, :] + px0

    # alpha: left ramp after the cut, plume top edge, crisp bottom with heavy mass, fray right
    a = np.broadcast_to(smoothstep(CUT, CUT + 210, xs), (th, tw)).copy()
    plume = (np.exp(-((xs - 800) / 120) ** 2) * 55 + np.exp(-((xs - 1020) / 170) ** 2) * 65
             + np.exp(-((xs - 1230) / 110) ** 2) * 30) * ev['plume']
    top_edge = FY - plume
    a *= smoothstep(top_edge - 4, top_edge + 6, ys)
    bot = np.where((xs > BOT_ZONE[0]) & (xs < BOT_ZONE[2]),
                   BOT_LIM - 12 - 14 * np.sin((xs - BOT_ZONE[0]) / 60), FY + FH)
    a *= smoothstep(bot + 3, bot - 5, ys)
    fray = np.clip((BRUSH[2] - xs) / (BRUSH[2] - BRUSH[0]), 0, 1)
    noise = rng.random((th, tw))
    a *= np.where(xs > BRUSH[0], np.clip(fray * 1.6 - 0.25 + (noise - 0.5) * 0.7, 0, 1), 1.0)
    a = np.clip(a, 0, 1)

    # emergence: blend painting toward dark lacquer near the cut
    w = smoothstep(CUT, CUT + 260, xs)[..., None]
    darkened = paint * (0.25 + 0.75 * w) + LACQUER * (1 - w) * 0.75
    # where the painting covers (a>0) the colour IS the painting — coverage lives in alpha;
    # mixing with the template magenta here is what leaves the violet fringe.
    covered = (a > 0)[..., None]
    canvas[py0:py0 + th, px0:px0 + tw] = np.where(covered, darkened, canvas[py0:py0 + th, px0:px0 + tw])

    bar = Image.fromarray(canvas.round().clip(0, 255).astype(np.uint8)).convert('RGBA')
    # alpha: template left half opaque; magenta gets ONLY the painting alpha (0 where no painting)
    paint_a = np.zeros((CH, CW), dtype=np.float64)
    paint_a[py0:py0 + th, px0:px0 + tw] = a * 255
    tpl_np = np.asarray(tpl)
    magenta = (tpl_np[:, :, 0] > 230) & (tpl_np[:, :, 2] > 230) & (tpl_np[:, :, 1] < 90)
    fa = np.where(magenta, paint_a, 255.0)
    bar.putalpha(Image.fromarray(fa.astype(np.uint8)))

    # semantic gem: recolour emerald content in the medallion seat (x < ~200 canvas px)
    if ev['family'] in FAMILY_HUE:
        arr = np.asarray(bar).astype(np.float64) / 255.0
        reg = arr[:, :200]
        r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
        emerald = (g > r + 0.06) & (g > b - 0.02) & (reg[..., 3] > 0.5)
        for y, x in zip(*np.where(emerald)):
            h, l, s = colorsys.rgb_to_hls(r[y, x], g[y, x], b[y, x])
            rr, gg, bb = colorsys.hls_to_rgb(FAMILY_HUE[ev['family']], l, min(1.0, s * 1.05))
            reg[y, x, :3] = (rr, gg, bb)
        arr[:, :200] = reg
        bar = Image.fromarray((arr * 255).round().clip(0, 255).astype(np.uint8))
    return bar


def draw_text(bar, ev):
    """Live title + countdown on the lacquer (canvas space)."""
    lay = Image.new('RGBA', bar.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    f_t = ImageFont.truetype(str(ROOT / 'public/fonts/marcellus-latin-400-normal.woff2'), 42)
    f_c = ImageFont.truetype(str(ROOT / 'public/fonts/cardo-latin-700-normal.woff2'), 33)
    d.text((195, 272), ev['title'], font=f_t, fill=(243, 234, 208, 255))
    if ev['countdown']:
        d.text((195, 330), ev['countdown'], font=f_c, fill=FAMILY_TEXT[ev['family']] + (255,))
    sh = lay.split()[3].filter(ImageFilter.GaussianBlur(6))
    dark = Image.new('RGBA', bar.size, (3, 26, 30, 0))
    dark.putalpha(sh.point(lambda v: int(v * 0.85)))
    bar.alpha_composite(dark, (0, 5))
    bar.alpha_composite(lay)


def main():
    bars = {}
    for ev in EVENTS:
        b = build_bar(ev)
        draw_text(b, ev)
        bars[ev['id']] = b

    # --- board 1: the 7 bars stacked (wide-and-short rule: vertical stack, big width) ---
    crop = (FX - 6, TOP_LIM - 12, BRUSH[2] + 8, BOT_LIM + 8)      # 1450x296 canvas px
    k = 0.62                                                     # -> ~899x183 css
    cell_w, cell_h = round((crop[2] - crop[0]) * k), round((crop[3] - crop[1]) * k)
    label_h = 26
    bg = Image.open(GAME).convert('RGB').crop((930, 0, 1440, 150)).resize((cell_w, cell_h), Image.LANCZOS)
    board = Image.new('RGB', (cell_w + 12, len(EVENTS) * (cell_h + label_h + 8) + 44), (16, 18, 20))
    dr = ImageDraw.Draw(board)
    f = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial.ttf', 15)
    dr.text((8, 6), 'MOCK di direzione — stand-in scene-library nella sagoma hero (NON arte generata). 1 barra = 1 evento reale.', fill=(240, 220, 120), font=f)
    y = 34
    for ev in EVENTS:
        dr.text((8, y), f"{ev['id']}  —  «{ev['title']}»  [{ev['family']}]", fill=(235, 225, 190), font=f)
        bgc = bg.copy()
        strip = bars[ev['id']].crop(crop).resize((cell_w, cell_h), Image.LANCZOS)
        bgc.paste(strip, (0, 0), strip)
        board.paste(bgc, (6, y + label_h))
        y += cell_h + label_h + 8
    out1 = OUTDIR / 'mock-event-bars-stacked.png'
    board.save(out1)
    print(out1)

    # --- board 2: two bars on /game (quiet + danger), real size + zoom x2, stacked ---
    game = Image.open(GAME).convert('RGBA')
    S = 2
    picks = ['00-vuoto', '01-invasion']
    top_h = 130
    zoom_crop = (940, 0, 1440, 120)
    board2 = Image.new('RGB', (1440, len(picks) * (top_h + 240 + 54) + 40), (16, 18, 20))
    d2 = ImageDraw.Draw(board2)
    d2.text((8, 6), 'MOCK su /game — misura reale sopra, zoom x2 sotto (font/gemma/testo simulati)', fill=(240, 220, 120), font=f)
    y = 30
    for pid in picks:
        big = game.resize((game.width * S, game.height * S), Image.LANCZOS)
        bs = bars[pid].resize((round(CW / PPC * S), round(CH / PPC * S)), Image.LANCZOS)
        ox = round((SEAT_X - FX / PPC) * S)
        oy = round((SEAT_Y - FY / PPC) * S)
        big.alpha_composite(bs, (ox, oy))
        real = big.resize(game.size, Image.LANCZOS).crop((0, 0, 1440, top_h)).convert('RGB')
        zoom = big.crop((round(zoom_crop[0] * S), round(zoom_crop[1] * S),
                         round(zoom_crop[2] * S), round(zoom_crop[3] * S))).convert('RGB')
        ev = next(e for e in EVENTS if e['id'] == pid)
        d2.text((8, y + 4), f"{ev['id']} — «{ev['title']}»", fill=(235, 225, 190), font=f)
        board2.paste(real, (0, y + 22))
        board2.paste(zoom.resize((1440, 240), Image.LANCZOS), (0, y + 22 + top_h + 6))
        y += top_h + 240 + 54
    out2 = OUTDIR / 'mock-event-bars-ongame.png'
    board2.save(out2)
    print(out2)


if __name__ == '__main__':
    main()

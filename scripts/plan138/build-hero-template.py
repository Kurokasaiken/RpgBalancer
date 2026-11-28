#!/usr/bin/env python3
"""PLAN-138 hero pipeline — stage 0 inputs for the painted Events hero banner.

Builds, from the real HUD shell (Time slim, mirrored: gem terminal on the left,
no dial), two images at the golden's 1584x672 canvas:
- hero-template-magenta.png: clean template to attach to the generator; the
  left part of the frame is the region that will be re-imposed pixel-exact.
- hero-layout-guide.png: the same template with the composition zones drawn,
  for the Director and as a labelled diagram (never rendered into the art).
Geometry is in template px and also written to hero-template-geometry.json so
later stages (re-impose, crop, /game witness) use the same numbers.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/plan138-direction'
SHELL = ROOT / 'public/assets/ui/hud-real/time/bar-slim-empty.webp'

W, H = 1584, 672
MAGENTA = (255, 0, 255, 255)
CSS_W = 419.5  # on-screen width of the Events bar (same as Time slim)
FRAME_X, FRAME_W = 40, 1280
shell = ImageOps.mirror(Image.open(SHELL).convert('RGBA'))
scale = FRAME_W / shell.width
frame = shell.resize((FRAME_W, round(shell.height * scale)), Image.LANCZOS)
FRAME_H = frame.height
FRAME_Y = 254
px_per_css = FRAME_W / CSS_W

def css_rect(x, y, w, h):
    """Rect in on-screen css px relative to the bar's top-left -> template px."""
    return [round(FRAME_X + x * px_per_css), round(FRAME_Y + y * px_per_css), round(w * px_per_css), round(h * px_per_css)]


# On-screen geometry measured on /game (test-results/plan138-direction/hud-top-rects.json):
# Time slim bar 419.5x54 at x=58, y=19.3. Symmetric Events: same bar box mirrored
# (right margin 58). Overhang budgets measured on the golden reference
# (scripts/plan138/compare-golden-pilot.py: top 24.2 / bottom 8.2 / right 52.9 css);
# bottom kept at 15 for the heavy foreground mass the Director asked for (R-393,
# 2026-11-28). Director 2026-11-28 «Abbassa di 5 px»: the whole top band moves down 5 css
# so the golden's 24 css top overflow fits on screen (bar top 19.3 -> 24.3).
OVER_TOP, OVER_BOTTOM, OVER_RIGHT = 24, 15, 53
BAND_DROP_CSS = 5
SCREEN_TOP_AVAILABLE = 19.3 + BAND_DROP_CSS
LOCKED_END_CSS = 166  # gem terminal + lacquer panel only: the rails after it belong to the scene
geo = {
    'canvas': [W, H],
    'shell': str(SHELL.relative_to(ROOT)),
    'mirrored': True,
    'frameRect': [FRAME_X, FRAME_Y, FRAME_W, FRAME_H],
    'pxPerCss': round(px_per_css, 4),
    'screen': {
        'barCss': [CSS_W, 54],
        'barTopCss': 19.3 + BAND_DROP_CSS,
        'bandDropCss': BAND_DROP_CSS,
        'barRightMarginCss': 58,
        'overhangCss': {'top': OVER_TOP, 'bottom': OVER_BOTTOM, 'right': OVER_RIGHT},
        'overhangSource': 'golden measured 24.2/8.2/52.9; bottom 15 for the heavy mass (R-393 2026-11-28)',
        'screenTopAvailableCss': SCREEN_TOP_AVAILABLE,
        'source': 'test-results/plan138-direction/hud-top-rects.json',
    },
    'zones': {
        # pixel-exact HUD frame restored after generation (gem terminal + panel start)
        'lockedFrame': css_rect(-14, -4, LOCKED_END_CSS + 14, 62),
        # glyph + title + countdown stay on the lacquer, before the emergence (golden: text ends ~175)
        'liveText': css_rect(34, 11, 134, 32),
        # long emergence like the golden: painting at lacquer darkness from ~170, full light ~300
        'transitionSilhouette': css_rect(170, -10, 120, 70),
        'subject': css_rect(290, -10, 100, 70),
        'brushEnd': css_rect(390, -OVER_TOP, CSS_W - 390 + OVER_RIGHT, 54 + OVER_TOP + OVER_BOTTOM),
        'topBand': css_rect(200, -OVER_TOP, CSS_W - 200 + OVER_RIGHT - 30, OVER_TOP),
        # heavy foreground mass: replaces the end of the bottom rail, spills down-right
        'bottomSpill': css_rect(320, 34, CSS_W - 320 + 30, 20 + OVER_BOTTOM),
    },
}

# The generator only receives the frame up to TEMPLATE_CUT_X: rails and lacquer
# give it the material language, while the compass ornament and the dial sleeve
# of the Time shell (right part) never reach it, so it cannot copy them.
TEMPLATE_CUT_X = 820
geo['templateCutX'] = TEMPLATE_CUT_X
template = Image.new('RGBA', (W, H), MAGENTA)
template.alpha_composite(frame.crop((0, 0, TEMPLATE_CUT_X - FRAME_X, FRAME_H)), (FRAME_X, FRAME_Y))
OUT.mkdir(parents=True, exist_ok=True)
template.convert('RGB').save(OUT / 'hero-template-magenta.png')
# Frame mask in template coords (white = gold rails + gem terminal): dissolves and veils
# never touch these pixels. The lacquer panel interior is NOT part of it — in the
# transition the scene paints over the panel and must be free to emerge there.
RAIL_PX = 12          # rail band thickness (measured: top rail 256-264, bottom 410-418 in a 165-px frame)
GEM_END_CSS = 45      # the gem terminal is protected whole
fa = np.asarray(frame.crop((0, 0, TEMPLATE_CUT_X - FRAME_X, FRAME_H)).getchannel('A')).copy()
rows = np.arange(fa.shape[0])[:, None]
cols = np.arange(fa.shape[1])[None, :]
interior = (rows > RAIL_PX) & (rows < FRAME_H - RAIL_PX) & (cols > GEM_END_CSS * px_per_css)
fa[interior] = 0
frame_mask = Image.new('L', (W, H), 0)
frame_mask.paste(Image.fromarray(fa), (FRAME_X, FRAME_Y))
frame_mask.save(OUT / 'hero-frame-mask.png')

guide = template.copy()
overlay = Image.new('RGBA', (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(overlay)
try:
    font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 17)
except OSError:
    font = ImageFont.load_default()
colors = {
    'lockedFrame': (255, 255, 255),
    'liveText': (120, 220, 255),
    'transitionSilhouette': (255, 200, 60),
    'subject': (255, 90, 60),
    'brushEnd': (200, 160, 255),
    'topBand': (120, 255, 140),
    'bottomSpill': (255, 140, 0),
}
labels = {
    'lockedFrame': 'CORNICE BLOCCATA (gemma + pannello)',
    'liveText': 'GLIFO + TITOLO + 5d',
    'transitionSilhouette': 'SAGOMA scura, emerge piano',
    'subject': 'SOGGETTO',
    'brushEnd': 'PENNELLATE',
    'topBand': 'SOPRA: elemento con significato (max 24 px)',
    'bottomSpill': 'SOTTO: massa pesante, la cornice finisce qui',
}
label_pos = {
    'lockedFrame': lambda x, y, w, h: (x + 6, y - 22),
    'liveText': lambda x, y, w, h: (x + 6, y + 6),
    'transitionSilhouette': lambda x, y, w, h: (x + 6, y + h - 24),
    'subject': lambda x, y, w, h: (x + 6, y + h - 24),
    'brushEnd': lambda x, y, w, h: (x + 6, y - 22),
    'topBand': lambda x, y, w, h: (x + 6, y - 22),
    'bottomSpill': lambda x, y, w, h: (x + 6, y + h + 4),
}
for k, (x, y, w, h) in geo['zones'].items():
    c = colors[k]
    d.rectangle((x, y, x + w, y + h), outline=c + (255,), width=3, fill=c + (40,))
for k, (x, y, w, h) in geo['zones'].items():
    d.text(label_pos[k](x, y, w, h), labels[k], fill=colors[k] + (255,), font=font, stroke_width=2, stroke_fill=(0, 0, 0, 255))
guide.alpha_composite(overlay)
guide.convert('RGB').save(OUT / 'hero-layout-guide.png')
(OUT / 'hero-template-geometry.json').write_text(json.dumps(geo, indent=1))
print(json.dumps(geo, indent=1))

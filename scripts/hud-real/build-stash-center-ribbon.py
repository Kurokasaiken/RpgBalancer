"""Build the static centre ribbon for VillageStashPanel from the baptised Night 11 reference.

Input: `.mw/specs/hud-real/refs/ref-hud-night-11-stash-panel-swinir-x4.png`
(SwinIR x4 upscale of the stash panel crop from R-392). Output keeps the painted
gold/emerald edge and cuts only the pennant silhouette — the horizontal header
line and filter socket stay out of the asset.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/ref-hud-night-11-stash-panel-swinir-x4.png'
OUT = ROOT / 'public/assets/ui/hud-real/stash-center-ribbon.webp'

# Original-reference crop x245..338/y192..242, converted into the x4 panel image
# whose origin is original x30/y140. This generous crop contains the whole pennant.
panel = Image.open(SRC).convert('RGBA')
img = panel.crop(((245 - 30) * 4, (192 - 140) * 4, (338 - 30) * 4, (242 - 140) * 4))

# Outer gold edge of the downward pennant in that 372×200 crop.
poly = [(70, 52), (282, 52), (282, 116), (248, 143), (184, 188), (117, 143), (70, 116)]
mask = Image.new('L', img.size, 0)
draw = ImageDraw.Draw(mask)
draw.polygon(poly, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(0.8))
img.putalpha(mask)
img = img.crop(mask.getbbox())
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT, lossless=True, quality=100)
print(f'wrote {OUT} {img.size}')

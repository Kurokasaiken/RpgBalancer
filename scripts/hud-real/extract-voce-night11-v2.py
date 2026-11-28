"""Voce Night 11 bust extraction v2 (Director: "hai ritagliato male il busto del mockup").

v1 fault: rectangular negative regions amputated the right side with straight vertical cuts
(x>267 for y<215, x>290) eating arch, ribbon tips and foliage — the "eaten" look.

v2 approach — no rectangles, no inpainting, deterministic:
1. rembg/isnet matte on the context crop (subject detection, same as v1);
2. color-keyed recovery of the organic extensions rembg drops over the sea:
   gold (h 22-60) everywhere; deep emerald (h 130-178) only below the island rows
   (island trees would confuse the key in the top rows); sea blues/cyans/whites excluded;
3. connectivity filter: recovered fragments count only if connected to the main mass;
4. same hybrid opacity rule (opaque medallion core), gentle despeckle;
5. same output canvas as v1 (pieceCrop 300x345 -> 704x806) so all geometry holds.

Output: .mw/specs/hud-real/voce-night11/bust-raw-v2.png (inspect) — the time-palette grade
(v4 recipe) is applied afterwards as a separate deterministic pass.
"""
import sys, types, os
os.environ.setdefault('NUMBA_DISABLE_JIT', '1')
try:
    import coverage  # noqa
except ImportError:
    cov = types.ModuleType('coverage')
    covtypes = types.ModuleType('coverage.types')
    for n in ['Tracer', 'FileDisposition', 'ShouldTraceContext']:
        setattr(covtypes, n, type(n, (), {}))
    cov.types = covtypes
    sys.modules['coverage'] = cov
    sys.modules['coverage.types'] = covtypes

import numpy as np
from PIL import Image
from rembg import remove, new_session
import scipy.ndimage as ndi
import hashlib, json
sys.path.insert(0, os.path.dirname(__file__))
from fast_hsv import rgb_to_hsv  # type: ignore

REF = '.mw/specs/hud-real/refs/ref-hud-night-11.png'
OUT_PNG = '.mw/specs/hud-real/voce-night11/bust-raw-v2.png'
RECIPE = '.mw/specs/hud-real/voce-night11/extraction-recipe-v2.json'

CROP = (0, 548, 370, 393)
PIECE = (0, 20, 300, 345)  # inside crop coords
OUT_W, OUT_H = 704, 806

ref = Image.open(REF).convert('RGB')
crop = ref.crop((CROP[0], CROP[1], CROP[0] + CROP[2], CROP[1] + CROP[3]))
crop_np = np.asarray(crop)

MATTE_CACHE = '.mw/specs/hud-real/voce-night11/rembg-matte-cache.npy'
if os.path.exists(MATTE_CACHE):
    matte = np.load(MATTE_CACHE)
else:
    print('running rembg…', flush=True)
    session = new_session('isnet-general-use')
    out = remove(crop_np, session=session, only_mask=False)
    matte = out[..., 3].astype(np.float32) / 255.0  # context-crop space
    np.save(MATTE_CACHE, matte)

# subcrop to piece space
px, py, pw, ph = PIECE
rgb = crop_np[py:py + ph, px:px + pw].astype(np.float32) / 255.0
matte = matte[py:py + ph, px:px + pw]
H, W = matte.shape

hsv = rgb_to_hsv(rgb)
h = hsv[..., 0] * 360.0; s = hsv[..., 1]; v = hsv[..., 2]

# --- color-keyed recovery -------------------------------------------------
gold = (h > 22) & (h < 60) & (s > 0.25) & (v > 0.18)
deepgreen = (h >= 125) & (h <= 178) & (s > 0.22) & (v > 0.28) & (v < 0.80)  # v-floor: jungle map foliage is dark (v<0.25), bust enamel/ribbons are vivid
sea = ((h > 178) & (h < 230) & (s > 0.15)) | ((s < 0.18) & (v > 0.45))  # blue/cyan sea + clouds/white
yy = np.arange(H)[:, None].repeat(W, 1)
# island trees confuse the green key in the top rows — gold only there
recovery = gold | (deepgreen & (yy > 110))
recovery = recovery & ~sea
# key discriminator: rembg weakly detects ribbons/foliage even where translucent, but pure map
# debris (sand, shallow sea, clouds) is exactly zero — the color key alone cannot separate those.
recovery = recovery & ndi.binary_dilation(matte > 0.15, iterations=1)

# keep only fragments connected to the main rembg mass (or close to it)
mainmass = matte > 0.35
seed = ndi.binary_dilation(mainmass, iterations=3)
lbl, n = ndi.label(recovery)
touching = np.zeros_like(recovery)
for i in range(1, n + 1):
    comp = lbl == i
    if comp.sum() < 6:
        continue
    if (comp & seed).any():
        touching |= comp
# anti-alias the recovery mask a little
rec = ndi.gaussian_filter(touching.astype(np.float32), 0.8)

# --- combine ---------------------------------------------------------------
# STRUCTURE (reference-verified): the medallion is a bounded solid object — inside the
# gold ring everything is opaque art (figure in front of deep teal enamel backing).
# rembg rates the flat dark backing only ~0.3-0.45, indistinguishable from its own
# sea-fog — so thresholding alone cannot work. Instead:
# 1. fill holes inside the closed boundary (ring+figure) -> interior forced opaque;
# 2. exterior gets the anti-fog knee (legit exterior content is gold/emerald, re-added
#    by the color-keyed recovery anyway);
# 3. recovery re-adds organic vines/ribbons outside the boundary.
boundary = ndi.binary_dilation(matte > 0.30, iterations=1)
filled = ndi.binary_fill_holes(boundary)
t = np.clip((matte - 0.45) / 0.30, 0.0, 1.0)
matte_knee = t * t * (3.0 - 2.0 * t)
# interior of the medallion is solid opaque art per the reference (figure + enamel
# backing): use raw matte there and force enclosed low-alpha regions opaque.
# exterior keeps the anti-fog knee; keyed recovery re-adds organic vines either way.
# exterior legit content is gold-only (vines/ribbon shafts); every green outside the
# medallion boundary is jungle map. deepgreen recovery applies only inside the fill.
rec_gold = rec * (gold.astype(np.float32))
rec_in = ndi.binary_dilation(filled, iterations=2).astype(np.float32) * rec
alpha_in = np.maximum(matte, rec_in)
alpha_out = np.maximum(matte_knee, rec_gold)
alpha = np.where(filled, alpha_in, alpha_out)
alpha = np.where(filled & (alpha > 0.12), np.maximum(alpha, 0.97), alpha)
# opaque medallion core (piece-space: center(119,140) radii(57,59) = asset-space/2.3467)
yy2, xx2 = np.mgrid[0:H, 0:W]
core = ((xx2 - 119) / 57) ** 2 + ((yy2 - 140) / 59) ** 2 < 1.0
alpha = np.where(core & (alpha > 0.25), np.maximum(alpha, 0.98), alpha)

# despeckle: drop tiny components not connected to the main mass
lbl2, n2 = ndi.label(alpha > 0.3)
main_lbl = lbl2[(yy2 - 140) ** 2 + (xx2 - 119) ** 2 < 30 ** 2]
main_ids = set(main_lbl[main_lbl > 0].tolist())
keep = np.zeros_like(alpha)
for i in range(1, n2 + 1):
    comp = lbl2 == i
    if i in main_ids:
        keep[comp] = 1
    elif comp.sum() >= 24:
        # disconnected fragments: keep only small sparkles/ribbon tips; large detached
        # blobs are island/map debris separated from the bust by sea gaps. keyed organic
        # matter wrongly dropped here is re-added by the recovery pass anyway.
        if comp.sum() <= 90:
            keep[comp] = 1
        elif rec[comp].mean() > 0.25:
            keep[comp] = 1
alpha = alpha * keep

rgba = np.dstack([(rgb * 255).round().astype(np.uint8), (alpha.clip(0, 1) * 255).round().astype(np.uint8)])
img = Image.fromarray(rgba, 'RGBA').resize((OUT_W, OUT_H), Image.LANCZOS)
img.save(OUT_PNG)
h256 = hashlib.sha256(open(OUT_PNG, 'rb').read()).hexdigest()
json.dump({'source': {'path': REF, 'crop': CROP, 'pieceCrop': PIECE},
           'method': 'rembg/isnet matte + color-keyed recovery (gold h22-60 everywhere; deepgreen h125-178 only y>110; sea/white excluded); connectivity>=6px touching mainmass-dilate3; opaque medallion core; despeckle area>=24; no rectangular negative regions',
           'output': {'path': OUT_PNG, 'size': [OUT_W, OUT_H], 'sha256': h256}}, open(RECIPE, 'w'), indent=2)
print('bust-raw-v2', h256[:16], 'alpha frac', round(float((alpha > 0.5).mean()), 3))

# inspection composite
bg = Image.new('RGBA', img.size, (30, 60, 90, 255))
bg.alpha_composite(img)
bg.convert('RGB').save('.mw/runs/r392-voce-night11/bust-v2raw-on-blue.png')
print('inspection saved')

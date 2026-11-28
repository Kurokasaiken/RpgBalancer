"""Plaque-only derivative of the Voce piece (R-392 junction fix, Director: "sembra che manchi
un pezzo, non si vede da dove esce la bandierina").

The PLAN-110 piece art is one organic composition: the plaque never had a left cap — it
disappeared behind the OLD bust. Mounted behind the Night 11 bust with the wrong z-order it
showed a hard scissor cut plus old-bust remnants over the new art.

Fix: keep the SAME 880x461 canvas (geometry unchanged) but erase everything outside the plaque
band rows — bust remnants, loose foliage, scrollwork. Mounted UNDER the Night 11 bust (z-flip in
HudRealVoce) the unfinished left edge hides behind the opaque medallion, exactly like the
original composition. Deterministic alpha edit, no inpainting, no generated pixels.

Band measured on piece-v2.webp: plaque incl. gold frame spans design y 48..137 (2x rows 96..274);
inside the band, left-of-cap junk lives only at design x < ~240, fully covered by the bust
(solid alpha to x~280-308 in those rows).
"""
import numpy as np
from PIL import Image
import hashlib, json

SRC = 'public/assets/ui/hud-real/voce/piece-v2.webp'
DST = 'public/assets/ui/hud-real/voce-night11/plaque-only-v1.webp'

im = Image.open(SRC).convert('RGBA')
a = np.asarray(im).copy()
# band rows in 2x px: design y 48..137 with a small feather margin outside the frame
TOP2X, BOT2X = 92, 278
feather = 4
alpha = a[..., 3].astype(np.float32)
H = alpha.shape[0]
mask = np.zeros(H, dtype=np.float32)
yy = np.arange(H)
mask = np.clip((yy - (TOP2X - feather)) / feather, 0, 1) * np.clip(((BOT2X + feather) - yy) / feather, 0, 1)
a[..., 3] = (alpha * mask[:, None]).round().astype(np.uint8)
Image.fromarray(a, 'RGBA').save(DST, 'WEBP', quality=92, method=6)
h = hashlib.sha256(open(DST, 'rb').read()).hexdigest()
json.dump({'source': SRC, 'bandRows2x': [TOP2X, BOT2X], 'feather': feather, 'sha256': h},
          open('.mw/specs/hud-real/voce-night11/plaque-only-recipe-v1.json', 'w'), indent=2)
print('plaque-only-v1', h[:16])

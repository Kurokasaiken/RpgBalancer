#!/usr/bin/env python3
"""Prep the chestless source for the stash-painted-frame slice kit (R-410).
The painted Stash frame carries the chest emblem baked into the TL corner —
it is the STASH identity and must not land on the roster. The TR corner is
structurally symmetric and chest-free, so it is mirrored over the chest zone
(x 40..205, y 0..150) with a feathered mask; interior seams are irrelevant
because contentRect punches the interior out of every piece."""
from PIL import Image

im = Image.open('public/assets/ui/hud-real/stash-frame-no-grid.webp').convert('RGBA')
x0, x1, y0, y1 = 40, 205, 0, 150
W = im.size[0]
src = im.crop((W - x1, y0, W - x0, y1)).transpose(Image.FLIP_LEFT_RIGHT)
mask = Image.new('L', src.size, 255)
mw, mh = src.size
mp = mask.load()
feather = 12
for x in range(mw):
    for y in range(mh):
        fx = min(255, int(255 * (mw - x) / feather)) if x > mw - feather else 255
        fy = min(255, int(255 * (mh - y) / feather)) if y > mh - feather else 255
        fl = min(255, int(255 * x / feather)) if x < feather else 255
        mp[x, y] = min(fx, fy, fl)
out = im.copy()
out.paste(src, (x0, y0), mask)
import numpy as np
arr = np.array(out)
# The bottom-center diamond ornament spills into the interior hole over nearly-black
# painted parchment (5,22,14 vs plaque 29,61,48). alpha-out the dark interior pixels in
# its spill zone so the ornament floats on the plaque instead of carrying a black slab
# (gem pieces skip the cutout punch to keep the ornament; thin dark outlines lost are
# invisible at the 0.35 display scale).
zone = arr[740:790, 470:680]
dark = zone[:, :, :3].max(axis=2) < 75
zone[:, :, 3][dark] = 0
arr[740:790, 470:680] = zone
out = Image.fromarray(arr)
out.save('.mw/runs/stash-painted-slice/stash-frame-chestless.png')
print('chestless source written')

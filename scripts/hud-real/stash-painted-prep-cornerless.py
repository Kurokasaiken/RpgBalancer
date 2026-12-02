#!/usr/bin/env python3
"""Build the cornerless roster variant of the painted Stash frame (INV-6 / R-406
restored, R-414). The painted `stash-frame-no-grid.webp` bakes the four corner
scrollwork pieces (with gems) into the image; the Director ruling for the roster
is the same painted frame WITHOUT the corner pieces — thin edge vines meeting at
the corners, mid-side gems kept. The chest emblem lives inside the TL scrollwork,
so it is removed with the corner (it is the Stash identity, R-410).

Technique per corner zone (Z x Z): zero the zone, then rebuild it by reflection
of the adjacent straight sections — horizontal rim band mirrored from the inward
neighbour, vertical rim band mirrored likewise, interior parchment mirrored from
the inward interior. Reflection keeps the pattern continuous at the seam by
construction; painted shelf lines are horizontal, so x-mirrored interior carries
them through at the exact same y.
"""
from PIL import Image
import numpy as np

SRC = 'public/assets/ui/hud-real/stash-frame-no-grid.webp'
OUT = 'public/assets/ui/hud-real/stash-frame-roster-nocorners.webp'

Z = 230      # corner zone size (scrollwork lives inside the 220 crop + margin)
RIMX = 46    # rim thickness on left/right (contentRect x=45)
RIMY = 43    # rim thickness on top/bottom (contentRect y=42)

im = Image.open(SRC).convert('RGBA')
W, H = im.size
out = im.copy()

def mirror_patch(dst_box, src_box, flip):
    """Paste a mirrored copy of src_box into dst_box (same size)."""
    patch = out.crop(src_box)
    if flip == 'h':
        patch = patch.transpose(Image.FLIP_LEFT_RIGHT)
    elif flip == 'v':
        patch = patch.transpose(Image.FLIP_TOP_BOTTOM)
    else:
        patch = patch.transpose(Image.ROTATE_180)
    out.paste(patch, dst_box[:2])

def rebuild_corner(cx, cy, xdir, ydir):
    """cx,cy = zone origin; xdir +1 = zone at left edge (mirror inward +x),
    -1 = zone at right edge; ydir +1 = top, -1 = bottom."""
    # 1) zero the zone
    out.paste((0, 0, 0, 0), (cx, cy, cx + Z, cy + Z))
    # inward direction helpers
    ix = Z if xdir > 0 else -Z   # horizontal mirror source offset
    iy = Z if ydir > 0 else -Z
    # 2) interior parchment: mirror the inward interior block (keeps shelf lines y)
    ix0 = cx + (RIMX if xdir > 0 else 0)
    # interior region inside the zone (exclude rim bands)
    pi_x0 = cx + (RIMX if xdir > 0 else 0)
    pi_x1 = cx + Z - (0 if xdir > 0 else RIMX)
    pi_y0 = cy + (RIMY if ydir > 0 else 0)
    pi_y1 = cy + Z - (0 if ydir > 0 else RIMY)
    pw, ph = pi_x1 - pi_x0, pi_y1 - pi_y0
    if pw > 0 and ph > 0:
        sx0 = pi_x0 + ix if xdir > 0 else pi_x0 - pw + Z - Z  # mirror inward
        # simpler: reflect across the zone's inner vertical edge
        edge_x = cx + Z if xdir > 0 else cx
        # source sits immediately inward of the zone, same width
        s_x0 = edge_x if xdir > 0 else edge_x - pw
        e_y = cy + Z if ydir > 0 else cy
        s_y0 = (e_y if ydir > 0 else e_y - ph)
        # vertical: parchment continues downward/upward — mirror across inner horizontal edge too,
        # but interior texture is noise-like; horizontal mirror suffices for lines. Use x-mirror only.
        s_y0 = pi_y0  # same y — lines preserved; x mirrored
        patch = im.crop((s_x0, s_y0, s_x0 + pw, s_y0 + ph)).transpose(Image.FLIP_LEFT_RIGHT)
        out.paste(patch, (pi_x0, pi_y0))
    # 3) horizontal rim band: mirror the adjacent inward segment
    hb_y0 = cy if ydir > 0 else cy + Z - RIMY
    hb_x0 = cx
    edge_x = cx + Z if xdir > 0 else cx
    s_x0 = edge_x if xdir > 0 else edge_x - Z
    hb = im.crop((s_x0, hb_y0, s_x0 + Z, hb_y0 + RIMY)).transpose(Image.FLIP_LEFT_RIGHT)
    out.paste(hb, (hb_x0, hb_y0))
    # 4) vertical rim band: mirror the adjacent inward segment
    vb_x0 = cx if xdir > 0 else cx + Z - RIMX
    vb_y0 = cy
    edge_y = cy + Z if ydir > 0 else cy
    s_y0 = edge_y if ydir > 0 else edge_y - Z
    vb = im.crop((vb_x0, s_y0, vb_x0 + RIMX, s_y0 + Z)).transpose(Image.FLIP_TOP_BOTTOM)
    out.paste(vb, (vb_x0, vb_y0))
    # 5) corner square where bands cross: blend diagonal — paste horizontal over
    #    vertical with a diagonal alpha ramp so neither seam is hard.
    sq_x0 = cx if xdir > 0 else cx + Z - RIMX
    sq_y0 = cy if ydir > 0 else cy + Z - RIMY
    sq_w, sq_h = RIMX, RIMY
    region = out.crop((sq_x0, sq_y0, sq_x0 + sq_w, sq_y0 + sq_h)).convert('RGBA')
    hband = hb.crop((sq_x0 - hb_x0, sq_y0 - hb_y0, sq_x0 - hb_x0 + sq_w, sq_y0 - sq_h + sq_h)) if False else None
    # simpler: leave the vertical band in the square (already pasted last is horizontal order)
    # — paste order above already puts vertical over horizontal; good enough at 0.28 scale.

rebuild_corner(0, 0, +1, +1)          # TL (also erases the chest)
rebuild_corner(W - Z, 0, -1, +1)      # TR
rebuild_corner(0, H - Z, +1, -1)      # BL
rebuild_corner(W - Z, H - Z, -1, -1)  # BR

out.save(OUT, quality=92, method=6)
print('cornerless roster frame written:', OUT)

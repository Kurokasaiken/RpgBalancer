"""Build the roster painted shell from the Stash painting (R-416).

Director 2026-12-02: the roster frame must be the SAME painting as the Stash
(corners, gems, rounded rim) — only the identity emblem changes. The chest
inside the top-left medallion ring is replaced by an enamel disc and the
roster (party) nav glyph, engraved in the frame gold. The painted inner
basin (the Stash shelf well, y 190..660) is re-seated to y 122..790 so the
roster rows live INSIDE one painted basin instead of crossing its rim lines:
top rim and bottom rim are moved as slices, the interior is stretched.

Input : public/assets/ui/hud-real/stash-frame-no-grid.webp
        public/assets/ui/nav/nav-roster-painted-128.webp
Output: public/assets/ui/hud-real/stash-frame-roster-emblem.webp

R-417 (Director ruling 2026-12-02, visual fork round 2 candidate C): the
medallion emblem is the painterly shield-and-figures cut-out in the stash
chest style family — NOT the flat engraved night11 glyph, which the Director
rejected («devi crearlo con il riferimento dello stash»). Source provenance:
.mw/runs/r417-nav-roster-fork/provenance.json
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public/assets/ui/hud-real"
SRC = ASSETS / "stash-frame-no-grid.webp"
GLYPH = ASSETS.parent / "nav" / "nav-roster-painted-128.webp"
OUT = ASSETS / "stash-frame-roster-emblem.webp"
# R-424: only the restored bottom-corner ornament, same 1146x831 box — the shell mounts it ABOVE the
# well so the black basin can never paint over the brass curves ("il frame va sopra").
OUT_CORNERS = ASSETS / "stash-frame-roster-emblem-corners.webp"

# Medallion ring measured on the 1146x831 painting (centre, inner radius).
CX, CY, R_IN = 119, 67, 51
GLYPH_PX = 70


# Basin re-seat (asset px): (src_top, src_bottom) -> (dst_top, dst_bottom).
BASIN_X = (46, 1102)
BASIN_SLICES = (
    ((185, 215), (122, 152)),  # top rim of the painted basin
    ((215, 640), (152, 760)),  # interior, stretched
    ((640, 670), (760, 790)),  # bottom rim
)


# R-424 (Director 2026-12-03, «taglia ancora + in alto»): the pasted rims were full rectangles with
# SQUARE corners that showed through the well's rounded corner as a square dark notch on the frame.
# The basin is now pasted through a rounded-rect mask, so its four corners expose the painting under it.
BASIN_CORNER_R = 40


def reseat_basin(frame: Image.Image) -> Image.Image:
    """Move the painted basin rims and stretch its interior (see module doc), corners rounded."""
    src = frame.copy()
    x0, x1 = BASIN_X
    top, bottom = BASIN_SLICES[0][1][0], BASIN_SLICES[-1][1][1]
    rounded = Image.new("L", (x1 - x0, bottom - top), 0)
    ImageDraw.Draw(rounded).rounded_rectangle((0, 0, x1 - x0 - 1, bottom - top - 1), radius=BASIN_CORNER_R, fill=255)
    rounded = rounded.filter(ImageFilter.GaussianBlur(0.6))
    for (s0, s1), (d0, d1) in BASIN_SLICES:
        piece = src.crop((x0, s0, x1, s1)).resize((x1 - x0, d1 - d0), Image.LANCZOS)
        frame.paste(piece, (x0, d0), rounded.crop((0, d0 - top, x1 - x0, d1 - top)))
    return frame


# R-424 (Director 2026-12-03, «in basso a destra e basso a sinistra … il frame va sopra»):
# the re-seated bottom rim is a full-width rectangle pasted down to y 790, which cut the
# brass corner curves and gems of the frame at the two bottom corners (a square dark corner
# sitting ON TOP of the frame). The ornament pixels of the untouched source are put back over
# it inside these corner patches (x0, x1, y0, y1).
CORNER_PATCHES = ((0, 330, 700, 831), (816, 1146, 700, 831))


def restore_bottom_corner_ornament(frame: Image.Image, src_path: Path) -> Image.Image:
    """Re-lay the source's brass/gem pixels over the pasted basin rim at the bottom corners."""
    src = Image.open(src_path).convert("RGBA")
    a = np.asarray(src).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = 0.3 * r + 0.59 * g + 0.11 * b
    # Ornament = warm (brass/vine), bright, or gem-blue-green: never the dark teal basin.
    orn = (r >= g - 1) | (lum > 52) | (b > g + 6)
    orn = ndimage.binary_opening(orn, iterations=1)
    orn = ndimage.binary_dilation(orn, iterations=1)
    patch = np.zeros(orn.shape, bool)
    for x0, x1, y0, y1 in CORNER_PATCHES:
        patch[y0:y1, x0:x1] = True
    alpha = ndimage.gaussian_filter((orn & patch).astype(float), 0.6)
    alpha = np.clip(alpha * 1.3, 0, 1) * (np.asarray(src)[..., 3] / 255.0)
    mask = Image.fromarray((alpha * 255).astype(np.uint8), "L")
    frame.paste(src, (0, 0), mask)
    corners = src.copy()
    corners.putalpha(mask)
    corners.save(OUT_CORNERS, "WEBP", quality=92, alpha_quality=100, method=6)
    print(f"wrote {OUT_CORNERS.relative_to(ROOT)} {corners.size}")
    return frame


def main() -> None:
    frame = reseat_basin(Image.open(SRC).convert("RGBA"))
    frame = restore_bottom_corner_ornament(frame, SRC)
    w, h = frame.size

    # Enamel disc: radial deep-green bed with a darker carved rim, feathered
    # so the painted gold ring keeps its inner edge.
    disc = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(disc)
    for r in range(R_IN, 0, -1):
        t = r / R_IN
        g = (int(10 + 14 * (1 - t)), int(30 + 26 * (1 - t)), int(24 + 18 * (1 - t)), 255)
        d.ellipse((CX - r, CY - r, CX + r, CY + r), fill=g)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).ellipse((CX - R_IN, CY - R_IN, CX + R_IN, CY + R_IN), fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    frame.paste(disc, (0, 0), mask)

    # Inner carved shadow under the ring.
    shade = Image.new("L", (w, h), 0)
    ImageDraw.Draw(shade).ellipse((CX - R_IN, CY - R_IN, CX + R_IN, CY + R_IN), outline=150, width=6)
    shade = ImageChops.multiply(shade.filter(ImageFilter.GaussianBlur(3)), mask)
    frame.paste(Image.new("RGBA", (w, h), (0, 0, 0, 255)), (0, 0), shade)

    # Painterly shield-and-figures emblem (R-417 fork winner C): RGBA cut-out
    # scaled to fill the enamel disc, soft seated shadow, circular clip so the
    # painted metal ring keeps its edge, vignette for socket depth.
    emblem = Image.open(GLYPH).convert("RGBA")
    target = int(R_IN * 2 * 0.99)
    ew, eh = emblem.size
    escale = target / max(ew, eh)
    emblem = emblem.resize((round(ew * escale), round(eh * escale)), Image.LANCZOS)

    ex, ey = CX - emblem.width // 2, CY - emblem.height // 2
    em_alpha = emblem.split()[3]
    shadow = Image.new("RGBA", emblem.size, (0, 0, 0, 255))
    frame.paste(shadow, (ex + 1, ey + 2), em_alpha.filter(ImageFilter.GaussianBlur(3)).point(lambda v: int(v * 0.55)))

    clipped = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    layer = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    layer.paste(emblem, (ex, ey), em_alpha)
    clip_mask = Image.new("L", frame.size, 0)
    ImageDraw.Draw(clip_mask).ellipse((CX - R_IN + 3, CY - R_IN + 3, CX + R_IN - 3, CY + R_IN - 3), fill=255)
    clip_mask = clip_mask.filter(ImageFilter.GaussianBlur(1.2))
    clipped.paste(layer, (0, 0), clip_mask)
    frame.alpha_composite(clipped)

    # Socket depth: soft darkening ring at the disc edge over the emblem.
    vig = Image.new("L", frame.size, 0)
    vd = ImageDraw.Draw(vig)
    vd.ellipse((CX - R_IN, CY - R_IN, CX + R_IN, CY + R_IN), fill=110)
    vd.ellipse((CX - R_IN + 7, CY - R_IN + 7, CX + R_IN - 7, CY + R_IN - 7), fill=0)
    vig = vig.filter(ImageFilter.GaussianBlur(4))
    frame.paste(Image.new("RGBA", frame.size, (0, 0, 0, 130)), (0, 0), vig)

    frame.save(OUT, "WEBP", quality=92, method=6)
    print(f"wrote {OUT.relative_to(ROOT)} {frame.size}")


if __name__ == "__main__":
    main()

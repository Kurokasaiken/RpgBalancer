#!/usr/bin/env python3
"""Build the Events empty-state battle banner from the registered mockups.

Inputs:
- `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg`
  supplies the alpha matte: the Director re-exported the same composition on a
  clean magenta backing because the black-backed extraction lost smoke and brushwork.
- `.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg`
  supplies the intended colors. The two references are the same 1584x672
  composition, so the magenta file is never used as color data and cannot tint the
  smoke magenta.

Output: `public/assets/ui/hud-real/events/bar-battle-empty.webp`

The crop keeps the full smoke/brush silhouette instead of forcing the painting
into the 68px button. Only the pre-frame smoke band is compressed (115→80px),
so the final 1584x311 raster can overflow the button without the smoke hitting
the viewport edge. The baked English copy is inpainted before sampling colors; the readable copy is
live i18n in the component. Registered references are never overwritten.
"""
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC_ALPHA = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg'
SRC_COLOR = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg'
OUT = ROOT / 'public/assets/ui/hud-real/events/bar-battle-empty.webp'

# Full-width source crop. The upper band is later compressed before feathering
# so the smoke fits above the HUD without touching the viewport edge.
CROP = (0, 112, 1584, 458)
SMOKE_COMPRESS_SOURCE_Y = 115
SMOKE_COMPRESS_TARGET_H = 80

# Baked-copy region in crop coordinates. Full-reference coordinates are
# approximately x=293..878, y=285..370; the crop origin is (0,112).
TEXT_REGION = (293, 173, 878, 258)


def remove_baked_text(rgb: np.ndarray) -> np.ndarray:
    x1, y1, x2, y2 = TEXT_REGION
    region = rgb[y1:y2, x1:x2]
    r, g, b = region[:, :, 0], region[:, :, 1], region[:, :, 2]
    letters = (
        ((r > 100) & (g > 60) & (b < 120) & ((r.astype(np.int16) - b.astype(np.int16)) > 22))
        | ((r > 135) & (g > 92) & (b < 145))
    ).astype(np.uint8) * 255
    yv = np.arange(region.shape[0])[:, None]
    letters = np.where((yv >= 12) & (yv <= 78), letters, 0).astype(np.uint8)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    letters = cv2.dilate(letters, kernel, iterations=6)
    mask = np.zeros(rgb.shape[:2], np.uint8)
    mask[y1:y2, x1:x2] = letters
    inpainted = cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, 9, cv2.INPAINT_TELEA)
    return cv2.cvtColor(inpainted, cv2.COLOR_BGR2RGB)


def alpha_from_magenta(rgb: np.ndarray) -> np.ndarray:
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    magenta_dominance = ((r.astype(np.float32) + b.astype(np.float32)) * 0.5) - g.astype(np.float32)
    alpha = np.clip((245.0 - magenta_dominance) / (245.0 - 25.0), 0, 1)
    alpha = np.where(alpha < 0.025, 0, alpha)
    alpha = np.power(alpha, 0.88)

    return alpha


def feather_crop_edges(alpha: np.ndarray) -> np.ndarray:
    # Feather only the mathematical crop boundary. Internal wisps and small
    # detached brush strokes are deliberately preserved rather than removed by
    # connected-component filtering.
    h, w = alpha.shape
    fx, fy = 38.0, 28.0
    xx = np.arange(w, dtype=np.float32)
    yy = np.arange(h, dtype=np.float32)[:, None]
    ramp = np.ones((h, w), dtype=np.float32)
    ramp *= np.clip(xx / fx, 0, 1) * np.clip((w - 1 - xx) / fx, 0, 1)
    ramp *= np.clip(yy / fy, 0, 1) * np.clip((h - 1 - yy) / fy, 0, 1)
    edge_preserving_ramp = alpha + (1 - alpha) * ramp
    return alpha * edge_preserving_ramp


def colors_from_black_reference(rgb_black: np.ndarray, alpha: np.ndarray) -> np.ndarray:
    # The black reference is already foreground-over-black. For solid pixels it
    # is the intended color directly. For translucent smoke, a bounded unmix
    # avoids double-darkening without amplifying JPEG noise in the faintest wisps.
    af = np.clip(alpha, 0.25, 1.0)
    unmixed = np.clip(rgb_black.astype(np.float32) / af[:, :, None], 0, 255)
    weight = np.clip((alpha - 0.15) / 0.55, 0, 1)[:, :, None]
    return np.clip(rgb_black.astype(np.float32) * (1 - weight) + unmixed * weight, 0, 255)


def build() -> tuple[int, int]:
    x1, y1, x2, y2 = CROP
    magenta = np.array(Image.open(SRC_ALPHA).convert('RGB'))[y1:y2, x1:x2]
    black = np.array(Image.open(SRC_COLOR).convert('RGB'))[y1:y2, x1:x2]
    black = remove_baked_text(black)
    alpha = alpha_from_magenta(magenta)
    rgb = colors_from_black_reference(black, alpha)
    rgba = np.dstack([rgb, np.clip(alpha * 255, 0, 255)]).astype(np.uint8)

    # Compress only the pre-frame smoke/upper-scene band. The ornamental bar
    # remains undistorted; the smoke keeps its silhouette but no longer hits
    # the viewport edge when the raster overflows above the 68px button.
    top = Image.fromarray(rgba[:SMOKE_COMPRESS_SOURCE_Y], 'RGBA').resize(
        (rgba.shape[1], SMOKE_COMPRESS_TARGET_H), Image.Resampling.LANCZOS
    )
    rgba = np.concatenate([np.array(top), rgba[SMOKE_COMPRESS_SOURCE_Y:]], axis=0)
    alpha = feather_crop_edges(rgba[:, :, 3].astype(np.float32) / 255.0)
    rgba[:, :, 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    image = Image.fromarray(rgba, 'RGBA')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    image.save(OUT, 'WEBP', lossless=True)
    return image.size


if __name__ == '__main__':
    width, height = build()
    print(f'wrote {OUT} {width}x{height}')

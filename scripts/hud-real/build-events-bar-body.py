#!/usr/bin/env python3
"""Build the Events bar *body* asset (no compass medallion, uniform enamel).

Input: `.mw/specs/hud-eventi/bar-body-gen/gemini-0.png` — AI repaint of the
Director-registered Events reference (`ref-eventi-bar-specular-time-...`)
with the circular compass ornament removed, the dark inner band flattened to
uniform enamel, tip-gem and red medallion preserved, on magenta backing.

Same deterministic recipe as `build-events-bar.py`: magenta-key matte,
backing decontamination, 1px matte erode + slight feather, alpha trim,
gold grading toward the Time reference. Output: `events/bar-body.webp`.
"""
from pathlib import Path
from PIL import Image, ImageFilter
import numpy as np
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from goldgrade import grade_gold_toward_time

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-eventi/bar-body-gen/gemini-0.png'
OUT = ROOT / 'public/assets/ui/hud-real/events/bar-body.webp'


def build() -> tuple[int, int]:
    rgb = np.array(Image.open(SRC).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    magenta = np.minimum(r, b) - g
    t0, t1 = 20.0, 125.0
    alpha_f = np.clip((t1 - magenta) / (t1 - t0), 0, 1)
    backing = np.array([254, 1, 252], dtype=np.float32)
    out = np.zeros_like(rgb)
    valid = alpha_f > 0.03
    for channel in range(3):
        out[..., channel] = np.where(
            valid,
            (rgb[..., channel] - (1 - alpha_f) * backing[channel]) / np.maximum(alpha_f, 0.03),
            0,
        )
    alpha = (alpha_f * 255).astype(np.uint8)
    alpha[alpha < 10] = 0
    rgba = np.dstack([np.clip(out, 0, 255).astype(np.uint8), alpha])
    image = Image.fromarray(rgba, 'RGBA')
    arr = np.array(image)
    matte = Image.fromarray(arr[..., 3]).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.35))
    arr[..., 3] = np.array(matte)
    image = Image.fromarray(arr, 'RGBA')
    bbox = np.array(image)[..., 3]
    ys, xs = np.where(bbox > 20)
    if len(xs) == 0:
        raise RuntimeError('events bar-body matte is empty')
    crop = image.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    crop = grade_gold_toward_time(crop)
    crop.save(OUT, 'WEBP', lossless=True)
    return crop.size


if __name__ == '__main__':
    w, h = build()
    print(f'wrote {OUT} {w}x{h}')

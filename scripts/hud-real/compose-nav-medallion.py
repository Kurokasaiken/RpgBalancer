#!/usr/bin/env python3
"""Composite a Gemini-regenerated central medallion into the frozen generated nav dock.

The dock art remains geometrically unchanged: the old medallion footprint is first removed
by row-interpolating the continuous horizontal bar underneath, then the new transparent
medallion is scaled to the same vertical footprint and centred. Asset is 2x.
"""
import argparse
import json
import os

import cv2
import numpy as np
from PIL import Image, ImageFilter


def key_black_background(path: str):
    im = np.array(Image.open(path).convert('RGB'))
    mx = im.max(axis=2)
    dark = (mx <= 10).astype(np.uint8)
    n, labels = cv2.connectedComponents(dark, connectivity=8)
    border = set(np.unique(np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])))
    border.discard(0)
    bg = np.isin(labels, list(border))
    fg = (~bg).astype(np.uint8)
    # Keep meaningful connected parts only; JPEG noise in the black field is tiny.
    n2, lab2, stats, _ = cv2.connectedComponentsWithStats(fg, connectivity=8)
    keep = np.zeros_like(fg)
    areas = []
    for i in range(1, n2):
        area = int(stats[i, cv2.CC_STAT_AREA])
        areas.append(area)
        if area >= 80:
            keep[lab2 == i] = 1
    if not keep.any():
        raise SystemExit('no medallion foreground found')
    alpha = (keep * 255).astype(np.uint8)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0)
    ys, xs = np.where(alpha > 8)
    pad = 2
    x0, x1 = max(0, xs.min() - pad), min(im.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(im.shape[0], ys.max() + pad + 1)
    rgba = np.dstack([im, alpha])[y0:y1, x0:x1]
    return Image.fromarray(rgba, 'RGBA'), {
        'sourceSize': list(im.shape[:2][::-1]), 'crop': [int(x0), int(y0), int(x1), int(y1)],
        'keptComponents': int((keep > 0).sum()), 'largestComponentArea': max(areas or [0]),
    }


def remove_old_medallion(bar: Image.Image, x0=380, x1=647):
    """Erase the baked centre ornament while preserving the continuous horizontal dock.

    For each row we linearly interpolate RGBA from the clean columns immediately outside
    the centre ornament. Outside the horizontal dock's alpha this naturally becomes zero.
    """
    out = np.array(bar.convert('RGBA')).astype(np.float32)
    h, w = out.shape[:2]
    x0 = max(1, x0); x1 = min(w - 1, x1)
    span = x1 - x0 + 1
    t = (np.arange(span, dtype=np.float32) + 1) / (span + 1)
    left = out[:, x0 - 1, :]
    right = out[:, x1, :]
    alpha = left[:, None, 3] * (1 - t[None, :]) + right[:, None, 3] * t[None, :]
    rgb = np.zeros((h, span, 3), dtype=np.float32)
    solid = alpha > 0.5
    for c in range(3):
        premul = left[:, None, c] * left[:, None, 3] * (1 - t[None, :]) + right[:, None, c] * right[:, None, 3] * t[None, :]
        rgb[:, :, c] = np.divide(premul, alpha, out=np.zeros_like(premul), where=solid)
    out[:, x0:x1 + 1, :3] = rgb
    out[:, x0:x1 + 1, 3] = alpha
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), 'RGBA')


def compose(bar_path: str, medallion_path: str, out_path: str, preview_path: str | None = None):
    med, info = key_black_background(medallion_path)
    bar = Image.open(bar_path).convert('RGBA')
    base = remove_old_medallion(bar)
    scale = bar.height / med.height
    target_w = round(med.width * scale)
    med2 = med.resize((target_w, bar.height), Image.Resampling.LANCZOS)
    x = round((bar.width - target_w) / 2)
    base.alpha_composite(med2, (x, 0))
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    base.save(out_path, 'WEBP', quality=100, lossless=True)
    if preview_path:
        med.save(preview_path)
    return {
        **info,
        'medallionTransparentSize': [med.width, med.height],
        'placed': {'x': x, 'y': 0, 'w': target_w, 'h': bar.height},
        'out': out_path,
        'bar': list(bar.size),
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--bar', default='public/assets/ui/hud-real/nav/bar-dark.webp')
    ap.add_argument('--medallion', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--transparent-out')
    ap.add_argument('--recipe')
    a = ap.parse_args()
    result = compose(a.bar, a.medallion, a.out, a.transparent_out)
    print(json.dumps(result, indent=2))
    if a.recipe:
        os.makedirs(os.path.dirname(a.recipe), exist_ok=True)
        with open(a.recipe, 'w') as f:
            json.dump(result, f, indent=2)


if __name__ == '__main__':
    main()

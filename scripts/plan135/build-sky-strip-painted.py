#!/usr/bin/env python3
"""PLAN-137 sky strip built FROM the painted Night-11 mockup assets.

The painted `sky-wheel-base.webp` is the brushwork donor for every phase:
its cloud texture is re-graded along the day cycle (dawn/day/dusk/night) so the
whole loop is literally the same brushstroke. Stars come from the painted
`sky-wheel-stars.webp` (constellation included) and fade in by nightness.
Strip x axis = full day cycle [0,1); wrap seamless by ring construction +
edge-crossfaded tiling. Events remain separate runtime layers.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.mw/specs/mappa2-apron/sky-strip-mockup'
SKY = ROOT / 'public/assets/world/mappa2/base/fx/sky'

W = 4096  # 4 exact tiles of the 1024px painted base
H = 560   # native height of the painted base

PHASES = [
    (0.00, (255, 150, 110), (255, 214, 150), 'dawn'),
    (0.12, (96, 158, 214), (188, 224, 244), 'morning'),
    (0.30, (66, 138, 205), (176, 220, 240), 'day'),
    (0.50, (90, 148, 208), (190, 224, 242), 'afternoon'),
    (0.62, (222, 120, 92), (252, 186, 128), 'dusk'),
    (0.72, (24, 32, 74), (72, 84, 132), 'twilight'),
    (0.82, (12, 16, 44), (40, 50, 94), 'night'),
    (0.93, (16, 20, 52), (64, 64, 108), 'latenight'),
]


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def phase_colors(t):
    ts = np.array([p[0] for p in PHASES] + [1.0])
    tops = np.array([p[1] for p in PHASES] + [PHASES[0][1]], dtype=np.float32)
    hors = np.array([p[2] for p in PHASES] + [PHASES[0][2]], dtype=np.float32)
    tt = np.clip(t, 0.0, 1.0)
    idx = np.clip(np.searchsorted(ts, tt, side='right') - 1, 0, len(PHASES) - 1)
    t0, t1 = ts[idx], ts[idx + 1]
    f = np.clip((tt - t0) / np.maximum(t1 - t0, 1e-6), 0, 1)
    f = f * f * (3 - 2 * f)
    return (tops[idx] * (1 - f)[..., None] + tops[idx + 1] * f[..., None],
            hors[idx] * (1 - f)[..., None] + hors[idx + 1] * f[..., None])


def nightness(t):
    labels = [p[3] for p in PHASES] + [PHASES[0][3]]
    val = np.array([1.0 if l in ('night', 'latenight') else 0.35 if l == 'twilight' else 0.0 for l in labels], dtype=np.float32)
    ts = np.array([p[0] for p in PHASES] + [1.0])
    idx = np.clip(np.searchsorted(ts, np.clip(t, 0, 1), side='right') - 1, 0, len(PHASES) - 1)
    t0, t1 = ts[idx], ts[idx + 1]
    f = np.clip((t - t0) / np.maximum(t1 - t0, 1e-6), 0, 1)
    f = f * f * (3 - 2 * f)
    return val[idx] * (1 - f) + val[idx + 1] * f


def tile_crossfade(img, tiles, fade=48):
    """Tile a (h,w,3) image `tiles` times horizontally, crossfading each junction."""
    h, w = img.shape[:2]
    out = np.zeros((h, w * tiles, 3), dtype=np.float32)
    for k in range(tiles):
        out[:, k * w:(k + 1) * w] = img.astype(np.float32)
    for k in range(tiles):
        # junction between tile k-1 and k (with wrap for k=0)
        j = k * w
        left = np.arange(j - fade, j) % (w * tiles)
        right = np.arange(j, j + fade) % (w * tiles)
        blend = np.linspace(0, 1, 2 * fade, dtype=np.float32)
        a = out[:, left].copy()
        b = out[:, right].copy()
        out[:, left] = a * (1 - blend[:fade])[None, :, None] + b[:, ::-1].mean(axis=1, keepdims=True) * 0 + a  # placeholder
    return out


def tile_simple_then_blend_seams(img, tiles, fade=64):
    """Tile then fix each vertical junction with a local crossfade over `fade` px."""
    h, w = img.shape[:2]
    Wt = w * tiles
    out = np.zeros((h, Wt, 3), dtype=np.float32)
    for k in range(tiles):
        out[:, k * w:(k + 1) * w] = img.astype(np.float32)
    half = fade // 2
    for k in range(tiles + 1):
        j = (k * w) % Wt
        cols = (np.arange(j - half, j + half) % Wt).astype(int)
        xa = np.linspace(0, 1, fade, dtype=np.float32)[None, :, None]
        # blend across the junction: left side fades toward what continues on the right
        seg = out[:, cols].copy()
        left_part = seg[:, :half]
        right_part = seg[:, half:]
        # crossfade: use the junction-mirrored content
        merged = np.concatenate([left_part, right_part], axis=1)
        weight = np.abs(np.linspace(-1, 1, fade, dtype=np.float32))[None, :, None]
        flipped = merged[:, ::-1]
        out[:, cols] = merged * (1 - weight * 0.5) + flipped * (weight * 0.5)
    return out


def build():
    base = np.array(Image.open(SKY / 'sky-wheel-base.webp').convert('RGB')).astype(np.float32)
    stars_img = np.array(Image.open(SKY / 'sky-wheel-stars.webp').convert('RGB')).astype(np.float32)
    bh, bw = base.shape[:2]
    tiles = W // bw
    Hc = min(H, bh)

    # --- tile the painted base across the strip width with seam crossfade
    tiled = tile_simple_then_blend_seams(base[:Hc], tiles, fade=96)

    # --- brushwork detail ratio: strip away the vertical mean gradient, keep clouds
    rowmean = tiled.mean(axis=1, keepdims=True) + 1e-3
    detail = tiled / rowmean  # ~1.0 mean, clouds >1 brighter wisps
    detail = np.clip(detail, 0.55, 1.6)

    # --- phase gradient per column over the ring
    t = (np.arange(W, dtype=np.float32) / W)
    top, hor = phase_colors(t)
    yy = (np.arange(Hc, dtype=np.float32) / (Hc - 1))[:, None]
    grad = np.zeros((Hc, W, 3), dtype=np.float32)
    for c in range(3):
        grad[..., c] = top[:, c][None, :] * (1 - yy) + hor[:, c][None, :] * yy

    # --- apply brushwork: multiply gradient by detail, gamma per phase brightness
    nalpha = nightness(t)[None, :, None]  # (1,W,1)
    gamma = 1.0 - 0.25 * nalpha  # keep clouds readable at night but dimmer
    strip = grad * (detail ** gamma)

    # --- stars from the painted layer: luminance on black bg, tiled the same way
    star_lum = (stars_img[:Hc].mean(axis=2) / 255.0).astype(np.float32)
    star_tiled = tile_simple_then_blend_seams(np.dstack([star_lum] * 3), tiles, fade=96)[..., 0]
    vertical_fade = (1 - smoothstep(0.55, 0.95, yy))
    # NOTE: stars are deliberately NOT baked into the strip. The time-axis
    # compression magnifies baked sprites into blocks; stars/constellation are a
    # separate final-scale layer scrolling with the same clock (PLAN-137).
    _ = (star_tiled, vertical_fade)

    return np.clip(strip, 0, 255).astype(np.uint8), Hc


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    strip, hc = build()
    Image.fromarray(strip).save(OUT / 'sky-strip-painted-loop.webp', quality=93)
    d = np.abs(strip[:, 0].astype(np.float32) - strip[:, -1].astype(np.float32)).mean()
    inner = np.abs(strip[:, 1:].astype(np.float32) - strip[:, :-1].astype(np.float32)).mean()
    meta = {
        'width': W, 'height': hc,
        'donor': ['fx/sky/sky-wheel-base.webp', 'fx/sky/sky-wheel-stars.webp'],
        'wrapBoundaryMeanAbsDiff': float(d), 'innerColumnMeanAbsDiff': float(inner),
        'note': 'painted brushwork re-graded along ring t=x/W in [0,1); events separate runtime layers',
    }
    (OUT / 'sky-strip-painted-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(json.dumps({'out': str(OUT / 'sky-strip-painted-loop.webp'), 'wrapDiff': round(meta['wrapBoundaryMeanAbsDiff'], 2), 'innerDiff': round(meta['innerColumnMeanAbsDiff'], 2)}))


if __name__ == '__main__':
    main()

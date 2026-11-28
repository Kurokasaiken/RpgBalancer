#!/usr/bin/env python3
"""PLAN-138 — apply the Director's transition settings to a hero bar.

Reads the JSON exported by `public/tools/hero-transition/index.html` and applies the
same lacquer veil + haze to the bar, deterministically. The math must stay identical
to `veilAt` / `hazeAt` / `process` in the tool.
Rule (R-393, 2026-11-28): the frame never becomes transparent or veiled — veil and
haze act only on the painting. The real frame pixels come from
`test-results/plan138-direction/hero-frame-mask.png` (template coords), shifted by the
difference between the template frame top and the bar's frame top.
Usage: apply-hero-transition.py <bar.png> <settings.json> <out.png> [frame-mask.png] [geometry.json]
"""
from pathlib import Path
import json
import sys

import numpy as np
from PIL import Image


def hex_rgb(h: str) -> np.ndarray:
    return np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)], dtype=np.float64)


def columns(width: int, s: dict) -> tuple[np.ndarray, np.ndarray]:
    fx, _, fw, _ = s['frame']
    bar = s['barCss']
    v, h = s['veil'], s['haze']
    css = (np.arange(width) - fx) / fw * bar
    soft, haze_ramp = 14.0, 24.0  # same constants as SOFT / HAZE_RAMP in the tool
    t = np.clip((css - v['startCss']) / max(1.0, v['endCss'] - v['startCss']), 0, 1)
    veil = v['strength'] * np.power(1 - t, v['gamma'])
    u = np.clip((css - (v['startCss'] - soft)) / soft, 0, 1)
    entry = v['strength'] * u * u * (3 - 2 * u)
    veil = np.where(css < v['startCss'], entry, veil)
    veil[css < v['startCss'] - soft] = 0
    veil[css >= v['endCss']] = 0
    haze = np.zeros(width)
    if h['strength'] > 0:
        d = (css - h['centerCss']) / max(1.0, h['widthCss'])
        haze = h['strength'] * np.exp(-0.5 * d * d) * np.minimum(1, np.maximum(0, css - v['startCss']) / haze_ramp)
        haze[css <= v['startCss']] = 0
    return veil, haze


ROOT = Path(__file__).resolve().parents[2]


def frame_protect(shape: tuple, s: dict, mask_path: Path, geo_path: Path) -> np.ndarray:
    """1 where the real frame is (never veiled), 0 elsewhere, in bar coords."""
    geo = json.loads(geo_path.read_text())
    dy = geo['frameRect'][1] - s['frame'][1]
    m = np.asarray(Image.open(mask_path).convert('L')).astype(np.float64) / 255.0
    out = np.zeros(shape[:2])
    h = min(shape[0], m.shape[0] - dy)
    w = min(shape[1], m.shape[1])
    out[:h, :w] = m[dy:dy + h, :w]
    return out


def main() -> None:
    src, cfg, out = sys.argv[1:4]
    mask_path = Path(sys.argv[4]) if len(sys.argv) > 4 else ROOT / 'test-results/plan138-direction/hero-frame-mask.png'
    geo_path = Path(sys.argv[5]) if len(sys.argv) > 5 else ROOT / 'test-results/plan138-direction/hero-template-geometry.json'
    s = json.load(open(cfg))
    a = np.asarray(Image.open(src).convert('RGBA')).astype(np.float64)
    veil, haze = columns(a.shape[1], s)
    keep = 1 - frame_protect(a.shape, s, mask_path, geo_path)
    V = veil[None, :] * keep
    Hz = haze[None, :] * keep
    rgb = a[:, :, :3]
    rgb = rgb * (1 - V[:, :, None]) + hex_rgb(s['veil']['color']) * V[:, :, None]
    rgb = rgb * (1 - Hz[:, :, None]) + hex_rgb(s['haze']['color']) * Hz[:, :, None]
    painted = a[:, :, 3:4] > 0
    a[:, :, :3] = np.where(painted, rgb, a[:, :, :3])
    Image.fromarray(np.round(a).clip(0, 255).astype(np.uint8)).save(out)
    print(out)


if __name__ == '__main__':
    main()

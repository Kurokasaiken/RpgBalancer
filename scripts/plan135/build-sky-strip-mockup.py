#!/usr/bin/env python3
"""PLAN-137 sky wheel mockup: seamless horizontal looping strip (dawn->day->dusk->night).

Loop seamless by construction: periodic value noise (wrap indexing), wrap-aware
star/sprite stamping, keyframe phases defined on the ring t=x/W in [0,1).
Events (comet, meteor shower, constellations) are separate runtime layers — this
generator only produces the base wheel strip + static star field.
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.mw/specs/mappa2-apron/sky-strip-mockup'

W, H = 4096, 640


def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def periodic_noise(shape, cells_x, cells_y, seed):
    """Value noise periodic along x: control grid wraps around."""
    h, w = shape
    rng = np.random.default_rng(seed)
    grid = rng.random((cells_y, cells_x)).astype(np.float32)
    xs = np.linspace(0, cells_x, w, endpoint=False)
    ys = np.linspace(0, cells_y, h, endpoint=False)
    xi = np.floor(xs).astype(int) % cells_x
    xf = xs - np.floor(xs)
    yi = np.floor(ys).astype(int) % cells_y
    yf = ys - np.floor(ys)
    xf_s = xf * xf * (3 - 2 * xf)
    yf_s = yf * yf * (3 - 2 * yf)
    xip = (xi + 1) % cells_x
    yip = (yi + 1) % cells_y
    g00 = grid[np.ix_(yi, xi)]
    g10 = grid[np.ix_(yi, xip)]
    g01 = grid[np.ix_(yip, xi)]
    g11 = grid[np.ix_(yip, xip)]
    top = g00 * (1 - xf_s)[None, :] + g10 * xf_s[None, :]
    bot = g01 * (1 - xf_s)[None, :] + g11 * xf_s[None, :]
    return (top * yf_s[:, None] + bot * (1 - yf_s)[:, None])


# Phase keyframes on the ring t in [0,1): (t, top RGB, horizon RGB, label)
# vertical gradient: deep top -> lighter horizon band
PHASES = [
    (0.00, (255, 150, 110), (255, 214, 150), 'dawn'),      # alba: pesca/oro
    (0.12, (96, 158, 214), (188, 224, 244), 'morning'),
    (0.30, (66, 138, 205), (176, 220, 240), 'day'),        # giorno pieno
    (0.50, (90, 148, 208), (190, 224, 242), 'afternoon'),
    (0.62, (222, 120, 92), (252, 186, 128), 'dusk'),       # tramonto
    (0.72, (24, 32, 74), (72, 84, 132), 'twilight'),
    (0.82, (10, 14, 40), (36, 46, 88), 'night'),           # notte
    (0.93, (14, 18, 48), (60, 60, 104), 'latenight'),
]
# wrap: dawn at t=0 must connect backwards from latenight t=0.93 -> dawn t=1.0


def ring_positions():
    ts = np.array([p[0] for p in PHASES])
    return ts


def phase_colors(t):
    """Interpolate top/horizon colors at ring position t in [0,1)."""
    ts = np.array([p[0] for p in PHASES] + [1.0])
    tops = np.array([p[1] for p in PHASES] + [PHASES[0][1]], dtype=np.float32)
    hors = np.array([p[2] for p in PHASES] + [PHASES[0][2]], dtype=np.float32)
    tt = np.clip(t, 0.0, 1.0)
    idx = np.searchsorted(ts, tt, side='right') - 1
    idx = np.clip(idx, 0, len(PHASES) - 1)
    t0, t1 = ts[idx], ts[idx + 1]
    span = np.maximum(t1 - t0, 1e-6)
    f = np.clip((tt - t0) / span, 0.0, 1.0)
    f = f * f * (3 - 2 * f)
    top = tops[idx] * (1 - f)[..., None] + tops[idx + 1] * f[..., None]
    hor = hors[idx] * (1 - f)[..., None] + hors[idx + 1] * f[..., None]
    return top, hor


def nightness(t):
    """1.0 deep night, 0.0 day — used for star alpha."""
    ts = np.array([p[0] for p in PHASES] + [1.0])
    labels = [p[3] for p in PHASES] + [PHASES[0][3]]
    val = np.array([1.0 if l in ('night', 'latenight') else 0.35 if l == 'twilight' else 0.0 for l in labels], dtype=np.float32)
    idx = np.searchsorted(ts, np.clip(t, 0, 1), side='right') - 1
    idx = np.clip(idx, 0, len(PHASES) - 1)
    t0, t1 = ts[idx], ts[idx + 1]
    f = np.clip((t - t0) / np.maximum(t1 - t0, 1e-6), 0, 1)
    f = f * f * (3 - 2 * f)
    return val[idx] * (1 - f) + val[idx + 1] * f


def build_strip():
    h, w = H, W
    t = (np.arange(w, dtype=np.float32) / w)[None, :]  # ring position per column
    yy = (np.arange(h, dtype=np.float32) / (h - 1))[:, None]  # 0 top, 1 horizon

    top, hor = phase_colors(t[0])
    # broadcast per-column colors into gradient
    strip = np.zeros((h, w, 3), dtype=np.float32)
    for c in range(3):
        tc = top[:, c][None, :]
        hc = hor[:, c][None, :]
        strip[..., c] = tc * (1 - yy) + hc * yy

    # painterly cloud banding: periodic noise advected horizontally, stronger near horizon
    def wrap_blur(n, sigma):
        pad = n.shape[1] // 4
        ext = np.concatenate([n[:, -pad:], n, n[:, :pad]], axis=1)
        ext = cv2.GaussianBlur(ext, (0, 0), sigma)
        return ext[:, pad:pad + n.shape[1]]
    n1 = wrap_blur(periodic_noise((h, w), 48, 8, 13701), 6.0)
    n2 = wrap_blur(periodic_noise((h, w), 128, 20, 13702), 2.5)
    n3 = wrap_blur(periodic_noise((h, w), 24, 4, 13703), 10.0)
    cloud = (n1 * 0.5 + n2 * 0.3 + n3 * 0.2 - 0.5) * 2.0
    band = smoothstep(0.25, 0.85, yy) * (1 - smoothstep(0.85, 1.0, yy) * 0.4)
    # clouds lit differently per phase: lighten day, warm dawn/dusk, darken night
    lum = strip.mean(axis=2, keepdims=True)
    cloud_amt = cloud * band * 26.0
    strip += cloud_amt[..., None] * np.array([1.0, 0.98, 0.94], dtype=np.float32)

    # subtle horizontal streak wisps
    streak = wrap_blur(periodic_noise((h, w), 200, 6, 13704), 3.0) - 0.5
    strip += (streak * band * 10.0)[..., None] * np.array([1.0, 1.0, 0.95], dtype=np.float32)

    strip = np.clip(strip, 0, 255)

    # stars: positions anywhere x in [0,W), alpha by nightness(t); wrap-aware stamping
    rng = np.random.default_rng(13705)
    star_layer = np.zeros((h, w), dtype=np.float32)
    nstars = 420
    sx = rng.random(nstars) * w
    sy = (rng.random(nstars) ** 1.6) * h * 0.72  # denser toward top
    smag = rng.random(nstars) ** 2 * 1.6 + 0.4
    for k in range(nstars):
        x0, y0, m = sx[k], sy[k], smag[k]
        r = 1.6 + m
        rad = int(np.ceil(r * 2.4)) + 2
        for dx in (0, w, -w):  # wrap-aware
            cx = int(round(x0 + dx)); cy = int(round(y0))
            x0i, x1i = max(cx - rad, 0), min(cx + rad + 1, w)
            y0i, y1i = max(cy - rad, 0), min(cy + rad + 1, h)
            if x0i >= x1i or y0i >= y1i:
                continue
            lx = np.arange(x0i, x1i)[None, :]
            ly = np.arange(y0i, y1i)[:, None]
            d2 = (lx - x0 - dx) ** 2 + (ly - y0) ** 2
            star_layer[y0i:y1i, x0i:x1i] += m * np.exp(-d2 / (2 * (r * 0.55) ** 2))
    star_layer = np.clip(star_layer, 0, 1.6)
    nalpha = nightness(t[0])[None, :]
    vertical_fade = (1 - smoothstep(0.55, 0.95, yy))  # stars fade near horizon
    s = star_layer * nalpha * vertical_fade
    starcol = np.array([255, 252, 240], dtype=np.float32)
    strip = strip * (1 - np.clip(s, 0, 1)[..., None] * 0.9) + starcol * np.clip(s, 0, 1)[..., None] * 0.9
    return np.clip(strip, 0, 255).astype(np.uint8)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    strip = build_strip()
    Image.fromarray(strip).save(OUT / 'sky-strip-loop.webp', quality=93)
    # seam continuity metric: columns at wrap boundary
    d = np.abs(strip[:, 0].astype(np.float32) - strip[:, -1].astype(np.float32))
    # note: exact equality is not expected pixel-per-pixel (noise interpolates across the seam),
    # continuity means the gradient across the boundary is the same magnitude as elsewhere
    inner = np.abs(strip[:, 1:].astype(np.float32) - strip[:, :-1].astype(np.float32)).mean()
    meta = {
        'width': W, 'height': H,
        'wrapBoundaryMeanAbsDiff': float(d.mean()),
        'innerColumnMeanAbsDiff': float(inner),
        'phases': [{'t': p[0], 'label': p[3]} for p in PHASES],
        'note': 'strip x axis = full day cycle [0,1); events are separate runtime layers (PLAN-137)',
    }
    (OUT / 'sky-strip-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(json.dumps({'out': str(OUT), 'wrapDiff': round(meta['wrapBoundaryMeanAbsDiff'], 3), 'innerDiff': round(meta['innerColumnMeanAbsDiff'], 3)}))


if __name__ == '__main__':
    main()

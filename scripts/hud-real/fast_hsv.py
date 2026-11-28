"""Vectorized numpy rgb<->hsv (colorsys is per-pixel, too slow for 2x assets)."""
import numpy as np

def rgb_to_hsv(rgb):
    """rgb float32 array (...,3) in 0-1 → hsv same shape, h in 0-1."""
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx = rgb.max(-1); mn = rgb.min(-1)
    diff = mx - mn
    h = np.zeros_like(mx)
    idx = diff > 1e-8
    rc = np.zeros_like(mx); gc = np.zeros_like(mx); bc = np.zeros_like(mx)
    rc[idx] = (mx[idx] - r[idx]) / diff[idx]
    gc[idx] = (mx[idx] - g[idx]) / diff[idx]
    bc[idx] = (mx[idx] - b[idx]) / diff[idx]
    isr = (mx == r) & idx; isg = (mx == g) & idx & ~isr; isb = idx & ~isr & ~isg
    h[isr] = bc[isr] - gc[isr]
    h[isg] = 2.0 + rc[isg] - bc[isg]
    h[isb] = 4.0 + gc[isb] - rc[isb]
    h = (h / 6.0) % 1.0
    s = np.where(mx > 1e-8, diff / np.maximum(mx, 1e-8), 0)
    return np.stack([h, s, mx], -1)

def hsv_to_rgb(hsv):
    h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
    i = np.floor(h * 6.0).astype(np.int32) % 6
    f = h * 6.0 - np.floor(h * 6.0)
    p = v * (1 - s); q = v * (1 - f * s); t = v * (1 - (1 - f) * s)
    r = np.choose(i, [v, q, p, p, t, v])
    g = np.choose(i, [t, v, v, q, p, p])
    b = np.choose(i, [p, p, t, v, v, q])
    return np.stack([r, g, b], -1)

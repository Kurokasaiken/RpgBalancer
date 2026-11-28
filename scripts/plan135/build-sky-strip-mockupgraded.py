#!/usr/bin/env python3
"""PLAN-137 sky strip v3: vertical gradients SAMPLED from the approved Night-11 study.

Instead of invented keyframes, each phase owns a full vertical color profile.
Dawn/night profiles are sampled pixel-by-pixel from the approved study mockup;
day/afternoon derive from the painted sky-wheel-base row means. Profiles blend
along the ring t=x/W. Painted cloud brushwork rides on top as additive detail.
Stars/events remain separate final-scale layers.
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.mw/specs/mappa2-apron/sky-strip-mockup'
SKY = ROOT / 'public/assets/world/mappa2/base/fx/sky'

W, H = 4096, 560

# vertical profiles sampled from night11-north-study.png left pure-sky columns
# normalized y: 0=top of sky band, 1=horizon line
DAWN_PROFILE = np.array([
    [80, 101, 136], [98, 111, 135], [117, 121, 135], [136, 130, 135],
    [155, 140, 134], [174, 150, 134], [196, 165, 145], [227, 194, 169],
    [230, 195, 169], [219, 187, 159],
], dtype=np.float32)
NIGHT_PROFILE = np.array([
    [25, 38, 65], [33, 48, 75], [41, 58, 84], [49, 68, 94],
    [57, 78, 104], [66, 89, 114], [86, 105, 126], [106, 128, 150],
    [108, 130, 153], [90, 110, 132],
], dtype=np.float32)

# day profile from painted sky-wheel-base row means
def day_profile():
    base = np.array(Image.open(SKY / 'sky-wheel-base.webp').convert('RGB')).astype(np.float32)
    rows = []
    for i in range(10):
        y0 = int(i / 10 * base.shape[0]); y1 = int((i + 1) / 10 * base.shape[0])
        rows.append(base[y0:y1].mean(axis=(0, 1)))
    return np.array(rows, dtype=np.float32)

DAY_PROFILE = None  # lazy

def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)

def build_profiles():
    global DAY_PROFILE
    DAY_PROFILE = day_profile()
    dusk = DAWN_PROFILE[::-1].copy()  # tramonto: stesso calore dell'alba ribaltato? no — dusk warm at horizon too
    # dusk: same warm-horizon structure but slightly deeper/redder
    dusk = DAWN_PROFILE.copy() * np.array([1.0, 0.82, 0.72], dtype=np.float32)
    twilight = (NIGHT_PROFILE * 0.6 + DAWN_PROFILE * 0.4) * np.array([0.9, 0.85, 1.0], dtype=np.float32)
    morning = (DAY_PROFILE * 0.75 + DAWN_PROFILE * 0.25)
    afternoon = DAY_PROFILE.copy()
    latenight = NIGHT_PROFILE * np.array([0.85, 0.9, 1.0], dtype=np.float32)
    return [
        (0.00, DAWN_PROFILE, 'dawn'),
        (0.12, morning, 'morning'),
        (0.30, DAY_PROFILE, 'day'),
        (0.50, afternoon, 'afternoon'),
        (0.62, dusk, 'dusk'),
        (0.72, twilight, 'twilight'),
        (0.82, NIGHT_PROFILE, 'night'),
        (0.93, latenight, 'latenight'),
    ]

def profile_at(t, phases):
    """Blend vertical profiles along the ring. Returns (H,3) profile."""
    ts = np.array([p[0] for p in phases] + [1.0])
    profs = [p[1] for p in phases] + [phases[0][1]]
    tt = np.clip(t, 0, 1)
    idx = int(np.clip(np.searchsorted(ts, tt, side='right') - 1, 0, len(profs) - 2))
    t0, t1 = ts[idx], ts[idx + 1]
    f = float(np.clip((tt - t0) / max(t1 - t0, 1e-6), 0, 1))
    f = f * f * (3 - 2 * f)
    return profs[idx] * (1 - f) + profs[idx + 1] * f

def nightness(t):
    pts = [(0.0, 0.0), (0.12, 0.0), (0.3, 0.0), (0.5, 0.0), (0.62, 0.0), (0.72, 0.35), (0.82, 1.0), (0.93, 1.0), (1.0, 0.0)]
    return float(np.interp(t, [p[0] for p in pts], [p[1] for p in pts]))

def build():
    phases = build_profiles()
    nprof = 10
    # per-column profile -> strip (resample profile rows onto strip height)
    yy_norm = np.linspace(0, 1, H)
    prof_y = np.linspace(0, 1, nprof)
    strip = np.zeros((H, W, 3), dtype=np.float32)
    # vectorized: precompute per-column blended profiles in chunks
    for x in range(W):
        t = x / W
        prof = profile_at(t, phases)  # (10,3)
        # interpolate vertically
        col = np.zeros((H, 3), dtype=np.float32)
        for c in range(3):
            col[:, c] = np.interp(yy_norm, prof_y, prof[:, c])
        strip[:, x] = col
    # cloud brushwork: additive detail from painted base, tiled, weak but present
    base = np.array(Image.open(SKY / 'sky-wheel-base.webp').convert('RGB')).astype(np.float32)
    bh, bw = base.shape[:2]
    tiles = W // bw
    detail_src = base / (base.mean(axis=(0, 1), keepdims=True) + 1e-3)  # global-normalized, keeps contrast
    tiled = np.zeros((bh, W, 3), dtype=np.float32)
    for k in range(tiles):
        tiled[:, k * bw:(k + 1) * bw] = detail_src
    # vertical align: use full height rescale
    yy_src = (yy_norm * (bh - 1)).astype(int)
    cloud = tiled[yy_src]
    # additive wisp modulation: stronger in day, subtle at night
    tcol = (np.arange(W, dtype=np.float32) / W)[None, :]
    na = np.array([nightness(tt) for tt in tcol[0]])[None, :, None]
    strength = 22.0 * (1 - 0.55 * na)
    strip += (cloud - 1.0) * strength
    return np.clip(strip, 0, 255).astype(np.uint8)

def main():
    OUT.mkdir(parents=True, exist_ok=True)
    strip = build()
    Image.fromarray(strip).save(OUT / 'sky-strip-mockupgraded-loop.webp', quality=93)
    d = float(np.abs(strip[:, 0].astype(np.float32) - strip[:, -1].astype(np.float32)).mean())
    meta = {'width': W, 'height': H, 'wrapBoundaryMeanAbsDiff': d,
            'profiles': 'dawn/night sampled from night11-north-study.png; day from sky-wheel-base row means',
            'note': 'stars/events separate final-scale layers'}
    (OUT / 'sky-strip-mockupgraded-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(json.dumps({'out': str(OUT / 'sky-strip-mockupgraded-loop.webp'), 'wrapDiff': round(d, 2)}))

if __name__ == '__main__':
    main()

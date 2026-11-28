#!/usr/bin/env python3
"""PLAN-137 sky strip v5: ring-blended painterly panels generated via Gemini.

Four painted panels (dawn/day/dusk/night) are placed at ring keyframes;
columns of the strip blend panel samples with smoothstep weights on the ring.
The painted panels carry their own vertical composition, clouds and atmosphere —
no procedural gradients. Stars/moon/sun stay separate final-scale layers.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / '.mw/runs/sky-gen'
OUT = ROOT / '.mw/specs/mappa2-apron/sky-strip-mockup'

W, H = 4096, 560

# ring keyframes: (t_center, panel_name) — arcs sized by narrative duration
PHASES = [
    (0.02, 'dawn'),
    (0.30, 'day'),
    (0.62, 'dusk'),
    (0.85, 'night'),
]
# blend half-width on the ring (fraction of cycle) — how far each panel's influence reaches
INFLUENCE = 0.16


def smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def ring_dist(t, c):
    d = np.abs((t - c + 0.5) % 1.0 - 0.5)
    return d


def load_panels():
    panels = {}
    for _, name in PHASES:
        p = Image.open(GEN / f'panel-{name}.png').convert('RGB')
        # resize to strip height, keep aspect — then treat width as its own domain
        pw = int(p.width * H / p.height)
        panels[name] = np.array(p.resize((pw, H), Image.Resampling.LANCZOS)).astype(np.float32)
    return panels


def build():
    panels = load_panels()
    tcol = (np.arange(W, dtype=np.float32) + 0.5) / W
    # weights per panel per column
    weights = []
    for c, name in PHASES:
        d = ring_dist(tcol, c)
        w = 1.0 - smoothstep((d - INFLUENCE * 0.35) / (INFLUENCE * 0.65))
        weights.append(w)
    weights = np.array(weights)  # (P, W)
    weights /= (weights.sum(axis=0, keepdims=True) + 1e-9)

    strip = np.zeros((H, W, 3), dtype=np.float32)
    for pi, (c, name) in enumerate(PHASES):
        panel = panels[name]
        pw = panel.shape[1]
        # within-arc horizontal mapping: column position inside the influence zone
        # maps linearly across the panel width — clouds drift as time passes
        rel = ((tcol - c + 0.5) % 1.0 - 0.5) / (INFLUENCE * 2) + 0.5  # 0..1 across influence window
        u = np.clip(rel, 0, 1) * (pw - 1)
        u0 = np.floor(u).astype(int); u1 = np.clip(u0 + 1, 0, pw - 1)
        fu = (u - u0).astype(np.float32)
        samp = panel[:, u0] * (1 - fu)[None, :, None] + panel[:, u1] * fu[None, :, None]
        strip += samp * weights[pi][None, :, None]
    return np.clip(strip, 0, 255).astype(np.uint8)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    strip = build()
    Image.fromarray(strip).save(OUT / 'sky-strip-panels-loop.webp', quality=93)
    d = float(np.abs(strip[:, 0].astype(np.float32) - strip[:, -1].astype(np.float32)).mean())
    inner = float(np.abs(np.diff(strip.astype(np.float32), axis=1)).mean())
    meta = {
        'width': W, 'height': H,
        'wrapBoundaryMeanAbsDiff': d, 'innerAdjacentMeanDiff': inner,
        'phases': [{'t': c, 'panel': n} for c, n in PHASES], 'influence': INFLUENCE,
        'source': 'Gemini-generated painterly panels (.mw/runs/sky-gen/panel-*.png)',
        'note': 'stars/moon/sun separate final-scale layers; clouds painted into panels',
    }
    (OUT / 'sky-strip-panels-meta.json').write_text(json.dumps(meta, indent=2) + '\n')
    print(json.dumps({'wrapDiff': round(d, 2), 'innerDiff': round(inner, 2)}))


if __name__ == '__main__':
    main()

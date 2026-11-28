"""Recolor the round-socket matrix interiors toward the live /game emerald enamel.

SP-5 pivot (Director ruling 2026-11-27): the corner trio drops the Night 11 capsule
shell and goes back to the V0 floating-discs layout, with graphical fixes and the
disc interiors in green enamel. The brass rings and the outer bezel stay untouched —
only the glassy dome inside r<=34 is recolored. Deterministic, hash-locked recipe.

Derivatives of the increment-1 matrix — the source assets are never modified.
"""
import hashlib
import json
import sys
from pathlib import Path

import colorsys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CONTROLS = ROOT / 'public/assets/ui/hud-real/controls'
SPEC_DIR = ROOT / '.mw/specs/hud-real/trio-night11'

PARAMS = {
    'targetHue': 0.405,       # same emerald family as the Time chrome (E2 forte)
    'hueBlend': 0.95,
    'saturationMul': 2.6,
    'saturationAdd': 0.20,
    'luminanceGamma': 0.55,
    'luminanceGain': 1.12,
    'domeRadius': 34,         # measured: brass ring spans r35-41 on the 116px socket
    'center': [58, 58],
    'enamelMaxChannel': 150,
}

VARIANTS = ['round-socket-normal', 'round-hover', 'round-pressed', 'round-selected']


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def recolor(src: np.ndarray) -> np.ndarray:
    a = src.astype(np.float32) / 255.0
    h, w, _ = a.shape
    cx, cy = PARAMS['center']
    yy, xx = np.mgrid[0:h, 0:w]
    inside = (xx - cx) ** 2 + (yy - cy) ** 2 <= PARAMS['domeRadius'] ** 2
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b) * 255.0
    enamel = inside & (al * 255.0 >= 8) & (mx < PARAMS['enamelMaxChannel']) & (g >= r * 0.9) & (b >= r * 0.9) & ~(r > g * 1.12)
    out = a.copy()
    ys, xs = np.nonzero(enamel)
    for y, x in zip(ys, xs):
        hh, ll, ss = colorsys.rgb_to_hls(r[y, x], g[y, x], b[y, x])
        dh = PARAMS['targetHue'] - hh
        if dh > 0.5:
            dh -= 1
        elif dh < -0.5:
            dh += 1
        nh = (hh + dh * PARAMS['hueBlend']) % 1.0
        ns = min(1.0, ss * PARAMS['saturationMul'] + PARAMS['saturationAdd'])
        nl = min(1.0, (ll ** PARAMS['luminanceGamma']) * PARAMS['luminanceGain'])
        nr, ng, nb = colorsys.hls_to_rgb(nh, nl, ns)
        out[y, x, 0], out[y, x, 1], out[y, x, 2] = nr, ng, nb
    return (out * 255.0).round().astype(np.uint8)


def main() -> int:
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    outputs = {}
    for name in VARIANTS:
        src_path = CONTROLS / f'{name}.webp'
        src = Image.open(src_path).convert('RGBA')
        result = Image.fromarray(recolor(np.array(src)), 'RGBA')
        out_path = CONTROLS / f'{name}-emerald.webp'
        result.save(out_path, 'WEBP', quality=95, method=6)
        outputs[name] = {
            'source': f'public/assets/ui/hud-real/controls/{name}.webp',
            'sourceSha256': sha256(src_path),
            'output': f'public/assets/ui/hud-real/controls/{name}-emerald.webp',
            'outputSha256': sha256(out_path),
        }
    recipe = {
        'recipe': 'round-socket-emerald-recolor-v1',
        'directorRuling': 'V0 floating discs, interiors green like the enamel; brass rings and outer bezel untouched; dome-only radial mask',
        'params': PARAMS,
        'variants': outputs,
    }
    (SPEC_DIR / 'socket-emerald-recipe-v1.json').write_text(json.dumps(recipe, indent=2) + '\n')
    print(json.dumps({k: v['outputSha256'][:12] for k, v in outputs.items()}))
    return 0


if __name__ == '__main__':
    sys.exit(main())

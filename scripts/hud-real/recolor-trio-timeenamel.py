"""Recolor the Night 11 trio capsule enamel toward the live /game Time chrome.

SP-5 rework (Director ruling): shape/filetto/rhythm stay Night 11, but the
enamel hue moves to the emerald-teal family of the Time piece (top-left of
/game). Brass rings/filetto are untouched; alpha is untouched.

Deterministic: fixed parameters, lossless source (capsule-night11-v1-rgba.png),
recorded in extraction-recipe-v2.json with input/output sha256.
"""
import hashlib
import json
import sys
from pathlib import Path

import colorsys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SPEC_DIR = ROOT / '.mw/specs/hud-real/trio-night11'
ASSET_DIR = ROOT / 'public/assets/ui/hud-real/trio-night11'

# E2 "forte" — Director-picked intensity (board .mw/specs/... /tmp/sp5-emerald-board.png)
PARAMS = {
    'targetHue': 0.405,      # emerald, toward the Time dial centre
    'hueBlend': 0.95,
    'saturationMul': 2.8,
    'saturationAdd': 0.22,
    'luminanceMul': 1.55,
    'verticalGradient': 0.10,  # slight top-lightening like the Time bar
    'enamelMaxChannel': 130,   # classification: cool dark non-brass pixels
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def recolor(src: np.ndarray) -> np.ndarray:
    a = src.astype(np.float32) / 255.0
    h, w, _ = a.shape
    r, g, b, al = a[..., 0], a[..., 1], a[..., 2], a[..., 3]
    mx = np.maximum(np.maximum(r, g), b) * 255.0
    enamel = (
        (al * 255.0 >= 8)
        & (mx < PARAMS['enamelMaxChannel'])
        & (g >= r * 0.9)
        & (b >= r * 0.9)
        & ~(r > g * 1.15)
    )
    # per-pixel HLS via colorsys is scalar; vectorize with matplotlib-free math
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
        vgrad = 1.0 + PARAMS['verticalGradient'] * (1 - y / h)
        nl = min(1.0, ll * PARAMS['luminanceMul'] * vgrad)
        nr, ng, nb = colorsys.hls_to_rgb(nh, nl, ns)
        out[y, x, 0], out[y, x, 1], out[y, x, 2] = nr, ng, nb
    return (out * 255.0).round().astype(np.uint8)


def composite_preview(trimmed: Image.Image, out_path: Path) -> None:
    bg = Image.new('RGBA', trimmed.size, (31, 122, 110, 255))
    bg.alpha_composite(trimmed)
    bg.convert('RGB').save(out_path)


def main() -> int:
    src_path = SPEC_DIR / 'capsule-night11-v1-rgba.png'
    src = Image.open(src_path).convert('RGBA')
    result = Image.fromarray(recolor(np.array(src)), 'RGBA')
    # Match extraction-recipe-v1: runtime asset is the trimmed piece at 2x
    # (avoids DPR resampling artifacts); diagnostics stay at 1x.
    result2x = result.resize((result.width * 2, result.height * 2), Image.Resampling.LANCZOS)

    rgba_path = SPEC_DIR / 'capsule-night11-v2-rgba.png'
    result.save(rgba_path)
    composite_preview(result, SPEC_DIR / 'capsule-night11-v2-preview-teal.png')

    ASSET_DIR.mkdir(parents=True, exist_ok=True)
    runtime = ASSET_DIR / 'capsule-night11-v2.webp'
    result2x.save(runtime, 'WEBP', quality=95, method=6)

    recipe = {
        'recipe': 'trio-night11-timeenamel-recolor-v2',
        'derivedFrom': 'extraction-recipe-v1.json',
        'source': 'capsule-night11-v1-rgba.png',
        'sourceSha256': sha256(src_path),
        'directorRuling': 'shape/filetto/rhythm Night 11; enamel colours from live /game Time chrome (emerald family); brass untouched; intensity E2 forte picked on comparison board',
        'params': PARAMS,
        'outputs': {
            'diagnosticRgba': '.mw/specs/hud-real/trio-night11/capsule-night11-v2-rgba.png',
            'runtime': 'public/assets/ui/hud-real/trio-night11/capsule-night11-v2.webp',
        },
        'runtimeSha256': sha256(runtime),
        'size': list(result2x.size),
        'upscale': 2,
    }
    (SPEC_DIR / 'extraction-recipe-v2.json').write_text(json.dumps(recipe, indent=2) + '\n')
    print(json.dumps({'runtime': str(runtime), 'sha256': recipe['runtimeSha256'], 'size': recipe['size']}))
    return 0


if __name__ == '__main__':
    sys.exit(main())

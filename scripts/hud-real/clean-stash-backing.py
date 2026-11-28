#!/usr/bin/env python3
"""Build the stash backing without painted wells or painted scrollbar (R-395).

This script no longer inpaints the old backing: patch reconstruction was rejected
by the Director as visibly sloppy. The canonical input is the Gemini regeneration
in `.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/`, generated from the
signed backing with explicit instructions to remove every well and the whole
scrollbar assembly. Here we only cut the flat navy background, crop the asset,
resize it to the runtime geometry and write provenance.
"""
from pathlib import Path
import hashlib
import json

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RUN = ROOT / '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127'
SRC = RUN / 'raw/backing-no-scroll-0.png'
PROMPT = RUN / 'prompts/backing-no-scroll.txt'
OUT = ROOT / 'public/assets/ui/hud-real/stash-frame-no-grid.webp'
PROV = ROOT / '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/backing-provenance.json'
TARGET_W = 1146
TARGET_H = 831


def cut_flat_background(path: Path, tol: int = 30) -> tuple[np.ndarray, np.ndarray]:
    """Cut the flat navy generation background with border-connected components."""
    bgr = cv2.imread(str(path), cv2.IMREAD_COLOR)
    if bgr is None:
        raise FileNotFoundError(path)
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    border_pixels = np.concatenate([
        rgb[:8].reshape(-1, 3),
        rgb[-8:].reshape(-1, 3),
        rgb[:, :8].reshape(-1, 3),
        rgb[:, -8:].reshape(-1, 3),
    ])
    bg = np.median(border_pixels, axis=0)
    diff = np.abs(rgb.astype(np.int16) - bg.astype(np.int16)).max(axis=2)
    near = (diff < tol).astype(np.uint8)
    count, labels = cv2.connectedComponents(near, connectivity=4)
    border_labels = set(np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))) - {0}
    outside = np.isin(labels, list(border_labels))
    alpha = (~outside).astype(np.float32)
    alpha = cv2.GaussianBlur(alpha, (3, 3), 0.55)
    return rgb, alpha


def main() -> None:
    rgb, alpha = cut_flat_background(SRC)
    ys, xs = np.where(alpha > 0.5)
    if len(xs) == 0:
        raise RuntimeError('alpha cut produced an empty asset')
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = np.dstack([rgb[y0:y1, x0:x1], (alpha[y0:y1, x0:x1] * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA')
    if im.size != (TARGET_W, TARGET_H):
        im = im.resize((TARGET_W, TARGET_H), Image.Resampling.LANCZOS)
    im.save(OUT, 'WEBP', quality=100, method=6)

    # Regression lock for R-395: the old painted rail survived as a continuous
    # luminous strip in x≈1069–1071. Fail the build if any comparable bright
    # vertical line reappears in the right gutter.
    rgb_out = np.asarray(im.convert('RGB')).astype(np.float32)
    gutter = rgb_out[250:600, 1054:1074]
    bright_counts = (gutter.mean(axis=2) > 55).sum(axis=0)
    if int(bright_counts.max()) > 80:
        raise RuntimeError(f'painted scroll-rail residue detected in backing gutter: {int(bright_counts.max())} bright px')

    sha = hashlib.sha256(OUT.read_bytes()).hexdigest()
    raw_sha = hashlib.sha256(SRC.read_bytes()).hexdigest()
    PROV.parent.mkdir(parents=True, exist_ok=True)
    PROV.write_text(json.dumps({
        'artifact': str(OUT.relative_to(ROOT)),
        'sha256': sha,
        'rawGeneration': str(SRC.relative_to(ROOT)),
        'rawSha256': raw_sha,
        'prompt': str(PROMPT.relative_to(ROOT)),
        'sourceReference': str((RUN / 'stash-frame-clean-reference.png').relative_to(ROOT)),
        'method': 'Gemini regeneration; deterministic flood-fill alpha cut from flat navy, crop, resize to runtime geometry. No inpainting or patch reconstruction.',
        'targetSize': [TARGET_W, TARGET_H],
        'request': 'R-395',
    }, indent=2) + '\n')
    print(f'{OUT.relative_to(ROOT)} {im.size} sha256={sha}')


if __name__ == '__main__':
    main()

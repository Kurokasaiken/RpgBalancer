#!/usr/bin/env python3
"""Extract the regenerated stash scrollbar track and thumb as transparent components.

Inputs are the Gemini generations requested for R-395. The extraction is only
keying/cropping: no repainting, no patching, no geometry invention. The track uses
the v4 corrective regeneration because v2/v3 still left green enamel where the
Director expected exposed metal (Director addendum 2026-11-28); the approved thumb
still comes from the original two-piece sheet.
"""
from pathlib import Path
import hashlib
import json

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
RUN = ROOT / '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127'
SRC_COMPONENTS = RUN / 'raw/scroll-components-0.png'
SRC_TRACK = RUN / 'raw/scroll-track-v4-0.png'
PROMPT_COMPONENTS = RUN / 'prompts/scroll-components.txt'
PROMPT_TRACK = RUN / 'prompts/scroll-track-v4-end-metal-correction.txt'
OUT_DIR = ROOT / 'public/assets/ui/hud-real/controls'
PROV = RUN / 'scroll-components-provenance.json'


def alpha_from_magenta(rgb: np.ndarray) -> np.ndarray:
    r = rgb[:, :, 0].astype(np.float32)
    g = rgb[:, :, 1].astype(np.float32)
    b = rgb[:, :, 2].astype(np.float32)
    # Key by chromaticity, not brightness: the generated sheet has soft magenta
    # shadows, and those shadows are still magenta-dominant. Scrollbar metal and
    # enamel are green/grey/gold, so they fail this test even when dark.
    magenta_score = np.minimum(r, b) - g
    magenta = (magenta_score > 22) & (r > 45) & (b > 45)
    obj = (~magenta).astype(np.uint8)
    # Remove isolated compression specks, then contract one source pixel so no
    # magenta fringe survives. The asset is deliberately oversize versus runtime.
    obj = cv2.morphologyEx(obj, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    obj = cv2.erode(obj, np.ones((3, 3), np.uint8), iterations=1)
    alpha = cv2.GaussianBlur(obj.astype(np.float32), (3, 3), 0.3)
    return alpha.astype(np.float32)


def component_boxes(alpha: np.ndarray, expected: int) -> list[tuple[int, int, int, int]]:
    mask = (alpha > 0.18).astype(np.uint8) * 255
    # Small ornament details must remain attached to their parent object.
    kernel = np.ones((7, 7), np.uint8)
    grouped = cv2.dilate(mask, kernel, iterations=2)
    count, labels, stats, _ = cv2.connectedComponentsWithStats(grouped, connectivity=8)
    boxes = []
    for i in range(1, count):
        x, y, w, h, area = stats[i]
        if area > 10000 and h > 200 and h > w * 2:
            boxes.append((int(x), int(y), int(w), int(h), int(area)))
    boxes.sort(key=lambda b: b[0])
    if len(boxes) != expected:
        raise RuntimeError(f'expected {expected} scrollbar objects, found {len(boxes)}: {boxes}')
    return [(x, y, w, h) for x, y, w, h, _ in boxes]


def export_piece(rgb: np.ndarray, alpha: np.ndarray, box: tuple[int, int, int, int], out: Path) -> dict:
    x, y, w, h = box
    pad = 5
    x0, y0 = max(0, x - pad), max(0, y - pad)
    x1, y1 = min(rgb.shape[1], x + w + pad), min(rgb.shape[0], y + h + pad)
    piece_rgb = rgb[y0:y1, x0:x1]
    piece_alpha = alpha[y0:y1, x0:x1]
    # Suppress magenta contamination in semi-transparent edge pixels: object edges
    # are metal/green, so any residual magenta channel dominance is key spill.
    r = piece_rgb[:, :, 0].astype(np.float32)
    g = piece_rgb[:, :, 1].astype(np.float32)
    b = piece_rgb[:, :, 2].astype(np.float32)
    magenta_spill = (r > g + 20) & (b > g + 20)
    cleaned = piece_rgb.copy()
    piece_alpha = piece_alpha.copy()
    piece_alpha[magenta_spill] = 0.0
    if out.name == 'stash-scroll-thumb.webp':
        # Remove the thin detached rail fragment Gemini placed at the left of
        # the thumb sheet object; it is outside the central thumb silhouette.
        piece_alpha[45:-45, :4] = 0.0
    piece_alpha = cv2.GaussianBlur(piece_alpha, (3, 3), 0.3)
    rgba = np.dstack([cleaned, (piece_alpha * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA')
    # Tighten transparent padding after the soft key.
    ys, xs = np.where(piece_alpha > 0.03)
    if len(xs):
        tight = im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    else:
        tight = im
    tight.save(out, 'WEBP', quality=100, method=6)
    return {
        'artifact': str(out.relative_to(ROOT)),
        'sha256': hashlib.sha256(out.read_bytes()).hexdigest(),
        'size': list(tight.size),
        'sourceBox': [int(x0), int(y0), int(x1), int(y1)],
    }


def load_rgb(path: Path) -> np.ndarray:
    return np.asarray(Image.open(path).convert('RGB'))


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    track_rgb = load_rgb(SRC_TRACK)
    track_alpha = alpha_from_magenta(track_rgb)
    track_box = component_boxes(track_alpha, expected=1)[0]
    track = export_piece(track_rgb, track_alpha, track_box, OUT_DIR / 'stash-scroll-track.webp')

    components_rgb = load_rgb(SRC_COMPONENTS)
    components_alpha = alpha_from_magenta(components_rgb)
    sheet_boxes = component_boxes(components_alpha, expected=2)
    thumb = export_piece(components_rgb, components_alpha, sheet_boxes[1], OUT_DIR / 'stash-scroll-thumb.webp')

    doc = {
        'request': 'R-395',
        'method': 'Gemini regenerated ornamental assets; deterministic magenta soft-key extraction and crop only. Track v4 replaces v3 after a second corrective pass made the end fittings metal-dominant; thumb retained from the original two-piece sheet.',
        'trackGeneration': {
            'sourceSheet': str(SRC_TRACK.relative_to(ROOT)),
            'sourceSha256': hashlib.sha256(SRC_TRACK.read_bytes()).hexdigest(),
            'prompt': str(PROMPT_TRACK.relative_to(ROOT)),
            'reference': '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/stash-scroll-piece-reference-x4.png',
            'geminiChatUrl': 'https://gemini.google.com/app/7f9d5fac32c2139f',
        },
        'thumbGeneration': {
            'sourceSheet': str(SRC_COMPONENTS.relative_to(ROOT)),
            'sourceSha256': hashlib.sha256(SRC_COMPONENTS.read_bytes()).hexdigest(),
            'prompt': str(PROMPT_COMPONENTS.relative_to(ROOT)),
            'geminiChatUrl': 'https://gemini.google.com/app/1d6910681b94e0b8',
        },
        'rejectedPriorTrack': '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/rejected/stash-scroll-track-v1-simplified.webp',
        'rejectedV2Track': '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/rejected/stash-scroll-track-v2-green-dominant.webp',
        'rejectedV3Track': '.mw/specs/hud-real/refs/plan137-stash-scroll-20261127/rejected/stash-scroll-track-v3-metal-partial.webp',
        'track': track,
        'thumb': thumb,
    }
    PROV.write_text(json.dumps(doc, indent=2) + '\n')
    print(json.dumps({'track': track, 'thumb': thumb}, indent=2))


if __name__ == '__main__':
    main()

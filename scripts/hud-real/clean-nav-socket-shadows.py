#!/usr/bin/env python3
"""Remove the baked square backing shadows around the nav dock sockets.

The generated dock art carries a faint rectangular dark plate behind each round
socket. The plate is most visible in the four diagonal lobes outside the gold
ring. This pass is deliberately non-generative and geometrically neutral: it
builds a smooth enamel-only colour model by masking out metal/glass/transparent
pixels, then blends only those corner lobes towards that model. Socket glass,
gold rings, rails, separators, alpha and medallion are not repainted.
"""
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'public/assets/ui/hud-real/nav/bar-dark-medallion-v1.webp'
OUT = ROOT / 'public/assets/ui/hud-real/nav/bar-dark-medallion-v2.webp'
SPEC_DIR = ROOT / '.mw/specs/hud-real/nav-socket-cleanup-v1'
CENTERS = [(145.72, 129.44), (314.08, 129.44), (711.92, 129.44), (880.28, 129.44)]
RING_OUT_RADIUS = 60
SQUARE_HALF = 72
CORNER_MIN = 28
BLEND_STRENGTH = 0.90


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def socket_cleanup(rgba: np.ndarray):
    rgb = rgba[:, :, :3]
    alpha = rgba[:, :, 3]
    h, w = rgb.shape[:2]
    yy, xx = np.indices((h, w))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV_FULL).astype(float)
    H = hsv[..., 0] * 360 / 255
    S = hsv[..., 1] / 255
    V = hsv[..., 2] / 255

    gold = (H >= 15) & (H <= 72) & (S >= .18) & (V >= .16)
    bright_neutral = (S < .22) & (V > .42)
    socket_glass = np.zeros((h, w), bool)
    for cx, cy in CENTERS:
        socket_glass |= (xx - cx) ** 2 + (yy - cy) ** 2 <= 58 ** 2
    invalid = (gold | bright_neutral | socket_glass | (alpha < 128)).astype(np.uint8) * 255

    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    enamel_model_bgr = cv2.inpaint(bgr, invalid, 8, cv2.INPAINT_TELEA)
    enamel_model_bgr = cv2.GaussianBlur(enamel_model_bgr, (0, 0), 9)
    enamel_model = cv2.cvtColor(enamel_model_bgr, cv2.COLOR_BGR2RGB).astype(np.float32)

    corner_mask = np.zeros((h, w), bool)
    for cx, cy in CENTERS:
        dx, dy = xx - cx, yy - cy
        distance = np.sqrt(dx * dx + dy * dy)
        corner_mask |= (
            (np.abs(dx) <= SQUARE_HALF)
            & (np.abs(dy) <= SQUARE_HALF)
            & (distance > RING_OUT_RADIUS)
            & (np.abs(dx) > CORNER_MIN)
            & (np.abs(dy) > CORNER_MIN)
        )
    corner_mask &= ~(gold | bright_neutral)
    feather = cv2.GaussianBlur((corner_mask.astype(np.uint8) * 255), (0, 0), 2).astype(np.float32) / 255.0

    out = rgba.copy().astype(np.float32)
    k = (feather * BLEND_STRENGTH)[..., None]
    out[:, :, :3] = rgb.astype(np.float32) * (1 - k) + enamel_model * k

    # The gaussian feather is only a transition device; it must not repaint the
    # signed metal ring or the socket glass. Restore those pixels byte-for-byte
    # after blending so the cleanup stays confined to enamel outside the ring.
    protected = gold | bright_neutral
    ring_and_glass = np.zeros((h, w), bool)
    for cx, cy in CENTERS:
        ring_and_glass |= (xx - cx) ** 2 + (yy - cy) ** 2 <= 61 ** 2
    protected |= ring_and_glass
    out[:, :, :3][protected] = rgb.astype(np.float32)[protected]
    return np.clip(out, 0, 255).astype(np.uint8), corner_mask.astype(np.uint8) * 255, enamel_model.clip(0, 255).astype(np.uint8)


def composite_on_teal(rgba: np.ndarray) -> Image.Image:
    im = Image.fromarray(rgba, 'RGBA')
    bg = Image.new('RGBA', im.size, (20, 72, 80, 255))
    bg.alpha_composite(im)
    return bg.convert('RGB')


def main():
    SPEC_DIR.mkdir(parents=True, exist_ok=True)
    rgba = np.array(Image.open(SRC).convert('RGBA'))
    cleaned, mask, model = socket_cleanup(rgba)
    Image.fromarray(cleaned, 'RGBA').save(OUT, 'WEBP', quality=100, lossless=True)
    Image.fromarray(mask, 'L').save(SPEC_DIR / 'corner-cleanup-mask.png')
    Image.fromarray(model, 'RGB').save(SPEC_DIR / 'enamel-model.png')

    # Before/after contact sheet on the live-like teal sea colour.
    before = composite_on_teal(rgba)
    after = composite_on_teal(cleaned)
    label_h = 26
    sheet = Image.new('RGB', (before.width, before.height * 2 + label_h * 2), (16, 16, 16))
    sheet.paste(before, (0, label_h))
    sheet.paste(after, (0, before.height + label_h * 2))
    sheet.save(SPEC_DIR / 'before-after-teal.png')

    recipe = {
        'id': 'nav-socket-cleanup-v1',
        'input': str(SRC.relative_to(ROOT)),
        'input_sha256': sha256(SRC),
        'output': str(OUT.relative_to(ROOT)),
        'output_sha256': sha256(OUT),
        'centers_asset_px': CENTERS,
        'mask': {
            'ring_out_radius': RING_OUT_RADIUS,
            'square_half': SQUARE_HALF,
            'corner_min': CORNER_MIN,
            'feather_sigma': 2,
            'blend_strength': BLEND_STRENGTH,
        },
        'method': 'enamel-only Telea model with metal/glass/transparent invalid, gaussian sigma 9; diagonal corner lobes only; alpha untouched',
        'diagnostics': {
            'mask': '.mw/specs/hud-real/nav-socket-cleanup-v1/corner-cleanup-mask.png',
            'enamel_model': '.mw/specs/hud-real/nav-socket-cleanup-v1/enamel-model.png',
            'before_after': '.mw/specs/hud-real/nav-socket-cleanup-v1/before-after-teal.png',
        },
    }
    (SPEC_DIR / 'recipe.json').write_text(json.dumps(recipe, indent=2, ensure_ascii=False))
    print(json.dumps({'output': recipe['output'], 'sha256': recipe['output_sha256'], 'maskPixels': int((mask > 0).sum())}, indent=2))


if __name__ == '__main__':
    main()

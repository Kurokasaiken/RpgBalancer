#!/usr/bin/env python3
"""Build the PLAN-137 stash filter components from the Gemini-generated layers.

Inputs are the preserved raw generations in
`.mw/specs/hud-real/refs/plan137-stash-filter-gemini-20261127/` on a noisy
chroma-key magenta backing. The matte is edge-aware: background magenta is
flood-selected from the image border, while interior magenta/pink pixels
(for example the vial glass) remain opaque if they are inside the object core.
Outputs are deterministic lossless WebP layers; no text is baked into runtime
assets (`all-pill-reference` is exported only as a visual reference artifact).
"""
from pathlib import Path
from PIL import Image, ImageFilter
import colorsys
import hashlib
import json
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-real/refs/plan137-stash-filter-gemini-20261127'
OUT = ROOT / 'public/assets/ui/hud-real/controls'
BACKING = np.array([254, 3, 249], dtype=np.float32)


def largest_object_mask(candidate: np.ndarray) -> np.ndarray:
    """Keep the largest opaque-object connected component."""
    n, labels, stats, _ = cv2.connectedComponentsWithStats(candidate.astype(np.uint8), 8)
    if n <= 1:
        raise RuntimeError('object matte is empty')
    areas = stats[1:, cv2.CC_STAT_AREA]
    keep = 1 + int(np.argmax(areas))
    return labels == keep


def key_magenta(path: Path) -> Image.Image:
    rgb = np.array(Image.open(path).convert('RGB')).astype(np.float32)
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    magenta = np.minimum(r, b) - g

    # Edge-connected magenta backing. The high threshold intentionally does not
    # classify the vial's pink glass as backing; edge pixels are feathered below.
    bg_seed = ((magenta > 145) & (r > 120) & (b > 120)).astype(np.uint8)
    n, labels, _, _ = cv2.connectedComponentsWithStats(bg_seed, 8)
    border = set(np.unique(labels[0, :])) | set(np.unique(labels[-1, :])) | set(np.unique(labels[:, 0])) | set(np.unique(labels[:, -1]))
    border.discard(0)
    outside = np.isin(labels, list(border)) if border else bg_seed.astype(bool)

    hard_object = ~outside
    object_mask = largest_object_mask(hard_object)
    core = cv2.erode(object_mask.astype(np.uint8), np.ones((5, 5), np.uint8), iterations=1).astype(bool)

    # Baseline magenta-ness matte gives a feathered silhouette; the eroded core
    # is forced opaque so coloured glass/enamel inside the object is preserved.
    t0, t1 = 20.0, 125.0
    alpha_f = np.clip((t1 - magenta) / (t1 - t0), 0, 1)
    alpha_f[core] = 1.0
    alpha_f[~object_mask] = 0.0
    alpha_f[alpha_f < 0.08] = 0.0

    unpremultiplied = np.zeros_like(rgb)
    valid = alpha_f > 0.03
    for channel in range(3):
        unpremultiplied[..., channel] = np.where(
            valid,
            (rgb[..., channel] - (1 - alpha_f) * BACKING[channel]) / np.maximum(alpha_f, 0.03),
            0,
        )
    rgba = np.dstack([np.clip(unpremultiplied, 0, 255).astype(np.uint8), (alpha_f * 255).astype(np.uint8)])
    image = Image.fromarray(rgba, 'RGBA')
    arr = np.array(image)
    matte = Image.fromarray(arr[..., 3]).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.35))
    arr[..., 3] = np.array(matte)
    image = Image.fromarray(arr, 'RGBA')

    alpha = np.array(image)[..., 3]
    ys, xs = np.where(alpha > 20)
    if len(xs) == 0:
        raise RuntimeError(f'{path.name}: empty matte')
    return image.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))


def pad_transparent(image: Image.Image, fraction: float = 0.045) -> Image.Image:
    pad = max(2, round(max(image.width, image.height) * fraction))
    canvas = Image.new('RGBA', (image.width + pad * 2, image.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(image, (pad, pad), image)
    return canvas


def resize_width(image: Image.Image, width: int) -> Image.Image:
    height = max(1, round(image.height * width / image.width))
    return image.resize((width, height), Image.Resampling.LANCZOS)


def square_layer(image: Image.Image, side: int, fill: float = 0.92) -> Image.Image:
    target = max(1, round(side * fill))
    scale = min(target / image.width, target / image.height)
    resized = image.resize((max(1, round(image.width * scale)), max(1, round(image.height * scale))), Image.Resampling.LANCZOS)
    canvas = Image.new('RGBA', (side, side), (0, 0, 0, 0))
    canvas.paste(resized, ((side - resized.width) // 2, (side - resized.height) // 2), resized)
    return canvas


def enrich_gold(image: Image.Image, strength: float = 0.75) -> Image.Image:
    """Increase saturation and warmth only in the painted bronze/gold pixels."""
    arr = np.array(image.convert('RGBA')).astype(np.float32)
    rgb = arr[..., :3] / 255.0
    flat = rgb.reshape(-1, 3)
    hsv = np.array([colorsys.rgb_to_hsv(*pixel) for pixel in flat]).reshape(arr.shape[0], arr.shape[1], 3)
    hue, saturation, value = hsv[..., 0], hsv[..., 1], hsv[..., 2]

    core = ((hue >= 0.055) & (hue <= 0.18) & (saturation > 0.16) & (value > 0.08)).astype(np.float32)
    shoulder = (((hue >= 0.045) & (hue < 0.055)) | ((hue > 0.18) & (hue <= 0.215))).astype(np.float32) * 0.35
    weight = np.maximum(core, shoulder)

    target_hue = 0.112
    next_hue = hue * (1 - weight) + target_hue * weight
    next_saturation = saturation * (1 - weight) + np.clip(saturation * (1 + strength * 0.58) + 0.04 * strength, 0, 1) * weight
    next_value = value * (1 - weight) + np.clip(value * (1 + strength * 0.16) + 0.015 * strength, 0, 1) * weight

    flat_hsv = np.column_stack([next_hue.reshape(-1), next_saturation.reshape(-1), next_value.reshape(-1)])
    enriched = np.array([colorsys.hsv_to_rgb(*pixel) for pixel in flat_hsv]).reshape(arr.shape[0], arr.shape[1], 3)
    arr[..., :3] = np.clip(enriched * 255, 0, 255)
    return Image.fromarray(arr.astype(np.uint8), 'RGBA')


def save(image: Image.Image, name: str) -> dict:
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / name
    image.save(path, 'WEBP', lossless=True)
    return {'path': str(path.relative_to(ROOT)), 'size': list(image.size), 'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}


def build() -> dict:
    outputs = {}
    round_base = enrich_gold(resize_width(pad_transparent(key_magenta(SRC / 'round-base.png')), 128))
    outputs['round'] = save(round_base, 'stash-filter-round-gemini.webp')

    pill = enrich_gold(pad_transparent(key_magenta(SRC / 'pill-empty.png')))
    outputs['pill'] = save(resize_width(pill, 160), 'stash-filter-pill-empty-gemini.webp')

    for piece, out_name in [
        ('icon-all', 'stash-filter-icon-all-gemini.webp'),
        ('icon-equipment', 'stash-filter-icon-equipment-gemini.webp'),
        ('icon-consumable', 'stash-filter-icon-consumable-gemini.webp'),
    ]:
        icon = square_layer(key_magenta(SRC / f'{piece}.png'), 96)
        outputs[piece] = save(icon, out_name)

    # Durable visual reference, not used at runtime: it contains baked English text.
    ref = resize_width(key_magenta(SRC / 'all-pill-reference.png'), 320)
    ref_out = SRC / 'all-pill-reference-keyed.png'
    ref.save(ref_out, 'PNG')
    outputs['all-pill-reference'] = {
        'path': str(ref_out.relative_to(ROOT)),
        'size': list(ref.size),
        'sha256': hashlib.sha256(ref_out.read_bytes()).hexdigest(),
        'runtime': False,
    }

    manifest = SRC / 'build-manifest.json'
    manifest.write_text(json.dumps(outputs, indent=2))
    return outputs


if __name__ == '__main__':
    print(json.dumps(build(), indent=2))

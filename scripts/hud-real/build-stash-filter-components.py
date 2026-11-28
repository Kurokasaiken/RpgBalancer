#!/usr/bin/env python3
"""Build empty stash filter components from the Director Events reference.

The reference components have baked icons/text. We preserve their painted gold
frames, replace only the interior with a deterministic emerald enamel gradient,
and leave live DOM text/icons to the runtime component (i18n invariant).
"""
from pathlib import Path
import hashlib, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-filter-components-2026-11-27.jpg'
OUTDIR = ROOT / 'public/assets/ui/hud-real/controls'
PROV = ROOT / '.mw/specs/hud-real/refs/plan137-stash-filter-components-provenance.json'
ROUND_BOX = (318, 169, 368, 219)  # 50×50, first round filter frame
PILL_BOX = (212, 168, 305, 221)   # 93×53, All pill frame


def lerp_stops(y: float) -> np.ndarray:
    stops = [
        (0.00, np.array([42, 145, 119], dtype=np.float32)),
        (0.28, np.array([13, 108, 84], dtype=np.float32)),
        (0.66, np.array([4, 82, 60], dtype=np.float32)),
        (1.00, np.array([2, 52, 36], dtype=np.float32)),
    ]
    for i in range(len(stops) - 1):
        y0, c0 = stops[i]
        y1, c1 = stops[i + 1]
        if y <= y1:
            t = 0 if y1 == y0 else (y - y0) / (y1 - y0)
            return c0 * (1 - t) + c1 * t
    return stops[-1][1]


def enamel(shape, seed=137):
    h, w = shape
    yy, xx = np.mgrid[0:h, 0:w]
    out = np.zeros((h, w, 3), dtype=np.float32)
    for y in range(h):
        out[y, :, :] = lerp_stops(y / max(1, h - 1))
    # Broad top-centre enamel light and darker lower/inner edge.
    nx = xx / max(1, w - 1)
    ny = yy / max(1, h - 1)
    highlight = np.exp(-(((nx - 0.50) / 0.62) ** 2 + ((ny - 0.05) / 0.44) ** 2))
    out += highlight[..., None] * np.array([22, 52, 36], dtype=np.float32)
    low_shadow = np.clip((ny - 0.58) / 0.42, 0, 1) ** 1.4
    out -= low_shadow[..., None] * np.array([0, 24, 17], dtype=np.float32)
    # Deterministic low-frequency painterly variation, intentionally subtle.
    rng = np.random.default_rng(seed)
    coarse = rng.normal(0, 1, (6, 10)).astype(np.float32)
    tex = np.array(Image.fromarray(((coarse - coarse.min()) / max(1e-6, np.ptp(coarse)) * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC), dtype=np.float32) / 255.0
    out += (tex[..., None] - 0.5) * np.array([0, 9, 7], dtype=np.float32)
    return np.clip(out, 0, 255)


def radial_alpha(size, radius, feather=0.75):
    yy, xx = np.mgrid[0:size, 0:size]
    centre = (size - 1) / 2
    r = np.sqrt((xx - centre) ** 2 + (yy - centre) ** 2)
    a = np.clip((radius - r) / feather + 0.5, 0, 1)
    return Image.fromarray(np.round(a * 255).astype(np.uint8), 'L')


def rounded_mask(shape, box, radius, blur=0.7):
    h, w = shape
    m = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rounded_rectangle(box, radius=radius, fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(blur)), dtype=np.float32) / 255.0


def save(arr, alpha, path):
    rgba = np.dstack([np.clip(arr, 0, 255).astype(np.uint8), np.array(alpha, dtype=np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(path, 'WEBP', quality=100, method=6)


def main() -> None:
    im = Image.open(SRC).convert('RGB')
    OUTDIR.mkdir(parents=True, exist_ok=True)
    outputs = {}

    # Round: replace only the inner enamel disc; preserve the painted gold annulus.
    round_src = np.array(im.crop(ROUND_BOX), dtype=np.float32)
    size = round_src.shape[0]
    yy, xx = np.mgrid[0:size, 0:size]
    centre = (size - 1) / 2
    rr = np.sqrt((xx - centre) ** 2 + (yy - centre) ** 2)
    inner = np.clip((18.2 - rr) / 1.1 + 0.5, 0, 1)[..., None]
    round_en = enamel((size, size), seed=137)
    round_rgb = round_src * (1 - inner) + round_en * inner
    round_alpha = radial_alpha(size, 24.2)
    round_out = OUTDIR / 'events-filter-pillround-empty.webp'
    save(round_rgb, round_alpha, round_out)

    # Pill: preserve the painted gold capsule; replace the inner enamel field.
    pill_src = np.array(im.crop(PILL_BOX), dtype=np.float32)
    h, w = pill_src.shape[:2]
    pill_inner = rounded_mask((h, w), (10, 7, w - 10, h - 8), 15, blur=0.9)[..., None]
    pill_en = enamel((h, w), seed=138)
    pill_rgb = pill_src * (1 - pill_inner) + pill_en * pill_inner
    pill_alpha_img = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(pill_alpha_img)
    d.rounded_rectangle((2, 2, w - 3, h - 3), radius=(h - 4) // 2, fill=255)
    pill_alpha = pill_alpha_img.filter(ImageFilter.GaussianBlur(0.55))
    pill_out = OUTDIR / 'events-filter-pill-empty.webp'
    save(pill_rgb, pill_alpha, pill_out)

    for path in [round_out, pill_out]:
        outputs[path.name] = {
            'artifact': str(path.relative_to(ROOT)),
            'sha256': hashlib.sha256(path.read_bytes()).hexdigest(),
            'source': str(SRC.relative_to(ROOT)),
        }
    PROV.parent.mkdir(parents=True, exist_ok=True)
    PROV.write_text(json.dumps({
        'recipe': 'events-filter-components-empty-v1',
        'note': 'painted gold frames preserved; interiors rebuilt as deterministic empty emerald enamel so runtime icons/text stay live and localizable',
        'roundBox': ROUND_BOX,
        'pillBox': PILL_BOX,
        'outputs': outputs,
    }, indent=2) + '\n')
    print(json.dumps({k: v['sha256'][:12] for k, v in outputs.items()}))

if __name__ == '__main__':
    main()

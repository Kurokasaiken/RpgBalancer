#!/usr/bin/env python3
"""PLAN-135 / R-394 offline visual fork: sparse open-sea landmarks.

Paintovers only, composited from the existing painted map itself. No canonical
pack, masks, runtime, POI or gameplay data are touched. The output is a decision
artifact for Director ruling, not a production candidate.
"""
import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v9/candidate.png'
OUTDIR = ROOT / 'test-results/plan135-pieces/open-sea-exploration'

# Tight donor crops in v9 candidate coordinates. Only existing painted material.
DONORS = {
    'green-stack-south': (450, 1260, 610, 1395),
    'vegetated-island-west': (500, 640, 650, 810),
    'round-stack-east': (2387, 1042, 2458, 1130),
    'spike-stack-west': (135, 590, 220, 705),
}

# Conservative placement after two annotated collision checks.
REEFS = [
    {'id': 'R1-west-channel', 'donor': 'round-stack-east', 'xy': (625, 610), 'scale': 0.44, 'rotate': 10.0, 'flip': False, 'opacity': 0.92, 'halo': False},
    {'id': 'R2-east-basin', 'donor': 'spike-stack-west', 'xy': (2325, 735), 'scale': 0.34, 'rotate': -7.0, 'flip': True, 'opacity': 0.90, 'halo': False},
    {'id': 'R3-south-channel', 'donor': 'round-stack-east', 'xy': (1090, 1180), 'scale': 0.31, 'rotate': -14.0, 'flip': True, 'opacity': 0.88, 'halo': False},
]
LATENT = [
    {'id': 'L1-lighthouse-rock', 'kind': 'lighthouse', 'donor': 'green-stack-south', 'xy': (675, 1035), 'scale': 0.54, 'rotate': -4.0, 'flip': False, 'opacity': 1.0, 'halo': True},
    {'id': 'L2-east-micro-island', 'kind': 'island', 'donor': 'vegetated-island-west', 'xy': (2320, 930), 'scale': 0.45, 'rotate': 4.0, 'flip': True, 'opacity': 1.0, 'halo': True},
]


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def nonwater_mask(rgb):
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    h, s, v = cv2.split(hsv)
    # Painted sea is overwhelmingly cyan/blue. Keep earth/green/rock/foam/dark stone.
    mask = ((((h < 76) & (s > 35)) | ((s < 85) & (v > 125)) | ((v < 75) & (s > 25))).astype(np.uint8) * 255)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # Fill enclosed holes: these are mostly dark rock shadow, not sea.
    ff = mask.copy()
    flood = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
    cv2.floodFill(ff, flood, (0, 0), 128)
    holes = (ff != 128) & (mask == 0)
    mask[holes] = 255
    # Drop isolated specks while retaining small reef fragments.
    n, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), 8)
    clean = np.zeros_like(mask)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= 6:
            clean[labels == i] = 255
    return clean


def extract_sprite(src, bbox, name=None):
    x0, y0, x1, y1 = bbox
    rgb = src[y0:y1, x0:x1].copy()
    mask = nonwater_mask(rgb)
    # The tiny sea-stack donors sit next to larger cliff masses in the source painting.
    # Trim those border masses away; the fork is a mockup, not a general-purpose extractor.
    if name == 'round-stack-east':
        mask[:, 63:] = 0
    elif name == 'spike-stack-west':
        mask[:18, :] = 0
    elif name == 'vegetated-island-west':
        n, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), 8)
        if n > 1:
            largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
            mask = ((labels == largest).astype(np.uint8) * 255)
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        raise ValueError(f'empty donor mask for {bbox}')
    pad = 7
    tx0, tx1 = max(0, xs.min() - pad), min(mask.shape[1], xs.max() + pad + 1)
    ty0, ty1 = max(0, ys.min() - pad), min(mask.shape[0], ys.max() + pad + 1)
    rgb = rgb[ty0:ty1, tx0:tx1]
    mask = mask[ty0:ty1, tx0:tx1].astype(np.float32) / 255.0
    mask = cv2.GaussianBlur(mask, (0, 0), 0.9)
    return rgb, np.clip(mask, 0, 1)


def transform_sprite(rgb, alpha, scale, rotate, flip):
    rgba = np.dstack([rgb, (alpha * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA')
    if flip:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if abs(scale - 1.0) > 1e-3:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
    if abs(rotate) > 1e-3:
        im = im.rotate(rotate, resample=Image.Resampling.BICUBIC, expand=True)
    arr = np.array(im).astype(np.float32)
    return arr[..., :3], arr[..., 3] / 255.0


def blend(base, color, alpha):
    a = np.clip(alpha, 0, 1)[..., None]
    col = np.array(color, dtype=np.float32)
    base[:] = base * (1 - a) + col * a


def paste_sprite(base, rgb, alpha, xy, opacity=1.0, halo=True, foam=True, seed=0):
    x, y = xy
    h, w = alpha.shape
    x0, y0 = round(x - w / 2), round(y - h / 2)
    canvas_alpha = np.zeros(base.shape[:2], np.float32)
    canvas_rgb = np.zeros_like(base)
    xs0, ys0 = max(0, x0), max(0, y0)
    xs1, ys1 = min(base.shape[1], x0 + w), min(base.shape[0], y0 + h)
    if xs1 <= xs0 or ys1 <= ys0:
        return
    sx0, sy0 = xs0 - x0, ys0 - y0
    sx1, sy1 = sx0 + (xs1 - xs0), sy0 + (ys1 - ys0)
    sub_alpha = alpha[sy0:sy1, sx0:sx1] * opacity
    canvas_alpha[ys0:ys1, xs0:xs1] = sub_alpha
    canvas_rgb[ys0:ys1, xs0:xs1] = rgb[sy0:sy1, sx0:sx1]

    if halo:
        dil = cv2.dilate((canvas_alpha > 0.03).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 21))).astype(np.float32)
        dil = cv2.GaussianBlur(dil, (0, 0), 5.5)
        shallow = np.clip(dil * 0.30 - canvas_alpha * 0.25, 0, 0.22)
        # Bright turquoise shelf, deliberately weak: integration, not a painted lagoon.
        blend(base, (64, 199, 192), shallow)
        shadow_mask = np.roll(np.roll(dil, 4, axis=0), 3, axis=1)
        blend(base, (0, 45, 70), np.clip(shadow_mask * 0.08, 0, 0.08))

    if foam:
        edge = cv2.dilate((canvas_alpha > 0.05).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 9))).astype(np.float32)
        inner = cv2.dilate((canvas_alpha > 0.05).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 3))).astype(np.float32)
        band = np.clip(edge - inner, 0, 1)
        rng = np.random.default_rng(seed)
        noise = rng.random(base.shape[:2]).astype(np.float32)
        noise = cv2.GaussianBlur(noise, (0, 0), 2.0)
        foam_alpha = band * np.clip((noise - 0.48) * 1.8, 0, 0.32)
        blend(base, (210, 244, 242), foam_alpha)

    a = canvas_alpha[..., None]
    base[:] = base * (1 - a) + canvas_rgb * a


def draw_lighthouse(base, center, seed=1):
    """Small daytime stone lighthouse, painterly enough for a fork mockup."""
    x, y = center
    scale = 3
    W, H = 180, 180
    im = Image.new('RGBA', (W * scale, H * scale), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, 'RGBA')

    def S(v): return int(round(v * scale))
    # Local origin at rock-top contact. Tower slightly right of the sea-stack crown.
    ox, oy = 92 * scale, 128 * scale
    rng = np.random.default_rng(seed)

    def poly(points, fill):
        d.polygon([(S(px), S(py)) for px, py in points], fill=fill)

    # Contact shadow and small stone footing.
    d.ellipse((S(78), S(119), S(108), S(134)), fill=(8, 22, 28, 72))
    poly([(82, 122), (103, 122), (100, 129), (84, 129)], (78, 67, 58, 185))
    # Tapered stone shaft, split into shade/body/highlight so it does not read flat.
    poly([(84, 121), (101, 121), (98, 95), (87, 95)], (142, 127, 108, 242))
    poly([(84, 121), (92, 121), (91, 95), (87, 95)], (91, 79, 71, 175))
    poly([(94, 121), (101, 121), (98, 95), (94, 95)], (190, 171, 137, 150))
    # Irregular stone joints.
    for yy, alpha in [(101, 72), (109, 68), (117, 62)]:
        d.line((S(86), S(yy), S(99), S(yy + rng.uniform(-0.8, 0.8))), fill=(67, 58, 52, alpha), width=S(0.65))
    for _ in range(35):
        px = rng.uniform(86, 99); py = rng.uniform(97, 120)
        val = int(rng.uniform(95, 185))
        d.point((S(px), S(py)), fill=(val, max(65, val - 20), max(50, val - 40), int(rng.uniform(45, 100))))
    # Gallery, lantern room, roof and warm daytime glint. No beam: beam is a later phase.
    poly([(86, 95), (99, 95), (102, 90), (83, 90)], (76, 63, 58, 245))
    poly([(87, 90), (98, 90), (97, 84), (88, 84)], (48, 55, 61, 245))
    d.rectangle((S(90), S(85), S(95), S(89)), fill=(219, 151, 73, 190))
    poly([(86, 84), (99, 84), (96, 78), (89, 78)], (96, 51, 43, 248))
    poly([(89, 78), (96, 78), (93, 73), (92, 73)], (72, 45, 44, 250))
    # Sparse edge texture/foam-like paint grain on the tower silhouette.
    for _ in range(18):
        py = rng.uniform(95, 121)
        side = -1 if rng.random() < 0.5 else 1
        px = 85 + (py - 95) * 0.12 if side < 0 else 100 - (py - 95) * 0.09
        d.line((S(px), S(py), S(px + side * rng.uniform(0.3, 1.0)), S(py + rng.uniform(-0.6, 0.6))),
               fill=(227, 210, 170, int(rng.uniform(35, 75))), width=max(1, S(0.45)))

    im = im.resize((W, H), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(0.18))
    arr = np.array(im).astype(np.float32)
    # Paste local overlay with center tuned so the footing sits on the rock crown.
    x0, y0 = round(x - 92), round(y - 128)
    h, w = arr.shape[:2]
    xs0, ys0 = max(0, x0), max(0, y0)
    xs1, ys1 = min(base.shape[1], x0 + w), min(base.shape[0], y0 + h)
    sx0, sy0 = xs0 - x0, ys0 - y0
    sub = arr[sy0:sy0 + (ys1 - ys0), sx0:sx0 + (xs1 - xs0)]
    a = (sub[..., 3] / 255.0)[..., None]
    base[ys0:ys1, xs0:xs1] = base[ys0:ys1, xs0:xs1] * (1 - a) + sub[..., :3] * a


def label_cell(img, title, subtitle):
    d = ImageDraw.Draw(img, 'RGBA')
    d.rectangle((0, 0, img.width, 54), fill=(5, 20, 28, 235))
    d.text((18, 8), title, fill=(255, 232, 178, 255))
    d.text((18, 32), subtitle, fill=(168, 218, 220, 255))
    return img


def make_full_board(paths, out):
    cell_w = 1120
    label_h = 54
    ims = []
    for p, title, subtitle in paths:
        im = Image.open(p).convert('RGB')
        im.thumbnail((cell_w, 640), Image.Resampling.LANCZOS)
        cell = Image.new('RGB', (cell_w, im.height + label_h), (5, 20, 28))
        cell.paste(im, (0, label_h))
        label_cell(cell, title, subtitle)
        ims.append(cell)
    # Fourth cell: concise legend/contract, not another manipulated variant.
    legend = Image.new('RGB', (cell_w, ims[0].height), (5, 20, 28))
    d = ImageDraw.Draw(legend, 'RGBA')
    label_cell(legend, 'LEGENDA / CONTRACT', 'due classi visive, nessun affordance UI')
    lines = [
        'A = baseline v9, mare pulito',
        'B = + tre reef/scogli piccoli, decorativi',
        'C = B + faro-roccia SW + micro-isola E',
        '',
        'I reef devono restare geografia minore:',
        'non devono leggere come POI cliccabili.',
        '',
        'I due luoghi latenti sono più memorabili,',
        'ma restano dipinti: niente medaglione,',
        'niente alone, niente stato bloccato/velato.',
        '',
        'Nessuna nave cotta. Nessuna integrazione.',
    ]
    yy = 88
    for line in lines:
        d.text((28, yy), line, fill=(224, 218, 190, 255) if line else (0, 0, 0, 0))
        yy += 34
    ims.append(legend)
    h = max(im.height for im in ims)
    board = Image.new('RGB', (cell_w * 2, h * 2), (5, 20, 28))
    for i, im in enumerate(ims):
        board.paste(im, ((i % 2) * cell_w, (i // 2) * h))
    board.save(out)


def crop_box(src, box, target_w=1040):
    im = src.crop(box)
    scale = target_w / im.width
    return im.resize((target_w, round(im.height * scale)), Image.Resampling.LANCZOS)


def make_detail_board(a_path, c_path, out):
    a = Image.open(a_path).convert('RGB')
    c = Image.open(c_path).convert('RGB')
    west = (390, 900, 1120, 1310)
    east = (2000, 610, 2730, 1020)
    cells = [
        (crop_box(a, west), 'A — baseline, canale SW'),
        (crop_box(c, west), 'C — faro-roccia + reef S'),
        (crop_box(a, east), 'A — baseline, bacino E'),
        (crop_box(c, east), 'C — micro-isola + reef E'),
    ]
    label_h = 48
    w = max(im.width for im, _ in cells)
    h = max(im.height for im, _ in cells) + label_h
    board = Image.new('RGB', (w * 2, h * 2), (5, 20, 28))
    for i, (im, title) in enumerate(cells):
        cell = Image.new('RGB', (w, h), (5, 20, 28))
        cell.paste(im, (0, label_h))
        d = ImageDraw.Draw(cell, 'RGBA')
        d.rectangle((0, 0, w, label_h), fill=(5, 20, 28, 235))
        d.text((18, 13), title, fill=(255, 232, 178, 255))
        board.paste(cell, ((i % 2) * w, (i // 2) * h))
    board.save(out)


def build():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out-dir', default=str(OUTDIR))
    args = ap.parse_args()
    outdir = Path(args.out_dir)
    outdir.mkdir(parents=True, exist_ok=True)

    base0 = np.array(Image.open(BASE).convert('RGB')).astype(np.float32)
    sprites = {name: extract_sprite(base0.astype(np.uint8), box, name) for name, box in DONORS.items()}

    a_path = outdir / 'fork-open-sea-A-baseline.png'
    b_path = outdir / 'fork-open-sea-B-reefs.png'
    c_path = outdir / 'fork-open-sea-C-latent-landmarks.png'
    Image.fromarray(base0.astype(np.uint8)).save(a_path)

    b = base0.copy()
    for i, spec in enumerate(REEFS):
        rgb, alpha = transform_sprite(*sprites[spec['donor']], spec['scale'], spec['rotate'], spec['flip'])
        paste_sprite(b, rgb, alpha, spec['xy'], spec['opacity'], halo=spec.get('halo', True), foam=True, seed=100 + i)
    Image.fromarray(np.clip(b, 0, 255).astype(np.uint8)).save(b_path)

    c = b.copy()
    for i, spec in enumerate(LATENT):
        rgb, alpha = transform_sprite(*sprites[spec['donor']], spec['scale'], spec['rotate'], spec['flip'])
        paste_sprite(c, rgb, alpha, spec['xy'], spec['opacity'], halo=spec.get('halo', True), foam=True, seed=200 + i)
        if spec['kind'] == 'lighthouse':
            draw_lighthouse(c, spec['xy'], seed=300 + i)
    Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)).save(c_path)

    full_board = outdir / 'board-open-sea-fork-2x2.png'
    detail_board = outdir / 'board-open-sea-fork-detail-2x2.png'
    make_full_board([
        (a_path, 'A — MARE PULITO', 'baseline v9; nessun nuovo oggetto'),
        (b_path, 'B — REEF SPARSI', '3 piccoli reef decorativi; nessun luogo latente'),
        (c_path, 'C — REEF + LUOGHI LATENTI', 'faro-roccia SW + micro-isola E; geografia dipinta, no affordance'),
    ], full_board)
    make_detail_board(a_path, c_path, detail_board)

    meta = {
        'schema': 'plan135-open-sea-landmark-fork/v1',
        'base': str(BASE.relative_to(ROOT)),
        'donors': DONORS,
        'reefs': REEFS,
        'latent': LATENT,
        'outputs': {},
    }
    for key, p in [('A', a_path), ('B', b_path), ('C', c_path), ('fullBoard', full_board), ('detailBoard', detail_board)]:
        meta['outputs'][key] = {'path': str(p.relative_to(ROOT)), 'sha256': sha256(p)}
    meta_path = outdir / 'open-sea-landmark-fork-manifest.json'
    meta_path.write_text(json.dumps(meta, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps(meta['outputs'], indent=2))


if __name__ == '__main__':
    build()

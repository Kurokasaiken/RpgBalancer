#!/usr/bin/env python3
"""PLAN-139 T3: composite the deterministic reef layer over candidate v10 islandfix+snowcap offline."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_BASE = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix-snowcap/candidate.png'
DEFAULT_LAYER = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/layer-open-sea-reefs.png'
DEFAULT_MANIFEST = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-build-manifest.json'
DEFAULT_OUT = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v2-v10snow'
EXPECTED_BASE = '8998284ba9803aa8d9c6d296070f1866eb3d48d02940f1056b7f0772311cfbde'
EXPECTED_LAYER = 'b280c543a714f47b629d03748bbbb47f5587fc76c628264e33eb6ff72f6d737a'


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def font(size: int, bold=False):
    candidates = [
        '/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf',
        '/System/Library/Fonts/Helvetica.ttc',
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except Exception:
            pass
    return ImageFont.load_default()


def composite(base: Image.Image, layer: Image.Image) -> Image.Image:
    out = base.convert('RGBA')
    out.alpha_composite(layer.convert('RGBA'))
    return out.convert('RGB')


def draw_full_board(base: Image.Image, comp: Image.Image, diff_vis: Image.Image, out_path: Path):
    cw, ch = 760, 470
    label_h = 44
    cell_h = ch + label_h + 44
    board = Image.new('RGB', (cw * 2, cell_h * 2), (5, 24, 32))
    d = ImageDraw.Draw(board)
    f_title = font(21, True)
    f_small = font(14)
    items = [
        ('1 baseline candidate', base, 'mare approvato come backing; nessun reef produzione'),
        ('2 composite reef', comp, 'tre placement approvati; nessun POI/affordance'),
        ('3 diff amplificata ×5', diff_vis, 'il diff deve restare confinato ai footprint/effetti'),
    ]
    for i, (title, im, note) in enumerate(items):
        x = (i % 2) * cw
        y = (i // 2) * cell_h
        thumb = im.copy()
        thumb.thumbnail((cw, ch), Image.Resampling.LANCZOS)
        px = x + (cw - thumb.width) // 2
        py = y + label_h + (ch - thumb.height) // 2
        d.rectangle((x, y, x+cw-1, y+cell_h-1), outline=(38,92,104), width=2)
        d.text((x+14, y+10), title, font=f_title, fill=(225,244,240))
        board.paste(thumb, (px, py))
        d.text((x+14, y+cell_h-24), note, font=f_small, fill=(199,220,216))
    x, y = cw, cell_h
    d.rectangle((x, y, x+cw-1, y+cell_h-1), outline=(38,92,104), width=2)
    d.text((x+14, y+10), '4 gate visivo', font=f_title, fill=(225,244,240))
    lines = [
        'Controllare a occhio:',
        '• i reef sembrano geografia dipinta, non sticker?',
        '• la micro-isola latente è memorabile ma non cliccabile?',
        '• lo sea stack est non legge come POI/faro?',
        '• halo/foam aiutano o sembrano effetto procedurale?',
        '',
        'Nessuna integrazione runtime/pack/maschere in questo output.',
    ]
    for li, line in enumerate(lines):
        d.text((x+20, y+58+li*30), line, font=f_small, fill=(199,220,216))
    board.save(out_path, quality=95)


def crop_center(im: Image.Image, cx: int, cy: int, w: int, h: int) -> Image.Image:
    return im.crop((round(cx-w/2), round(cy-h/2), round(cx+w/2), round(cy+h/2)))


def draw_detail_board(base: Image.Image, comp: Image.Image, entries: list[dict], out_path: Path):
    cw, ch = 360, 260
    label_h = 34
    rows = [
        ('ovest-north reef', entries[0]),
        ('ovest-south islet', entries[1]),
        ('east sea stack', entries[2]),
    ]
    cols = ['baseline', 'composite', 'diff ×5']
    board = Image.new('RGB', (cw*3, (ch+label_h)*3+42), (5, 24, 32))
    d = ImageDraw.Draw(board)
    f_title = font(17, True)
    f_small = font(13)
    d.text((14, 10), 'PLAN-139 T3 detail 1:1 — baseline / composite / diff', font=f_title, fill=(225,244,240))
    for r, (name, e) in enumerate(rows):
        cx, cy = e['center']['x'], e['center']['y']
        b = crop_center(base, cx, cy, cw, ch)
        c = crop_center(comp, cx, cy, cw, ch)
        arr = np.clip(np.asarray(c, dtype=np.int16)-np.asarray(b, dtype=np.int16), -255, 255)
        vis = np.clip(np.abs(arr)*5, 0, 255).astype(np.uint8)
        dv = Image.fromarray(vis, 'RGB')
        for col, (ct, im) in enumerate(zip(cols, [b, c, dv])):
            x = col*cw
            y = 42+r*(ch+label_h)
            d.rectangle((x, y, x+cw-1, y+ch+label_h-1), outline=(38,92,104), width=1)
            d.text((x+10, y+7), f'{name} — {ct}', font=f_small, fill=(210,232,228))
            board.paste(im, (x, y+label_h))
    board.save(out_path, quality=95)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--base', type=Path, default=DEFAULT_BASE)
    parser.add_argument('--layer', type=Path, default=DEFAULT_LAYER)
    parser.add_argument('--manifest', type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument('--out-dir', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--expected-base-sha', default=EXPECTED_BASE)
    parser.add_argument('--expected-layer-sha', default=EXPECTED_LAYER)
    args = parser.parse_args()
    BASE = args.base if args.base.is_absolute() else ROOT / args.base
    LAYER = args.layer if args.layer.is_absolute() else ROOT / args.layer
    MANIFEST = args.manifest if args.manifest.is_absolute() else ROOT / args.manifest
    OUT = args.out_dir if args.out_dir.is_absolute() else ROOT / args.out_dir
    OUT.mkdir(parents=True, exist_ok=True)
    if sha256(BASE) != args.expected_base_sha:
        raise SystemExit('baseline candidate hash mismatch')
    if sha256(LAYER) != args.expected_layer_sha:
        raise SystemExit('reef layer hash mismatch: rebuild layer or update composite contract')
    base = Image.open(BASE).convert('RGB')
    layer = Image.open(LAYER).convert('RGBA')
    comp = composite(base, layer)
    candidate_path = OUT / 'candidate.png'
    comp.save(candidate_path, quality=95)

    b = np.asarray(base, dtype=np.int16)
    c = np.asarray(comp, dtype=np.int16)
    diff = np.abs(c-b).max(axis=2)
    alpha = np.asarray(layer)[..., 3]
    outside = (alpha == 0) & (diff > 0)
    ys, xs = np.where(diff > 0)
    bbox = [int(xs.min()), int(ys.min()), int(xs.max()+1), int(ys.max()+1)] if len(xs) else None
    diff_vis_arr = np.clip(diff.astype(np.float32)*5, 0, 255).astype(np.uint8)
    diff_vis = Image.merge('RGB', tuple(Image.fromarray(diff_vis_arr) for _ in range(3)))
    report = {
        'schema': 'open-sea-reefs-composite/v1',
        'inputs': {
            'baseline': {'path': str(BASE.relative_to(ROOT)), 'sha256': sha256(BASE)},
            'layer': {'path': str(LAYER.relative_to(ROOT)), 'sha256': sha256(LAYER)},
            'buildManifest': {'path': str(MANIFEST.relative_to(ROOT)), 'sha256': sha256(MANIFEST)},
        },
        'diff': {
            'changedPixels': int((diff > 0).sum()),
            'outsideLayerAlphaChangedPixels': int(outside.sum()),
            'bbox': bbox,
            'maxChannelDiff': int(diff.max()),
            'meanChannelDiffOnChanged': round(float(diff[diff > 0].mean()), 4) if (diff > 0).any() else 0.0,
        },
        'outputs': {'candidate': {'path': str(candidate_path.relative_to(ROOT)), 'sha256': sha256(candidate_path)}},
    }
    report_path = OUT / 'composite-diff-report.json'
    report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False)+'\n')

    manifest = json.loads(MANIFEST.read_text())
    entries = [{'center': f['center'], 'id': f.get('sourcePlacementId') or f.get('placementId')} for f in manifest['fragments']]
    full_board = OUT / 'board-open-sea-reefs-full-2x2.png'
    detail_board = OUT / 'board-open-sea-reefs-detail-3x3.png'
    draw_full_board(base, comp, diff_vis, full_board)
    draw_detail_board(base, comp, entries, detail_board)
    print(json.dumps({'candidate': str(candidate_path), 'report': str(report_path), 'fullBoard': str(full_board), 'detailBoard': str(detail_board), 'diff': report['diff']}, indent=2))
    return 0 if report['diff']['outsideLayerAlphaChangedPixels'] == 0 else 1


if __name__ == '__main__':
    raise SystemExit(main())

#!/usr/bin/env python3
"""Validate PLAN-135 pieces candidates without touching canonical mappa2 assets."""
import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CANONICAL_INPUTS = [
    'public/assets/world/mappa2/base/layers/base_flat.webp',
    'public/assets/world/mappa2/base/layers/Mare.webp',
    'public/assets/world/mappa2/base/layers/Foreground.webp',
    'public/assets/world/mappa2/base/masks/land_mask.webp',
    'public/assets/world/mappa2/base/masks/sea_mask.webp',
]
REQUIRED_OUTPUTS = [
    'candidate.png',
    'original-same-layers.png',
    'layer-sea-backing.png',
    'layer-continent.png',
    'layer-left-corner.png',
    'layer-right-corner.png',
    'layer-foreground-left-corner.png',
    'layer-foreground-right-corner.png',
    'land-out.png',
    'candidate-meta.json',
]
LAYER_ORDER = [
    'layer-continent.png',
    'layer-left-corner.png',
    'layer-right-corner.png',
    'layer-foreground-left-corner.png',
    'layer-foreground-right-corner.png',
]
HASHED_OUTPUTS = REQUIRED_OUTPUTS + [
    'diagnostic-owner.png',
    'diagnostic-removal.png',
    'diagnostic-landmask-raw.png',
    'diagnostic-landmask-sanitized.png',
]


def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def fail(errors, msg):
    errors.append(msg)


def validate_basic(out_dir, errors):
    meta_path = out_dir / 'candidate-meta.json'
    for name in REQUIRED_OUTPUTS:
        if not (out_dir / name).exists():
            fail(errors, f'missing output: {name}')
    if errors:
        return None
    meta = json.loads(meta_path.read_text())
    if meta.get('schema') != 'mappa2-pieces-candidate/v2':
        fail(errors, f"unexpected schema: {meta.get('schema')}")
    if meta.get('manualPiece') is not None and not (out_dir / 'layer-manual-island.png').exists():
        fail(errors, 'missing output: layer-manual-island.png')
    if Path(out_dir).resolve().is_relative_to((ROOT / 'public/assets/world/mappa2/base').resolve()):
        fail(errors, 'candidate output is inside the canonical asset pack')
    for name in REQUIRED_OUTPUTS:
        if name.endswith('.png'):
            im = Image.open(out_dir / name)
            if im.size != (2752, 1536):
                fail(errors, f'{name}: unexpected size {im.size}')
    return meta


def validate_layers(out_dir, errors):
    backing = np.array(Image.open(out_dir / 'layer-sea-backing.png').convert('RGB')).astype(np.float32)
    out = backing.copy()
    layer_order = list(LAYER_ORDER)
    if (out_dir / 'layer-manual-island.png').exists():
        layer_order.insert(1, 'layer-manual-island.png')
    for name in layer_order:
        layer = np.array(Image.open(out_dir / name).convert('RGBA')).astype(np.float32)
        alpha = layer[..., 3:4] / 255.0
        out = out * (1 - alpha) + layer[..., :3] * alpha
    candidate = np.array(Image.open(out_dir / 'candidate.png').convert('RGB')).astype(np.float32)
    diff = np.abs(out - candidate)
    stats = {
        'meanAbs': round(float(diff.mean()), 5),
        'p99Abs': round(float(np.percentile(diff, 99)), 5),
        'maxAbs': round(float(diff.max()), 5),
    }
    if stats['meanAbs'] > 0.25 or stats['p99Abs'] > 2.0 or stats['maxAbs'] > 4.0:
        fail(errors, f'layer stack does not recompose candidate within tolerance: {stats}')
    return stats


def build_command(meta, target):
    backdrop = meta.get('backdrop', {})
    mid = backdrop.get('midDetail', {})
    cmd = [
        sys.executable,
        str(ROOT / 'scripts/plan135/build-mappa2-pieces-candidate.py'),
        '--out-dir', str(target),
        '--scale', str(meta.get('scale', 0.9)),
        '--corner-scale', str(meta.get('cornerScale', 1.0)),
        '--center-dy', str(meta.get('anchors', {}).get('continent', [0, 0, 0, 58])[3]),
        '--halo', str(meta.get('halo', 44)),
        '--removal-extra', str(meta.get('removalExtra', 22)),
        '--submerged-extra', str(meta.get('submergedExtra', 36)),
        '--feather', str(meta.get('feather', 22.0)),
        '--edge-taper', str(meta.get('edgeTaper', 120.0)),
        '--donor-margin', str(backdrop.get('donorMargin', 70)),
        '--detail-strength', str(backdrop.get('detailStrength', 0.75)),
        '--mid-strength', str(mid.get('strength', 0.35)),
    ]
    spatial = backdrop.get('spatialSea', {})
    if spatial.get('enabled'):
        cmd.extend([
            '--inner-shelf-strength', str(spatial.get('shelfStrength', 0.0)),
            '--inner-deep-strength', str(spatial.get('deepStrength', 0.0)),
            '--inner-broad-strength', str(spatial.get('broadStrength', 0.0)),
            '--inner-detail-boost', str(spatial.get('detailBoost', 0.0)),
        ])
    overrides = meta.get('manualContinentCentroids') or []
    if overrides:
        requested = ';'.join(f"{entry['requested'][0]},{entry['requested'][1]}" for entry in overrides)
        cmd.extend(['--continent-centroids', requested])
    manual_piece = meta.get('manualPiece')
    if manual_piece is not None:
        cmd.extend(['--manual-piece-centroid', f"{manual_piece['requested'][0]},{manual_piece['requested'][1]}"])
        cmd.extend(['--manual-piece-translate', f"{manual_piece['translate'][0]},{manual_piece['translate'][1]}"])
    if backdrop.get('donorLowfreq'):
        cmd.append('--donor-lowfreq')
    return cmd


def validate_determinism(meta, errors):
    canonical = {p: sha256(ROOT / p) for p in CANONICAL_INPUTS}
    run_hashes = []
    with tempfile.TemporaryDirectory(prefix='mappa2-v9-determinism-') as td:
        for idx in (1, 2):
            target = Path(td) / f'run{idx}'
            proc = subprocess.run(build_command(meta, target), cwd=ROOT, stdout=subprocess.PIPE,
                                  stderr=subprocess.STDOUT, text=True, timeout=180)
            if proc.returncode != 0:
                fail(errors, f'determinism rebuild {idx} failed:\n{proc.stdout[-2000:]}')
                return None
            hashed_outputs = list(HASHED_OUTPUTS)
            if meta.get('manualPiece') is not None:
                hashed_outputs.append('layer-manual-island.png')
            run_hashes.append({name: sha256(target / name) for name in hashed_outputs})
    for path, before in canonical.items():
        after = sha256(ROOT / path)
        if after != before:
            fail(errors, f'canonical input changed during validation: {path}')
    if run_hashes[0] != run_hashes[1]:
        changed = sorted(k for k in run_hashes[0] if run_hashes[0][k] != run_hashes[1].get(k))
        fail(errors, f'non-deterministic outputs: {changed}')
        return None
    return {'outputs': len(run_hashes[0]), 'sha256': run_hashes[0]}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('out_dir')
    ap.add_argument('--check-layers', action='store_true')
    ap.add_argument('--check-determinism', action='store_true')
    args = ap.parse_args()
    out_dir = (ROOT / args.out_dir).resolve() if not Path(args.out_dir).is_absolute() else Path(args.out_dir)
    errors = []
    meta = validate_basic(out_dir, errors)
    result = {'outDir': str(out_dir), 'errors': errors}
    if meta is not None:
        result['schema'] = meta.get('schema')
        result['backdrop'] = meta.get('backdrop', {})
    if args.check_layers and meta is not None:
        result['layers'] = validate_layers(out_dir, errors)
    if args.check_determinism and meta is not None:
        det = validate_determinism(meta, errors)
        if det is not None:
            result['determinism'] = {'outputs': det['outputs'], 'stable': True}
    result['ok'] = not errors
    print(json.dumps(result, indent=2, sort_keys=True))
    return 0 if not errors else 1


if __name__ == '__main__':
    raise SystemExit(main())

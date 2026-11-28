#!/usr/bin/env python3
"""PLAN-139 T2: build the deterministic open-sea reef RGBA layer.

Uses only donor material already present in the approved painted baseline. The Gemini G2
image is a placement/form reference only and is never sampled as production pixels.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CANDIDATE_DIR = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix-snowcap'
CATALOG = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json'
DEFAULT_OUT = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs'
CANVAS_W = 2752
CANVAS_H = 1536

EXPECTED = {
    'candidate': '8998284ba9803aa8d9c6d296070f1866eb3d48d02940f1056b7f0772311cfbde',
    'catalog': '621ff66f528141dfdad2424913a0c93972d4c96a5361775748753f63975c1dba',
}

DONORS = {
    'green-stack-south': (450, 1260, 610, 1395),
    'vegetated-island-west': (500, 640, 650, 810),
    'nw-micro-islet-full': (365, 78, 455, 165),
    'round-stack-east': (2387, 1042, 2458, 1130),
    'spike-stack-west': (135, 590, 220, 705),
}

FRAGMENTS = {
    'osr-west-north-reef': {
        'donor': 'round-stack-east', 'scale': 0.90, 'rotate': 10.0, 'flip': False,
        'opacity': 0.88, 'seed': 4201, 'haloStrength': 0.18, 'foamStrength': 0.24,
        'gradeStrength': 0.055,
    },
    'osr-west-south-islet': {
        'donor': 'nw-micro-islet-full', 'scale': 0.86, 'rotate': 5.0, 'flip': True,
        'opacity': 0.96, 'seed': 4202, 'haloStrength': 0.24, 'foamStrength': 0.22,
        'gradeStrength': 0.035,
    },
    'osr-east-sea-stack': {
        'donor': 'spike-stack-west', 'scale': 0.68, 'rotate': -7.0, 'flip': True,
        'opacity': 0.86, 'seed': 4203, 'haloStrength': 0.16, 'foamStrength': 0.25,
        'gradeStrength': 0.070,
    },
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def nonwater_mask(rgb: np.ndarray) -> np.ndarray:
    rgb_u = np.clip(rgb, 0, 255).astype(np.uint8)
    hsv = cv2.cvtColor(rgb_u, cv2.COLOR_RGB2HSV)
    h, s, v = cv2.split(hsv)
    mask = ((((h < 76) & (s > 35)) | ((s < 85) & (v > 125)) | ((v < 75) & (s > 25))).astype(np.uint8) * 255)
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    ff = mask.copy()
    flood = np.zeros((ff.shape[0] + 2, ff.shape[1] + 2), np.uint8)
    cv2.floodFill(ff, flood, (0, 0), 128)
    holes = (ff != 128) & (mask == 0)
    mask[holes] = 255
    n, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), 8)
    clean = np.zeros_like(mask)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] >= 18:
            clean[labels == i] = 255
    return clean


def extract_sprite(src: np.ndarray, bbox: tuple[int, int, int, int], name: str) -> tuple[np.ndarray, np.ndarray]:
    x0, y0, x1, y1 = bbox
    rgb = src[y0:y1, x0:x1].copy()
    mask = nonwater_mask(rgb)
    if name == 'round-stack-east':
        mask[:, 63:] = 0
    elif name == 'spike-stack-west':
        mask[:18, :] = 0
    elif name in {'vegetated-island-west', 'nw-micro-islet-full', 'round-stack-east'}:
        n, labels, stats, _ = cv2.connectedComponentsWithStats((mask > 0).astype(np.uint8), 8)
        if n > 1:
            largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
            mask = ((labels == largest).astype(np.uint8) * 255)
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        raise ValueError(f'empty donor mask for {name}')
    pad = 7
    tx0, tx1 = max(0, xs.min() - pad), min(mask.shape[1], xs.max() + pad + 1)
    ty0, ty1 = max(0, ys.min() - pad), min(mask.shape[0], ys.max() + pad + 1)
    rgb = rgb[ty0:ty1, tx0:tx1]
    mask = mask[ty0:ty1, tx0:tx1].astype(np.float32) / 255.0
    mask = cv2.GaussianBlur(mask, (0, 0), 0.9)
    rgb_u = np.clip(rgb, 0, 255).astype(np.uint8)
    hsv = cv2.cvtColor(rgb_u, cv2.COLOR_RGB2HSV)
    h, s, v = cv2.split(hsv)
    cyan_foam = (h >= 82) & (h <= 112) & (s < 150) & (v > 125)
    mask[cyan_foam] *= 0.48
    return rgb, np.clip(mask, 0, 1)


def transform_sprite(rgb: np.ndarray, alpha: np.ndarray, scale: float, rotate: float, flip: bool) -> tuple[np.ndarray, np.ndarray]:
    rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    im = Image.fromarray(rgba, 'RGBA')
    if flip:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if abs(scale - 1.0) > 1e-3:
        im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.Resampling.LANCZOS)
    if abs(rotate) > 1e-3:
        im = im.rotate(rotate, resample=Image.Resampling.BICUBIC, expand=True)
    arr = np.array(im).astype(np.float32)
    out_alpha = arr[..., 3] / 255.0
    out_alpha[out_alpha < 0.055] = 0.0
    out_alpha = cv2.GaussianBlur(out_alpha, (0, 0), 0.28)
    out_alpha[out_alpha < 0.025] = 0.0
    out_rgb = arr[..., :3]
    out_rgb[out_alpha <= 0.0] = 0.0
    return out_rgb, np.clip(out_alpha, 0, 1)


def compose_straight(dst_rgb: np.ndarray, dst_a: np.ndarray, src_rgb: np.ndarray, src_a: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    sa = np.clip(src_a, 0, 1)[..., None]
    da = np.clip(dst_a, 0, 1)[..., None]
    out_a = sa + da * (1.0 - sa)
    eps = 1e-6
    out_rgb = (src_rgb * sa + dst_rgb * da * (1.0 - sa)) / np.maximum(out_a, eps)
    out_rgb[out_a[..., 0] <= eps] = 0
    return out_rgb, out_a[..., 0]


def add_color(rgb: np.ndarray, alpha: np.ndarray, color: tuple[float, float, float], color_alpha: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    src_rgb = np.zeros_like(rgb)
    src_rgb[:] = np.array(color, np.float32)
    return compose_straight(rgb, alpha, src_rgb, color_alpha.astype(np.float32))


def ellipse_kernel(rx: int, ry: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rx + 1, 2 * ry + 1))


def local_sea_mean(base: np.ndarray, land: np.ndarray, center: dict, radius: int) -> np.ndarray:
    h, w = land.shape
    x, y = center['x'], center['y']
    yy, xx = np.mgrid[max(0, y-radius):min(h, y+radius+1), max(0, x-radius):min(w, x+radius+1)]
    dist = np.sqrt((xx - x) ** 2 + (yy - y) ** 2)
    region_land = land[max(0, y-radius):min(h, y+radius+1), max(0, x-radius):min(w, x+radius+1)]
    region = base[max(0, y-radius):min(h, y+radius+1), max(0, x-radius):min(w, x+radius+1)]
    sel = (dist > radius * 0.30) & (dist <= radius) & (region_land <= 128)
    if not sel.any():
        return np.array([12.0, 101.0, 124.0], np.float32)
    return region[sel].mean(axis=0).astype(np.float32)


def build_fragment(base: np.ndarray, land: np.ndarray, entry: dict, spec: dict, donor_rgb: np.ndarray, donor_alpha: np.ndarray) -> tuple[np.ndarray, np.ndarray, dict]:
    rgb, alpha = transform_sprite(donor_rgb, donor_alpha, spec['scale'], spec['rotate'], spec['flip'])
    sea_mean = local_sea_mean(base, land, entry['center'], entry['clearanceRadius'])
    grade = float(spec['gradeStrength'])
    rgb = rgb * (1.0 - grade) + sea_mean * grade
    sh, sw = alpha.shape
    pad = 74
    lw, lh = sw + pad * 2, sh + pad * 2
    x0, y0 = (lw - sw) // 2, (lh - sh) // 2

    core = np.zeros((lh, lw), np.float32)
    core_rgb = np.zeros((lh, lw, 3), np.float32)
    core[y0:y0+sh, x0:x0+sw] = alpha * float(spec['opacity'])
    core_rgb[y0:y0+sh, x0:x0+sw] = rgb
    solid = (core > 0.045).astype(np.uint8)

    shallow_src = cv2.dilate(solid, ellipse_kernel(22, 15)).astype(np.float32)
    shallow_src = cv2.GaussianBlur(shallow_src, (0, 0), 5.0)
    shallow_alpha = np.clip(shallow_src * spec['haloStrength'] - core * 0.10, 0, spec['haloStrength'])
    shallow_color = np.clip(sea_mean * 0.48 + np.array([64, 199, 192], np.float32) * 0.52 + np.array([0, 10, 6], np.float32), 0, 255)

    shadow_src = np.roll(np.roll(solid.astype(np.float32), 5, axis=0), 4, axis=1)
    shadow_src = cv2.GaussianBlur(shadow_src, (0, 0), 3.2)
    shadow_alpha = np.clip(shadow_src * 0.12 - core * 0.09, 0, 0.11)

    outer = cv2.dilate(solid, ellipse_kernel(8, 5)).astype(np.float32)
    inner = cv2.dilate(solid, ellipse_kernel(2, 1)).astype(np.float32)
    band = np.clip(outer - inner, 0, 1)
    rng = np.random.default_rng(spec['seed'])
    noise = rng.random((lh, lw)).astype(np.float32)
    noise = cv2.GaussianBlur(noise, (0, 0), 1.8)
    foam_alpha = band * np.clip((noise - 0.43) * 1.45, 0, 0.42) * spec['foamStrength']

    frag_rgb = np.zeros((lh, lw, 3), np.float32)
    frag_a = np.zeros((lh, lw), np.float32)
    frag_rgb, frag_a = add_color(frag_rgb, frag_a, tuple(float(x) for x in shallow_color), shallow_alpha)
    frag_rgb, frag_a = add_color(frag_rgb, frag_a, (0, 42, 68), shadow_alpha)
    frag_rgb, frag_a = add_color(frag_rgb, frag_a, (208, 244, 242), foam_alpha)
    frag_rgb, frag_a = compose_straight(frag_rgb, frag_a, core_rgb, core)

    meta = {
        'localSize': [lw, lh],
        'spriteSize': [sw, sh],
        'seaMeanRGB': [round(float(x), 2) for x in sea_mean],
        'solidPixels': int((core > 0.20).sum()),
        'effectPixels': int((frag_a > 0.02).sum()),
    }
    return frag_rgb, frag_a, meta


def paste_fragment(layer_rgb: np.ndarray, layer_a: np.ndarray, frag_rgb: np.ndarray, frag_a: np.ndarray, center: dict) -> tuple[int, int]:
    lh, lw = frag_a.shape
    x0 = round(center['x'] - lw / 2)
    y0 = round(center['y'] - lh / 2)
    xs0, ys0 = max(0, x0), max(0, y0)
    xs1, ys1 = min(CANVAS_W, x0 + lw), min(CANVAS_H, y0 + lh)
    if xs1 <= xs0 or ys1 <= ys0:
        raise ValueError('fragment fully outside canvas')
    sx0, sy0 = xs0 - x0, ys0 - y0
    sx1, sy1 = sx0 + (xs1 - xs0), sy0 + (ys1 - ys0)
    dst_rgb = layer_rgb[ys0:ys1, xs0:xs1]
    dst_a = layer_a[ys0:ys1, xs0:xs1]
    out_rgb, out_a = compose_straight(dst_rgb, dst_a, frag_rgb[sy0:sy1, sx0:sx1], frag_a[sy0:sy1, sx0:sx1])
    layer_rgb[ys0:ys1, xs0:xs1] = out_rgb
    layer_a[ys0:ys1, xs0:xs1] = out_a
    return x0, y0


def validate(layer_a: np.ndarray, land: np.ndarray, entries: list[dict]) -> dict:
    approved = [e for e in entries if e['status'] == 'approved']
    alpha = layer_a
    solid_overlap = int(((alpha > 0.35) & (land > 128)).sum())
    any_overlap = int(((alpha > 0.05) & (land > 128)).sum())
    yy, xx = np.mgrid[0:CANVAS_H, 0:CANVAS_W]
    per = []
    maxdist_pass = True
    for e in approved:
        cx, cy = e['center']['x'], e['center']['y']
        dist = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
        other = np.ones((CANVAS_H, CANVAS_W), bool)
        for o in approved:
            if o['id'] == e['id']:
                continue
            od = np.sqrt((xx - o['center']['x']) ** 2 + (yy - o['center']['y']) ** 2)
            other &= dist <= od
        region = (alpha > 0.02) & other
        count = int(region.sum())
        maxdist = float(dist[region].max()) if count else 0.0
        clearance = float(e['clearanceRadius'])
        maxdist_pass &= maxdist <= clearance + 18
        per.append({'id': e['id'], 'alphaPixels': count, 'maxDistance': round(maxdist, 2), 'clearanceRadius': clearance, 'withinClearancePlus18': bool(maxdist <= clearance + 18)})
    latent_count = sum(1 for e in approved if e['class'] == 'latentCandidate')
    return {
        'approvedCount': len(approved),
        'latentCount': latent_count,
        'solidLandOverlapPixels': solid_overlap,
        'anyLandOverlapPixels': any_overlap,
        'fragments': per,
        'pass': bool(len(approved) == 3 and latent_count == 1 and solid_overlap == 0 and any_overlap == 0 and maxdist_pass),
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--out-dir', type=Path, default=DEFAULT_OUT)
    parser.add_argument('--candidate-dir', type=Path, default=DEFAULT_CANDIDATE_DIR)
    parser.add_argument('--expected-candidate-sha', default=EXPECTED['candidate'])
    args = parser.parse_args()
    out_dir = args.out_dir if args.out_dir.is_absolute() else ROOT / args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    candidate_dir = args.candidate_dir if args.candidate_dir.is_absolute() else ROOT / args.candidate_dir
    candidate_path = candidate_dir / 'candidate.png'
    land_path = candidate_dir / 'land-out.png'
    catalog_path = CATALOG
    if sha256(candidate_path) != args.expected_candidate_sha:
        raise SystemExit('candidate hash mismatch: refusing to build on a non-approved baseline')
    if sha256(catalog_path) != EXPECTED['catalog']:
        raise SystemExit('placement catalog hash mismatch: rebuild or update the expected gated catalog hash')

    base = np.array(Image.open(candidate_path).convert('RGB')).astype(np.float32)
    land = np.array(Image.open(land_path).convert('L'))
    catalog = json.loads(catalog_path.read_text())
    entries = [e for e in catalog['entries'] if e['status'] == 'approved']
    if sorted(e['id'] for e in entries) != sorted(FRAGMENTS.keys()):
        raise SystemExit('approved catalog entries and production fragment specs differ')

    layer_rgb = np.zeros((CANVAS_H, CANVAS_W, 3), np.float32)
    layer_a = np.zeros((CANVAS_H, CANVAS_W), np.float32)
    manifest_fragments = []
    for entry in entries:
        spec = FRAGMENTS[entry['id']]
        donor_bbox = DONORS[spec['donor']]
        donor_rgb, donor_alpha = extract_sprite(base, donor_bbox, spec['donor'])
        frag_rgb, frag_a, fmeta = build_fragment(base, land, entry, spec, donor_rgb, donor_alpha)
        x0, y0 = paste_fragment(layer_rgb, layer_a, frag_rgb, frag_a, entry['center'])
        manifest_fragments.append({
            'sourcePlacementId': entry['id'],
            'class': entry['class'],
            'center': entry['center'],
            'footprintEllipse': entry['footprintEllipse'],
            'donor': {'id': spec['donor'], 'bbox': donor_bbox, 'source': str(candidate_path.relative_to(ROOT))},
            'transform': {k: spec[k] for k in ['scale', 'rotate', 'flip', 'opacity', 'seed', 'haloStrength', 'foamStrength', 'gradeStrength']},
            'pasteOrigin': [x0, y0],
            **fmeta,
        })

    rgba = np.zeros((CANVAS_H, CANVAS_W, 4), np.uint8)
    rgba[..., :3] = np.clip(layer_rgb, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(layer_a * 255, 0, 255).astype(np.uint8)
    layer_path = out_dir / 'layer-open-sea-reefs.png'
    Image.fromarray(rgba, 'RGBA').save(layer_path)

    validation = validate(layer_a, land, entries)
    manifest = {
        'schema': 'open-sea-reefs-build/v2',
        'inputs': {
            'candidate': {'path': str(candidate_path.relative_to(ROOT)), 'sha256': sha256(candidate_path)},
            'landMask': {'path': str(land_path.relative_to(ROOT)), 'sha256': sha256(land_path)},
            'placementCatalog': {'path': str(catalog_path.relative_to(ROOT)), 'sha256': sha256(catalog_path)},
        },
        'method': 'deterministic donor extraction + transform + local sea grade + procedural shallow/contact/foam; no Gemini pixels',
        'fragments': manifest_fragments,
        'validation': validation,
        'outputs': {'layer': {'path': str(layer_path.relative_to(ROOT)), 'sha256': sha256(layer_path)}},
    }
    manifest_path = out_dir / 'open-sea-reefs-build-manifest.json'
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
    print(json.dumps({'layer': str(layer_path), 'manifest': str(manifest_path), 'validation': validation}, indent=2))
    return 0 if validation['pass'] else 1


if __name__ == '__main__':
    raise SystemExit(main())

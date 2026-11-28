#!/usr/bin/env python3
"""PLAN-139 T4: derive offline mask proposals from the approved reef layer.

The proposals are in v12-manual-island candidate coordinates. They never touch the
canonical pack. The base land field is the composer's transformed `land-out.png`;
reef cores are extracted from the approved RGBA production layer at alpha > 0.35.
"""
from __future__ import annotations

import csv
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
BASELINE_DIR = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v12-manual-island'
REEF_DIR = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/v12manual-input'
COMPOSITE = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/open-sea-reefs-v3-v12manual/candidate.png'
CANONICAL_MASKS = ROOT / 'public/assets/world/mappa2/base/masks'
OUT = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/masks-proposed'
D_MAX = 160.0
SOLID_THRESHOLD = 0.35


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b''):
            h.update(chunk)
    return h.hexdigest()


def save_alpha_mask(mask: np.ndarray, path: Path) -> None:
    rgba = np.dstack([
        np.full(mask.shape, 255, dtype=np.uint8),
        np.full(mask.shape, 255, dtype=np.uint8),
        np.full(mask.shape, 255, dtype=np.uint8),
        np.clip(mask, 0, 255).astype(np.uint8),
    ])
    Image.fromarray(rgba, 'RGBA').save(path, lossless=True, quality=100, method=4)


def load_alpha(path: Path) -> np.ndarray:
    return np.array(Image.open(path).convert('RGBA'))[..., 3]


def ellipse_kernel(rx: int, ry: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * rx + 1, 2 * ry + 1))


def extract_solid_cores(layer_alpha: np.ndarray, entries: list[dict]) -> tuple[np.ndarray, list[dict]]:
    hard = (layer_alpha > SOLID_THRESHOLD).astype(np.uint8)
    count, labels, stats, centroids = cv2.connectedComponentsWithStats(hard, 8)
    combined = np.zeros_like(hard, dtype=bool)
    rows = []
    for entry in entries:
        cx, cy = entry['center']['x'], entry['center']['y']
        best = None
        for idx in range(1, count):
            dist = float(((centroids[idx][0] - cx) ** 2 + (centroids[idx][1] - cy) ** 2) ** 0.5)
            if dist <= 100.0 and (best is None or dist < best[0]):
                best = (dist, idx)
        if best is None:
            raise SystemExit(f"no solid core component within 100px of {entry['id']}")
        dist, idx = best
        comp = labels == idx
        combined |= comp
        ys, xs = np.where(comp)
        rows.append({
            'sourcePlacementId': entry['id'],
            'class': entry['class'],
            'maskPolicy': 'solidObstacle',
            'solidThreshold': SOLID_THRESHOLD,
            'solidPixels': int(comp.sum()),
            'bbox': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1],
            'centroid': [round(float(xs.mean()), 3), round(float(ys.mean()), 3)],
            'placementCenterDistance': round(dist, 3),
        })
    return combined, rows


def derive_masks(base_land: np.ndarray, rgb: np.ndarray) -> dict[str, np.ndarray]:
    sea = ~base_land
    sea_u = sea.astype(np.uint8)
    land_u = base_land.astype(np.uint8)
    coast_px = cv2.distanceTransform(sea_u, cv2.DIST_L2, 5)
    shallow = np.clip(np.exp(-coast_px / 45.0) * 255, 0, 255).astype(np.uint8)
    shallow[~sea] = 0
    foam = (sea & (coast_px <= 20)).astype(np.uint8) * 255
    sea_near = cv2.dilate(sea_u, np.ones((9, 9), np.uint8)) > 0
    painted_white = (rgb.min(axis=2) >= 182) & sea_near & (coast_px <= 70)
    painted_white = cv2.morphologyEx(painted_white.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    surf_intensity = np.clip(cv2.GaussianBlur(painted_white.astype(np.float32), (0, 0), 7.0) * 3.2, 0, 1)
    coast_distance = np.dstack([
        (np.clip(coast_px / D_MAX, 0, 1) * 255).astype(np.uint8),
        sea_u * 255,
        (surf_intensity * 255).astype(np.uint8),
    ]).astype(np.uint8)
    return {
        'land': land_u * 255,
        'sea': sea_u * 255,
        'shallow': shallow,
        'foam': foam,
        'coastDistance': coast_distance,
    }


def font(size: int):
    for candidate in ('/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc'):
        try:
            return ImageFont.truetype(candidate, size)
        except Exception:
            pass
    return ImageFont.load_default()


def crop(im: Image.Image, cx: int, cy: int, w: int, h: int) -> Image.Image:
    return im.crop((round(cx - w / 2), round(cy - h / 2), round(cx + w / 2), round(cy + h / 2)))


def make_board(comp_rgb: np.ndarray, land_delta: np.ndarray, shallow: np.ndarray, foam: np.ndarray, entries: list[dict], out_path: Path) -> None:
    cw, ch, lh = 300, 220, 25
    board = Image.new('RGB', (cw * 4, (ch + lh) * 3 + 34), (5, 24, 32))
    d = ImageDraw.Draw(board)
    f = font(13)
    d.text((10, 8), 'PLAN-139 T4 mask proposals — composite / land delta / shallow / foam', font=font(16), fill=(225,244,240))
    comp_im = Image.fromarray(np.clip(comp_rgb, 0, 255).astype(np.uint8), 'RGB')
    delta_vis = np.dstack([land_delta * 255, np.zeros_like(land_delta), np.zeros_like(land_delta)]).astype(np.uint8)
    shallow_vis = np.dstack([np.zeros_like(shallow), shallow, shallow]).astype(np.uint8)
    foam_vis = np.dstack([foam, foam, foam]).astype(np.uint8)
    titles = ['composite', 'land delta red', 'shallow cyan', 'foam white']
    for r, entry in enumerate(entries):
        cx, cy = entry['center']['x'], entry['center']['y']
        ims = [
            crop(comp_im, cx, cy, cw, ch),
            crop(Image.fromarray(delta_vis), cx, cy, cw, ch),
            crop(Image.fromarray(shallow_vis), cx, cy, cw, ch),
            crop(Image.fromarray(foam_vis), cx, cy, cw, ch),
        ]
        for c, im in enumerate(ims):
            x, y = c * cw, 34 + r * (ch + lh)
            d.text((x + 7, y + 5), f"{entry['id']} — {titles[c]}", font=f, fill=(210,232,228))
            board.paste(im, (x, y + lh))
    board.save(out_path)


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    land_out = np.array(Image.open(BASELINE_DIR / 'land-out.png').convert('L'))
    reef_layer = np.array(Image.open(REEF_DIR / 'layer-open-sea-reefs.png').convert('RGBA'))
    reef_alpha = reef_layer[..., 3].astype(np.float32) / 255.0
    comp_rgb = np.array(Image.open(COMPOSITE).convert('RGB')).astype(np.float32)
    catalog = json.loads((ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json').read_text())
    entries = [e for e in catalog['entries'] if e['status'] == 'approved']
    if len(entries) != 3:
        raise SystemExit('expected exactly 3 approved placements')

    solid_cores, component_rows = extract_solid_cores(reef_alpha, entries)
    base_land = land_out > 128
    final_land = base_land | solid_cores

    base_masks = derive_masks(base_land, comp_rgb)
    final_masks = derive_masks(final_land, comp_rgb)

    # Alpha-only masks, lossless WebP. File names mirror the canonical contract,
    # but they live only in the offline masks-proposed directory.
    save_alpha_mask(final_masks['land'], OUT / 'land_mask.webp')
    save_alpha_mask(final_masks['sea'], OUT / 'sea_mask.webp')
    save_alpha_mask(final_masks['shallow'], OUT / 'shallow_mask.webp')
    save_alpha_mask(final_masks['foam'], OUT / 'foam_mask.webp')
    Image.fromarray(final_masks['coastDistance'], 'RGB').save(OUT / 'coast_distance.webp', lossless=True, quality=100, method=4)

    # surf_zones cannot be truthfully regenerated in this task: it depends on transformed
    # biome/internal-water territories owned by PLAN-135. Keep the canonical zone field as
    # an interim G channel, while R is exact proposed sea. This file is explicitly not
    # production-promotable by itself.
    canonical_surf = load_alpha(CANONICAL_MASKS / 'surf_zones.webp')
    sea_zones = np.dstack([final_masks['sea'], canonical_surf, np.zeros_like(final_masks['sea'])]).astype(np.uint8)
    Image.fromarray(sea_zones, 'RGB').save(OUT / 'sea_zones.webp', lossless=True, quality=100, method=4)
    save_alpha_mask(canonical_surf, OUT / 'surf_zones.interim-copy.webp')

    # Machine/component report.
    with (OUT / 'mask-components.csv').open('w', newline='') as f:
        writer = csv.DictWriter(f, fieldnames=list(component_rows[0].keys()))
        writer.writeheader()
        writer.writerows(component_rows)

    diff_report = {}
    for key in ('land', 'sea', 'shallow', 'foam'):
        before = base_masks[key]
        after = final_masks[key]
        diff = np.abs(after.astype(np.int16) - before.astype(np.int16))
        ys, xs = np.where(diff > 0)
        diff_report[key] = {
            'changedPixels': int((diff > 0).sum()),
            'bbox': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if len(xs) else None,
            'maxDelta': int(diff.max()),
        }
    cd_diff = np.abs(final_masks['coastDistance'].astype(np.int16) - base_masks['coastDistance'].astype(np.int16)).max(axis=2)
    ys, xs = np.where(cd_diff > 0)
    diff_report['coastDistance'] = {
        'changedPixels': int((cd_diff > 0).sum()),
        'bbox': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1] if len(xs) else None,
        'maxDelta': int(cd_diff.max()),
    }

    land_alpha = final_masks['land'].astype(np.int16)
    sea_alpha = final_masks['sea'].astype(np.int16)
    complement_sum = land_alpha + sea_alpha
    overlap = int(((final_masks['land'] > 127) & (final_masks['sea'] > 127)).sum())
    holes = int((complement_sum < 255).sum())
    over = int((complement_sum > 255).sum())
    core_on_land = int((solid_cores & (final_masks['land'] > 127)).sum())
    core_on_sea = int((solid_cores & (final_masks['sea'] > 127)).sum())
    zone_roundtrip = np.array(Image.open(OUT / 'sea_zones.webp').convert('RGB'))
    sea_zones_ok = bool(np.array_equal(zone_roundtrip[..., 0], final_masks['sea']) and np.array_equal(zone_roundtrip[..., 1], canonical_surf))
    validation = {
        'landSeaComplement': {'holes': holes, 'over': over, 'overlap': overlap, 'pass': holes == 0 and over == 0 and overlap == 0},
        'reefCores': {'pixels': int(solid_cores.sum()), 'onLand': core_on_land, 'onSea': core_on_sea, 'pass': core_on_land == int(solid_cores.sum()) and core_on_sea == 0},
        'seaZonesRoundtrip': {'pass': sea_zones_ok, 'interimGChannel': 'canonical surf_zones copied unchanged; transformed biome territories not decidable in T4'},
        'pass': holes == 0 and over == 0 and overlap == 0 and core_on_land == int(solid_cores.sum()) and core_on_sea == 0 and sea_zones_ok,
    }

    consumer_audit = [
        {
            'consumer': 'PixiWorldMap sea field/pattern/deep sea/sea marks',
            'files': ['sea_mask.webp alpha', 'sea_zones.webp R'],
            'expectation': 'sea must be 0 over solid reef cores or water effects continue above rock/land',
            'proposalStatus': 'covered: sea alpha is exact complement of proposed land; packed R round-trips losslessly',
        },
        {
            'consumer': 'PixiWorldMap coast foam shader uDist',
            'files': ['coast_distance.webp R/G/B'],
            'expectation': 'R distance-to-nearest-land drives contour/flow direction; G is sea flag; B is painted surf intensity',
            'proposalStatus': 'covered for R/G; B recomputed deterministically from v3 composite using the pipeline recipe, but final art pipeline must re-certify it',
        },
        {
            'consumer': 'PixiWorldMap coast foam whitelist uZones',
            'files': ['surf_zones.webp alpha', 'sea_zones.webp G'],
            'expectation': '255 where surf may draw; exclusions depend on transformed biome/internal-water territories',
            'proposalStatus': 'interim only: all three reef centers are 255 in canonical surf_zones, but transformed PLAN-135 territories are not decidable here; G channel copied and flagged non-promotable',
        },
        {
            'consumer': 'PixiWorldMap rock whitewater climb',
            'files': ['land_distance.webp R/G/B'],
            'expectation': 'R distance into land, G land flag, B surf adjacency; needed for foam climbing reef/sea-stack rock faces',
            'proposalStatus': 'not produced: requires final integration mask pipeline, cannot be honestly derived only from reef footprints',
        },
        {
            'consumer': 'PixiWorldMap moving painted foam material',
            'files': ['foam_clean.webp', 'foam_strokes.webp'],
            'expectation': 'clean plate under painted surf plus extracted brush strokes from final painted composite',
            'proposalStatus': 'not produced: art-dependent; must be regenerated in the final pack pipeline after bake decision',
        },
        {
            'consumer': 'night/bioluminescence and atmosphere scripts',
            'files': ['shallow_mask.webp alpha', 'sea_mask.webp alpha', 'foam_clean.webp alpha'],
            'expectation': 'shallow follows distance-to-shore and remains only on sea; night effects use sea/shallow/foam plates',
            'proposalStatus': 'shallow covered deterministically; foam_clean-dependent night behavior awaits final art pipeline',
        },
    ]

    report = {
        'schema': 'open-sea-reefs-mask-proposals/v1',
        'inputs': {
            'baselineLandOut': {'path': str((BASELINE_DIR / 'land-out.png').relative_to(ROOT)), 'sha256': sha256(BASELINE_DIR / 'land-out.png')},
            'reefLayer': {'path': str((REEF_DIR / 'layer-open-sea-reefs.png').relative_to(ROOT)), 'sha256': sha256(REEF_DIR / 'layer-open-sea-reefs.png')},
            'composite': {'path': str(COMPOSITE.relative_to(ROOT)), 'sha256': sha256(COMPOSITE)},
            'canonicalSurfZonesInterim': {'path': 'public/assets/world/mappa2/base/masks/surf_zones.webp', 'sha256': sha256(CANONICAL_MASKS / 'surf_zones.webp')},
        },
        'coordinateSpace': 'recomposed-candidate-v12-manual-island final world pixels; canonical pack untouched',
        'policyDecision': {
            'allApprovedFragments': 'solidObstacle',
            'rationale': 'all three approved pieces are emergent painted rock/island silhouettes with solid cores of 830–2073 px at alpha>0.35; none is a purely visual foam speck',
            'directorMaskGate': 'not a gameplay/POI activation decision; final maskPolicy is still metadata for T5/T6',
        },
        'components': component_rows,
        'diffAgainstSameV12BaseWithoutReefs': diff_report,
        'validation': validation,
        'consumerAudit': consumer_audit,
        'outputs': {},
    }
    for path in sorted(OUT.glob('*.webp')):
        report['outputs'][path.name] = {'path': str(path.relative_to(ROOT)), 'sha256': sha256(path)}
    (OUT / 'mask-proposals-report.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')

    board_path = OUT / 'board-mask-proposals-3x4.png'
    make_board(comp_rgb, solid_cores.astype(np.uint8), final_masks['shallow'], final_masks['foam'], entries, board_path)
    print(json.dumps({
        'outDir': str(OUT),
        'report': str(OUT / 'mask-proposals-report.json'),
        'board': str(board_path),
        'validation': validation,
        'diff': diff_report,
    }, indent=2))
    return 0 if validation['pass'] else 1


if __name__ == '__main__':
    raise SystemExit(main())

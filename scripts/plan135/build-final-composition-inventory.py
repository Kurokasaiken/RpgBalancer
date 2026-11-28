#!/usr/bin/env python3
"""Build the T16-B asset/coordinate inventory for the approved mappa2 final composition."""
import json
from collections import Counter
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
SPEC_PATH = ROOT / '.mw/specs/mappa2-apron/final-composition-spec.json'
OUT = ROOT / '.mw/specs/mappa2-apron/final-composition-inventory.json'

spec = json.loads(SPEC_PATH.read_text())
manifest = json.loads((BASE / 'manifest.json').read_text())
report = json.loads((BASE / 'pipeline-report.json').read_text())
land_alpha = np.array(Image.open(BASE / 'masks/land_mask.webp'))[..., 3] > 0
canvas_h, canvas_w = land_alpha.shape
fixed_mask = np.zeros((canvas_h, canvas_w), dtype=np.uint8)
for piece in spec['fixedSemanticZones']['pieces']:
    pts = np.array([[(int(round(p['x'])), int(round(p['y']))) for p in piece['polygon']]], dtype=np.int32)
    cv2.fillPoly(fixed_mask, pts, 1)
fixed_mask = fixed_mask.astype(bool)


def clamp_xy(x, y):
    return min(max(int(round(x)), 0), canvas_w - 1), min(max(int(round(y)), 0), canvas_h - 1)


def classify_point(x, y):
    ix, iy = clamp_xy(x, y)
    surface = 'land' if land_alpha[iy, ix] else 'sea'
    zone = 'fixed' if surface == 'land' and fixed_mask[iy, ix] else 'central'
    return {'surface': surface, 'zone': zone, 'fixedSemanticZone': bool(fixed_mask[iy, ix])}


def classify_rect(rect):
    x, y, w, h = rect['x'], rect['y'], rect['width'], rect['height']
    samples = [
        (x, y), (x + w, y), (x, y + h), (x + w, y + h),
        (x + w / 2, y + h / 2), (x + w / 2, y), (x + w / 2, y + h),
        (x, y + h / 2), (x + w, y + h / 2),
    ]
    zones = set()
    for px, py in samples:
        ix, iy = clamp_xy(px, py)
        zones.add('fixed' if fixed_mask[iy, ix] else 'central')
    if zones == {'fixed'}:
        return 'fixed-identity'
    if zones == {'central'}:
        return 'transform-central'
    return 'manual-review'


def asset_entry(path, action, reason, **extra):
    entry = {'path': path, 'action': action, 'reason': reason}
    entry.update(extra)
    return entry


assets = []
seen = set()

def add_asset(path, action, reason, **extra):
    if path in seen:
        return
    seen.add(path)
    assets.append(asset_entry(path, action, reason, **extra))


for layer in manifest.get('surfaceLayers', []):
    f = layer['file']
    if f.startswith('base_flat'):
        add_asset('layers/' + f, 'recompose', 'flattened painted base: central content is recomposed; fixed land is preserved by masks')
    elif f.startswith('Mare'):
        add_asset('layers/' + f, 'recompose', 'painted sea layer: transformed with central sea; north exposed area becomes sky, not sea fill')
    elif f.startswith('Foreground'):
        add_asset('layers/' + f, 'manual-review', 'bottom strip is an open §16.5 decision: fixed, central or recomposed case by case')

for file in sorted((BASE / 'layers').glob('base_flat*.webp')):
    add_asset('layers/' + file.name, 'recompose', 'flattened painted base variant: central content is recomposed; fixed land is preserved by masks')
for file in sorted((BASE / 'layers').glob('Mare*.webp')):
    add_asset('layers/' + file.name, 'recompose', 'painted sea layer variant: transformed with central sea; north exposed area becomes sky, not sea fill')

for canopy in manifest.get('pack', {}).get('canopyLayers', []):
    action = classify_rect(canopy['rect'])
    stem = canopy['id']
    for file in sorted((BASE / 'layers').glob(stem + '.canopy*.webp')):
        add_asset('layers/' + file.name, action, 'canopy cut-out inherits its authored world rect', rect=canopy['rect'])

for file in sorted((BASE / 'masks').glob('*.webp')):
    add_asset('masks/' + file.name, 'regenerate', 'world-space mask must be derived from the recomposed base, not hand-patched')

for rel in report.get('files', []):
    if rel in seen or rel.startswith('debug/'):
        continue
    if rel.startswith('fx/clouds/'):
        add_asset(rel, 'manual-review', 'edge/cloud treatment is governed by R-392: edge clouds move little; north sky composition may replace placement')
    elif rel.startswith('fx/water/') or rel.startswith('fx/waterfall/'):
        add_asset(rel, 'regenerate', 'painted-water derivative of central river/lake/waterfall geometry')
    elif rel.startswith('fx/village/'):
        add_asset(rel, 'transform-central', 'village cradle and its painted plates sit on central land')
    elif rel.startswith('fx/night/'):
        add_asset(rel, 'transform-central', 'world-space night lights sit on central land/volcano coordinates')
    elif rel.startswith('fx/volcano/'):
        add_asset(rel, 'transform-central', 'volcano crater sits on central land')
    elif rel.startswith('tiles/'):
        add_asset(rel, 'regenerate', 'LOD tiles must be rebuilt from the recomposed hi-res base')
    elif rel.startswith('fx/'):
        add_asset(rel, 'regenerate', 'world-space visual derivative; regenerate after base composition')

for name in ['biome_ids.png', 'region_ids.png']:
    if (BASE / name).exists():
        add_asset(name, 'regenerate', 'raster id map must be regenerated with the same land/sea composition semantics')

coordinate_specs = [
    ('points.json', 'points+wonder', 'world-px point anchors', 'transform-central-or-fixed-by-land-rule'),
    ('regions.json', 'regions', 'region bounds, normalized centers, neighbors', 'regenerate'),
    ('biomes.json', 'biomes', 'biome bounds/regions', 'regenerate'),
    ('fauna.json', 'takeoffs+exclusions', 'world-px bird takeoff/exclusion geometry', 'transform-central-or-fixed-by-land-rule'),
    ('land-life-anchors.json', 'anchors', 'world-px land-life anchors', 'transform-central-or-fixed-by-land-rule'),
    ('weather-anchors.json', 'anchors', 'world-px weather anchors', 'transform-central-or-fixed-by-land-rule'),
    ('ambient-director.json', 'zones+routes', 'world-px sea/land ambient cells and headings', 'transform-central; headings unchanged by uniform scale'),
    ('secondary-water.json', 'rivers+lakes+confluences+basin+seaPatches', 'world-px authored water geometry', 'transform-central; widths scale by 0.90'),
    ('fx/night/night-lights.json', 'lights', 'world-px night light centres/radii', 'transform-central; radii scale by 0.90'),
    ('fx/volcano/crater.json', 'crater', 'world-px crater rect/centre/semiAxes', 'transform-central; dimensions scale by 0.90'),
    ('fx/village/village.json', 'zone', 'world-px village zone; plate-local anchors separately', 'transform-central zone; regenerate/recompose plate pixels'),
    ('fx/village/elements/elements.json', 'slots', 'zone-local tower slots and element feet', 'scale-local-layout-by-0.90 or regenerate plate'),
    ('fx/village/parts/bastions.json', 'parts', '2x plate-local bastion feet/origins', 'scale-local-layout-by-0.90 or regenerate plate'),
]


def collect_points(obj, out):
    if isinstance(obj, dict):
        if isinstance(obj.get('x'), (int, float)) and isinstance(obj.get('y'), (int, float)):
            out.append((float(obj['x']), float(obj['y'])))
        for value in obj.values():
            collect_points(value, out)
    elif isinstance(obj, list):
        if len(obj) >= 2 and all(isinstance(v, (int, float)) for v in obj[:2]):
            out.append((float(obj[0]), float(obj[1])))
        for value in obj:
            collect_points(value, out)


coordinate_datasets = []
for rel, key, spaces, action in coordinate_specs:
    path = BASE / rel
    if not path.exists():
        coordinate_datasets.append({'path': rel, 'status': 'missing', 'action': action, 'coordinateSpaces': spaces})
        continue
    data = json.loads(path.read_text())
    pts = []
    collect_points(data, pts)
    counts = Counter()
    samples = []
    for x, y in pts[:2000]:
        if not (0 <= x < canvas_w and 0 <= y < canvas_h):
            counts['local-or-nonworld'] += 1
            continue
        c = classify_point(x, y)
        counts[c['zone']] += 1
        if len(samples) < 5:
            samples.append({'x': x, 'y': y, **c})
    coordinate_datasets.append({
        'path': rel,
        'dataset': key,
        'coordinateSpaces': spaces,
        'action': action,
        'rawPointLikePairs': len(pts),
        'worldClassificationCounts': dict(counts),
        'samples': samples,
        'note': 'raw recursive count includes local-space pairs where present; authoritative remap must use schema-aware extractors',
    })

gameplay_sources = [
    {'path': 'src/balancing/config/idleVillage/placesConfig.ts', 'coordinateSpaces': 'world-px place anchors', 'action': 'transform-central-or-fixed-by-land-rule'},
    {'path': 'src/balancing/config/idleVillage/questConfig.ts / poi config consumers', 'coordinateSpaces': 'quest POI x/y world coordinates', 'action': 'transform-central-or-fixed-by-land-rule'},
    {'path': 'src/ui/idleVillage/pixiSpike/feederRiver.ts', 'coordinateSpaces': 'world-px painted river paths', 'action': 'transform-central; widths scale by 0.90'},
    {'path': 'src/ui/idleVillage/pixiSpike/mountainStorm.ts', 'coordinateSpaces': 'world-px storm crowns/offsets', 'action': 'transform-central; dimensions scale by 0.90'},
    {'path': 'src/ui/idleVillage/pixiSpike/regionalWeatherOverlay.ts', 'coordinateSpaces': 'world-px vents/crater effects', 'action': 'transform-central; dimensions scale by 0.90'},
    {'path': 'src/ui/idleVillage/pixiSpike/PixiWorldMap.tsx', 'coordinateSpaces': 'world-px effect constants and cloud anchors', 'action': 'manual-review per effect; clouds/sky follow R-392 northern-sky rule'},
]

payload = {
    'schema': 'mappa2-final-composition-inventory/v1',
    'status': 'draft-machine-inventory',
    'sourceSpec': '.mw/specs/mappa2-apron/final-composition-spec.json',
    'classificationRule': {
        'fixed': 'only land pixels/coordinates inside Director fixed semantic polygons keep identity',
        'central': 'all sea, including sea inside fixed polygons, plus central land scales 0.90 about canvas centre and shifts +58px world downward',
        'transition': 'mixed rects/edges require manual review; polygons are semantic indications, not cut masks',
        'northFill': 'newly exposed northern area is sky (R-392 correction), not sea inpainting',
    },
    'assetMatrix': assets,
    'coordinateMatrix': coordinate_datasets,
    'runtimeCoordinateSources': gameplay_sources,
    'counts': {
        'assets': len(assets),
        'assetsByAction': dict(Counter(a['action'] for a in assets)),
        'coordinateDatasets': len(coordinate_datasets),
    },
}
OUT.write_text(json.dumps(payload, indent=2) + '\n')
print(json.dumps(payload['counts']))
print(OUT)

#!/usr/bin/env python3
"""PLAN-139 T5: validate the open-sea placement data contract (schema v2).

The contract covers geography/obstacle/latentCandidate records only: world
coordinates, measured footprint, bbox, class, clearanceRadius, sourcePlacementId,
hashes and maskPolicy. No POI/runtime/UI keys, no activation, no labels.

Consuming this data for gameplay requires a separate plan.

Usage:
    python3 scripts/plan135/validate-open-sea-placement-schema.py \
        --catalog .mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json \
        [--manifest .mw/specs/mappa2-apron/open-sea-reefs/v12manual-input/open-sea-reefs-build-manifest.json]

Exit 0 on PASS, 2 on FAIL. Prints a JSON report {pass, errors, checks}.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CATALOG = ROOT / '.mw/specs/mappa2-apron/open-sea-reefs/placement-catalog.json'

CATALOG_SCHEMA = 'open-sea-reefs-placement/v2'
MANIFEST_SCHEMA = 'open-sea-reefs-build/v2'

ALLOWED_STATUS = {'proposed', 'needsDirector', 'approved', 'rejected'}
ALLOWED_CLASS = {'decorativeReef', 'latentCandidate', 'obstacle'}
ALLOWED_MASK_POLICY = {'solidObstacle', 'foamOnly', 'visualOnly'}
# Entries are geography/obstacle/latentCandidate records only — nothing that
# would make them a POI, a runtime node, a route or a UI/label carrier.
FORBIDDEN_ENTRY_KEYS = {
    'poi', 'poiId', 'poiKind', 'questId', 'route', 'routes', 'ui', 'label',
    'interactive', 'runtime', 'affordance', 'marker', 'interactionRadius',
    'activationRadius', 'npc', 'spawn',
}
SHA256_RE = re.compile(r'^[0-9a-f]{64}$')


def _is_num(v: object) -> bool:
    return isinstance(v, (int, float)) and not isinstance(v, bool)


def _check_entry(entry: dict, canvas_w: int, canvas_h: int, errors: list[str]) -> None:
    eid = entry.get('id', '<missing id>')
    unknown_forbidden = FORBIDDEN_ENTRY_KEYS & set(entry.keys())
    if unknown_forbidden:
        errors.append(f"{eid}: forbidden POI/runtime/UI keys {sorted(unknown_forbidden)}")

    status = entry.get('status')
    if status not in ALLOWED_STATUS:
        errors.append(f"{eid}: unknown status {status!r}")

    cls = entry.get('class')
    if cls not in ALLOWED_CLASS:
        errors.append(f"{eid}: unknown class {cls!r}")

    center = entry.get('center')
    if not isinstance(center, dict) or not _is_num(center.get('x')) or not _is_num(center.get('y')):
        errors.append(f"{eid}: center missing or non-numeric")
    elif not (0 <= center['x'] < canvas_w and 0 <= center['y'] < canvas_h):
        errors.append(f"{eid}: center {center} outside canvas {canvas_w}x{canvas_h}")

    if not _is_num(entry.get('clearanceRadius')) or entry['clearanceRadius'] <= 0:
        errors.append(f"{eid}: clearanceRadius missing or <= 0")

    ellipse = entry.get('footprintEllipse')
    if not isinstance(ellipse, dict) or not _is_num(ellipse.get('rx')) or not _is_num(ellipse.get('ry')) \
            or ellipse['rx'] <= 0 or ellipse['ry'] <= 0:
        errors.append(f"{eid}: footprintEllipse missing or non-positive")

    if status == 'approved':
        policy = entry.get('maskPolicy')
        if policy not in ALLOWED_MASK_POLICY:
            errors.append(f"{eid}: unknown maskPolicy {policy!r} (allowed: {sorted(ALLOWED_MASK_POLICY)})")

        production = entry.get('production')
        if not isinstance(production, dict):
            errors.append(f"{eid}: approved entry missing production block")
        else:
            if production.get('sourcePlacementId') != entry.get('id'):
                errors.append(f"{eid}: production.sourcePlacementId does not match entry id")
            footprint = production.get('footprint')
            if not isinstance(footprint, dict):
                errors.append(f"{eid}: production.footprint missing")
            else:
                if not _is_num(footprint.get('solidPixels')) or footprint['solidPixels'] <= 0:
                    errors.append(f"{eid}: production.footprint empty (solidPixels <= 0)")
                bbox = footprint.get('bbox')
                if not (isinstance(bbox, list) and len(bbox) == 4 and all(_is_num(v) for v in bbox)):
                    errors.append(f"{eid}: production.footprint.bbox malformed")
                elif not (0 <= bbox[0] < bbox[2] <= canvas_w and 0 <= bbox[1] < bbox[3] <= canvas_h):
                    errors.append(f"{eid}: production.footprint.bbox {bbox} outside canvas")
            hashes = production.get('hashes')
            if not isinstance(hashes, dict) or not hashes:
                errors.append(f"{eid}: production.hashes missing or empty")
            else:
                for key, value in hashes.items():
                    if not isinstance(value, str) or not SHA256_RE.match(value):
                        errors.append(f"{eid}: production.hashes.{key} is not a sha256 hex digest")
    elif status == 'rejected':
        if 'maskPolicy' in entry or 'production' in entry:
            errors.append(f"{eid}: rejected entry carries production data (maskPolicy/production)")


def validate_catalog(catalog: dict) -> tuple[list[str], dict]:
    errors: list[str] = []
    if catalog.get('schema') != CATALOG_SCHEMA:
        errors.append(f"schema must be {CATALOG_SCHEMA!r}, got {catalog.get('schema')!r}")

    canvas = catalog.get('canvas') or {}
    canvas_w = canvas.get('width')
    canvas_h = canvas.get('height')
    if not (isinstance(canvas_w, int) and isinstance(canvas_h, int) and canvas_w > 0 and canvas_h > 0):
        errors.append('canvas.width/height missing or non-positive')
        canvas_w = canvas_h = 0

    entries = catalog.get('entries')
    if not isinstance(entries, list) or not entries:
        errors.append('entries missing or empty')
        entries = []

    ids = [e.get('id') for e in entries if isinstance(e, dict)]
    if len(ids) != len(set(ids)):
        errors.append('duplicate entry ids')
    for entry in entries:
        if isinstance(entry, dict):
            _check_entry(entry, canvas_w, canvas_h, errors)
        else:
            errors.append('non-object entry')

    constraints = catalog.get('constraints') or {}
    cap = constraints.get('maxLatentCandidates', 1)
    gate = catalog.get('directorGate') or {}
    override = gate.get('latentCandidateCapOverride')
    if isinstance(override, int) and override >= 0:
        cap = override
    latent = sum(
        1 for e in entries
        if isinstance(e, dict) and e.get('class') == 'latentCandidate' and e.get('status') in {'proposed', 'approved'}
    )
    if latent > cap:
        errors.append(f"latentCandidate count {latent} exceeds cap {cap} (no explicit ruling override)")

    checks = {
        'entries': len(entries),
        'approved': sum(1 for e in entries if isinstance(e, dict) and e.get('status') == 'approved'),
        'latentCandidates': latent,
        'latentCap': cap,
    }
    return errors, checks


def validate_manifest(manifest: dict, catalog: dict) -> list[str]:
    errors: list[str] = []
    if manifest.get('schema') != MANIFEST_SCHEMA:
        errors.append(f"manifest schema must be {MANIFEST_SCHEMA!r}, got {manifest.get('schema')!r}")
    approved_ids = {
        e['id'] for e in catalog.get('entries', [])
        if isinstance(e, dict) and e.get('status') == 'approved'
    }
    fragments = manifest.get('fragments')
    if not isinstance(fragments, list):
        errors.append('manifest.fragments missing')
        return errors
    seen = set()
    for frag in fragments:
        fid = frag.get('sourcePlacementId') or frag.get('placementId')
        if fid not in approved_ids:
            errors.append(f"manifest fragment {fid!r} does not reference an approved catalog entry")
        if 'placementId' in frag and 'sourcePlacementId' not in frag:
            errors.append(f"manifest fragment {fid!r}: legacy key placementId (v2 requires sourcePlacementId)")
        cls = frag.get('class') or frag.get('kind')
        if cls not in ALLOWED_CLASS:
            errors.append(f"manifest fragment {fid!r}: unknown class {cls!r}")
        if 'kind' in frag and 'class' not in frag:
            errors.append(f"manifest fragment {fid!r}: legacy key kind (v2 requires class)")
        seen.add(fid)
    if approved_ids and seen != approved_ids:
        errors.append(f"manifest fragments {sorted(seen)} do not cover approved entries {sorted(approved_ids)}")
    return errors


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument('--catalog', type=Path, default=DEFAULT_CATALOG)
    parser.add_argument('--manifest', type=Path, default=None)
    args = parser.parse_args()
    catalog_path = args.catalog if args.catalog.is_absolute() else ROOT / args.catalog

    catalog = json.loads(catalog_path.read_text())
    errors, checks = validate_catalog(catalog)

    if args.manifest is not None:
        manifest_path = args.manifest if args.manifest.is_absolute() else ROOT / args.manifest
        manifest = json.loads(manifest_path.read_text())
        errors += validate_manifest(manifest, catalog)

    report = {'pass': not errors, 'errors': errors, 'checks': checks}
    print(json.dumps(report, indent=2))
    return 0 if not errors else 2


if __name__ == '__main__':
    sys.exit(main())

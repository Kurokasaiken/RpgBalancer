#!/usr/bin/env python3
"""PLAN-135 P5 — build the recomposed pack variant (2026-11-28).

Emits the approved §17 composition (continent 0.90/+58 about canvas centre,
corner masses identity, sea-filled north) as a reversible pack:

- `base/layers/rc_*.webp` — painted base/sea/foreground recomposed from the
  approved candidate layers (canonical files untouched);
- `mappa2/rc/` — full pack mirror: regenerated masks, remapped coordinate
  JSONs, remapped raster indexes, symlinks to unchanged art;
- `base/manifest.rc.json` — manifest clone with packRoot → rc/ and rc layer
  file names (surface layer URLs are hardcoded to base/layers/ at runtime).

Deterministic: same inputs → same bytes for generated rasters/JSON.
"""
import json
import os
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
RC = ROOT / 'public/assets/world/mappa2/rc'
CAND = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v12-manual-island'
W, H = 2752, 1536
CX, CY, S, DY = 1376.0, 768.0, 0.90, 58.0
ISLAND_D = (-148.0, 259.0)

# diagnostic-owner.png classes (target space)
OWNER_LEFT = (90, 200, 120)     # left corner  → identity
OWNER_RIGHT = (200, 90, 200)    # right corner → identity
OWNER_CONT = (230, 210, 150)    # continent    → central 0.90+58
OWNER_ISLAND = (255, 120, 40)   # manual island → translate ISLAND_D


def central(x, y):
    return CX + (x - CX) * S, CY + (y - CY) * S + DY


SPEC = json.load(open(ROOT / '.mw/specs/mappa2-apron/final-composition-spec.json'))
FIXED_POLYS = [np.array([[p['x'], p['y']] for p in piece['polygon']], np.float32)
               for piece in SPEC['fixedSemanticZones']['pieces']]


def land_rule(x, y):
    """§17 land rule: anchors sitting on a fixed corner mass keep identity."""
    for poly in FIXED_POLYS:
        if cv2.pointPolygonTest(poly, (float(x), float(y)), False) >= 0:
            return x, y
    return central(x, y)


def warp_rect(r, scale=True):
    x0, y0 = central(r['x'], r['y'])
    x1, y1 = central(r['x'] + r['width'], r['y'] + r['height'])
    out = {'x': round(min(x0, x1)), 'y': round(min(y0, y1)),
           'width': round(abs(x1 - x0)), 'height': round(abs(y1 - y0))}
    for k in ('sourceWidth', 'sourceHeight'):
        if k in r:
            out[k] = r[k]
    return out


def load(path):
    return np.array(Image.open(path))


def save_webp(rgba_or_a, path, quality=90):
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba_or_a).save(path, 'WEBP', quality=quality, method=4)


def alpha_webp(alpha, path):
    """White RGB + mask in alpha, matching the pack mask convention."""
    rgba = np.zeros((*alpha.shape, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    save_webp(rgba, path, quality=95)


def piecewise_inverse_maps():
    """Per-target-pixel inverse source coords from diagnostic-owner.png, plus the
    piece-owned footprint: shore-detail masks must be zero on backdrop-owned sea
    (the fill over vacated land carries no painted shore detail)."""
    own = load(CAND / 'diagnostic-owner.png')[..., :3].astype(np.int32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    mx, my = xx.copy(), yy.copy()
    cont = np.all(own == OWNER_CONT, axis=2)
    isl = np.all(own == OWNER_ISLAND, axis=2)
    mx[cont] = CX + (xx[cont] - CX) / S
    my[cont] = CY + (yy[cont] - CY - DY) / S
    mx[isl] = xx[isl] - ISLAND_D[0]
    my[isl] = yy[isl] - ISLAND_D[1]
    owned = np.any(own != 0, axis=2).astype(np.float32)
    owned = cv2.GaussianBlur(owned, (0, 0), 1.2)
    return mx, my, owned


def warp_owner(src, mx, my, nearest=True):
    interp = cv2.INTER_NEAREST if nearest else cv2.INTER_LINEAR
    return cv2.remap(src, mx, my, interp, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def warp_central(src, nearest=False):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    mx = CX + (xx - CX) / S
    my = CY + (yy - CY - DY) / S
    return cv2.remap(src, mx, my, cv2.INTER_NEAREST if nearest else cv2.INTER_LINEAR,
                     borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def mask_alpha(name):
    im = load(BASE / f'masks/{name}')
    return im[..., 3] if im.ndim == 3 else im


def over(dst, src_rgba):
    a = (src_rgba[..., 3:4].astype(np.float32)) / 255.0
    dst[...] = dst * (1 - a) + src_rgba[..., :3] * a
    return dst


def main():
    RC.mkdir(parents=True, exist_ok=True)

    # ---------- painted layers ----------
    sea = load(CAND / 'layer-sea-backing.png')[..., :3].astype(np.float32)
    base = sea.copy()
    for name in ('layer-continent.png', 'layer-left-corner.png',
                 'layer-right-corner.png', 'layer-manual-island.png'):
        base = over(base, load(CAND / name).astype(np.float32))
    base_rgb = np.clip(base, 0, 255).astype(np.uint8)
    save_webp(base_rgb, BASE / 'layers/rc_base_flat.nocanopy.v2.webp', quality=88)
    save_webp(base_rgb, BASE / 'layers/rc_base_flat.v2.webp', quality=88)

    save_webp(np.clip(sea, 0, 255).astype(np.uint8),
              BASE / 'layers/rc_Mare.v2.webp', quality=88)

    fg = np.zeros((H, W, 4), np.float32)
    for name in ('layer-foreground-left-corner.png', 'layer-foreground-right-corner.png'):
        layer = load(CAND / name).astype(np.float32)
        a = layer[..., 3:4] / 255.0
        fg[..., :3] = fg[..., :3] * (1 - a) + layer[..., :3] * a
        fg[..., 3] = np.maximum(fg[..., 3], layer[..., 3])
    save_webp(np.clip(fg[1118:1536], 0, 255).astype(np.uint8),
              BASE / 'layers/rc_Foreground.webp', quality=88)

    # ---------- masks ----------
    mx, my, owned = piecewise_inverse_maps()
    M = RC / 'masks'
    M.mkdir(parents=True, exist_ok=True)

    land = load(CAND / 'land-out.png')
    land = (land[..., 3] if land.ndim == 3 else land) > 127
    alpha_webp(land.astype(np.uint8) * 255, M / 'land_mask.webp')

    iw = warp_central(mask_alpha('internal_water_mask.webp')) > 127
    alpha_webp(iw.astype(np.uint8) * 255, M / 'internal_water_mask.webp')

    sea = ~land & ~iw
    alpha_webp(sea.astype(np.uint8) * 255, M / 'sea_mask.webp')

    coast = cv2.distanceTransform(sea.astype(np.uint8), cv2.DIST_L2, 5)
    alpha_webp(np.clip(coast, 0, 255), M / 'coast_distance.webp')
    alpha_webp(np.clip(cv2.resize(coast, (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'coast_distance.half.webp')
    alpha_webp(np.clip(cv2.resize(coast, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'coast_distance.hi.webp')

    ldist = cv2.distanceTransform(land.astype(np.uint8), cv2.DIST_L2, 5)
    alpha_webp(np.clip(ldist, 0, 255), M / 'land_distance.webp')
    alpha_webp(np.clip(cv2.resize(ldist, (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'land_distance.half.webp')
    alpha_webp(np.clip(cv2.resize(ldist, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'land_distance.hi.webp')

    # Painted-detail shore masks ride the same piece warp as their land piece:
    # coast shapes are preserved under the uniform scale, so the warped alpha
    # lands on the new shoreline with its painted falloff intact. Detail is
    # zeroed on backdrop-owned sea (no ghosts over the vacated-land fill).
    for name in ('shallow_mask', 'foam_mask', 'foam_clean', 'foam_strokes'):
        alpha_webp(warp_owner(mask_alpha(f'{name}.webp'), mx, my, nearest=False) * owned, M / f'{name}.webp')
    alpha_webp(cv2.resize(warp_owner(mask_alpha('foam_clean.webp'), mx, my, nearest=False) * owned,
                          (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), M / 'foam_clean.half.webp')
    alpha_webp(cv2.resize(warp_owner(mask_alpha('foam_strokes.webp'), mx, my, nearest=False) * owned,
                          (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), M / 'foam_strokes.half.webp')

    for name in ('canopy_mask',):
        alpha_webp(warp_owner(mask_alpha(f'{name}.webp'), mx, my), M / f'{name}.webp')
    for name in ('lake_shimmer_mask', 'waterfall_mask', 'waterfall_impact_mask',
                 'waterfall_basin_mask', 'waterfall_lake_mask', 'river_flow_mask'):
        src = BASE / f'masks/{name}.webp'
        if src.exists():
            alpha_webp(warp_central(mask_alpha(f'{name}.webp')), M / f'{name}.webp')
    for name in ('foam_mask.hi', 'foam_clean.hi', 'foam_strokes.hi',
                 'shallow_mask.hi', 'internal_water_mask.hi', 'land_mask.hi', 'sea_mask.hi'):
        src = BASE / f'masks/{name}.webp'
        if src.exists():
            stem = name.split('.')[0]
            lo = load(RC / f'masks/{stem}.webp')
            alpha_webp(cv2.resize(lo[..., 3], (W * 2, H * 2), interpolation=cv2.INTER_LINEAR),
                       M / f'{name}.webp')

    # raster indexes — piecewise warp (land classes keep their piece transform)
    for name in ('region_ids.png', 'biome_ids.png'):
        src = BASE / name
        if src.exists():
            im = load(src)
            Image.fromarray(warp_owner(im, mx, my, nearest=True)).save(RC / name)

    # ---------- coordinate JSONs ----------
    J = RC

    def remap_points(d):
        out = dict(d)
        out['points'] = [dict(p, **dict(zip(('x', 'y'), map(lambda v: round(v, 2), land_rule(p['x'], p['y'])))))
                         for p in d['points']]
        if 'wonder' in d and d['wonder']:
            w = dict(d['wonder'])
            if 'x' in w and 'y' in w:
                w['x'], w['y'] = map(lambda v: round(v, 2), land_rule(w['x'], w['y']))
            out['wonder'] = w
        return out

    d = json.load(open(BASE / 'points.json'))
    json.dump(remap_points(d), open(J / 'points.json', 'w'))

    # regions.json / biomes.json — bounds + normalized centres
    for fname, key in (('regions.json', 'regions'), ('biomes.json', 'biomes')):
        d = json.load(open(BASE / fname))
        items = []
        for r in d[key]:
            r = dict(r)
            if 'bounds' in r:
                r['bounds'] = warp_rect(r['bounds'])
            if 'center' in r:
                cx, cy = r['center'][0] * W, r['center'][1] * H
                nx, ny = central(cx, cy)
                r['center'] = [round(nx / W, 4), round(ny / H, 4)]
            if 'areaFraction' in r:
                r['areaFraction'] = round(r['areaFraction'] * S * S, 5)
            items.append(r)
        out = dict(d)
        out[key] = items
        json.dump(out, open(J / fname, 'w'))

    # land-life / weather anchors — points + radius on continent
    for fname in ('land-life-anchors.json', 'weather-anchors.json'):
        d = json.load(open(BASE / fname))
        out = dict(d)
        if 'anchors' in d:
            out['anchors'] = []
            for a in d['anchors']:
                a = dict(a)
                if 'x' in a:
                    a['x'], a['y'] = map(lambda v: round(v, 2), central(a['x'], a['y']))
                if 'radius' in a:
                    a['radius'] = round(a['radius'] * S, 2)
                out['anchors'].append(a)
        json.dump(out, open(J / fname, 'w'))

    # ambient-director — cells / routes / exclusion geometry all world-px
    d = json.load(open(BASE / 'ambient-director.json'))
    out = dict(d)
    if 'zones' in d:
        zones = []
        for z in d['zones']:
            z = dict(z)
            if 'cells' in z:
                z['cells'] = [[round(central(c[0], c[1])[0], 1), round(central(c[0], c[1])[1], 1)] + list(c[2:]) for c in z['cells']]
            for k in ('maxTravelPx', 'coastPx'):
                if k in z:
                    z[k] = round(z[k] * S, 2)
            zones.append(z)
        out['zones'] = zones
    for key in ('routes', 'exclusions'):
        if key in d:
            arr = []
            for item in d[key]:
                it = dict(item)
                for pk in ('points', 'poly', 'polygon', 'path'):
                    if pk in it:
                        it[pk] = [[round(v, 1) for v in central(p[0], p[1])] + list(p[2:]) for p in it[pk]]
                for ck in ('x', 'y'):
                    if ck in it:
                        it['x'], it['y'] = map(lambda v: round(v, 1), central(it['x'], it['y']))
                        break
                arr.append(it)
            out[key] = arr
    json.dump(out, open(J / 'ambient-director.json', 'w'))

    # fauna / sea-life — {x,y} dicts plus [x,y] pairs only under coordinate keys
    COORD_KEYS = {'points', 'poly', 'polygon', 'polygons', 'path', 'cells', 'route',
                  'waypoints', 'anchors', 'takeoffs', 'exclusions', 'zones', 'safePolygons'}

    def walk_coords(node, in_coords=False):
        if isinstance(node, dict):
            node = dict(node)
            if 'x' in node and 'y' in node and isinstance(node['x'], (int, float)) and isinstance(node['y'], (int, float)):
                node['x'], node['y'] = map(lambda v: round(v, 2), central(node['x'], node['y']))
            for k, v in node.items():
                if k in ('x', 'y'):
                    continue
                node[k] = walk_coords(v, in_coords or k in COORD_KEYS)
            return node
        if isinstance(node, list):
            if in_coords and len(node) == 2 and all(isinstance(v, (int, float)) for v in node):
                return [round(v, 2) for v in central(node[0], node[1])]
            return [walk_coords(v, in_coords) for v in node]
        return node

    def scale_local(node):
        """Plate-local layouts: multiply every numeric coord by S (§17 inventory scale-local)."""
        if isinstance(node, dict):
            return {k: scale_local(v) for k, v in node.items()}
        if isinstance(node, list):
            return [scale_local(v) for v in node]
        if isinstance(node, (int, float)) and not isinstance(node, bool):
            return node * S
        return node

    for fname in ('fauna.json', 'sea-life.json'):
        d = json.load(open(BASE / fname))
        json.dump(walk_coords(d), open(J / fname, 'w'))

    # secondary-water — rivers/lakes/confluences/basin all on the continent
    d = json.load(open(BASE / 'secondary-water.json'))
    out = dict(d)
    def warp_poly_list(polys):
        return [[[round(v, 2) for v in central(p[0], p[1])] + list(p[2:]) for p in poly] for poly in polys]
    def warp_glints(pts):
        return [dict(p, **dict(zip(('x', 'y'), map(lambda v: round(v, 2), central(p['x'], p['y']))))) for p in pts]
    for key in ('rivers', 'lakes', 'confluences'):
        if key in d:
            items = []
            for it in d[key]:
                it = dict(it)
                if 'glintPoints' in it:
                    it['glintPoints'] = warp_glints(it['glintPoints'])
                if 'safePolygons' in it:
                    it['safePolygons'] = warp_poly_list(it['safePolygons'])
                items.append(it)
            out[key] = items
    if 'basin' in d:
        b = dict(d['basin'])
        for kk in list(b.keys()):
            if isinstance(b[kk], dict) and 'rect' in b[kk]:
                b[kk] = dict(b[kk], rect=warp_rect(b[kk]['rect']))
        out['basin'] = b
    json.dump(out, open(J / 'secondary-water.json', 'w'))

    # fx JSONs
    fx = J / 'fx'
    (fx / 'night').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/night/night-lights.json'))
    out = dict(d)
    out['lights'] = [dict(l, **dict(zip(('x', 'y'), map(lambda v: round(v, 2), central(l['x'], l['y'])))),
                          **({'r': round(l['r'] * S, 2)} if 'r' in l else {})) for l in d['lights']]
    json.dump(out, open(fx / 'night/night-lights.json', 'w'))

    (fx / 'volcano').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/volcano/crater.json'))
    out = dict(d)
    x0, y0 = central(d['x'], d['y'])
    out['x'], out['y'] = round(x0, 2), round(y0, 2)
    out['w'], out['h'] = round(d['w'] * S, 2), round(d['h'] * S, 2)
    out['centre'] = [round(v, 2) for v in central(*d['centre'])]
    out['semiAxes'] = [round(a * S, 3) for a in d['semiAxes']]
    json.dump(out, open(fx / 'volcano/crater.json', 'w'))

    (fx / 'village').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/village/village.json'))
    out = dict(d)
    z = d['zone']
    zx, zy = central(z['x'], z['y'])
    out['zone'] = {'x': round(zx, 2), 'y': round(zy, 2), 'w': round(z['w'] * S, 2),
                   'h': round(z['h'] * S, 2),
                   'feather': dict(z['feather'], px=round(z['feather']['px'] * S, 2))}
    json.dump(out, open(fx / 'village/village.json', 'w'))
    # plate-local layouts scale ×0.9 (local coords, not world transform)
    for sub in ('elements/elements.json', 'parts/bastions.json'):
        src = BASE / f'fx/village/{sub}'
        if src.exists():
            d = json.load(open(src))
            (fx / 'village' / sub.split('/')[0]).mkdir(parents=True, exist_ok=True)
            json.dump(scale_local(d), open(fx / f'village/{sub}', 'w'))

    # ---------- manifest clone ----------
    m = json.load(open(BASE / 'manifest.json'))
    m['pack']['packRoot'] = '/assets/world/mappa2/rc/'
    m['pack']['generator'] = dict(m['pack'].get('generator', {}),
                                pipelineVersion='mappa2-recomposed-v1')
    rename = {'base_flat.webp': 'rc_base_flat.v2.webp', 'Mare.webp': 'rc_Mare.v2.webp',
              'Foreground.webp': 'rc_Foreground.webp'}
    for l in m['surfaceLayers']:
        if l['file'] in rename:
            l['file'] = rename[l['file']]
    m['pack']['canopyLayers'] = []  # canopy art is baked into the recomposed base
    for rk in ('flowRect', 'impactRect', 'basinRect', 'lakeRect', 'paintedFlowRect'):
        if rk in m['pack']['waterfall']:
            m['pack']['waterfall'][rk] = warp_rect(m['pack']['waterfall'][rk])
    if 'regions' in m:
        m['regions'] = [dict(r, bounds=warp_rect(r['bounds'])) for r in m['regions']]
    json.dump(m, open(BASE / 'manifest.rc.json', 'w'), indent=1)
    json.dump(m, open(RC / 'manifest.json', 'w'), indent=1)

    # ---------- symlink farm for unchanged art ----------
    skip_dirs = {'layers', 'tiles', 'debug', 'masks'}
    rewritten = set()
    for p in RC.rglob('*'):
        if p.is_file() and not p.is_symlink():
            rewritten.add(p.relative_to(RC))
    linked = 0
    for p in BASE.rglob('*'):
        rel = p.relative_to(BASE)
        if rel.parts[0] in skip_dirs or not p.is_file() or rel in rewritten:
            continue
        dst = RC / rel
        if dst.exists() or dst.is_symlink():
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        os.symlink(os.path.relpath(p, dst.parent), dst)
        linked += 1
    # masks not regenerated → link the remainder
    for p in (BASE / 'masks').rglob('*'):
        rel = Path('masks') / p.name if p.is_file() else None
        if rel is None:
            continue
        dst = RC / rel
        if not dst.exists() and not dst.is_symlink():
            dst.parent.mkdir(parents=True, exist_ok=True)
            os.symlink(os.path.relpath(p, dst.parent), dst)
            linked += 1
    print(f'pack: {linked} symlinks, masks+layers+JSON written under {RC.relative_to(ROOT)}')


if __name__ == '__main__':
    main()

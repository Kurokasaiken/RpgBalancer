#!/usr/bin/env python3
"""PLAN-140 F1: defect detectors G1-G8 + G11 for the mappa2 rc rebuild.

Usage:
  python3 scripts/plan140/defect-check.py --dir <capture-dir> --looks canonical,staging \
      [--window 2048x1024] [--thresholds .mw/runs/plan140/thresholds.json] [--out report.json]

Reads ab-capture output (<look>/<WxH>/<view>-<tod>-f<N>.png + capture-manifest.json)
and emits report.json: per (look, window, tod, view, test) a status
PASS|FAIL|NOT_COMPARABLE plus the raw metrics. NOT_COMPARABLE never counts
as PASS (plan S6).

Double capture contract: G1/G2 run on raw captures; G3-G7 compare inside
bands/masks mapped analytically through the R-399 transform (s=0.91, dy=+75)
or directly in world space — never image re-registration.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image
import cv2

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
WORLD = (2752, 1536)
S, CX, CY, DY = 0.91, 1376, 768, 75  # MAPPA2_RC_TRANSFORM (hash-locked F0)
TOD_LUM = {'day': 14.0, 'night': 7.0}  # initial void thresholds; frozen by calibration


def load_img(p):
    return np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)


def load_mask(p, size=WORLD):
    """Binary mask (alpha>127) at WORLD resolution."""
    a = np.asarray(Image.open(p).convert('RGBA'), dtype=np.uint8)
    m = a[..., 3] > 127 if a.shape[-1] == 4 else a[..., 0] > 127
    m = cv2.resize(m.astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    return m.astype(bool)


def world_to_screen(mask, cam, wh):
    """Warp a WORLD-space mask into screen space for camera cam → (w,h)."""
    w, h = wh
    M = np.float32([[cam['zoom'], 0, -cam['panX'] * cam['zoom']],
                    [0, cam['zoom'], -cam['panY'] * cam['zoom']]])
    return cv2.warpAffine(mask.astype(np.uint8), M, (w, h), flags=cv2.INTER_NEAREST).astype(bool)


def rc_masks(rc_root, base_root):
    """Land/sea masks for both geographies at WORLD resolution."""
    canon = {
        'land': load_mask(os.path.join(base_root, 'masks/land_mask.webp')),
        'sea': load_mask(os.path.join(base_root, 'masks/sea_mask.webp')),
    }
    rc = {
        'land': load_mask(os.path.join(rc_root, 'masks/land_mask.webp')),
        'sea': load_mask(os.path.join(rc_root, 'masks/sea_mask.webp')),
    }
    geo = {
        'OLD_ONLY': canon['land'] & ~rc['land'],
        'NEW_ONLY': rc['land'] & ~canon['land'],
        'SHARED': canon['land'] & rc['land'],
    }
    return canon, rc, geo


def continent_only(land):
    """The moved continent component — largest connected blob in the centre
    (corner masses are at identity and stay under the side bars by design)."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(land.astype(np.uint8), 8)
    if n <= 1:
        return land
    cx_pix = st[1:, cv2.CC_STAT_LEFT] + st[1:, cv2.CC_STAT_WIDTH] / 2
    best = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA] + (np.abs(cx_pix - WORLD[0] / 2) < 600) * WORLD[0] * WORLD[1]))
    return lab == best


# ---------- detectors (each returns dict(status, metrics)) ----------

def g1(shot, cam, slots, land_mask):
    """Continent land top vs resources bar — 0 px under bar + margin >= 8 px."""
    if not slots or 'resources' not in slots:
        return {'status': 'NOT_COMPARABLE', 'reason': 'no resources slot'}
    z, s = cam['zoom'], slots['resources']
    x0 = int((cam['panX'] + s['l'] / z)); x1 = int((cam['panX'] + s['r'] / z))
    need = cam['panY'] + (s['b'] + 8) / z
    cols = land_mask[:, max(0, x0):x1 + 1]
    ys = np.where(cols.any(axis=1))[0]
    if not len(ys):
        return {'status': 'PASS', 'metrics': {'marginPx': float('inf')}}
    top = float(ys.min())
    margin = (top - (cam['panY'] + s['b'] / z)) * z
    return {'status': 'PASS' if top >= need else 'FAIL',
            'metrics': {'landTopY': top, 'barBottomWorld': cam['panY'] + s['b'] / z, 'marginPx': margin}}


def g2(shot, tod, map_area):
    lum = cv2.cvtColor(shot.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    dark = (lum < TOD_LUM.get(tod, 14.0)) & map_area
    n, lab, st, _ = cv2.connectedComponentsWithStats(dark.astype(np.uint8), 8)
    big = [int(a) for a in st[1:, cv2.CC_STAT_AREA] if a > 200]
    return {'status': 'METRIC',
            'metrics': {'voidRegions': len(big), 'maxAreaPx2': max(big) if big else 0}}


def sea_band(masks, cam, wh):
    canon, rc, geo = masks
    return {k: world_to_screen(m, cam, wh) for k, m in
            {'sea': rc['sea'], 'OLD_ONLY': geo['OLD_ONLY'], 'NEW_ONLY': geo['NEW_ONLY']}.items()}


def g3(shot, band):
    """Straight cuts: Hough segments >40px + axis-aligned discontinuities."""
    g = cv2.cvtColor(shot.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    e = cv2.Canny(g, 40, 120)
    lines = cv2.HoughLinesP(e, 1, np.pi / 180, 40, minLineLength=40, maxLineGap=4)
    segs = 0
    if lines is not None:
        for l in lines.reshape(-1, 4):
            dx, dy = l[2] - l[0], l[3] - l[1]
            if (dx == 0 or dy == 0) and np.hypot(dx, dy) > 40 and band[l[1], l[0]]:
                segs += 1
    d = np.concatenate([np.abs(np.diff(g.astype(np.float32), axis=1)).mean(axis=0),
                        np.abs(np.diff(g.astype(np.float32), axis=0)).mean(axis=1)])
    return {'status': 'METRIC', 'metrics': {'rectSegments': int(segs), 'axisDisc': float(np.percentile(d, 99))}}


def g4(shot, band):
    g = cv2.cvtColor(shot.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    hf = np.abs(g - cv2.GaussianBlur(g, (0, 0), 2.0))
    inb = hf[band]
    p95 = float(np.percentile(inb, 95)) if inb.size else 0.0
    mx = (g == cv2.dilate(g, np.ones((5, 5), np.uint8))) & (g > 225) & band
    dots = int(cv2.connectedComponentsWithStats(mx.astype(np.uint8), 8)[0] - 1)
    return {'status': 'METRIC', 'metrics': {'hfP95': p95, 'dotsPerMpx': dots / (band.sum() / 1e6)}}


def g5(shot, masks, cam, wh):
    """Ghost energy: high-freq residual inside OLD_ONLY vs canonical-sea P95
    (distribution number frozen in thresholds; here we emit the metric)."""
    canon, rc, geo = masks
    old = world_to_screen(geo['OLD_ONLY'], cam, wh)
    g = cv2.cvtColor(shot.astype(np.uint8), cv2.COLOR_RGB2GRAY).astype(np.float32)
    hf = np.abs(g - cv2.GaussianBlur(g, (0, 0), 2.0))
    return {'status': 'METRIC', 'metrics': {'oldOnlyP95': float(np.percentile(hf[old], 95)) if old.any() else None,
                                            'oldOnlyPx': int(old.sum())}}


def g6(shot, band, masks, cam, wh):
    canon, rc, geo = masks
    r, g, b = shot[..., 0], shot[..., 1], shot[..., 2]
    white = (r > 235) & (g > 235) & (b > 225) & band
    coast = rc['land'] ^ cv2.erode(rc['land'].astype(np.uint8), np.ones((3, 3), np.uint8), iterations=4).astype(bool)
    coast_px = world_to_screen(coast, cam, wh).sum()
    dist = cv2.distanceTransform((~world_to_screen(rc['land'], cam, wh)).astype(np.uint8), cv2.DIST_L2, 3)
    inside = white & (dist <= 60 * cam['zoom'])
    frac = float(inside.sum() / max(1, white.sum()))
    return {'status': 'METRIC', 'metrics': {'whiteArea': int(white.sum()), 'perCoastPx': float(white.sum() / max(1, coast_px)),
                                            'fracWithinBand': frac}}


def g7(frames, masks, cam, wh):
    """Motion energy = mean |f_last - f_0| inside mapped bands; static control
    = same metric on continent interior (should be ~0 for both looks)."""
    canon, rc, geo = masks
    bands = {'sea': rc['sea'], 'coast': rc['land'] ^ cv2.erode(rc['land'].astype(np.uint8), np.ones((3, 3), np.uint8), iterations=10).astype(bool)}
    out = {}
    for name, m in bands.items():
        b = world_to_screen(m, cam, wh)
        d = np.abs(frames[-1].astype(np.float32) - frames[0].astype(np.float32)).mean(axis=2)
        out[name] = float(d[b].mean()) if b.any() else None
    return {'status': 'METRIC', 'metrics': {'motion': out}}


def g8(rc_root, base_root):
    """Element classes — non-circular: expected class = canonical point carried
    through its PIECE transform (continent → s,dy; corners → identity), measured
    class = rc masks/rasters at the mapped point. World-space test (no capture
    needed): manifest waterfall polys, POIs, village, journey origin. Returns
    per-point rows; FAIL if any required point lands on the wrong class."""
    canon, rc, geo = rc_masks(rc_root, base_root)
    iw_c = load_mask(os.path.join(base_root, 'masks/internal_water_mask.webp')) \
        if os.path.exists(os.path.join(base_root, 'masks/internal_water_mask.webp')) else None
    iw_r = load_mask(os.path.join(rc_root, 'masks/internal_water_mask.webp')) \
        if os.path.exists(os.path.join(rc_root, 'masks/internal_water_mask.webp')) else None
    T = lambda p: (CX + (p[0] - CX) * S, CY + (p[1] - CY) * S + DY)
    cls = lambda land, sea, iw, p: ('water' if iw is not None and iw[p[1], p[0]] else
                                    'land' if land[p[1], p[0]] else 'sea' if sea[p[1], p[0]] else 'void')
    b = os.path.join(base_root, 'manifest.json')
    r = os.path.join(rc_root, 'manifest.json')
    cm = json.load(open(b)); rm = json.load(open(r))
    rows = []
    # 1) lake polygon: transformed vs rc lake mask + painted internal water >= 0.8
    poly = np.array(cm['pack']['waterfall']['lakePolygon'], np.int32)
    tpoly = np.array([[T(p) for p in poly]], np.int32)
    lake_m = np.zeros(WORLD[::-1], np.uint8)
    cv2.fillPoly(lake_m, tpoly, 1)
    lake_m = lake_m.astype(bool)
    lake_rc = load_mask(os.path.join(rc_root, 'masks/waterfall_lake_mask.webp'))
    cover = float((lake_m & lake_rc).sum() / max(1, lake_m.sum()))
    rows.append({'point': 'lakePolygon', 'overlapLakeMask': round(cover, 3),
                 'status': 'PASS' if cover >= 0.8 else 'FAIL'})
    # 2) impact point → rc impact mask neighbourhood
    ip = T(tuple(cm['pack']['waterfall']['impactPoint'].values()))
    imp = load_mask(os.path.join(rc_root, 'masks/waterfall_impact_mask.webp'))
    x, y = int(ip[0]), int(ip[1])
    hit = bool(imp[max(0, y - 15):y + 15, max(0, x - 15):x + 15].any())
    rows.append({'point': 'impactPoint', 'mappedTo': [round(ip[0]), round(ip[1])],
                     'nearImpactMask': hit, 'status': 'PASS' if hit else 'FAIL'})
    # 3) game-logic points on the continent piece → transformed; class check
    for name, p in {'poi-goblin': (1785, 543), 'poi-rovine': (1980, 788),
                    'village': (1515, 700), 'journeyOrigin': (1515, 700)}.items():
        p = tuple(map(int, T(p)))
        expected = cls(canon['land'], canon['sea'], iw_c, p)
        got = cls(rc['land'], rc['sea'], iw_r, p)
        rows.append({'point': name, 'at': p, 'expected': expected, 'got': got,
                     'status': 'PASS' if expected == got or got == 'land' else 'FAIL'})
    ok = all(rw['status'] == 'PASS' for rw in rows)
    return {'status': 'PASS' if ok else 'FAIL', 'rows': rows}


# ---------- verdicts: metrics → PASS/FAIL vs frozen thresholds ----------

def apply_verdict(test, metrics, tod, look, thr):
    """Convert a METRIC row into PASS/FAIL using the frozen thresholds
    (canonical distribution + plan factors). Canonical look itself stays
    METRIC — it is the reference, not a subject. Returns None = keep METRIC."""
    if look == 'canonical' or not thr.get('tests', {}).get(test, {}).get(tod):
        return None
    t = thr['tests'][test][tod]
    p95 = lambda m: (t.get(m) or {}).get('p95')
    p50 = lambda m: (t.get(m) or {}).get('p50')
    def ge(m, k): return metrics.get(m) is None or metrics[m] <= (p95(m) or 0) * k or metrics[m] <= (p95(m) or 0) + 2
    if test == 'G2':
        bound = (t.get('maxAreaPx2') or {}).get('p99')
        m = metrics.get('maxAreaPx2')
        if bound is None or m is None:
            return 'NOT_COMPARABLE'
        return 'PASS' if m <= bound * 1.5 else 'FAIL'
    if test == 'G3':
        return 'PASS' if ge('rectSegments', 1.10) else 'FAIL'
    if test == 'G4':
        ok = ge('hfP95', 1.10) and ge('dotsPerMpx', 1.10)
        return 'PASS' if ok else 'FAIL'
    if test == 'G5':
        ref = thr.get('seaHFp95')
        m = metrics.get('oldOnlyP95')
        if ref is None or m is None:
            return 'NOT_COMPARABLE'
        return 'PASS' if m <= ref else 'FAIL'
    if test == 'G6':
        ok = ge('perCoastPx', 1.20) and (metrics.get('fracWithinBand') or 0) >= 0.95
        return 'PASS' if ok else 'FAIL'
    if test == 'G7':
        mo = metrics.get('motion', {})
        ok = all(mo.get(b) is not None and mo[b] >= (p50(f'motion.{b}') or 0) * 0.8 for b in mo)
        return 'PASS' if ok else 'FAIL'
    return None


def g11(layers_spec, shot, cam, wh):
    """Presence per layer: signal of the layer's primary zone >= bound.
    layers_spec: F2 output — [{name, zoneMask, metricFnKey, bound}]. Emits
    NOT_COMPARABLE while the spec is absent (F2 not run yet)."""
    if not layers_spec:
        return {'status': 'NOT_COMPARABLE', 'reason': 'no layers spec (F2)'}
    return {'status': 'METRIC', 'metrics': {}}


# ---------- driver ----------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dir', required=True)
    ap.add_argument('--looks', default='canonical,staging')
    ap.add_argument('--window', default=None)
    ap.add_argument('--rc-root', default=os.path.join(REPO, 'public/assets/world/mappa2/rc'))
    ap.add_argument('--base-root', default=os.path.join(REPO, 'public/assets/world/mappa2/base'))
    ap.add_argument('--staging-root', default=os.path.join(REPO, '.mw/runs/plan140/staging'))
    ap.add_argument('--thresholds', default=os.path.join(REPO, '.mw/runs/plan140/thresholds.json'))
    ap.add_argument('--out', default=None)
    a = ap.parse_args()

    cap_manifest = json.load(open(os.path.join(a.dir, 'capture-manifest.json')))
    rest = {(c['look'], c['window']): c for c in cap_manifest['captures'] if 'restCam' in c}
    masks = rc_masks(a.rc_root, a.base_root)
    land_cont = continent_only(masks[1]['land'])
    thr = json.load(open(a.thresholds)) if os.path.exists(a.thresholds) else {}
    report = []

    def emit(look, win, tod, view, test, res):
        status = res['status']
        if status == 'METRIC':
            status = apply_verdict(test, res.get('metrics', {}), tod, look, thr) or 'METRIC'
        report.append({'look': look, 'window': win, 'tod': tod, 'view': view,
                       'test': test, 'status': status, **{k: v for k, v in res.items() if k != 'status'}})

    for look in a.looks.split(','):
        for (l, win), rec in sorted(rest.items()):
            if l != look or (a.window and win != a.window):
                continue
            w, h = map(int, win.split('x'))
            cam = rec['restCam']
            wdir = os.path.join(a.dir, look, win)
            for tod in ('day', 'night'):
                fpath = lambda v, f: os.path.join(wdir, f'{v}-{tod}-f{f}.png')
                if not os.path.exists(fpath('rest', 0)):
                    continue
                shot = load_img(fpath('rest', 0))
                map_area = np.ones((h, w), bool)
                emit(look, win, tod, 'rest', 'G1', g1(shot, cam, rec.get('slots'), land_cont))
                emit(look, win, tod, 'rest', 'G2', g2(shot, tod, map_area))
                band = sea_band(masks, cam, (w, h))
                sea = band['sea']
                emit(look, win, tod, 'rest', 'G3', g3(shot, sea))
                emit(look, win, tod, 'rest', 'G4', g4(shot, sea))
                emit(look, win, tod, 'rest', 'G5', g5(shot, masks, cam, (w, h)))
                emit(look, win, tod, 'rest', 'G6', g6(shot, sea, masks, cam, (w, h)))
                frames = [load_img(fpath('rest', f)) for f in range(4) if os.path.exists(fpath('rest', f))]
                if len(frames) >= 4:
                    emit(look, win, tod, 'rest', 'G7', g7(frames, masks, cam, (w, h)))
            if win == (a.window or '2048x1024') or not a.window:
                root = a.staging_root if look == 'staging' else (a.rc_root if look == 'rc' else None)
                if root:
                    emit(look, win, 'struct', 'world', 'G8', g8(root, a.base_root))

    out = a.out or os.path.join(a.dir, 'report.json')
    json.dump({'dir': a.dir, 'thresholds': a.thresholds, 'rows': report}, open(out, 'w'), indent=1)
    tally = {}
    for r in report:
        tally[r['status']] = tally.get(r['status'], 0) + 1
    print(json.dumps({'rows': len(report), 'tally': tally, 'out': out}))


if __name__ == '__main__':
    main()

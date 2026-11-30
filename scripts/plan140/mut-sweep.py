#!/usr/bin/env python3
"""PLAN-140 F1: mutation sweep — verify each synthetic defect class fires
its detector on the frozen canonical distribution (red-first evidence).

Usage: python3 scripts/plan140/mut-sweep.py [--mut .mw/runs/plan140/mutated]
Reads canonical stats from .mw/runs/plan140/calibration.json (FROZEN).
"""
import argparse, importlib.util, json, os, sys
import numpy as np

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
spec = importlib.util.spec_from_file_location('dc', os.path.join(REPO, 'scripts/plan140/defect-check.py'))
dc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(dc)

WORLD_W, WORLD_H = 2752, 1536
WIN_W, WIN_H = 2048, 1024
GRID_ZOOM = 1.6


def cam_for(view):
    if view == 'rest':
        return {'panX': 0.0, 'panY': 80.0, 'zoom': 0.7441860465116279}
    col, row = int(view[4]) % 3, int(view[4]) // 3
    cx, cy = (col * 2 + 1) * WORLD_W / 6, (row * 2 + 1) * WORLD_H / 4
    return {'panX': cx - WIN_W / (2 * GRID_ZOOM), 'panY': cy - WIN_H / (2 * GRID_ZOOM), 'zoom': GRID_ZOOM}


# mutation class -> (detector, metric) expected to spike/drop vs canonical p95/p99
EXPECT = {
    'blocks': [('G3', 'rectSegments'), ('G4', 'hfP95')],
    'coast-shift': [('G6', 'whiteArea'), ('G6', 'fracWithinBand')],
    'dark-lines': [('G3', 'axisDisc')],
    'dots': [('G4', 'dotsPerMpx')],
    'foam-sat': [('G6', 'whiteArea'), ('G6', 'perCoastPx')],
    'layer-removed': [('G7', 'motion.sea'), ('G6', 'whiteArea')],
    'layer-flattened': [('G7', 'motion.sea'), ('G4', 'hfP95')],
    'void': [('G2', 'voidRegions'), ('G2', 'maxAreaPx2')],
}


def canon_stat(cal, test, metric):
    t = cal.get('tests', {}).get(test, {}).get('day', {}).get(metric)
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mut', default=os.path.join(REPO, '.mw/runs/plan140/mutated'))
    ap.add_argument('--cal', default=os.path.join(REPO, '.mw/runs/plan140/calibration.json'))
    ap.add_argument('--rc-root', default=os.path.join(REPO, 'public/assets/world/mappa2/rc'))
    ap.add_argument('--base-root', default=os.path.join(REPO, 'public/assets/world/mappa2/base'))
    ap.add_argument('--out', default=None)
    a = ap.parse_args()

    cal = json.load(open(a.cal))
    masks = dc.rc_masks(a.rc_root, a.base_root)
    truth = json.load(open(os.path.join(a.mut, 'truth.json')))
    wh = (WIN_W, WIN_H)
    rows, tally = [], {'FIRED': 0, 'MISSED': 0, 'NO-STAT': 0}

    for e in truth:
        view = e['file'].split('-day-')[0]
        cam = cam_for(view)
        shot = dc.load_img(os.path.join(a.mut, e['file']))
        band = dc.sea_band(masks, cam, wh)
        sea = band['sea']
        mets = {}
        mets['G2'] = dc.g2(shot, 'day', np.ones((WIN_H, WIN_W), bool))['metrics']
        mets['G3'] = dc.g3(shot, sea)['metrics']
        mets['G4'] = dc.g4(shot, sea)['metrics']
        mets['G5'] = dc.g5(shot, masks, cam, wh)['metrics']
        mets['G6'] = dc.g6(shot, sea, masks, cam, wh)['metrics']

        fired = []
        for test, metric in EXPECT.get(e['mutation'], []):
            key = metric if '.' not in metric else metric
            val = mets.get(test, {}).get(metric)
            if val is None and '.' in metric:
                val = mets.get(test, {}).get('motion', {}).get(metric.split('.')[1])
            st = canon_stat(cal, test, metric.replace('motion.', 'motion.'))
            fired.append({'test': test, 'metric': metric, 'value': val,
                          'canon': st})
        # verdict: fired if any expected metric exceeds canon p99 (or > p95 for void)
        hit = any((f['value'] is not None and f['canon'] and
                   (f['value'] > f['canon'].get('p99', float('inf')) or
                    (f['canon'].get('p99', 0) == 0 and f['value'] > 0)))
                  for f in fired)
        verdict = 'FIRED' if hit else ('MISSED' if all(f['canon'] for f in fired) else 'NO-STAT')
        tally[verdict] += 1
        rows.append({'file': e['file'], 'mutation': e['mutation'], 'verdict': verdict,
                     'expect': fired, 'all': mets})

    out = a.out or os.path.join(a.mut, 'sweep.json')
    json.dump({'rows': rows, 'tally': tally}, open(out, 'w'), indent=1)
    for r in rows:
        exp = ', '.join(f"{f['test']}.{f['metric']}={f['value']}(p99={f['canon'].get('p99') if f['canon'] else '-'})"
                        for f in r['expect'])
        print(f"{r['verdict']:8} {r['file']:44} {exp}")
    print(json.dumps({'tally': tally, 'out': out}))


if __name__ == '__main__':
    main()

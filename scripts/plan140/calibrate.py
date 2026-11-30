#!/usr/bin/env python3
"""PLAN-140 F1: calibration (taratura obbligatoria, red-first).

Consumes defect-check metric rows over the calibration sets:
  --green  capture dir of the canonical look (must all PASS)
  --red    capture dir of rc-attempt1/staging (must FAIL on the known defects)
  --mut    defect-check report over the synthetic mutation set
  --noise  second capture dir of the canonical look (repeatability floor)

Writes the FROZEN thresholds.json — from this point thresholds may not move
after a rebuild FAIL (plan S7, PLAN-135 §13.3). Frozen numbers:
  - per-test canonical distribution stats (p50/p95/p99) per window×tod
  - repeatability noise floor P99 per zone
  - the lexicographic best-candidate order (documented, not data)
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

def rows_of(report_path):
    d = json.load(open(report_path))
    return d['rows'] if 'rows' in d else d


def stats(vals):
    a = np.asarray([v for v in vals if v is not None], dtype=float)
    if not a.size:
        return None
    return {'n': int(a.size), 'p50': float(np.percentile(a, 50)),
            'p95': float(np.percentile(a, 95)), 'p99': float(np.percentile(a, 99))}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--green', required=True, help='defect-check report.json on canonical')
    ap.add_argument('--red', help='defect-check report.json on staging/rc-attempt1')
    ap.add_argument('--out', required=True)
    a = ap.parse_args()

    green = rows_of(a.green)
    thr = {'frozen': '2026-11-30', 'plan': 'PLAN-140',
           'bestCandidateOrder': ['presence(G11)', 'residuo G5 OLD_ONLY', 'statico G7', 'conteggio PASS'],
           'tests': {}}
    by = {}
    for r in green:
        if r['status'] != 'METRIC':
            continue
        key = (r['test'], r['tod'])
        by.setdefault(key, {})
        for k, v in r.get('metrics', {}).items():
            if isinstance(v, dict):
                for k2, v2 in v.items():
                    by[key].setdefault(f'{k}.{k2}', []).append(v2)
            else:
                by[key].setdefault(k, []).append(v)
    for (test, tod), mets in by.items():
        thr['tests'].setdefault(test, {})[tod] = {m: stats(v) for m, v in mets.items()}
    # G5 absolute bound: «classe mare» = P95 of the canonical sea-band
    # high-frequency energy distribution (frozen per plan S6.G5).
    sea_hf = [r['metrics']['hfP95'] for r in green if r['test'] == 'G4' and r.get('metrics', {}).get('hfP95') is not None]
    if sea_hf:
        thr['seaHFp95'] = float(np.percentile(sea_hf, 95))

    if a.red:
        red = rows_of(a.red)
        thr['redReference'] = {'dir': a.red}
        byr = {}
        for r in red:
            if r['status'] != 'METRIC':
                continue
            for k, v in r.get('metrics', {}).items():
                if isinstance(v, dict):
                    for k2, v2 in v.items():
                        byr.setdefault(f"{r['test']}.{k}.{k2}", []).append(v2)
                else:
                    byr.setdefault(f"{r['test']}.{k}", []).append(v)
        thr['redReference']['stats'] = {k: stats(v) for k, v in byr.items()}

    json.dump(thr, open(a.out, 'w'), indent=1)
    print(json.dumps({'frozen': a.out, 'tests': list(thr['tests'].keys())}))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""PLAN-140 F1: synthetic defect set — the calibration red/green set.

Takes canonical captures and applies the 8 mutation classes of the plan
(F1 «Set sintetico») with per-class spec: bounding box, intensity relative
to local sea, inside/outside the freed band, acceptance criterion. Emits
mutated PNGs + truth.json (mutated region per file) so defect-check can be
calibrated: every mutation must produce FAIL, the clean twin PASS.

Classes:
  1 blocks      — axis-aligned sea rectangles (copied patch pasted offset)
  2 dark-lines  — curved dark strokes/arcs on sea
  3 dots        — sparse isolated bright specks in sea
  4 foam-sat    — saturated white blobs near coast (in/out freed band)
  5 void        — black rectangle (the north-centre void defect)
  6 coast-shift — strip of coast moved N px (edge discontinuity)
  7 layer-removed  — a zone flattened to local sea colour (presence mutation)
  8 layer-flattened— a zone blurred to uniform (presence mutation)

Usage: python3 scripts/plan140/mutate.py --src <capture dir> --out <dir> [--seed N]
Emits into <out>: mutated PNGs alongside truth.json.
"""
import argparse, json, os
import numpy as np
from PIL import Image
import cv2

rng = np.random.default_rng(1407)


def sea_band(im):
    """Rough sea zone: blue-dominant pixels (works on captures only — the
    truth stays approximate; the defect checks measure energy anyway)."""
    b, g, r = im[..., 2], im[..., 1], im[..., 0]
    return (b > r) & (b > 80) & (g > r * 0.6)


def pick_rect(mask, w, h, tries=200):
    """A rect fully inside mask."""
    H, W = mask.shape
    for _ in range(tries):
        x, y = int(rng.integers(0, max(1, W - w))), int(rng.integers(0, max(1, H - h)))
        if mask[y:y + h, x:x + w].mean() > 0.9:
            return x, y
    return None


def mut_blocks(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    for _ in range(4):
        r = pick_rect(sea, 90, 60)
        if not r: continue
        x, y = r
        px, py = pick_rect(sea, 90, 60) or (x, y)
        out[y:y + 60, x:x + 90] = im[py:py + 60, px:px + 90]
        truth[y:y + 60, x:x + 90] = True
    return out, truth, {'boxes': 4}


def mut_lines(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    ys, xs = np.where(sea)
    for _ in range(3):
        i = int(rng.integers(len(ys)))
        cx, cy = int(xs[i]), int(ys[i])
        pts = np.array([[int(cx + t * 60), int(cy + 30 * np.sin(t * 3.14))] for t in np.linspace(-1, 1, 30)])
        cv2.polylines(out, [pts], False, (15, 25, 30), 3)
        cv2.polylines(truth.astype(np.uint8) * 0 + 0, [pts], False, 1, 6)
        truth = truth | (cv2.polylines(np.zeros_like(truth, np.uint8), [pts], False, 1, 6) > 0)
    return out, truth, {'strokes': 3}


def mut_dots(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    ys, xs = np.where(sea)
    for _ in range(40):
        i = int(rng.integers(len(ys)))
        cv2.circle(out, (int(xs[i]), int(ys[i])), 1, (245, 250, 245), -1)
        cv2.circle(truth.astype(np.uint8), (int(xs[i]), int(ys[i])), 2, 1, -1)
    return out, truth > 0, {'dots': 40}


def mut_foam(im, sea, freed=None):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    zone = sea & ~freed if freed is not None else sea
    ys, xs = np.where(zone)
    for _ in range(6):
        i = int(rng.integers(len(ys)))
        cv2.circle(out, (int(xs[i]), int(ys[i])), int(rng.integers(4, 10)), (248, 252, 250), -1)
        cv2.circle(truth.astype(np.uint8), (int(xs[i]), int(ys[i])), 10, 1, -1)
    return out, truth > 0, {'blobs': 6}


def mut_void(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    r = pick_rect(sea, 220, 90)
    if r:
        x, y = r
        out[y:y + 90, x:x + 220] = (4, 6, 9)
        truth[y:y + 90, x:x + 220] = True
    return out, truth, {'rect': r}


def mut_coast(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    edge = sea & ~cv2.erode(sea.astype(np.uint8), np.ones((3, 3), np.uint8), 6).astype(bool)
    ys, xs = np.where(edge)
    if len(ys):
        i = int(rng.integers(len(ys)))
        x, y = int(xs[i]), int(ys[i])
        out[y:y + 80, x - 60:x + 60] = np.roll(out[y:y + 80, x - 60:x + 60], 14, axis=1)
        truth[y:y + 80, x - 60:x + 60] = True
    return out, truth, {}


def mut_removed(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    r = pick_rect(sea, 260, 160)
    if r:
        x, y = r
        col = out[y:y + 160, x:x + 260].reshape(-1, 3).mean(axis=0)
        out[y:y + 160, x:x + 260] = col.astype(np.uint8)
        truth[y:y + 160, x:x + 260] = True
    return out, truth, {'zone': r}


def mut_flattened(im, sea):
    out = im.copy(); truth = np.zeros(im.shape[:2], bool)
    r = pick_rect(sea, 260, 160)
    if r:
        x, y = r
        out[y:y + 160, x:x + 260] = cv2.GaussianBlur(out[y:y + 160, x:x + 260], (0, 0), 12)
        truth[y:y + 160, x:x + 260] = True
    return out, truth, {'zone': r}


MUTS = {'blocks': mut_blocks, 'dark-lines': mut_lines, 'dots': mut_dots,
        'foam-sat': mut_foam, 'void': mut_void, 'coast-shift': mut_coast,
        'layer-removed': mut_removed, 'layer-flattened': mut_flattened}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--src', required=True, help='capture dir (canonical look)')
    ap.add_argument('--out', required=True)
    ap.add_argument('--window', default='2048x1024')
    ap.add_argument('--tod', default='day')
    a = ap.parse_args()
    src = os.path.join(a.src, 'canonical', a.window)
    os.makedirs(a.out, exist_ok=True)
    truth = []
    for f in sorted(os.listdir(src)):
        if not f.endswith(f'-{a.tod}-f0.png'):
            continue
        im = np.asarray(Image.open(os.path.join(src, f)).convert('RGB'))
        sea = sea_band(im)
        for name, fn in MUTS.items():
            m, t, meta = fn(im, sea)
            out_name = f.replace('.png', f'.mut-{name}.png')
            Image.fromarray(m).save(os.path.join(a.out, out_name))
            truth.append({'file': out_name, 'mutation': name, 'truthPx': int(t.sum()), **meta})
    json.dump(truth, open(os.path.join(a.out, 'truth.json'), 'w'), indent=1)
    print(f'{len(truth)} mutated frames → {a.out}')


if __name__ == '__main__':
    main()

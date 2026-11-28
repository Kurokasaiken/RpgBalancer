#!/usr/bin/env python3
"""PLAN-138 — «right half» route: from Gemini's raw image to the finished hero bar.

Gemini paints the right half of the bar (scene + how the frame lines enter it and end) on the
half-template (`.mw/specs/composition-system/half/`). This script turns that raw image into the
bar that goes on /game, and NEVER replaces Gemini's painting with anything else:

1. key the magenta plate (alpha); colours from the black plate when given (aligned to the
   matte), otherwise unmixed from the magenta plate with magenta despill;
2. align Gemini's frame lines to ours: vertical shift searched on the rail rows right after
   the cut (Gemini redraws them within a few px);
3. the left half is OURS, pixel-exact: the real Tempo slim mirrored shell up to the cut,
   cross-faded into Gemini's frame over a short stretch of the dark zone, where a small
   mismatch does not show;
4. crop to the /game budgets (above: half a bar height; below: a quarter; right: one bar
   height past the end), feather the crop edges; report how much of the painting the crop
   removed, so an image that overflows too much is visible in the numbers;
5. report: sha256 of inputs/outputs, line shift, left-half difference (must be 0), crop loss.

Output geometry = the same crop as build-hero-layers.py (frame at y=73 in the output), so
`scripts/plan138/mock-hero-final.py` shows it on /game with live title, countdown and gem.

Usage: build-hero-half.py --magenta raw.png [--black raw-black.png] --out bar.png [--report r.json]
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
HALF = ROOT / '.mw/specs/composition-system/half'
GEO = json.loads((HALF / 'hero-half-geometry.json').read_text())
SHELL = ROOT / 'public/assets/ui/hud-real/time/bar-slim-empty.webp'


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, ROOT / rel)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--magenta', required=True)
    ap.add_argument('--black', default=None)
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', default=None)
    ap.add_argument('--fade-css', type=float, default=24, help='cross-fade from our left half into Gemini after the cut')
    args = ap.parse_args()

    W, H = GEO['canvas']
    FX, FY, FW, FH = GEO['frameRectPx']
    PPC = GEO['pxPerCss']
    SEAM = GEO['seam']['px']
    bhb = load('bhb', 'scripts/plan138/build-hero-bar.py')
    bhl = load('bhl', 'scripts/plan138/build-hero-layers.py')
    bebe = bhb._load_helper()

    mag = np.asarray(Image.open(args.magenta).convert('RGB').resize((W, H), Image.LANCZOS))
    alpha, _ = bhb.alpha_from_magenta_adaptive(mag)
    alpha = alpha.astype(np.float64)
    plate = {'source': 'magenta-unmix'}
    if args.black:
        blk = np.asarray(Image.open(args.black).convert('RGB').resize((W, H), Image.LANCZOS))
        (dx, dy), iou, mism = bhb._align_black(alpha, blk, x_from=SEAM)
        if iou is not None and iou > 0.6 and (dx, dy) != (0, 0):
            blk = np.roll(blk, (dy, dx), (0, 1))
        rgb = bebe.colors_from_black_reference(blk.astype(np.float32), alpha.astype(np.float32)).astype(np.float64)
        plate = {'source': 'black-plate', 'shift': [int(dx), int(dy)], 'iou': round(float(iou), 3), 'mismatch': round(float(mism), 4)}
    else:
        rgb, alpha = bhl.unmix_painting(mag, bhb)

    # 2. align Gemini's frame lines to ours (vertical), on the rail rows right after the cut
    shell = ImageOps.mirror(Image.open(SHELL).convert('RGBA')).resize((FW, FH), Image.LANCZOS)
    ours = np.zeros((H, W, 4))
    ours[FY:FY + FH, FX:FX + FW] = np.asarray(shell).astype(np.float64)
    x0, x1 = SEAM + 4, min(SEAM + round(40 * PPC), W)
    prof_ours = (ours[:, SEAM - round(30 * PPC):SEAM - 4, :3].mean(2) * (ours[:, SEAM - round(30 * PPC):SEAM - 4, 3] / 255)).mean(1)
    lum_g = (rgb[:, x0:x1].mean(2) * alpha[:, x0:x1]).mean(1)
    best, best_dy = -1e18, 0
    for dy in range(-8, 9):
        g = np.roll(lum_g, dy)
        a_, b_ = prof_ours[FY - 10:FY + FH + 10], g[FY - 10:FY + FH + 10]
        score = float(np.dot(a_ - a_.mean(), b_ - b_.mean()))
        if score > best:
            best, best_dy = score, dy
    if best_dy:
        rgb = np.roll(rgb, best_dy, 0)
        alpha = np.roll(alpha, best_dy, 0)

    # 3. left half ours, pixel-exact; cross-fade into Gemini after the cut (frame rows only)
    xs = np.arange(W)
    w_g = smooth((xs - SEAM) / max(1.0, args.fade_css * PPC))[None, :]       # 0 = ours, 1 = Gemini
    frame_rows = np.zeros((H, 1)); frame_rows[FY - 2:FY + FH + 2] = 1
    w = np.where(frame_rows > 0, w_g, (xs >= SEAM)[None, :].astype(float))  # outside the frame: Gemini from the cut on
    o_a = ours[..., 3] / 255.0
    out_a = o_a * (1 - w) + alpha * w
    out_rgb = (ours[..., :3] * (o_a * (1 - w))[..., None] + rgb * (alpha * w)[..., None]) / np.maximum(out_a, 1e-6)[..., None]
    left_diff = float(np.abs(out_rgb[FY:FY + FH, FX:SEAM - 2] - ours[FY:FY + FH, FX:SEAM - 2, :3])[o_a[FY:FY + FH, FX:SEAM - 2] > 0.99].max())

    # 4. crop to the /game budgets
    cy1, cy2 = FY - round(24 * PPC), FY + FH + round(15 * PPC)
    cx2 = FX + FW + round(53 * PPC)
    total = float((alpha * (xs >= SEAM)[None, :]).sum())
    kept = float((alpha[cy1:cy2, SEAM:cx2]).sum())
    crop_loss = 1 - kept / max(total, 1e-6)
    rgba = np.dstack([out_rgb, out_a * 255]).clip(0, 255).astype(np.uint8)[cy1:cy2, :cx2]
    a8 = bebe.feather_crop_edges(rgba[:, :, 3].astype(np.float32) / 255.0)
    rgba[:, :, 3] = np.clip(a8 * 255, 0, 255).astype(np.uint8)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba).save(out)

    rep = {
        'route': 'right half (Gemini paints from the cut; left half ours)',
        'magenta': {'file': args.magenta, 'sha256': sha(args.magenta)},
        'black': {'file': args.black, 'sha256': sha(args.black)} if args.black else None,
        'plate': plate,
        'lineShiftPx': best_dy,
        'leftHalfMaxDiff': round(left_diff, 3),
        'cropLoss': round(crop_loss, 4),
        'output': {'file': str(out), 'size': [rgba.shape[1], rgba.shape[0]], 'frameTopInOutputPx': FY - cy1, 'sha256': sha(out)},
        'checks': {'leftHalfIdentical': left_diff < 0.5, 'cropLossUnder15pct': crop_loss < 0.15},
    }
    if args.report:
        Path(args.report).write_text(json.dumps(rep, indent=1))
    print(json.dumps(rep, indent=1))


if __name__ == '__main__':
    main()

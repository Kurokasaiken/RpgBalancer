#!/usr/bin/env python3
"""PLAN-138 hero pipeline — stage 3 deterministic post for the Events hero bar.

Inputs (per bar):
- the Gemini recompose output on magenta (--magenta)
- the SAME image re-exported on pure black (--black)
- the stage-0 template on magenta (--template, default hero-template-magenta.png)
- geometry (--geo, default hero-template-geometry.json)

Steps:
1. alpha matte from the magenta plate (background dominance auto-anchored —
   Gemini does not always emit pure #FF00FF).
2. colors from the black plate (bounded unmix, same technique as
   build-events-battle-empty.py). When --black is omitted, colors are unmixed
   directly from the magenta plate against its measured background —
   equivalent math, used when the black re-export is not available yet.
3. lockedFrame re-impose: inside the zone named in geometry, the TRUE frame
   pixels from the template replace whatever Gemini drew (it always repaints
   the frame), feathered at the zone's right edge where the art dissolves.
4. crop to the /game seat budgets (top 16 / bottom 15 / right 34 css) and
   feather the crop boundary.
5. report: sha256 of inputs/output, lockedFrame diff (=0 by construction),
   measured overhangs vs budget.

Usage: python3 scripts/plan138/build-hero-bar.py --name villaggio \
  --magenta raw/villaggio-bar-f2-0.png --black raw/villaggio-bar-black-0.png \
  --out public-candidate/hero-events-villaggio.webp
"""
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
DEF_GEO = ROOT / 'test-results/plan138-direction/hero-template-geometry.json'
DEF_TEMPLATE = ROOT / 'test-results/plan138-direction/hero-template-magenta.png'


def _load_helper():
    """Reuse the alpha/color helpers from build-events-battle-empty.py."""
    p = ROOT / 'scripts/hud-real/build-events-battle-empty.py'
    spec = importlib.util.spec_from_file_location('bebe', p)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()


def alpha_from_magenta_adaptive(rgb: np.ndarray) -> np.ndarray:
    """Like alpha_from_magenta but anchors on the plate's own background
    dominance (Gemini sometimes emits a muted magenta instead of #FF00FF)."""
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    dom = ((r.astype(np.float32) + b.astype(np.float32)) * 0.5) - g.astype(np.float32)
    h, w = dom.shape
    corners = np.concatenate([
        dom[:40, :40].ravel(), dom[:40, -40:].ravel(),
        dom[-40:, :40].ravel(), dom[-40:, -40:].ravel()])
    bg = float(np.percentile(corners, 90))
    anchor = max(bg, 180.0)  # never below a sane magenta
    alpha = np.clip((anchor - dom) / max(anchor - 25.0, 1.0), 0, 1)
    alpha = np.where(alpha < 0.025, 0, alpha)
    return np.power(alpha, 0.88), bg


def _align_black(alpha: np.ndarray, blk: np.ndarray, x_from: int = 600):
    """Register the black plate to the alpha matte in the painted region.

    Gemini's 'same image on black' is not guaranteed pixel-exact; a few px of
    drift smears the unmixed colors. Binary-mask IoU over integer shifts.
    Returns (dx, dy) to apply to blk, best IoU, and mismatch fraction."""
    lum = cv2.cvtColor(blk, cv2.COLOR_RGB2GRAY)
    painted = np.zeros(alpha.shape, bool)
    painted[:, x_from:] = True
    a = (alpha > 0.5) & painted
    b = (lum > 30) & painted
    best = (0, 0, -1.0)
    for dy in range(-16, 17):
        for dx in range(-16, 17):
            bb = np.roll(b, (dy, dx), (0, 1))
            iou = float((a & bb).sum()) / max(float((a | bb).sum()), 1.0)
            if iou > best[2]:
                best = (dx, dy, iou)
    dx, dy, iou = best
    mism = float(((alpha > 0.5) & (lum < 12) & painted).sum()) / max(float(a.sum()), 1.0)
    return (dx, dy), iou, mism


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--name', required=True)
    ap.add_argument('--magenta', required=True)
    ap.add_argument('--black', default=None)
    ap.add_argument('--template', default=str(DEF_TEMPLATE))
    ap.add_argument('--geo', default=str(DEF_GEO))
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', default=None)
    args = ap.parse_args()

    geo = json.loads(Path(args.geo).read_text())
    fx, fy, fw, fh = geo['frameRect']
    ppc = geo['pxPerCss']
    ov = geo['screen']['overhangCss']
    lx, ly, lw, lh = geo['zones']['lockedFrame']

    bebe = _load_helper()
    mag = np.array(Image.open(args.magenta).convert('RGB'))
    blk = np.array(Image.open(args.black).convert('RGB')) if args.black else None
    tpl = np.array(Image.open(args.template).convert('RGB'))
    assert mag.shape == tpl.shape and (blk is None or blk.shape == mag.shape), (mag.shape, None if blk is None else blk.shape, tpl.shape)

    alpha, bg_dom = alpha_from_magenta_adaptive(mag)
    plate_shift, plate_iou, plate_mism = (0, 0), None, None
    if args.black:
        (sx, sy), plate_iou, plate_mism = _align_black(alpha, blk)
        plate_shift = (sx, sy)
        if (sx, sy) != (0, 0) and plate_iou is not None and plate_iou > 0.6:
            blk = np.roll(blk, (sy, sx), (0, 1))
        rgb = bebe.colors_from_black_reference(blk.astype(np.float32), alpha)
        color_src = 'black-plate'
    else:
        # unmix from the magenta plate: rgb = (plate - (1-a)*bg) / a
        h, w = mag.shape[:2]
        bgc = np.concatenate([
            mag[:40, :40].reshape(-1, 3), mag[:40, -40:].reshape(-1, 3),
            mag[-40:, :40].reshape(-1, 3), mag[-40:, -40:].reshape(-1, 3)])
        bg_rgb = np.median(bgc, axis=0).astype(np.float32)
        af = np.clip(alpha, 0.25, 1.0)[:, :, None]
        unmixed = np.clip((mag.astype(np.float32) - (1 - af) * bg_rgb) / af, 0, 255)
        weight = np.clip((alpha - 0.15) / 0.55, 0, 1)[:, :, None]
        rgb = np.clip(mag.astype(np.float32) * (1 - weight) + unmixed * weight, 0, 255)
        # despill: any leftover magenta cast in semi-transparent edges — a pixel
        # whose (r+b)/2 exceeds g looks purple because the key residual is
        # magenta; pull g up toward the r/b floor, weighted by how far the px
        # sits inside the fringe band (alpha between .05 and .95).
        rr, gg, bb = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
        spill = np.clip(np.minimum(rr, bb) - gg, 0, 255)
        fringe = np.clip((alpha - 0.05) / 0.4, 0, 1) * np.clip((0.98 - alpha) / 0.4, 0, 1)
        rgb[:, :, 1] = np.clip(gg + spill * fringe * 0.85, 0, 255)
        color_src = 'magenta-unmix'

    # --- lockedFrame re-impose -------------------------------------------
    x1, y1 = max(lx, 0), max(ly, 0)
    x2, y2 = min(lx + lw, tpl.shape[1]), min(ly + lh, tpl.shape[0])
    tpl_zone = tpl[y1:y2, x1:x2].astype(np.float32)
    tr, tg, tb = tpl_zone[:, :, 0], tpl_zone[:, :, 1], tpl_zone[:, :, 2]
    tpl_dom = (tr + tb) * 0.5 - tg                  # magenta dominance per px
    hard = (tpl_dom < 140).astype(np.float32)       # solid frame px — NO dilate
    # despill the template's own AA band: edge px are baked frame-over-magenta.
    # With M=(255,0,255) the smallest coverage consistent with all channels is
    # a = max(1-r/255, 1-b/255, g/255); unmix recovers the true frame color and
    # the rim becomes correctly semi-transparent instead of an opaque pink line.
    a_est = np.maximum(np.maximum(1 - tr / 255.0, 1 - tb / 255.0), tg / 255.0)
    a_est = np.clip(a_est, 0.08, 1.0)
    contaminated = tpl_dom > 15
    tpl_fix = tpl_zone.copy()
    af3 = a_est[:, :, None]
    unmixed = tpl_zone.copy()
    unmixed[:, :, 0] = (tr - (1 - a_est) * 255.0) / a_est
    unmixed[:, :, 2] = (tb - (1 - a_est) * 255.0) / a_est
    unmixed[:, :, 1] = tg / a_est
    tpl_fix = np.where(contaminated[:, :, None], np.clip(unmixed, 0, 255), tpl_zone)
    m_edge = cv2.GaussianBlur(hard, (3, 3), 0)      # ~1px soft silhouette only
    fade = np.ones((y2 - y1, x2 - x1), np.float32)
    F = 80.0  # right-edge handoff where the painting already dissolves the frame
    xx = np.arange(x2 - x1, dtype=np.float32)
    fade *= np.clip(((x2 - x1) - xx) / F, 0, 1)
    cov = m_edge * np.where(contaminated, a_est, 1.0) * fade
    m = cov[:, :, None]
    out_zone = rgb[y1:y2, x1:x2]
    a_zone = alpha[y1:y2, x1:x2][:, :, None]
    rgb[y1:y2, x1:x2] = tpl_fix * m + out_zone * (1 - m)
    alpha[y1:y2, x1:x2] = np.clip(cov + a_zone[:, :, 0] * (1 - cov), 0, 1)
    # diff inside locked frame (hard-locked part, fade==1 & clean frame px)
    hard = ((cov > 0.99) & (~contaminated))
    locked_diff = int((np.abs(rgb[y1:y2, x1:x2] - tpl_zone).max(-1) * hard).max()) if hard.any() else 0

    rgba = np.dstack([rgb, np.clip(alpha * 255, 0, 255)]).astype(np.uint8)

    # --- crop to the /game seat budgets -----------------------------------
    cx1 = max(lx, 0)  # left: canvas edge margin kept (gem is inside bar box)
    cx1 = 0
    cy1 = max(fy - round(ov['top'] * ppc), 0)
    cy2 = min(fy + fh + round(ov['bottom'] * ppc), rgba.shape[0])
    cx2 = min(fx + fw + round(ov['right'] * ppc), rgba.shape[1])
    rgba = rgba[cy1:cy2, cx1:cx2]
    a = bebe.feather_crop_edges(rgba[:, :, 3].astype(np.float32) / 255.0)
    rgba[:, :, 3] = np.clip(a * 255, 0, 255).astype(np.uint8)

    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgba, 'RGBA').save(out, 'WEBP' if out.suffix == '.webp' else 'PNG', lossless=True)

    # measured overhang of the final alpha vs budget (in css)
    aa = rgba[:, :, 3] > 8
    bar_x0, bar_y0 = fx - cx1, fy - cy1
    bar_y1 = bar_y0 + fh
    ys, xs = np.where(aa)
    meas = {
        'top_css': round(float(max(0, bar_y0 - ys.min())) / ppc, 1),
        'bottom_css': round(float(max(0, ys.max() - bar_y1)) / ppc, 1),
        'right_css': round(float(max(0, xs.max() - (bar_x0 + fw))) / ppc, 1),
    }
    report = {
        'name': args.name,
        'inputs': {k: sha(Path(v)) for k, v in
                   [('magenta', args.magenta), ('template', args.template)]
                   + ([('black', args.black)] if args.black else [])},
        'colorSource': color_src,
        'output': {'file': str(out), 'sha256': sha(out), 'size': list(rgba.shape[1::-1])},
        'bgDominance': round(bg_dom, 1),
        'plateAlign': {'shift': list(plate_shift), 'iou': None if plate_iou is None else round(plate_iou, 3),
                       'mismatchFrac': None if plate_mism is None else round(plate_mism, 4)},
        'lockedFrameDiffMax': locked_diff,
        'crop': [cx1, cy1, cx2, cy2],
        'overhangBudget': ov,
        'overhangMeasured': meas,
    }
    rep = Path(args.report) if args.report else out.with_suffix('.report.json')
    rep.write_text(json.dumps(report, indent=1))
    print(json.dumps(report, indent=1))


if __name__ == '__main__':
    main()

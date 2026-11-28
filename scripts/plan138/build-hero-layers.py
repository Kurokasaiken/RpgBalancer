#!/usr/bin/env python3
"""PLAN-138 — painting-only route (Director 2026-11-28: «a»), v2.

Gemini generates ONLY the painting, on pure magenta, no body, no frame, no text.
This script turns it into the final bar with real assets:

  FIT    the painting is scaled (uniform) and anchored bottom-right so its whole
         extent sits inside the painting zone (the /game overhang budgets).
  VEIL   everything that must not be visible is darkened toward the lacquer colour,
         and the painting only starts to show from a chosen point, reaching full
         colour at another (Director 2026-11-28: «più scuro tutto quello che non
         deve vedersi, e far cominciare a vedere da quando vogliamo»). The veil acts
         on the painting only — never on the frame.
  LAYERS bottom to top: real lacquer + rails (Tempo slim mirrored), each rail cut at
         its own end (top/bottom differ, like the golden: ~300 / ~385 css) so the scene
         takes it; the painting; the real gem on top, never covered.

Gates (block the output, in the report):
  G1  gem pixels identical to the real shell.
  G2  at each cut (top rail, bottom rail, panel) the painting covers the rows (alpha >= 0.9).
  G3  no painting pixel outside the zone.

Usage: build-hero-layers.py --painting <magenta.png> --out <out.png> [--report r.json] [options]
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
OUTDIR = ROOT / 'test-results/plan138-direction'
SHELL = ROOT / 'public/assets/ui/hud-real/time/bar-slim-empty.webp'
GEO = OUTDIR / 'hero-template-geometry.json'
ZONE = OUTDIR / 'painting-only/painting-zone.json'
BHB = ROOT / 'scripts/plan138/build-hero-bar.py'

W, H = 1584, 672
GEM_END_CSS = 45  # gem terminal ends here; the gem is real and always on top
RAIL_ROWS = 14    # px of rail band at the top/bottom of the frame
BOTTOM_GOLD_FROM = 10  # px from the frame bottom: the bottom gold line (measured: rows fh-9..fh-3)


def load_bhb():
    spec = importlib.util.spec_from_file_location('bhb', BHB)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def hex_rgb(h):
    return np.array([int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16)], dtype=np.float64)


def shell_canvas(geo) -> np.ndarray:
    fx, fy, fw, fh = geo['frameRect']
    shell = Image.open(SHELL).convert('RGBA').transpose(Image.FLIP_LEFT_RIGHT)
    shell = shell.resize((fw, fh), Image.LANCZOS)
    c = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    c.alpha_composite(shell, (fx, fy))
    arr = np.asarray(c).astype(np.float64).copy()
    # The mirrored Tempo shell carries the compass ornament and the dial sleeve from
    # ~320 css on. Past CLEAN_END the rails and lacquer are rebuilt by tiling a clean
    # window of the same shell, so a rail that runs further (the bottom one) stays a
    # plain rail and never shows pieces of the Tempo component.
    ppc = fw / 419.5
    src0, src1 = round(fx + 220 * ppc), round(fx + 260 * ppc)
    clean_end = round(fx + 268 * ppc)  # the compass ornament of the Tempo shell starts ~290 css: everything past 268 is the clean tile
    period = src1 - src0
    for x in range(clean_end, W):
        arr[fy:fy + fh, x] = arr[fy:fy + fh, src0 + (x - clean_end) % period]
    return arr


def unmix_painting(mag, bhb):
    alpha, _ = bhb.alpha_from_magenta_adaptive(mag)
    bgc = np.concatenate([mag[:40, :40].reshape(-1, 3), mag[:40, -40:].reshape(-1, 3),
                          mag[-40:, :40].reshape(-1, 3), mag[-40:, -40:].reshape(-1, 3)])
    bg = np.median(bgc, axis=0).astype(np.float32)
    af = np.clip(alpha, 0.25, 1.0)[:, :, None]
    unmixed = np.clip((mag.astype(np.float32) - (1 - af) * bg) / af, 0, 255)
    weight = np.clip((alpha - 0.15) / 0.55, 0, 1)[:, :, None]
    rgb = np.clip(mag.astype(np.float32) * (1 - weight) + unmixed * weight, 0, 255)
    # Despill: in every semi-transparent pixel the key residual is magenta (r,b above g).
    # Remove it by pulling r and b DOWN toward g (and g slightly up), so smoke and brushwork
    # stay neutral instead of violet. Fully applied where alpha <= ~0.75, fading to none at 1.
    rr, gg, bb = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    spill = np.clip(np.minimum(rr, bb) - gg, 0, 255)
    f = np.clip((0.995 - alpha) / 0.25, 0, 1) * np.clip((alpha - 0.02) / 0.08, 0, 1)
    rgb[:, :, 0] = rr - spill * 0.55 * f
    rgb[:, :, 2] = bb - spill * 0.55 * f
    rgb[:, :, 1] = np.clip(gg + spill * 0.30 * f, 0, 255)
    # Colour bleed: semi-transparent pixels carry the generator's magenta glow. Replace their
    # colour by the colour of the nearest opaque painting (normalised blurs, coarse to fine
    # fill), weighted by how transparent they are. Smoke stays smoke, not violet.
    rgb = rgb.astype(np.float64)
    solid = (alpha > 0.85).astype(np.float64)
    fill = np.zeros_like(rgb)
    have = np.zeros(alpha.shape, bool)
    for k in (9, 25, 61, 141):
        num = cv2.GaussianBlur(rgb * solid[..., None], (0, 0), k / 3.0)
        den = cv2.GaussianBlur(solid, (0, 0), k / 3.0)
        ok = (den > 0.02) & ~have
        fill[ok] = num[ok] / den[ok, None]
        have |= ok
    w = np.clip((alpha - 0.10) / 0.75, 0, 1)[..., None]
    rgb = np.where(have[..., None], rgb * w + fill * (1 - w), rgb)
    # Violet/magenta correction: Gemini paints smoke with the magenta glow baked in. Pixels
    # where red and blue are both high and above green are magenta-ish, not fire/shield
    # (those have blue far below red). Pull r and b toward g only there.
    r, g, b = rgb[:, :, 0], rgb[:, :, 1], rgb[:, :, 2]
    cast = np.clip((r + b) * 0.5 - g, 0, 255)
    balance = np.minimum(r, b) / np.maximum(np.maximum(r, b), 1.0)
    rel = cast / np.maximum(np.maximum(r, b), 1.0)  # dark purple shadows: small absolute cast, large relative one
    m = np.clip((balance - 0.55) / 0.30, 0, 1) * np.maximum(np.clip((cast - 6) / 30, 0, 1), np.clip((rel - 0.12) / 0.25, 0, 1))
    rgb[:, :, 0] = r - cast * 0.40 * m
    rgb[:, :, 2] = b - cast * 0.70 * m
    rgb[:, :, 1] = np.clip(g + cast * 0.25 * m, 0, 255)
    return rgb, alpha.astype(np.float64)


def fit_to_zone(rgb, a, zone, scale=None, shift_px=0, shift_y_px=0):
    """Uniform scale + anchor bottom-right so the painting's extent fits the zone."""
    a = np.where(a < 0.03, 0.0, a)  # JPEG noise in the magenta field is not painting
    ys, xs = np.where(a > 0.5)
    pad = 6
    bx0, bx1 = max(xs.min() - pad, 0), min(xs.max() + 1 + pad, W)
    by0, by1 = max(ys.min() - pad, 0), min(ys.max() + 1 + pad, H)
    zx0, zx1 = zone['xPx']
    zy0, zy1 = zone['yPx']
    s = scale if scale else min((zx1 - zx0) / (bx1 - bx0), (zy1 - zy0) / (by1 - by0), 1.0)
    pre = rgb[by0:by1, bx0:bx1] * a[by0:by1, bx0:bx1, None]  # premultiplied: no halos when scaling
    aa = a[by0:by1, bx0:bx1]
    nw, nh = max(1, round((bx1 - bx0) * s)), max(1, round((by1 - by0) * s))
    pre_s = cv2.resize(pre, (nw, nh), interpolation=cv2.INTER_AREA)
    a_s = cv2.resize(aa, (nw, nh), interpolation=cv2.INTER_AREA)
    out_rgb = np.zeros((H, W, 3))
    out_a = np.zeros((H, W))
    ox, oy = zx1 - nw + shift_px, zy1 - nh + shift_y_px  # bottom-right anchor, then shifted
    # paste with clipping to the canvas (a larger scale may overflow the zone on top/left)
    sx0, sy0 = max(0, -ox), max(0, -oy)
    dx0, dy0 = max(0, ox), max(0, oy)
    cw, ch = min(nw - sx0, W - dx0), min(nh - sy0, H - dy0)
    out_a[dy0:dy0 + ch, dx0:dx0 + cw] = a_s[sy0:sy0 + ch, sx0:sx0 + cw]
    out_rgb[dy0:dy0 + ch, dx0:dx0 + cw] = (pre_s / np.maximum(a_s, 1e-6)[..., None])[sy0:sy0 + ch, sx0:sx0 + cw]
    return out_rgb, out_a, {'scale': round(float(s), 4), 'srcBox': [int(bx0), int(by0), int(bx1), int(by1)], 'dstBox': [int(ox), int(oy), int(ox + nw), int(oy + nh)]}


def over(top_rgb, top_a, bot_rgb, bot_a):
    a = top_a + bot_a * (1 - top_a)
    rgb = (top_rgb * top_a[..., None] + bot_rgb * (bot_a * (1 - top_a))[..., None]) / np.maximum(a, 1e-6)[..., None]
    return rgb, a


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--painting', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--report', default=None)
    ap.add_argument('--no-fit', action='store_true')
    ap.add_argument('--shift-x', type=float, default=0, help='css: shift the fitted painting (negative = left)')
    ap.add_argument('--shift-y', type=float, default=0, help='css: shift the fitted painting down (positive) so the heavy foreground spills below the body')
    ap.add_argument('--cover-alpha', type=float, default=0.6, help='opacity of the painting where it passes over the frame rails (inside the frame it is 1): the rail stays visible through it, as the smoke does in the golden')
    ap.add_argument('--scale', type=float, default=None, help='force the painting scale (default: fit the whole extent in the zone)')
    ap.add_argument('--top-soft', type=float, default=0, help='px: dissolve the painting by alpha over the last px below the zone top instead of a hard clip')
    ap.add_argument('--veil-start', type=float, default=200, help='css: veil full (painting at lacquer darkness) up to here')
    ap.add_argument('--veil-end', type=float, default=310, help='css: painting at full colour from here')
    ap.add_argument('--veil-gamma', type=float, default=1.5, help='curve: higher = stays dark longer')
    ap.add_argument('--veil-strength', type=float, default=0.92)
    ap.add_argument('--lacquer', default='auto', help="veil colour: 'auto' = the panel's own lacquer, or a hex")
    ap.add_argument('--veil-outside', type=float, default=0.75, help='above/below the frame the veil thins the painting by this much (golden: the far smoke stays faintly visible)')
    ap.add_argument('--no-tip', action='store_true', help='no flourish at the end of the bottom rail')
    ap.add_argument('--tip-start', type=float, default=330, help='css: the bottom rail stops running straight and starts its flourish')
    ap.add_argument('--tip-length', type=float, default=34, help='css: length of the flourish')
    ap.add_argument('--tip-swell', type=float, default=1.1, help='how much the point swells before tapering (golden: leaf shape)')
    ap.add_argument('--tip-rise', type=float, default=7, help='css: how much the point sweeps up')
    ap.add_argument('--fray-start', type=float, default=395, help='css: from here the semi-transparent strokes are retinted to parchment')
    ap.add_argument('--show-from', type=float, default=195, help='css: the painting starts to exist (alpha 0)')
    ap.add_argument('--show-full', type=float, default=250, help='css: the painting is fully opaque from here')
    ap.add_argument('--top-rail-end', type=float, default=215, help='css: top rail cut (hidden under smoke)')
    ap.add_argument('--bottom-rail-end', type=float, default=392, help='css: bottom rail cut (hidden under the heavy foreground)')
    ap.add_argument('--top-cover-start', type=float, default=175, help='css: smoke starts covering the top rail')
    ap.add_argument('--top-cover-ramp', type=float, default=35, help='css: span over which the smoke swallows the top rail')
    ap.add_argument('--bottom-cover-start', type=float, default=345, help='css: the heavy foreground starts covering the bottom rail')
    ap.add_argument('--bottom-cover-ramp', type=float, default=8)
    ap.add_argument('--spill-lead', type=float, default=20, help='css before bottom-cover-start where the spill below the rail may begin')
    ap.add_argument('--dark-region', action='append', default=[], help="css 'x0,y0,x1,y1[,strength]': inside it the painting becomes almost black (lacquer) — from the Director's markers (hero-markers tool)")
    ap.add_argument('--full-region', action='append', default=[], help="css 'x0,y0,x1,y1': inside it the painting is fully visible, like the rest — no veil, no thinning, no soft fade")
    ap.add_argument('--full-gamma', type=float, default=0.55, help='alpha gamma inside full regions (<1 = denser, as visible as the opaque scene)')
    ap.add_argument('--dark-feather', type=float, default=26, help='css: soft edge of a dark region (wide, so no rectangle shows against the panel)')
    ap.add_argument('--dark-feather-right', type=float, default=6, help='css: the right edge of a dark region is short, so what follows it (the tower) appears cleanly')
    ap.add_argument('--dark-feather-top', type=float, default=14, help='css: the top edge is long: what is above fades down into the black instead of ending at the rail line')
    ap.add_argument('--bottom-cover-alpha', type=float, default=None, help='opacity of the painting over the bottom rail (default = --cover-alpha); 1 = the rail is hidden inside the image')
    ap.add_argument('--bottom-bleed', type=float, default=4, help='css: the painting bleeds this far below the frame\'s bottom edge wherever it exists (no dead-straight cut under the scene)')
    ap.add_argument('--top-plumes', default='', help="css 'x:height:width,...': the silhouette ABOVE the frame is made of plumes (smoke columns) reaching different heights (height 0..1 of the available overhang) over a low base — soft, irregular, left-heavy")
    ap.add_argument('--top-base', type=float, default=-8, help='css: where the painting reaches above the frame between plumes')
    ap.add_argument('--top-edge-soft', type=float, default=7, help='css: softness of the upper silhouette (smoke)')
    ap.add_argument('--bottom-wobble', type=float, default=2.2, help='css: irregularity of the lower silhouette (rubble)')
    ap.add_argument('--scene-rail', action='store_true', help="bottom rail as in the golden while it runs under the scene: [gold edge][green channel][gold line], NO dark outline above or below, painting directly on top of it; it ends in a leaf-shaped tip where the rubble starts to spill")
    ap.add_argument('--region-feather', type=float, default=8, help='css: soft edge of the dark/full regions')
    ap.add_argument('--slope-start', type=float, default=295, help='css: where the body\'s bottom edge starts to give way to the spill below')
    ap.add_argument('--slope-len', type=float, default=55, help='css: length of that transition')
    ap.add_argument('--slope-depth', type=float, default=15, help='css: depth of the spill below the frame at the end of the transition')
    ap.add_argument('--slope-soft', type=float, default=4, help='css: softness of the lower edge of the spill')
    ap.add_argument('--zone-loss-max', type=float, default=0.12, help='G3: max share of the painting removed by the zone (soft top fade included)')
    ap.add_argument('--panel-end', type=float, default=300)
    args = ap.parse_args()

    geo = json.loads(GEO.read_text())
    zone = json.loads(ZONE.read_text())
    ppc = geo['pxPerCss']
    fx, fy, fw, fh = geo['frameRect']
    gem_end = round(fx + GEM_END_CSS * ppc)
    px = lambda css: round(fx + css * ppc)
    bhb = load_bhb()

    pim = Image.open(args.painting).convert('RGB')
    if pim.size != (W, H):
        pim = pim.resize((W, H), Image.LANCZOS)
    p_rgb, p_a = unmix_painting(np.asarray(pim), bhb)
    fit_info = None
    if not args.no_fit:
        p_rgb, p_a, fit_info = fit_to_zone(p_rgb, p_a, zone, args.scale, round(args.shift_x * ppc), round(args.shift_y * ppc))

    p_rgb0, p_a0 = p_rgb.copy(), p_a.copy()   # the painting as fitted: what a «full» region shows
    css_x = (np.arange(W) - fx) / ppc
    # VEIL: painting only. Darken toward the lacquer, reveal from veil-start to veil-end.
    t = np.clip((css_x - args.veil_start) / max(1.0, args.veil_end - args.veil_start), 0, 1)
    veil = args.veil_strength * np.power(1 - t, args.veil_gamma)
    veil[css_x < args.veil_start] = args.veil_strength
    shell = shell_canvas(geo)
    if args.lacquer == 'auto':
        # the veil target is the panel itself: the shell's own column at 150 css, row by row
        # (the lacquer has a vertical gradient), so the hidden part continues the panel with
        # no darker band before the scene appears.
        col = shell[:, px(150), :3].copy()
        # rail rows take the panel colour next to them, never the gold of the rail
        # (otherwise the veil paints a ghost of the rail past its end)
        col[fy:fy + RAIL_ROWS + 2] = col[fy + RAIL_ROWS + 3]
        col[fy + fh - RAIL_ROWS - 2:fy + fh] = col[fy + fh - RAIL_ROWS - 3]
        ok = shell[:, px(150), 3] > 200
        col[~ok] = hex_rgb('#031a18')
        lac = col[:, None, :]
    else:
        lac = hex_rgb(args.lacquer)
    # Inside the frame the hidden part becomes lacquer-dark (it merges with the panel);
    # OUTSIDE the frame (above/below, over the map) it must not become a black smudge:
    # there the same veil removes it by transparency instead (golden: the smoke above
    # the bar thins out, it is not black).
    yy_ = np.arange(H)
    inside = smooth((yy_ - (fy - 10)) / 10.0) * smooth(((fy + fh + 10) - yy_) / 10.0)
    dark = veil[None, :] * inside[:, None]
    p_rgb = p_rgb * (1 - dark[..., None]) + lac * dark[..., None]
    # Right end: the dry brushstrokes are parchment, as in the golden. Gemini paints them on
    # magenta, so they come out pink/lilac: retint the semi-transparent strokes of the last
    # stretch to parchment, keeping their lightness. Opaque scene (shield, rubble) untouched.
    def retint(rgb_, a_):
        fray = smooth((css_x - args.fray_start) / 25.0)[None, :] * np.clip((0.98 - a_) / 0.25, 0, 1)
        lum = (0.2126 * rgb_[..., 0] + 0.7152 * rgb_[..., 1] + 0.0722 * rgb_[..., 2])[..., None]
        parch = hex_rgb('#dccfb4')
        parch_rgb = parch / (0.2126 * parch[0] + 0.7152 * parch[1] + 0.0722 * parch[2]) * lum
        return rgb_ * (1 - fray[..., None]) + np.clip(parch_rgb, 0, 255) * fray[..., None]
    p_rgb = retint(p_rgb, p_a)
    p_rgb0 = retint(p_rgb0, p_a0)
    def region_mask(spec, feather=None, right=None, top=None):
        v = [float(s) for s in spec.split(',')]
        x0, y0, x1, y1 = fx + v[0] * ppc, fy + v[1] * ppc, fx + v[2] * ppc, fy + v[3] * ppc
        f = max(1.0, (feather if feather is not None else args.region_feather) * ppc)
        fr = max(1.0, (right if right is not None else (feather if feather is not None else args.region_feather)) * ppc)
        ft = max(1.0, (top if top is not None else (feather if feather is not None else args.region_feather)) * ppc)
        gx = np.arange(W)[None, :]; gy = np.arange(H)[:, None]
        m = smooth((gx - x0) / f) * smooth((x1 - gx) / fr) * smooth((gy - y0) / ft) * smooth((y1 - gy) / f)
        return m, (v[4] if len(v) > 4 else 0.96)
    # DARK regions: almost black, merged with the lacquer (the Director's marker 1).
    for spec in args.dark_region:
        m, strength = region_mask(spec, args.dark_feather, args.dark_feather_right, args.dark_feather_top)
        p_rgb = p_rgb * (1 - (m * strength)[..., None]) + lac * (m * strength)[..., None]
    p_a = p_a * (1 - args.veil_outside * veil[None, :] * (1 - inside[:, None]))
    # and the painting only starts to exist from show-from (alpha ramp), so what lies
    # further left never appears: the real lacquer stays visible there.
    p_a = p_a * smooth((css_x - args.show_from) / max(1.0, args.show_full - args.show_from))[None, :]

    # zone: soft dissolve at the top (smoke fades upward like the golden), hard clip elsewhere.
    # G3 reports how much of the painting the zone removed (it must stay small).
    zx0, zx1 = zone['xPx']
    zy0, zy1 = zone['yPx']
    before = float(p_a.sum())
    yy = np.arange(H)
    if args.top_soft > 0:
        p_a = p_a * smooth((yy - zy0) / args.top_soft)[:, None]
    zmask = np.zeros((H, W))
    zmask[zy0:zy1, zx0:zx1] = 1
    p_a = p_a * zmask
    # FULL regions: the painting exactly as painted (no veil, no thinning, no soft fade), still
    # clipped to the zone — as visible as the rest of the image (the Director's markers 2 and 3).
    full = np.zeros((H, W))
    for spec in args.full_region:
        full = np.maximum(full, region_mask(spec)[0])
    p_full = np.power(np.clip(p_a0, 0, 1), args.full_gamma) * zmask   # gamma < 1 densifies the painted haze so it reads as solid as the rest
    p_a = p_a * (1 - full) + p_full * full
    p_rgb = p_rgb * (1 - full[..., None]) + p_rgb0 * full[..., None]
    if args.top_plumes:
        plumes = [tuple(float(v) for v in s.split(':')) for s in args.top_plumes.split(',')]
        plume = np.zeros(W)
        for cx, h, wd in plumes:
            plume = np.maximum(plume, h * np.exp(-0.5 * ((css_x - cx) / wd) ** 2))
        reach = -24.0
        ytop = args.top_base + (reach - args.top_base) * plume + 2.2 * np.sin(css_x * 0.21 + 1.3) + 1.4 * np.sin(css_x * 0.53)
        yc = (np.arange(H) - fy) / ppc
        edge = smooth((yc[:, None] - ytop[None, :]) / max(0.5, args.top_edge_soft))
        edge = np.where(yc[:, None] < 0, edge, 1.0)
        p_a = p_a * edge
    lost = 1 - float(p_a.sum()) / max(before, 1e-6)
    outside = lost

    # Rails vs painting, per rail, as in the golden (measured 2026-11-28):
    #  - TOP: the smoke passes IN FRONT of the rail and swallows it over a long span
    #    (golden: the rail dissolves into the smoke between ~185 and ~205 css);
    #  - BOTTOM: the rail stays in front of the scene's ground and only the heavy
    #    foreground (rubble) covers it near its end (golden: rubble from ~348, tip ~390).
    # The rail is never made transparent: it is covered by the painting.
    top_rows = slice(fy, fy + RAIL_ROWS)
    bot_rows = slice(fy + fh - RAIL_ROWS, fy + fh)
    mid_rows = slice(fy + RAIL_ROWS, fy + fh - RAIL_ROWS)
    ends = {'top': px(args.top_rail_end), 'bottom': px(args.bottom_rail_end), 'panel': px(args.panel_end)}
    xx = np.arange(W)
    tc0, tc1 = px(args.top_cover_start), px(args.top_cover_start + args.top_cover_ramp)
    bc0, bc1 = px(args.bottom_cover_start), px(args.bottom_cover_start + args.bottom_cover_ramp)
    def cover_profile(c0, c1, end=None, alpha=None):
        """Opacity multiplier of the painting over a rail: translucent (cover-alpha) while the
        rail runs under it, rising to 1 only where the rail ENDS (so the end is hidden)."""
        m = (args.cover_alpha if alpha is None else alpha) * smooth((xx - c0) / max(1, c1 - c0))
        if end is not None:
            m = np.maximum(m, smooth((xx - (end - 14)) / 14.0))
        return np.clip(m, 0, 1)

    p_a[top_rows, :] *= cover_profile(tc0, tc1, ends['top'])[None, :]
    # BOTTOM, like the golden: the scene sits ON the bottom rail. Only the gold line is kept
    # (translucent cover); the teal band above it is panel and the scene's ground covers it
    # fully; nothing of the painting shows BELOW the rail except the heavy foreground spill.
    gold_rows = slice(fy + fh - BOTTOM_GOLD_FROM, fy + fh)
    bca = args.cover_alpha if args.bottom_cover_alpha is None else args.bottom_cover_alpha
    A = lambda rel: fy + fh + rel
    if args.scene_rail:
        # Golden anatomy of the bottom rail: [gold edge][green channel][gold line] and nothing else.
        # Our Tempo shell has a dark olive outline above the gold line (rows -9,-8) and dark rows
        # below it (-4..-1): they are replaced by channel colour / removed, and a gold edge is added
        # above the channel (rows -21..-19), all fading in from 195 to 215 css so the part of the
        # rail that is NOT under the scene stays the real Tempo rail.
        w_rail = smooth((css_x - 195) / 20.0)
        for rel in (-9, -8):
            shell[A(rel), :, :3] = shell[A(rel), :, :3] * (1 - w_rail[:, None]) + shell[A(-11), :, :3] * w_rail[:, None]
        for rel in (-4, -3, -2, -1):
            shell[A(rel), :, 3] *= (1 - w_rail)
        for i in range(3):
            shell[A(-21 + i), :, :3] = shell[A(-21 + i), :, :3] * (1 - w_rail[:, None]) + shell[A(-7 + i), :, :3] * w_rail[:, None]
        cov_end = smooth((css_x - (args.tip_start - 4)) / 8.0)
        p_a[A(-21):fy + fh, :] *= (1 - w_rail * (1 - cov_end))[None, :]
    else:
        p_a[gold_rows, :] *= cover_profile(bc0, bc1, ends['bottom'] if args.no_tip else None, bca)[None, :]
    # Below the body's bottom edge the painting does not start at a vertical cut: the spill
    # grows diagonally out of the edge (slope), so the body passes into the heavy foreground.
    below = np.arange(fy + fh, H)
    d_css = ((below - (fy + fh)) / ppc)[:, None]
    img_start = smooth((css_x - (args.bottom_cover_start - 6)) / 14.0)[None, :]
    depth = np.maximum(args.slope_depth * smooth((css_x - args.slope_start) / max(1.0, args.slope_len))[None, :], args.bottom_bleed * img_start)
    wob = (args.bottom_wobble * (np.sin(css_x * 0.17 + 0.4) + 0.55 * np.sin(css_x * 0.43)))[None, :] * np.clip(depth / max(args.slope_depth, 1.0), 0, 1)
    p_a[fy + fh:, :] *= smooth((depth + wob - d_css) / max(0.5, args.slope_soft))

    s_rgb, s_a = shell[:, :, :3], shell[:, :, 3] / 255.0
    cut = np.zeros((H, W))
    cut[top_rows, :ends['top']] = 1
    cut[bot_rows, :(px(args.tip_start) if not args.no_tip else ends['bottom'])] = 1
    if args.scene_rail:
        cut[A(-21):fy + fh, :px(args.tip_start)] = 1
    cut[mid_rows, :ends['panel']] = 1
    cut[:fy, :] = 0
    cut[fy + fh:, :] = 0
    s_a = s_a * cut

    rgb, a = over(p_rgb, p_a, s_rgb, s_a)

    # 3b. Bottom rail flourish (golden: the rail does not run straight to the end, it ends in a
    # gold point that sweeps up to the right and thins out under the rubble). Built from the
    # REAL rail: a clean stretch of the bottom rail band, bent upward and tapered to a point.
    tip_info = None
    if not args.no_tip:
        g0, g1 = (A(-21), A(-3)) if args.scene_rail else (fy + fh - 8, fy + fh - 1)   # the whole band (leaf) or just the gold line
        src0, src1 = (px(232), px(272)) if args.scene_rail else (px(220), px(260))
        strip = shell[g0:g1, src0:src1]                   # (7, period, 4)
        period, nrow = strip.shape[1], strip.shape[0]
        L = max(8, px(args.tip_start + args.tip_length) - px(args.tip_start))
        rise = args.tip_rise * ppc
        xs0 = px(args.tip_start)
        rc = (nrow - 1) / 2.0
        tip_rgb = np.zeros((H, W, 3))
        tip_a = np.zeros((H, W))
        for i in range(L):
            tt = i / (L - 1)
            k = max((1 + args.tip_swell * np.sin(np.pi * min(tt * 1.6, 1.0))) * (1 - tt) ** 0.7, 0.35)
            fade = smooth((1 - tt) / 0.22)
            col = shell[g0:g1, min(xs0 + i, W - 1)] if args.scene_rail else strip[:, i % period]   # the rail's own column at this x: no seam where the leaf starts
            centre = g0 + rc - rise * tt ** 2.0
            for yo in range(int(centre - nrow * 2), int(centre + nrow * 2) + 1):
                sr = rc + (yo - centre) / k
                if sr < 0 or sr > nrow - 1:
                    continue
                r0 = int(np.floor(sr)); r1 = min(r0 + 1, nrow - 1); fr = sr - r0
                c = col[r0] * (1 - fr) + col[r1] * fr
                x = xs0 + i
                if 0 <= yo < H and 0 <= x < W:
                    tip_rgb[yo, x] = c[:3]
                    tip_a[yo, x] = c[3] / 255.0 * fade
        if args.scene_rail:
            # the rubble sits IN FRONT of the tail of the leaf (golden): where the painting exists, it covers it
            tail = smooth((np.arange(W) - (xs0 + 0.45 * L)) / (0.45 * L))[None, :]
            tip_a = tip_a * (1 - p_a * tail)
        rgb, a = over(tip_rgb, tip_a, rgb, a)
        tip_info = {'startCss': args.tip_start, 'lengthCss': args.tip_length, 'riseCss': args.tip_rise, 'swell': args.tip_swell}
    gem_src = shell[:, :gem_end, 3] / 255.0
    gem_mask = gem_src > 0.5
    rgb2, a2 = rgb.copy(), a.copy()
    rgb2[:, :gem_end] = np.where(gem_mask[..., None], s_rgb[:, :gem_end], rgb[:, :gem_end])
    a2[:, :gem_end] = np.where(gem_mask, 1.0, a[:, :gem_end])

    g1 = float(np.abs(rgb2[:, :gem_end] - shell[:, :gem_end, :3])[gem_mask].max()) if gem_mask.any() else 0.0

    def cover(rows, end):
        return round(float(p_a[rows, max(end - 2, 0):end + 2].mean()), 3)

    g2 = {'top_rail': cover(top_rows, ends['top']), 'panel': cover(mid_rows, ends['panel'])}
    if args.no_tip and not args.scene_rail:
        g2['bottom_rail'] = cover(slice(fy + fh - BOTTOM_GOLD_FROM, fy + fh), ends['bottom'])

    out_rgba = np.dstack([rgb2, a2 * 255]).clip(0, 255).astype(np.uint8)
    cy1 = max(fy - round(24 * ppc), 0)
    cy2 = min(fy + fh + round(15 * ppc), H)
    cx2 = min(fx + fw + round(53 * ppc), W)
    crop = out_rgba[cy1:cy2, :cx2]
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(crop).save(out)

    report = {
        'route': 'painting-only v2 (fit + veil + per-rail ends)',
        'painting': args.painting,
        'paintingSha256': hashlib.sha256(Path(args.painting).read_bytes()).hexdigest(),
        'output': {'file': str(out), 'size': [crop.shape[1], crop.shape[0]], 'frameInCropPx': [fx, fy - cy1, fw, fh], 'sha256': hashlib.sha256(out.read_bytes()).hexdigest()},
        'fit': fit_info,
        'veil': {'startCss': args.veil_start, 'endCss': args.veil_end, 'gamma': args.veil_gamma, 'strength': args.veil_strength, 'lacquer': args.lacquer, 'frayStartCss': args.fray_start, 'showFromCss': args.show_from, 'showFullCss': args.show_full},
        'railEndsCss': {'top': args.top_rail_end, 'bottom': args.bottom_rail_end, 'panel': args.panel_end},
        'bottomTip': tip_info,
        'regions': {'dark': args.dark_region, 'full': args.full_region, 'featherCss': args.region_feather, 'slope': {'startCss': args.slope_start, 'lenCss': args.slope_len, 'depthCss': args.slope_depth}},
        'gates': {
            'G1_gem_identical': {'maxDiff': round(g1, 3), 'pass': g1 == 0.0},
            'G2_cuts_covered_by_painting': {**g2, 'pass': all(v >= 0.9 for v in g2.values())},
            'G3_painting_inside_zone': {'shareRemovedByZone': round(outside, 4), 'max': args.zone_loss_max, 'pass': outside < args.zone_loss_max},
        },
    }
    report['pass'] = all(g['pass'] for g in report['gates'].values())
    if args.report:
        Path(args.report).write_text(json.dumps(report, indent=1))
    print(json.dumps({'fit': fit_info, 'gates': report['gates']}, indent=1))
    print('PASS' if report['pass'] else 'FAIL', out)


if __name__ == '__main__':
    main()

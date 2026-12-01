#!/usr/bin/env python3
"""Mount a new Eventi painting on the baptized body using the approved sagoma.

    python3 scripts/hud-real/mount-eventi-painting.py <painted.png> <out_dir>
        [--scala 1.0] [--dx 0] [--dy 0] [--no-fit]

<painted.png> is what the painter (Gemini) returns. Normal case (pipeline PLAN-138
r021): the scene ALONE on magenta, painted into `sagoma/gemini/01-forma.png` like
`02-esempio-consegna.png` (no bar). The script finds by itself where it goes:
- if the painter drew our bar anyway, it aligns on the gem (SIFT);
- otherwise it FITS the scene's silhouette onto the approved delivery silhouette
  (`sagoma/consegna-alpha.png`): uniform scale + shift that best overlap it,
  penalising paint outside. `--scala/--dx/--dy` correct that fit by hand
  (multiplied/added after the fit); `--no-fit` keeps the image as delivered.

Rules (from the sagoma, .mw/specs/hud-eventi/sagoma/):
- the body is ALWAYS the baptized one (`body-montato.png`): whatever the painter
  drew as bar is discarded;
- on the body: the painting's visibility is the sagoma's (entry, veil, panel) —
  the same anatomy for every event;
- off the body: the painting keeps its own silhouette (magenta key), but only
  inside the approved envelope (sagoma area, slightly grown);
- registration: the painted image is aligned on the body's left part (gem) when
  the painter kept it; otherwise it is only resized to the canvas.

Outputs: <name>-montato.png (over magenta), <name>-livello.png (painting layer
RGBA, to stack on body-montato.png), <name>-report.json.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SAG = ROOT / '.mw/specs/hud-eventi/sagoma'
MAG = np.array([255, 0, 255], np.float32)
KEY_GAIN = 1.08
BODY_RING = 13          # px around the body where the sagoma decides too
SPECK_MAX = 900         # px: floating bits of keyed fringe smaller than this are dropped
ENVELOPE_GROW = 28      # px the new silhouette may exceed the approved sagoma area


def key(img):
    k = np.clip((img[..., 0] - img[..., 1]) / 255, 0, 1) * np.clip((img[..., 2] - img[..., 1]) / 255, 0, 1)
    a = np.clip(1 - k * KEY_GAIN, 0, 1)
    P = np.clip(MAG + (img - MAG) / np.maximum(a, 0.05)[..., None], 0, 255)
    spill = np.clip(np.minimum(P[..., 0] - P[..., 1], P[..., 2] - P[..., 1]), 0, None)
    mix = np.clip(spill / 40.0, 0, 1)
    rest_r = np.clip(P[..., 0] - P[..., 1] - spill, 0, None)       # red excess left after the despill
    P[..., 0] -= spill + mix * 0.5 * rest_r                        # pink -> neutral/warm, not rosy
    P[..., 2] -= spill + mix * 0.15 * P[..., 1]
    # colours of the keyed fringe (a < 0.85) are unreliable (a dark purple smoke unmixes
    # to black blobs): rebuild them from the nearest solid paint, keep alpha as keyed
    solid = a >= 0.85
    if solid.any():
        ys, xs = np.where(a > 0.02)
        y0, y1, x0, x1 = max(ys.min() - 12, 0), ys.max() + 13, max(xs.min() - 12, 0), xs.max() + 13
        # nearest solid pixel (distance transform labels): never black even where no solid
        # paint is within a few px (thin brush tips)
        sd = solid[y0:y1, x0:x1]
        solid_er = cv2.erode(sd.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0   # not the edge mix
        src_mask = solid_er if solid_er.any() else sd
        _, lab = cv2.distanceTransformWithLabels((~src_mask).astype(np.uint8), cv2.DIST_L2, 3,
                                                 labelType=cv2.DIST_LABEL_PIXEL)
        sy_, sx_ = np.where(src_mask)
        lut = np.zeros((lab.max() + 1, 3), np.float32)
        lut[lab[sy_, sx_]] = P[y0:y1, x0:x1][sy_, sx_]
        fill = lut[lab]
        cand = cv2.GaussianBlur(fill, (0, 0), 2.0)             # smooth the nearest-colour map
        P[y0:y1, x0:x1] = np.where(src_mask[..., None], P[y0:y1, x0:x1], cand)
    return a, P


def align(src_rgb, body_rgba, W, H):
    """Similarity transform src → canvas, matched on the body's gem/left part."""
    h0, w0 = src_rgb.shape[:2]
    info = {'resized': [w0, h0] != [W, H], 'registered': False, 'padded': False}
    if abs(w0 / h0 - W / H) > 0.03:
        # the painter changed the aspect ratio: NEVER stretch the scene (a 16:9 answer to a
        # 2.36:1 canvas would be squeezed 31% out of proportion). Pad with magenta to the
        # canvas aspect and let the silhouette fit find scale and position.
        if w0 / h0 < W / H:
            padw = int(round(h0 * W / H)) - w0
            src_rgb = cv2.copyMakeBorder(src_rgb, 0, 0, 0, padw, cv2.BORDER_CONSTANT, value=(255, 0, 255))
        else:
            padh = int(round(w0 * H / W)) - h0
            src_rgb = cv2.copyMakeBorder(src_rgb, 0, padh, 0, 0, cv2.BORDER_CONSTANT, value=(255, 0, 255))
        info['padded'] = True
        info['contentFrac'] = (w0 / (w0 + padw)) if w0 / h0 < W / H else 1.0
    img = cv2.resize(src_rgb, (W, H), interpolation=cv2.INTER_AREA) if src_rgb.shape[:2] != (H, W) else src_rgb
    sift = cv2.SIFT_create(3000)
    ref = cv2.cvtColor(body_rgba[..., :3], cv2.COLOR_RGB2GRAY)
    mref = ((body_rgba[..., 3] > 200) & (np.arange(W)[None, :] < 650)).astype(np.uint8) * 255
    g = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
    k1, d1 = sift.detectAndCompute(g, None)
    k2, d2 = sift.detectAndCompute(ref, mref)
    if d1 is None or d2 is None or len(k2) < 8:
        return img, info
    good = [m for m, n in cv2.BFMatcher().knnMatch(d1, d2, k=2) if m.distance < 0.7 * n.distance]
    if len(good) < 12:
        return img, info
    src = np.float32([k1[m.queryIdx].pt for m in good]); dst = np.float32([k2[m.trainIdx].pt for m in good])
    M, inl = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=2.5)
    if M is None or inl.sum() < 12:
        return img, info
    scale = float(np.hypot(M[0, 0], M[1, 0]))
    if not 0.9 < scale < 1.1:
        return img, info
    info.update(registered=True, inliers=int(inl.sum()), scale=round(scale, 4),
                shift=[round(float(M[0, 2]), 1), round(float(M[1, 2]), 1)])
    out = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=(255, 0, 255))
    return out, info


def fit_silhouette(a_key, ref, W, H):
    """Uniform scale (about the canvas origin) + shift so the delivered silhouette best
    matches the approved one (least squares): FFT search at 1/4, then refine at full res."""
    q = 4
    w, h = W // q, H // q
    R = cv2.resize(ref, (w, h), interpolation=cv2.INTER_AREA)
    # least squares between the two silhouettes: maximise corr(A,R) - |A|^2/2
    FR = np.conj(np.fft.rfft2(R, s=(2 * h, 2 * w)))
    A = cv2.resize(a_key.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    best = (-1e9, 1.0, 0, 0)
    for s in np.arange(0.70, 1.301, 0.01):
        As = cv2.warpAffine(A, np.float32([[s, 0, 0], [0, s, 0]]), (w, h), flags=cv2.INTER_LINEAR)
        if As.sum() < 10:
            continue
        corr = np.fft.irfft2(np.fft.rfft2(As, s=(2 * h, 2 * w)) * FR)
        # corr[dy,dx] = sum As(y,x) R2(y+dy... ) -> shift that moves As onto R
        iy, ix = np.unravel_index(np.argmax(corr), corr.shape)
        sc = corr[iy, ix] - 0.5 * float((As ** 2).sum())
        if sc > best[0]:
            dy = -iy if iy < h else 2 * h - iy
            dx = -ix if ix < w else 2 * w - ix
            best = (sc, float(s), dx * q, dy * q)
    sc, s, dx, dy = best
    # refine at full res around the coarse optimum (soft alpha, two passes)
    Af = a_key.astype(np.float32)
    def score(s2, x, y):
        As = cv2.warpAffine(Af, np.float32([[s2, 0, x], [0, s2, y]]), (W, H), flags=cv2.INTER_LINEAR)
        return -float(((As - ref) ** 2).sum())
    top = (score(s, dx, dy), s, dx, dy)
    for span_s, step_s, span_xy, step_xy in ((0.03, 0.005, 12, 4), (0.006, 0.0015, 4, 1)):
        _, s0, x0, y0 = top
        for s2 in np.arange(s0 - span_s, s0 + span_s + 1e-9, step_s):
            for ddx in range(-span_xy, span_xy + 1, step_xy):
                for ddy in range(-span_xy, span_xy + 1, step_xy):
                    v = score(s2, x0 + ddx, y0 + ddy)
                    if v > top[0]:
                        top = (v, float(s2), x0 + ddx, y0 + ddy)
    Af = (a_key > 0.5).astype(np.float32)
    _, s, dx, dy = top
    iou_m = cv2.warpAffine(Af, np.float32([[s, 0, dx], [0, s, dy]]), (W, H)) > 0.5
    iou = float((iou_m & (ref > 0.5)).sum() / max(1, (iou_m | (ref > 0.5)).sum()))
    return np.float32([[s, 0, dx], [0, s, dy]]), {'scale': round(s, 4), 'dx': int(dx), 'dy': int(dy), 'iou': round(iou, 3)}


def suggest_alpha(P, a_key, meta):
    """Entry ramp suggested BY THE DRAWING (Director 2026-12-01: alpha follows the image, the
    tool lets him correct it). start = the sagoma's entry (cutX). end = where the painting's
    contrast (std of luminance down each column, inside the frame) reaches 50% of its plateau,
    plus 70 px of margin: the first element that really reads. Curve 3 (the Director's setting)."""
    r0, r1 = meta['panelY'][0] + 8, meta['floorY']
    x0 = int(meta['cutX'])
    xs = np.arange(x0, min(a_key.shape[1], x0 + 700))
    lum = (P * [0.299, 0.587, 0.114]).sum(-1)
    w = a_key[r0:r1, :]
    sd = np.zeros(len(xs), np.float32)
    for i, x in enumerate(xs):
        wc = w[:, x]
        if wc.sum() < 5:
            continue
        v = lum[r0:r1, x]; m = (v * wc).sum() / wc.sum()
        sd[i] = np.sqrt((((v - m) ** 2) * wc).sum() / wc.sum())
    sds = np.convolve(sd, np.ones(25) / 25, 'same')
    plateau = float(np.percentile(sds[sds > 0], 90)) if (sds > 0).any() else 0.0
    end = x0 + 300
    if plateau > 0:
        hit = np.where(sds >= 0.50 * plateau)[0]
        hit = hit[hit > 40]                       # skip the very first columns (edge of the cut)
        if len(hit):
            end = int(xs[hit[0]]) + 70
    end = int(min(max(end, x0 + 150), x0 + 450))
    # top part (above the frame): the painter fills the forma, whose top-left edge is straight; the
    # drawing's own first column of paint above the band is where the fade should start
    top = a_key[100:meta['body']['y0'] - 2, :]
    colcov = top.mean(0) if top.size else np.zeros(a_key.shape[1])
    cand = np.where(colcov[560:1100] > 0.12)[0]
    a_start = int(560 + cand[0]) if len(cand) else x0 + 40
    return {'strumento': 'eventi-alfa/v1', 'evento': 'suggerito-dal-disegno',
            'pannelloModo': 'fronte',
            # the Director's front (2026-12-01), read on the golden: right/above of this line the painting is fully
            # visible; left/below of it the alpha grows toward the line over `fronteLarghezza` px (perpendicular)
            'fronte': [[683, 238], [727, 270], [813, 297], [872, 347], [898, 397], [983, 415]],
            'fronteLarghezza': 170, 'fronteCurva': 1.5, 'fronteGrana': 0.15, 'fronteVisibilita': 0, 'fronteAreaVisibile': 0,
            # the DARK D (Director 2026-12-01: «una D scura che va da alfa a far apparire»): a dark veil on the
            # lacquer, shaped by the same front, that makes the painting appear out of the dark
            'veloForza': 0.62, 'veloLarghezza': 230, 'veloCurva': 1.2,
            'altoModo': 'sagoma', 'altoForza': 1.0,
            'altoInizioX': a_start, 'altoFineX': a_start + 120, 'altoCurva': 1.0, 'altoInclinazione': 0.4, 'inizioX': x0, 'fineX': end, 'curva': 3.0, 'righe': 'panel',
            'nota': 'suggerimento automatico: fine = dove il contrasto del dipinto arriva al 50% del suo massimo (+70 px)',
            'contrastoPlateau': round(plateau, 1)}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('painted'); ap.add_argument('out_dir')
    ap.add_argument('--scala', type=float, default=1.0)
    ap.add_argument('--dx', type=float, default=0.0)
    ap.add_argument('--dy', type=float, default=0.0)
    ap.add_argument('--no-fit', action='store_true')
    ap.add_argument('--squash-y', type=float, default=1.0,
                    help='vertical scale of the scene about its ground line (e.g. 0.70: shallower, lower mass)')
    ap.add_argument('--rampa', type=float, default=275.0,
                    help='length (px) of the entry ramp on the body: alpha rises slowly from 0 to 1 so the '
                         'green lacquer shows through the dark start. 60 = the approved golden (Castle Siege), '
                         'default 275 for new events (about to x 975)')
    ap.add_argument('--alfa-fino', type=float, default=None,
                    help='canvas x where the entry ramp reaches full opacity (e.g. 975 = the first banner '
                         'of the delivered scene); overrides --rampa')
    ap.add_argument('--alfa-json', default=None,
                    help='JSON copied from public/tools/eventi-alfa/ (inizioX, fineX, curva, righe): overrides '
                         '--rampa/--alfa-fino and the rows')
    ap.add_argument('--righe', choices=['panel', 'body'], default='panel',
                    help='rows where the entry ramp applies: panel = inside the frame (between the gold lines), '
                         'body = the whole body incl. its gold lines')
    ap.add_argument('--velo', action='store_true',
                    help='use the body WITH the dark veil baked in (the approved golden corretto look); '
                         'default is the true body, no veil (Director 2026-12-01)')
    ap.add_argument('--velo-forza', type=float, default=0.0,
                    help='light dark veil (0-1) on the true body from the entry on, e.g. 0.22; 0 = none')
    ap.add_argument('--alfa-auto', action='store_true',
                    help='take inizioX/fineX/curva from the drawing (suggest_alpha), unless --alfa-json is given')
    ap.add_argument('--pannello', choices=['fronte', 'rampa'], default=None,
                    help="how the painting enters INSIDE the frame: 'fronte' = curved D-shaped front (default), "
                         "'rampa' = horizontal ramp (--rampa/--alfa-fino/--alfa-json inizioX/fineX/curva)")
    ap.add_argument('--alto-off', action='store_true', help='no alpha on the top part (straight edge, as before)')
    ap.add_argument('--no-floor', action='store_true', help='do not pin the scene ground line to the body gold line')
    args = ap.parse_args()
    src_path, out_dir = Path(args.painted), Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    body = np.asarray(Image.open(SAG / ('body-montato.png' if args.velo else 'body-montato-nudo.png'))).astype(np.float32)
    if args.velo_forza > 0 and not args.velo:
        xs_v = np.arange(body.shape[1], dtype=np.float32)
        t_v = np.clip((xs_v - (700 - 70)) / 90.0, 0, 1); t_v = t_v * t_v * (3 - 2 * t_v)
        body[..., :3] *= (1 - args.velo_forza * t_v)[None, :, None]
    sag = np.asarray(Image.open(SAG / 'sagoma-alpha.png')).astype(np.float32) / 255
    meta = json.loads((SAG / 'sagoma.json').read_text())
    H, W = sag.shape

    src = np.asarray(Image.open(src_path).convert('RGB'))
    img, info = align(src, body.astype(np.uint8), W, H)
    img = img.astype(np.float32)
    a_key, P = key(img)
    fit = None
    if not info['registered'] and not args.no_fit:
        ref = np.asarray(Image.open(SAG / 'consegna-alpha.png')).astype(np.float32) / 255
        M, fit = fit_silhouette(a_key, ref, W, H)
    else:
        M = np.float32([[1, 0, 0], [0, 1, 0]])
    if fit is not None or args.scala != 1.0 or args.dx or args.dy:
        # manual correction on top of the fit: scale about the painting's centre
        ys_, xs_ = np.where(a_key > 0.5)
        cx, cy = (xs_.mean(), ys_.mean()) if len(xs_) else (W / 2, H / 2)
        C = np.float32([[args.scala, 0, (1 - args.scala) * cx + args.dx], [0, args.scala, (1 - args.scala) * cy + args.dy]])
        M3 = np.vstack([M, [0, 0, 1]]) @ np.vstack([C, [0, 0, 1]])
        M = M3[:2].astype(np.float32)
        img = cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderValue=(255, 0, 255))
        a_key, P = key(img)

    # ground line: the flat bottom of the delivered band, pinned to the body's bottom gold
    # line (floorY) so the body's own dark rim never shows under the scene; --squash-y
    # compresses the scene (and its mass) about that line.
    gl = None
    if (not info['registered']) and not args.no_floor:
        x0g, x1g = int(meta['cutX']) + 20, int(meta['cutX']) + 200
        def band_bottom(al):
            cols = (al[:, x0g:x1g] > 0.5)
            rows = [np.where(cols[:, i])[0].max() for i in range(cols.shape[1]) if cols[:, i].any()]
            return float(np.median(rows)) if rows else None
        gl = band_bottom(a_key)
        # target = where the approved delivery's band ends (the forma), so a delivery that
        # follows the forma is left untouched and one that does not is brought onto it
        ref_gl = band_bottom(np.asarray(Image.open(SAG / 'consegna-alpha.png')).astype(np.float32) / 255)
        if gl is not None and ref_gl is not None:
            sy = args.squash_y
            V = np.float32([[1, 0, 0], [0, sy, ref_gl - sy * gl]])
            img = cv2.warpAffine(img, V, (W, H), flags=cv2.INTER_LINEAR, borderValue=(255, 0, 255))
            a_key, P = key(img)
            M3 = np.vstack([V, [0, 0, 1]]) @ np.vstack([M, [0, 0, 1]])
            M = M3[:2].astype(np.float32)

    # the answer's own right edge (1-2 px of border) shows as a thin vertical line once
    # the scene is scaled: cut a few px off it
    edge_cut = None
    if info.get('padded') and info.get('contentFrac', 1.0) < 1.0:
        edge_cut = float(M[0, 0] * W * info['contentFrac'] + M[0, 2])
        xx_e = np.arange(W, dtype=np.float32)[None, :]
        a_key = a_key * (xx_e < edge_cut - 4)
    # dark specks at the brush end (a painter's stray dark dab on a parchment stroke)
    lum_k = (P * [0.299, 0.587, 0.114]).sum(-1)
    dark = ((lum_k < 50) & (a_key > 0.5)).astype(np.uint8)
    dark[:, :1450] = 0
    n_d, lab_d, st_d, _ = cv2.connectedComponentsWithStats(dark, connectivity=8)
    for i in range(1, n_d):
        if st_d[i, cv2.CC_STAT_AREA] < 500:
            m_i = cv2.dilate((lab_d == i).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
            a_key = np.where(m_i, 0.0, a_key)

    # on the body and in a thin ring around it the sagoma decides: the painter's own
    # drawing of the bar (and its edge) never leaks out around the real body
    # (the ring only when the painter drew a bar we must hide)
    ring = BODY_RING if info['registered'] else 3
    body_mask = cv2.dilate((body[..., 3] > 20).astype(np.uint8), np.ones((ring, ring), np.uint8))
    on_body = cv2.GaussianBlur(body_mask.astype(np.float32), (0, 0), 2)
    # left of the entry nothing of the painting shows, whatever was painted there
    entry_x = meta['cutX']
    left_off = (np.arange(W)[None, :] >= entry_x - 40).astype(np.float32)
    envelope = cv2.dilate((sag > 0.02).astype(np.uint8), np.ones((ENVELOPE_GROW, ENVELOPE_GROW), np.uint8))
    envelope = cv2.GaussianBlur(envelope.astype(np.float32), (0, 0), 6) * left_off
    # on the body: the sagoma decides (the painter's bar pixels are the painting there),
    # but the scene stands ON the body's bottom gold line: never over it before the pile
    ys_c = np.arange(H, dtype=np.float32)[:, None]
    keep_line = 1 - np.clip((ys_c - meta['floorY'] + 1) / 2, 0, 1) * (np.arange(W)[None, :] < meta['pileX0'])
    sag_b = sag * keep_line
    # entry ramp (new events): stretch the sagoma's 60 px rise to --rampa px, panel rows only
    suggestion = suggest_alpha(P, a_key, meta)
    (out_dir / f'{src_path.stem}-alfa-suggerita.json').write_text(json.dumps(suggestion, indent=1))
    if args.alfa_auto and not args.alfa_json:
        args.alfa_json = str(out_dir / f'{src_path.stem}-alfa-suggerita.json')
    fr = {k: suggestion[k] for k in ('pannelloModo', 'fronte', 'fronteLarghezza', 'fronteCurva', 'fronteGrana', 'fronteVisibilita', 'fronteAreaVisibile', 'veloForza', 'veloLarghezza', 'veloCurva')}
    if args.alfa_json:
        _aj = json.loads(Path(args.alfa_json).read_text())
        for k in fr:
            if k in _aj: fr[k] = _aj[k]
        if 'pannelloModo' not in _aj and ('fineX' in _aj) and ('fronte' not in _aj) and not args.alfa_auto:
            fr['pannelloModo'] = 'rampa'                       # an old horizontal-ramp JSON keeps meaning a ramp
    if args.pannello:
        fr['pannelloModo'] = args.pannello
    ramp_x0, gamma, rows_mode = float(meta['cutX']), None, args.righe
    if args.alfa_json:
        aj = json.loads(Path(args.alfa_json).read_text())
        if 'inizioX' in aj and 'fineX' in aj:
            ramp_x0, args.alfa_fino = float(aj['inizioX']), float(aj['fineX'])
        gamma = float(aj['curva']) if 'curva' in aj else gamma
        rows_mode = aj.get('righe', rows_mode)
    if args.alfa_fino is not None:
        args.rampa = float(args.alfa_fino) - ramp_x0
    if fr['pannelloModo'] == 'fronte':
        # curved front: right/above the line = fully visible, left/below = alpha falling with the
        # perpendicular distance to the line (a soft smoke-like edge, with a little grain)
        pts = np.array(fr['fronte'], np.float32)
        poly = np.vstack([pts, [[W - 1, pts[-1, 1]], [W - 1, 0], [pts[0, 0], 0]]]).astype(np.int32)
        m_in = np.zeros((H, W), np.uint8); cv2.fillPoly(m_in, [poly], 1)
        dist = cv2.distanceTransform((1 - m_in).astype(np.uint8), cv2.DIST_L2, 5)
        # CALIBRATED ON WHAT THE EYE READS (Director 2026-12-01: same alpha looked far more visible on
        # Invasion than on Castle Siege). The visible area of the alpha zone = share of its pixels whose
        # composite differs from the bare lacquer by >= 25 (RGB distance). `fronteAreaVisibile` (default
        # 0.40, measured on the approved Castle Siege at width 170) fixes that share: the width of the front
        # is searched (bisection) so any painting reads with the same extent. 0 = fixed `fronteLarghezza`.
        curva_f = float(fr['fronteCurva'])
        zone_f = np.zeros((H, W), bool)
        zone_f[meta['body']['y0']:meta['floorY'] + 1, 660:] = True
        zone_f &= (dist > 0) & (dist < 450)
        lacq0 = body[..., :3]
        def vis_frac(wd):
            a_ = (1 - np.clip(dist / wd, 0, 1)) ** curva_f
            zz = zone_f & (dist < wd)
            if zz.sum() < 100:
                return 0.0
            diff = np.sqrt((((P - lacq0) * a_[..., None]) ** 2).sum(-1))
            return float((diff[zz] >= 25).mean())
        width_used = float(fr['fronteLarghezza'])
        tgt = float(fr.get('fronteAreaVisibile', 0) or 0)
        if tgt > 0:
            lo, hi = 40.0, 450.0
            for _ in range(11):
                mid = (lo + hi) / 2
                if vis_frac(mid) < tgt: lo = mid
                else: hi = mid
            width_used = (lo + hi) / 2
        fr_width_used = width_used
        # dark D veil: alpha on the lacquer = force x (1 - distance/width)^curve, 1 on and beyond the line
        # (right/above), fading toward the lower-left; only on the panel rows, the bottom gold line stays bright
        vd = (1 - np.clip(dist / float(fr['veloLarghezza']), 0, 1)) ** float(fr['veloCurva'])
        vd = cv2.GaussianBlur(vd.astype(np.float32), (0, 0), 3.0)
        rows_v = np.zeros((H, 1), np.float32); rows_v[meta['body']['y0']:meta['floorY'] + 1] = 1
        velo_alpha = float(fr['veloForza']) * vd * rows_v
        afr = (1 - np.clip(dist / width_used, 0, 1)) ** curva_f
        if fr['fronteGrana'] > 0:
            rng_g = np.random.default_rng(11)
            gn = cv2.GaussianBlur(rng_g.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 9)
            gn /= max(float(gn.std()), 1e-3)
            afr = np.clip(afr * (1 + float(fr['fronteGrana']) * gn * (4 * afr * (1 - afr))), 0, 1)   # grain only on the edge
        afr = cv2.GaussianBlur(afr, (0, 0), 2.0)
        # DYNAMIC from the image's colours (Director 2026-12-01). What the eye reads is not the alpha but
        # alpha x |painting - lacquer|: a dark painting on the green lacquer shows at once, a painting of the
        # lacquer's own luminance shows nothing, so the same alpha looked very different. Rule: the VISIBLE
        # difference follows the front, V = front x fronteVisibilita (colour distance, 0-255 scale):
        #   alpha = min(1, front x V / |P - lacquer|)  far from the line,  -> 1 on the line (weight front^3).
        # Strong-contrast pixels enter gradually, low-contrast ones are simply there; same reading everywhere.
        Vref = float(fr.get('fronteVisibilita', 0) or 0)
        if Vref > 0:
            lacq = body[..., :3]
            delta = np.sqrt(((P - lacq) ** 2).sum(-1)) + 1e-3
            eq = np.clip(afr * Vref / delta, 0, 1)
            w_l = afr ** 3
            afr = eq * (1 - w_l) + w_l
            afr = cv2.GaussianBlur(afr.astype(np.float32), (0, 0), 1.5)
        prow_f = np.zeros((H, 1), np.float32); prow_f[meta['body']['y0']:meta['floorY'] + 1] = 1
        sag_b = np.where(prow_f > 0, np.minimum(sag_b, afr), sag_b)
    elif args.rampa > 60:
        xs_r = np.arange(W, dtype=np.float32)
        def sm(x0, x1):
            t = np.clip((xs_r - x0) / (x1 - x0), 0, 1)
            if gamma is not None:
                return t ** gamma                                  # the Director's curve, as in the tool
            return t * t * (3 - 2 * t) * 0.35 + t * 0.65           # default: nearly linear
        r_lo = meta['panelY'][0] + 8 if rows_mode == 'panel' else meta['body']['y0']   # panel = under the top gold line: the line itself stays covered by the scene (sagoma), as in the golden corretto
        prow = np.zeros((H, 1), np.float32); prow[r_lo:meta['floorY'] + 1] = 1
        # sag_b is already 1 past the sagoma's own rise, so the ramp only has to bring it down
        target = sm(ramp_x0, ramp_x0 + args.rampa)[None, :] * prow + (1 - prow)
        before = (xs_r < ramp_x0)[None, :] * prow                  # left of the start: nothing of the painting
        sag_b = np.where(prow > 0, np.minimum(sag_b, target), sag_b)
        sag_b = np.where(before > 0, 0.0, sag_b)
    a = on_body * sag_b + (1 - on_body) * np.minimum(a_key, envelope)
    # fringe clean-up (keyed edges of a painter's smoke/brush are magenta-mixed): drop
    # floating specks and neutralise the red cast of low-alpha pixels
    solid = (a > 0.08).astype(np.uint8)
    n_cc, lab_cc, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    if n_cc > 1:
        main = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        small = np.isin(lab_cc, [i for i in range(1, n_cc) if i != main and st[i, cv2.CC_STAT_AREA] < SPECK_MAX])
        a = np.where(small, 0.0, a)
    lowa = np.clip((0.7 - a) / 0.4, 0, 1)[..., None]
    capR = np.minimum(P[..., 0:1], P[..., 1:2] * 1.25 + 12)
    P = np.concatenate([P[..., 0:1] * (1 - lowa) + capR * lowa, P[..., 1:]], axis=-1)
    # below the body's gold line and left of the mass: no faint stray fragments
    tx = np.clip((np.arange(W, dtype=np.float32) - (meta['pileX0'] - 90)) / 70.0, 0, 1)
    tx = tx * tx * (3 - 2 * tx)
    below = np.clip((np.arange(H, dtype=np.float32) - (meta['floorY'] + 4)) / 4.0, 0, 1)[:, None]
    a = a * (1 - below * (1 - tx[None, :]))          # the mass fades in softly, no vertical cut
    a[:4] = 0; a[-4:] = 0; a[:, :4] = 0; a[:, -4:] = 0
    # alpha of the TOP part (above the panel rows): the scene's top-left edge dissolves instead of
    # standing as a straight cut. u = x shifted by the height above the frame (a slanted edge: the
    # higher the smoke, the later it appears); alpha = ramp(u)^curve. Rows of the top gold line included.
    alto = {'altoModo': suggestion['altoModo'], 'altoForza': suggestion['altoForza'], 'altoInizioX': suggestion['altoInizioX'], 'altoFineX': suggestion['altoFineX'],
            'altoCurva': suggestion['altoCurva'], 'altoInclinazione': suggestion['altoInclinazione']}
    if args.alfa_json:
        for k in alto:
            if k in aj: alto[k] = aj[k] if k == 'altoModo' else float(aj[k])
    if not args.alto_off:
        y_ref = meta['body']['y0']
        yy = np.arange(H, dtype=np.float32)[:, None]
        if alto['altoModo'] == 'sagoma':
            # the golden's smoke as a stencil (alto-sagoma.png): the top part is revealed through
            # organic cloud edges instead of a ramp; altoForza 0..1 mixes it with "no stencil"
            Mst = np.asarray(Image.open(SAG / 'alto-sagoma.png')).astype(np.float32) / 255
            tt = 1 - alto['altoForza'] * (1 - Mst)
        else:
            u = np.arange(W, dtype=np.float32)[None, :] - alto['altoInclinazione'] * np.clip(y_ref - yy, 0, None)
            tt = np.clip((u - alto['altoInizioX']) / max(1.0, alto['altoFineX'] - alto['altoInizioX']), 0, 1) ** alto['altoCurva']
        toprows = (yy < meta['panelY'][0] + 8).astype(np.float32)
        a = a * (1 - toprows * (1 - tt))
    # the rock pile / mass at the bar's end keeps the sagoma's cover even if the
    # painter left gaps (the body's open end must stay hidden)
    bx_end = meta['body']['x0'] + meta['body']['w']
    end_cover = ((np.arange(W)[None, :] > bx_end - meta['body']['w'] * 0.1) & (np.arange(W)[None, :] < bx_end + 40)).astype(np.float32)
    a = np.maximum(a, sag * end_cover * (sag > 0.9))
    # where the sagoma is opaque on the body but the painter left magenta, fill from
    # the painting around (no magenta holes inside the bar)
    hole = ((on_body > 0.5) & (sag_b > 0.5) & (a_key < 0.5)).astype(np.uint8)
    if hole.any():
        P = cv2.inpaint(np.clip(P, 0, 255).astype(np.uint8), hole * 255, 5, cv2.INPAINT_TELEA).astype(np.float32)

    # the body's open end must sit under a rock mass: wherever the sagoma wants paint at
    # the end of the body and the delivered scene has none, copy mass texture from nearby
    # delivered paint (shifted copies, first valid wins) — no transparent window, no rim
    ex0, ex1 = meta['pileX0'] - 20, meta['body']['x0'] + meta['body']['w'] + 40
    zone = np.zeros((H, W), bool)
    zone[meta['floorY'] - 14:min(H, meta['floorY'] + 140), ex0:ex1] = True
    need = zone & (sag > 0.5) & (a_key < 0.5)
    filled = 0
    if need.any():
        good = a_key > 0.9
        got = np.zeros((H, W), bool)
        for sx, sy_ in ((80, 0), (-80, 0), (160, 0), (0, -50), (80, -40), (-80, -40), (0, 50), (-160, 0), (120, -80), (-120, -80)):
            M2 = np.float32([[1, 0, -sx], [0, 1, -sy_]])
            Ps = cv2.warpAffine(P, M2, (W, H), flags=cv2.INTER_LINEAR)
            gs = cv2.warpAffine(good.astype(np.float32), M2, (W, H), flags=cv2.INTER_NEAREST) > 0.5
            take = need & ~got & gs
            P[take] = Ps[take]
            got |= take
        filled = int(got.sum())
        a = np.where(got, np.maximum(a, sag), a)
        # what is still empty at the very end: close with a soft dark rock tone (no window)
        rest = need & ~got
        if rest.any():
            P[rest] = np.array([22, 20, 16], np.float32)
            a = np.where(rest, np.maximum(a, sag), a)

    ba = body[..., 3:] / 255
    if fr['pannelloModo'] == 'fronte':
        va = velo_alpha[..., None] * ba                           # the veil only where the body is
        body_rgb_v = body[..., :3] * (1 - va)
        Image.fromarray(np.dstack([np.zeros((H, W, 3), np.float32), va[..., 0] * 255]).round().astype(np.uint8), 'RGBA').save(out_dir / f'{src_path.stem}-velo.png')
    else:
        body_rgb_v = body[..., :3]
    bg = body_rgb_v * ba + MAG * (1 - ba)
    out = a[..., None] * P + (1 - a[..., None]) * bg

    name = src_path.stem
    Image.fromarray(out.round().astype(np.uint8)).save(out_dir / f'{name}-montato.png')
    Image.fromarray(np.dstack([P, a * 255]).round().astype(np.uint8), 'RGBA').save(out_dir / f'{name}-livello.png')
    report = {'input': str(src_path), 'align': info, 'fit': fit,
              'manual': {'scala': args.scala, 'dx': args.dx, 'dy': args.dy},
              'matrix': np.asarray(M).round(4).tolist(), 'holesFilledPx': int(hole.sum()),
              'groundLine': gl, 'squashY': args.squash_y, 'rampa': args.rampa, 'righe': rows_mode, 'alfaJson': args.alfa_json, 'velo': args.velo, 'veloForza': args.velo_forza, 'alfaSuggerita': suggestion, 'pannello': fr['pannelloModo'], 'fronteLarghezzaUsata': round(fr_width_used, 1) if fr['pannelloModo'] == 'fronte' else None, 'alto': None if args.alto_off else alto, 'massFilledPx': filled,
              'paintBBox': [int(v) for v in (np.where(a.max(0) > 0.02)[0].min(), np.where(a.max(1) > 0.02)[0].min(),
                                             np.where(a.max(0) > 0.02)[0].max(), np.where(a.max(1) > 0.02)[0].max())]}
    (out_dir / f'{name}-report.json').write_text(json.dumps(report, indent=1))
    print(json.dumps(report, indent=1))


if __name__ == '__main__':
    main()

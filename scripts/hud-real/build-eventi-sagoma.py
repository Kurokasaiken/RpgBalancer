#!/usr/bin/env python3
"""Sagoma Eventi (2026-11-30): golden reference re-mounted on the baptized body.

The baptized painting v2 is a pixel crop of the golden (SIFT: scale 1.000, offset
(590,105)), so the golden pixels ARE the painting. We keep the painting exactly where
it is in the golden and replace only the bar:

- body: baptized v2 (flipped, tip cut), NATIVE proportions (no stretch). Placed
  "panel on panel": its inner gold lines land on the golden's inner gold lines
  (y 253 / 418), its open end sits under the mass (x 1300).
- sagoma (alpha): how visible the painting is at each pixel
    * above/below/right of the old bar: magenta key of the golden
    * inside the old panel: full paint, fading in from the cut at ~51% of the body
    * old rails band (now outside the new body): paint only where it covers them
- velo: a dark veil on the body just before the cut, so the entry comes out of
  the dark as in the golden (the new lacquer is greener than the old one).

Outputs (.mw/specs/hud-eventi/sagoma/, canvas 1584x672 = golden canvas):
- body-montato.png     body + velo on the canvas
- sagoma-dipinto.png   painting layer, alpha = sagoma: body-montato + this = golden-corretto
- sagoma-alpha.png     the sagoma alone (grayscale)
- golden-corretto.png  composite over magenta
- confronto.png        golden (top) vs golden-corretto (bottom)
- sagoma-forma.png     template for the painter: body + grey area through the sagoma
- sagoma.json          geometry, also as fractions of the body
- consegna-alpha.png   silhouette of what the painter must deliver (used by the mount fit)
- gemini/01-forma.png, 02-esempio-consegna.png, 03-risultato-montato.png: the painter's attachments
"""
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / '.mw/specs/hud-eventi/sagoma'
GOLDEN = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg'
PAINT = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-castle-siege-painting-v2-2026-11-28.png'
BODY = ROOT / 'public/tools/eventi-body-painter/body-eventi-keyed.png'  # flipped v2, CUT=872

W, H = 1584, 672
MAG = np.array([255, 0, 255], np.float32)
KEY_GAIN = 1.08                    # magenta key: 1/k of pure magenta (keeps faint dry-brush tails)

# golden (old bar) measurements
OLD_BAR = (29, 222, 1325, 450)     # old bar incl. green rails + gold, and its curled end
OLD_GOLD_Y = (253, 418)            # old inner gold lines (panel top / bottom)
TEXT_END_X = 845                   # "Nothing on the horizon." ends here

# body measurements (body-eventi-keyed px)
BODY_GOLD_Y = (6, 150)             # inner gold lines of the body
BODY_OPAQUE_END = 856              # last fully opaque column before the cut fade
BODY_END_X = 1300                  # canvas x where the body's open end goes (under the mass)
BODY_END_FADE = 70                 # canvas px: the open end dissolves under the debris

PAINT_LEFT = 700                   # canvas x where the scene enters in the golden
BAND_LEFT = 736                    # old top rail: covered by the scene from here on
ENTER_LEN = 60                     # canvas px of the fade-in (short)
TEXT_ROWS = (300, 372)             # rows of the old text (removed from under the scene)
VEIL = (0.55, 90)                  # dark veil before the cut: max alpha, length px
ARCH = (1160, 403, 1305, 419)      # old frame end ornament in the golden (removed)
DELIVERY_LEAD = 70                 # the painter paints this many px left of the entry (we fade it)
PILE_X = (1205, 1332)              # rock pile over the body end: x range
PILE_SHIFT = (55, 12)              # copy rocks from (x+55, y-12): golden pure-rock patch


def register(G, P):
    sift = cv2.SIFT_create(4000)
    g = cv2.cvtColor(G.astype(np.uint8), cv2.COLOR_RGB2GRAY)
    p = cv2.cvtColor(P[..., :3], cv2.COLOR_RGB2GRAY)
    m = np.zeros_like(g); m[:, 560:] = 255
    kg, dg = sift.detectAndCompute(g, m)
    kp, dp = sift.detectAndCompute(p, (P[..., 3] > 128).astype(np.uint8) * 255)
    good = [a for a, b in cv2.BFMatcher().knnMatch(dp, dg, k=2) if a.distance < 0.7 * b.distance]
    src = np.float32([kp[a.queryIdx].pt for a in good]); dst = np.float32([kg[a.trainIdx].pt for a in good])
    M, inl = cv2.estimateAffinePartial2D(src, dst, ransacReprojThreshold=2.0)
    return M, int(inl.sum()), len(good)


def smooth(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def place_body():
    b = Image.open(BODY)
    bw, bh = b.size
    s = (OLD_GOLD_Y[1] - OLD_GOLD_Y[0]) / (BODY_GOLD_Y[1] - BODY_GOLD_Y[0])
    nw, nh = round(bw * s), round(bh * s)
    x0 = round(BODY_END_X - BODY_OPAQUE_END * s)
    y0 = round(OLD_GOLD_Y[0] - BODY_GOLD_Y[0] * s)
    body = np.zeros((H, W, 4), np.float32)
    body[y0:y0 + nh, x0:x0 + nw] = np.asarray(b.resize((nw, nh), Image.LANCZOS)).astype(np.float32)
    # open end dissolves under the debris (no hard vertical edge)
    xx = np.arange(W, dtype=np.float32)
    body[..., 3] *= (1 - smooth((xx - (BODY_END_X - BODY_END_FADE)) / BODY_END_FADE))[None, :]
    return body, {'scale': round(s, 4), 'x0': x0, 'y0': y0, 'w': nw, 'h': nh}


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    G = np.asarray(Image.open(GOLDEN).convert('RGB')).astype(np.float32)
    Pimg = np.asarray(Image.open(PAINT))
    M, inl, n = register(G, Pimg)
    body, bi = place_body()
    xx = np.arange(W, dtype=np.float32)
    cut_x = float(PAINT_LEFT)

    # coverage of the painting (P's alpha) + the thin smoke wisps above the bar that P lost
    cov = cv2.warpAffine(Pimg[..., 3], M, (W, H), flags=cv2.INTER_LINEAR).astype(np.float32) / 255
    k = np.clip((G[..., 0] - G[..., 1]) / 255, 0, 1) * np.clip((G[..., 2] - G[..., 1]) / 255, 0, 1)
    a_key = np.clip(1 - k * KEY_GAIN, 0, 1)
    wisps = np.zeros((H, W), np.float32); wisps[:OLD_BAR[1] - 2, 560:] = 1
    cov = np.maximum(cov, wisps * (a_key > 0.05))
    strokes = np.zeros((H, W), np.float32); strokes[120:OLD_BAR[3] + 25, OLD_BAR[2] - 10:] = 1
    cov = np.maximum(cov, strokes * (a_key > 0.02))
    cov = cv2.GaussianBlur(cov, (0, 0), 1.2)

    ox0, oy0, ox1, oy1 = OLD_BAR
    gy0, gy1 = OLD_GOLD_Y
    in_old = np.zeros((H, W), bool); in_old[oy0:oy1, ox0:ox1] = True

    # 1) outside the old bar: magenta key, unpremultiplied
    a = a_key * cov
    P = np.clip(MAG + (G - MAG) / np.maximum(a_key, 0.05)[..., None], 0, 255)
    P[in_old] = G[in_old]
    a[in_old] = 0

    # 2) old panel (between the inner gold lines): the scene enters where it enters in
    #    the golden (PAINT_LEFT), except on the text rows where it starts after the text.
    #    The old text/filigree that sits on the veil is removed (inpaint) so the dark
    #    veil continues under where the text was.
    lum = (G * [0.299, 0.587, 0.114]).sum(-1)
    glyph = np.zeros((H, W), np.uint8)
    glyph[TEXT_ROWS[0]:TEXT_ROWS[1], PAINT_LEFT - 60:TEXT_END_X + 12] = 1   # the text
    glyph[gy1 - 40:gy1 - 3, PAINT_LEFT - 60:PAINT_LEFT + 60] = 1           # filigree swirl
    glyph &= (lum > 55).astype(np.uint8)
    glyph = cv2.dilate(glyph, np.ones((9, 9), np.uint8))
    clean = cv2.inpaint(np.clip(G, 0, 255).astype(np.uint8), glyph * 255, 6, cv2.INPAINT_TELEA).astype(np.float32)
    P[glyph > 0] = clean[glyph > 0]
    enter = np.broadcast_to(smooth((xx - PAINT_LEFT) / ENTER_LEN)[None, :], (H, W))
    a[gy0:gy1 + 1, ox0:ox1] = enter[gy0:gy1 + 1, ox0:ox1]

    # 3) old top rail band (above the new body now). Measured on the golden: the old
    #    rail shows only left of x~736; from there on the scene (tower, smoke, fires)
    #    covers it completely. So: golden pixels, opaque, from BAND_LEFT on.
    b0, b1 = oy0, gy0
    a[b0:b1, ox0:ox1] = np.broadcast_to(smooth((xx - BAND_LEFT) / 14)[None, :], (b1 - b0, W))[:, ox0:ox1]
    P[b0:b1, ox0:ox1] = G[b0:b1, ox0:ox1]

    # bottom band: the scene stops ON the body's bottom gold line (no paint below it,
    # no old rail).
    a[gy1 + 1:oy1, :ox1] = 0
    # bar end. In the golden the old frame's end ornament (a gold arch, x~1160-1305,
    # y~403-418) sits here: remove it (the body's own bottom border shows instead) ...
    ax0, ay0, ax1, ay1 = ARCH
    arch = np.zeros((H, W), np.float32); arch[ay0:ay1, ax0:ax1] = 1
    arch = cv2.GaussianBlur(arch, (0, 0), 2.5)
    a *= 1 - arch
    # ... and extend the rock pile down-left over the body's open end: a copy of the
    # golden's pure-rock patch (shifted by PILE_SHIFT), irregular rocky bottom edge.
    px0, px1 = PILE_X
    sx, sy = PILE_SHIFT
    ys_, xs_ = np.mgrid[0:H, 0:W].astype(np.float32)
    rng = np.random.default_rng(7)
    noise = cv2.GaussianBlur(rng.normal(0, 1, (1, W)).astype(np.float32), (0, 0), 5)[0] * 12
    y_bot = gy1 + 8 + np.clip((xx - px0) / (px1 - px0), 0, 1) * (oy1 - gy1 - 4) + noise
    y_top = np.full(W, ARCH[1] - 12, np.float32)          # above the removed arch
    pile = (smooth((xx - px0) / 25)[None, :] * smooth((y_bot[None, :] - ys_) / 4)
            * smooth((ys_ - y_top[None, :]) / 4) * smooth((px1 - xx) / 8)[None, :])
    # left part: rocks from the golden's pure-rock patch; right part (next to the
    # shield, where that patch would reach into the shield): rocks from the left part
    src_l = np.roll(np.roll(G, sy, axis=0), -sx, axis=1)
    P = P * (1 - pile[..., None]) + src_l * pile[..., None]
    wr = smooth((xx - (px1 - sx - 5)) / 12)[None, :]
    src_r = np.roll(np.roll(P, 14, axis=0), sx - 5, axis=1)   # from up-left: inside the first pass
    P = P * (1 - (pile * wr)[..., None]) + src_r * (pile * wr)[..., None]
    a = np.maximum(a, pile)

    # soften only the seams we built inside the old bar; the keyed outside (dry brush
    # tails, smoke edges) keeps its own fine texture
    a_bl = np.clip(cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.6), 0, 1)
    near_old = cv2.dilate(in_old.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
    a = np.where(near_old, a_bl, a)
    a[a < 0.01] = 0
    a[:4] = 0; a[-4:] = 0; a[:, :4] = 0; a[:, -4:] = 0   # JPEG border noise of the golden
    spill = np.clip(np.minimum(P[..., 0] - P[..., 1], P[..., 2] - P[..., 1]), 0, None)
    P[..., 0] -= spill; P[..., 2] -= spill

    # velo: dark veil on the body just before the cut (entry out of the dark)
    veil = VEIL[0] * smooth((xx - (cut_x - VEIL[1] + 20)) / VEIL[1])[None, :] * np.ones((H, 1))
    veil *= body[..., 3] / 255
    body_rgb = body[..., :3] * (1 - veil[..., None])
    body_out = np.dstack([body_rgb, body[..., 3]])
    Image.fromarray(body.round().astype(np.uint8), 'RGBA').save(OUT / 'body-montato-nudo.png')   # same pose, NO veil

    ba = body_out[..., 3:] / 255
    bg = body_out[..., :3] * ba + MAG * (1 - ba)
    out = a[..., None] * P + (1 - a[..., None]) * bg

    Image.fromarray(body_out.round().astype(np.uint8), 'RGBA').save(OUT / 'body-montato.png')
    Image.fromarray(np.dstack([P, a * 255]).round().astype(np.uint8), 'RGBA').save(OUT / 'sagoma-dipinto.png')
    Image.fromarray((a * 255).astype(np.uint8), 'L').save(OUT / 'sagoma-alpha.png')
    # --- alto-sagoma.png: the golden's SMOKE as an alpha stencil for the top part (rows above the
    # panel). Organic cloud edges and the thin streak, not a ramp. Used on any painting's top part:
    # it is revealed through this soft smoke shape. Left of ~960 it is the golden's smoke; it fades to
    # 1 by ~1080 so the right part (the painter's own top element) is never clipped.
    M = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 3.0)
    top_end = gy0 + 8                                   # first panel row
    rowv = cv2.GaussianBlur(np.tile(M[oy0 - 12:oy0 - 11], (3, 1)), (0, 0), sigmaX=22, sigmaY=0.1)[1:2]   # smooth along x: no vertical bars
    M[oy0 - 4:top_end] = rowv                                # band over the old rail (hard-cut in the sagoma): continue the plume edge downward
    M = cv2.GaussianBlur(M, (0, 0), 2.0)
    tt = smooth((xx - 960) / 120)[None, :]
    M = M * (1 - tt) + tt
    M[top_end:] = 1.0
    Image.fromarray((np.clip(M, 0, 1) * 255).round().astype(np.uint8), 'L').save(OUT / 'alto-sagoma.png')
    out_im = Image.fromarray(out.round().astype(np.uint8)); out_im.save(OUT / 'golden-corretto.png')
    # sagoma-forma: the template to brief a painter (Gemini): real body on magenta, the
    # painting area as a flat neutral grey shown through the same sagoma alpha
    grey = np.full_like(P, 128.0)
    forma = a[..., None] * grey + (1 - a[..., None]) * bg
    Image.fromarray(forma.round().astype(np.uint8)).save(OUT / 'sagoma-forma.png')

    # --- attachments for the painter (Gemini paints ONLY the scene, never the bar:
    #     Ruling A 2026-11-28). What a delivery must look like = the scene alone on
    #     magenta, OPAQUE where our bar will be (from a little before the entry: the
    #     dark fade-in is ours, applied by the sagoma at mount), keyed edges outside.
    deliv = a.copy()
    panel = np.zeros((H, W), np.float32); panel[gy0 + 7:gy1 - 6] = 1   # never the old gold lines
    over = smooth((xx - (PAINT_LEFT - DELIVERY_LEAD)) / 30)[None, :] * panel
    deliv = np.maximum(deliv, over * (xx[None, :] < BODY_END_X + 40))
    deliv[:4] = 0; deliv[-4:] = 0; deliv[:, :4] = 0; deliv[:, -4:] = 0
    # the golden pixels on the old inner gold lines are frame, not scene: not in the example
    deliv[gy1 - 6:oy1, :PILE_X[0]] = 0
    deliv[gy0 - 3:gy0 + 7, :BAND_LEFT] = 0
    gem = OUT / 'gemini'; gem.mkdir(exist_ok=True)
    # the lead-in of the golden is the OLD green lacquer: show it as dark neutral shadow,
    # so the example never reads as "paint a green panel"
    lum_p = (P * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    sat = smooth((xx - (PAINT_LEFT - DELIVERY_LEAD)) / 170)[None, :, None]
    Pex = lum_p * 0.8 * (1 - sat) + P * sat
    Pex = np.where(panel[..., None] > 0, Pex, P)
    ex = deliv[..., None] * Pex + (1 - deliv[..., None]) * MAG
    Image.fromarray(ex.round().astype(np.uint8)).save(gem / '02-esempio-consegna.png')
    fo = deliv[..., None] * np.array([128, 128, 128], np.float32) + (1 - deliv[..., None]) * MAG
    Image.fromarray(fo.round().astype(np.uint8)).save(gem / '01-forma.png')
    Image.fromarray((deliv * 255).astype(np.uint8), 'L').save(OUT / 'consegna-alpha.png')
    out_im_ref = Image.fromarray(out.round().astype(np.uint8))
    out_im_ref.save(gem / '03-risultato-montato.png')
    conf = Image.new('RGB', (W, H * 2 + 12), (20, 20, 20))
    conf.paste(Image.open(GOLDEN).convert('RGB'), (0, 0)); conf.paste(out_im, (0, H + 12))
    conf.save(OUT / 'confronto.png')

    bx0, by0, bw, bh = bi['x0'], bi['y0'], bi['w'], bi['h']
    ys, xs = np.where(a > 0.02)
    fx = lambda x: round((x - bx0) / bw, 3)
    fy = lambda y: round((y - by0) / bh, 3)
    meta = {
        'canvas': [W, H], 'registration': {'matrix': M.round(4).tolist(), 'inliers': inl, 'matches': n},
        'body': bi, 'cutX': round(cut_x, 1),
        'paintBBox': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
        'paintBBoxNormBody': [fx(xs.min()), fy(ys.min()), fx(xs.max()), fy(ys.max())],
        'cutNormBody': fx(PAINT_LEFT), 'bodyEndNorm': fx(BODY_END_X),
        # ground line of the scene: just above the body's bottom gold line (peak y 418,
        # line ~415-419) — a mounted scene never covers that line before the rock pile
        'floorY': gy1 - 4, 'pileX0': PILE_X[0], 'panelY': [gy0, gy1],
    }
    (OUT / 'sagoma.json').write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta, indent=1))


if __name__ == '__main__':
    main()

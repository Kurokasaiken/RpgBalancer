#!/usr/bin/env python3
"""PLAN-112 F4: slim top-row bars for the signed blueprint (top row H=56 CSS px).

Surgery on the already-approved assets (vivid pre-G2-4 palette restored by Director ruling):

  - slot/socket band kept at native size; ornament bands squashed to thin trim;
  - RESOURCES (R-376, Director 2026-11-21): the regenerated pointed-cap bar is natively
    specular (no medallion/pendant) — the slim is one proportional resize to the signed
    top-row height; time keeps its own medallion dial overlaid on the pill's left end;
  - the pill is stretched horizontally to the signed slot width.

Outputs per bar: `bar-slim.webp` (2x) + `bar-slim-geometry.json` + a generated `*Geometry.ts`.
Usage: tools/hud-real/venv/bin/python -I scripts/hud-real/build-slim-bars.py
"""
import json
import os

import cv2
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def over(base, img, x0, y0):
    h, w = img.shape[:2]
    reg = base[y0:y0 + h, x0:x0 + w]
    a = img[..., 3:4].astype(np.float32) / 255.0
    reg[..., :3] = img[..., :3] * a + reg[..., :3] * (1 - a)
    reg[..., 3] = np.maximum(reg[..., 3], img[..., 3])


def luma(bgr):
    return (bgr[..., 0].astype(np.int32) * 29 + bgr[..., 1].astype(np.int32) * 59 + bgr[..., 2].astype(np.int32) * 11) // 100


def squash_bands(pill, y0, y1, band_px):
    top = cv2.resize(pill[:y0], (pill.shape[1], band_px), interpolation=cv2.INTER_AREA)
    bot = cv2.resize(pill[y1:], (pill.shape[1], band_px), interpolation=cv2.INTER_AREA)
    return np.vstack([top, pill[y0:y1], bot]), band_px


def dark_slots(img, count, square=False):
    a = img[..., 3]
    lum = luma(img[..., :3])
    dark = ((lum < 40) & (a > 0.5)).astype(np.uint8)
    n, _, st, cen = cv2.connectedComponentsWithStats(dark, connectivity=4)
    h, w = a.shape
    cand = [i for i in range(1, n)
            if st[i, cv2.CC_STAT_AREA] > 0.004 * w * h and st[i, cv2.CC_STAT_WIDTH] > 0.8 * st[i, cv2.CC_STAT_HEIGHT]
            and (not square or st[i, cv2.CC_STAT_WIDTH] < 1.25 * st[i, cv2.CC_STAT_HEIGHT])]
    cand.sort(key=lambda i: -st[i, cv2.CC_STAT_AREA])
    cand = sorted(cand[:count], key=lambda i: cen[i][0])
    if len(cand) != count:
        raise SystemExit(f'found {len(cand)} dark boxes, expected {count}')
    return [{'x': st[i, 0], 'y': st[i, 1], 'w': st[i, 2], 'h': st[i, 3]} for i in cand]


def widest_dark_field(img):
    a = img[..., 3]
    lum = luma(img[..., :3])
    dark = ((lum < 40) & (a > 0.5)).astype(np.uint8)
    k = np.ones((11, 11), np.uint8)
    d2 = cv2.erode(dark, k)
    n, _, st, _ = cv2.connectedComponentsWithStats(d2, connectivity=4)
    fc = [i for i in range(1, n) if st[i, cv2.CC_STAT_WIDTH] > 1.3 * st[i, cv2.CC_STAT_HEIGHT]]
    if not fc:
        return None
    fc.sort(key=lambda i: -st[i, cv2.CC_STAT_AREA])
    x, y, w, h, _ = st[fc[0]]
    pad = 5
    return {'x': x - pad, 'y': y - pad, 'w': w + 2 * pad, 'h': h + 2 * pad}


def painted_pill_slots(img, seeds):
    """Slot rects measured on the PAINTED pills of the produced art.

    The signed seed rects say where a pill 'would' sit; the painted stadium
    drifts a couple of px under the caps, and the chip content must centre on
    the visible pill, not on the theory (Director ruling 2026-11-28: «gold e
    legna centrati alla pillola visibile, nn a quello che sarebbe»).

    Detection: at the band midline each pill is a dark-glass run closed by two
    gold rims. Between adjacent pills the rims come in pairs ~15-20 px apart
    across a dark gap; the outer tips live under the caps, so the visible outer
    bound starts after the measured cap-swallow depth.
    """
    lum = luma(img[..., :3])
    b = img[..., 0].astype(np.int32)
    g = img[..., 1].astype(np.int32)
    r = img[..., 2].astype(np.int32)
    a = img[..., 3]
    gold = (a > 180) & (r > 110) & (g > 70) & (r - b > 30) & (b < 150)
    dark = (a > 180) & (lum < 60)
    ymid = img.shape[0] // 2

    def runs(row):
        xs = np.where(row)[0]
        out = []
        if not len(xs):
            return out
        s = p = int(xs[0])
        for v in xs[1:]:
            v = int(v)
            if v > p + 3:
                out.append((s, p))
                s = v
            p = v
        out.append((s, p))
        return out

    x_lo = seeds[0]['x'] - 60
    x_hi = seeds[-1]['x'] + seeds[-1]['w'] + 60
    rims = [(a2, b2) for a2, b2 in runs(gold[ymid]) if b2 >= x_lo and a2 <= x_hi]
    darks = runs(dark[ymid])
    # the boundary between seed i and i+1 sits midway in their gap: pick the
    # rim pair (two clusters <= 25 px apart, a dark gap inside) nearest to it —
    # the caps' own filigree forms lookalike pairs, so seeds must steer this.
    pairs = []
    for i in range(len(seeds) - 1):
        mid = (seeds[i]['x'] + seeds[i]['w'] + seeds[i + 1]['x']) / 2
        cands = [(rims[j][1], rims[j + 1][0])
                 for j in range(len(rims) - 1)
                 if rims[j + 1][0] - rims[j][1] <= 40
                 and abs((rims[j][1] + rims[j + 1][0]) / 2 - mid) <= 60]
        if not cands:
            raise SystemExit(f'painted-pill detection: no rim pair near seed boundary {mid}')
        pairs.append(min(cands, key=lambda c: abs((c[0] + c[1]) / 2 - mid)))
    # Outer bounds: the stadium apex lives under the cap's ornament — the eye
    # reads the pill from where it emerges past the cap's inner gold frame,
    # not from the theoretical tip. With the R-379 finial that frame is the
    # leaf's inner chevron: the last dense gold column-cluster before the
    # pill's dark field. `CAP_SWALLOW` stays as fallback when no chevron reads.
    CAP_SWALLOW = 10

    def cap_edge(seed, side):
        yband = slice(15, img.shape[0] - 15)
        cnt = gold[yband].sum(axis=0)
        xs = np.where(cnt > 15)[0]
        clusters = []
        if len(xs):
            s = p = int(xs[0])
            for v in xs[1:]:
                v = int(v)
                if v > p + 4:
                    clusters.append((s, p))
                    s = v
                p = v
            clusters.append((s, p))
        if side == 'left':
            cands = [c for c in clusters if seed['x'] - 90 <= c[0] <= seed['x'] + 50]
            return cands[-1][1] + 1 if cands else None
        cands = [c for c in clusters if seed['x'] + seed['w'] - 50 <= c[1] <= seed['x'] + seed['w'] + 90]
        return cands[0][0] - 1 if cands else None

    pills = []
    for i, seed in enumerate(seeds):
        if i > 0:
            left = pairs[i - 1][1]
        else:
            edge = cap_edge(seed, 'left')
            if edge is not None:
                left = edge
            else:
                glass = [d for d in darks if abs(d[1] - pairs[0][0]) <= 30]
                left = (glass[0][0] + CAP_SWALLOW) if glass else seed['x']
        if i < len(seeds) - 1:
            right = pairs[i][0] + 1
        else:
            edge = cap_edge(seed, 'right')
            if edge is not None:
                right = edge
            else:
                glass = [d for d in darks if abs(d[0] - pairs[-1][1]) <= 30]
                right = (glass[-1][1] - CAP_SWALLOW + 1) if glass else seed['x'] + seed['w']
        pills.append({'x': left, 'y': seed['y'], 'w': right - left, 'h': seed['h']})
    # Vertical bounds: the seed heights say the middle slot is shorter and its
    # glass well is indeed painted a touch shallower, but the three stadium
    # FRAMES sit on the same rows — the eye reads the rim, not the glass depth.
    # Emit rim-to-rim so the three chip alcoves come out equal (Director
    # 2026-11-28: «le 3 alcove sono grandi uguali? quella centrale sembra più
    # piccola»).
    for pill in pills:
        cx = int(pill['x'] + pill['w'] / 2)
        rows = np.where(gold[:, cx])[0]
        top_rim = max([y for y in rows if 14 < y < ymid], default=None)
        bot_rim = max([y for y in rows if ymid < y < img.shape[0] - 14], default=None)
        if top_rim is None or bot_rim is None:
            continue
        pill['y'] = top_rim - 1
        pill['h'] = (bot_rim + 1) - pill['y']
    return pills


TIME_FINIAL_REF = '.mw/specs/hud-real/time/refs/ref-time-slim-pre-finial.webp'
TIME_FINIAL_LEFT = 714
FINIAL_BLEND = 28
FINIAL_SLOT_INSET = 16
FINIAL_SLOT_FEATHER = 8


def graft_time_finials(img, pills):
    """R-379 (Director 2026-11-24): the Time terminal is the keeper — the ornate
    pointed Resources caps baked in `bar.webp` are the piece being discarded.
    Graft the Time slim's right finial (mirrored at the left end) over both ends
    of the slim, preserving the two end pill interiors so the glass stays
    readable under the cap (recipe from adapt-resources-finial.py, folded into
    the deterministic build so the live bar always ships the signed terminals).
    """
    from PIL import Image, ImageDraw, ImageFilter
    h, w = img.shape[:2]
    time = Image.open(f'{ROOT}/{TIME_FINIAL_REF}').convert('RGBA')
    scale = h / time.height
    cap = time.crop((TIME_FINIAL_LEFT, 0, time.width, time.height))
    cap = cap.resize((round(cap.width * scale), h), Image.Resampling.LANCZOS)
    canvas = img.astype(np.float32)
    # `img` is cv2 BGRA; the PIL crop is RGBA — swap R/B or the gold turns silver.
    cap_px = np.array(cap, dtype=np.float32)[..., [2, 1, 0, 3]]
    blend = min(FINIAL_BLEND, cap.width)
    x = w - cap.width
    for i in range(blend):
        amount = i / (blend - 1)
        canvas[:, x + i] = canvas[:, x + i] * (1.0 - amount) + cap_px[:, i] * amount
    canvas[:, x + blend:x + cap.width] = cap_px[:, blend:]
    mir = np.array(cap.transpose(Image.Transpose.FLIP_LEFT_RIGHT), dtype=np.float32)[..., [2, 1, 0, 3]]
    canvas[:, :cap.width - blend] = mir[:, :cap.width - blend]
    for j in range(blend):
        i = cap.width - blend + j
        amount = 1.0 - j / (blend - 1)
        canvas[:, i] = canvas[:, i] * (1.0 - amount) + mir[:, i] * amount
    mask = Image.new('L', (w, h), 0)
    draw = ImageDraw.Draw(mask)
    for s in (pills[0], pills[-1]):
        draw.rounded_rectangle(
            (s['x'] + FINIAL_SLOT_INSET, s['y'] + FINIAL_SLOT_INSET,
             s['x'] + s['w'] - FINIAL_SLOT_INSET, s['y'] + s['h'] - FINIAL_SLOT_INSET),
            radius=max(1.0, (s['h'] - 2 * FINIAL_SLOT_INSET) / 2), fill=255)
    keep = np.array(mask.filter(ImageFilter.GaussianBlur(FINIAL_SLOT_FEATHER)),
                    dtype=np.float32)[..., None] / 255.0
    base = img.astype(np.float32)
    return np.uint8(np.clip(base * keep + canvas * (1.0 - keep), 0, 255))


def narrow_center_pill(img):
    """Director 2026-11-28 («le 3 alcove sono grandi uguali? quella centrale
    sembra più piccola» → «fixa»): the middle stadium is painted ~19% wider
    than the outer ones in `bar.webp` — same height, wider, so the eye reads it
    smaller. Narrow it to the outer pills' span: both rim arcs kept at natural
    size, only the glass between them compressed, and the freed side space
    re-filled by mirror-extending the existing gap lacquer.
    Bounds measured on this art (rims at midline): food x284..470, left gap
    x271..284, right gap x470..490; outer pills span ~158 px."""
    h, _ = img.shape[:2]
    L0, L1 = 284, 470                     # middle stadium outer bounds
    GL, GR = 271, 490                     # neighbouring rim edges (gap extents)
    W1 = (L0 + L1) // 2                   # pill centre
    HALF = 79                             # target half-width = outer pills' ~158
    NL0, NL1 = W1 - HALF, W1 + HALF       # new bounds 298..456
    RIM = 19                              # rim-arc piece kept at natural size
    out = img.copy()
    # left gap grows to 271..298: keep the original columns, then fill the freed
    # part with the columns that were right before the old rim (continuous at
    # the new rim's left edge).
    out[:, GL:L0] = img[:, GL:L0]
    out[:, L0:NL0] = img[:, L0 - (NL0 - L0):L0]
    # right gap 456..490: the columns right after the new rim are the ones that
    # followed the old rim; the tail keeps the original pre-wood columns
    # (source ends at 489 — column 490 already carries the wood rim's edge).
    out[:, NL1:NL1 + 19] = img[:, L1 + 1:GR]
    out[:, NL1 + 19:GR] = img[:, GR - (GR - NL1 - 19):GR]
    # stadium: left rim arc, compressed glass, right rim arc
    out[:, NL0:NL0 + RIM] = img[:, L0:L0 + RIM]
    out[:, NL1 - RIM:NL1] = img[:, L1 - RIM:L1]
    gw = (NL1 - RIM) - (NL0 + RIM)
    out[:, NL0 + RIM:NL1 - RIM] = cv2.resize(img[:, L0 + RIM:L1 - RIM], (gw, h),
                                           interpolation=cv2.INTER_AREA)
    return out


def match_gold(img):
    """After downscaling, lift the gold's lightness a touch to sit with the vivid nav astrolabe
    (Director ruling: the pre-G2-4 vivid palette is the reference)."""
    hsv = cv2.cvtColor(img[..., :3], cv2.COLOR_BGR2HSV).astype(np.float32)
    gold = (img[..., 3] > 200) & (hsv[..., 0] >= 10) & (hsv[..., 0] <= 34) & (hsv[..., 1] > 60) & (hsv[..., 2] > 90)
    if gold.sum() < 200:
        return img
    lab = cv2.cvtColor(img[..., :3], cv2.COLOR_BGR2LAB).astype(np.float32)
    lab[..., 0] = np.where(gold, np.clip(lab[..., 0] + 10, 0, 255), lab[..., 0])
    img[..., :3] = cv2.cvtColor(lab.astype(np.uint8), cv2.COLOR_LAB2BGR)
    return img


def teal_lacquer(img, seeds):
    """R-396 (Director ruling C on the resources-bar fork, 2026-11-28): the
    emerald lacquer is repainted the Time bar's teal (+19 OpenCV hue ≈ +38°) —
    one lacquer across the top row. The pointed caps' emeralds/enamel keep
    their signed green (the Time bar's caps are green too): only the columns
    inside the measured pill span ±14 px are shifted."""
    hsv = cv2.cvtColor(img[..., :3], cv2.COLOR_BGR2HSV).astype(np.int32)
    green = (hsv[..., 0] >= 55) & (hsv[..., 0] <= 105) & (hsv[..., 1] > 40) & (img[..., 3] > 8)
    lo = int(seeds[0]['x'] - 14)
    hi = int(seeds[-1]['x'] + seeds[-1]['w'] + 14)
    cols = np.zeros(img.shape[1], bool)
    cols[lo:hi] = True
    green &= cols[None, :]
    hsv[..., 0] = np.where(green, (hsv[..., 0] + 19) % 180, hsv[..., 0])
    img[..., :3] = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)
    return img


def save_webp(img, path):
    ys, xs = np.where(img[..., 3] > 8)
    img = img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    cv2.imwrite(path, img, [cv2.IMWRITE_WEBP_QUALITY, 98])
    return img


def emit(name, img, slots, out_dir, ts_path, field=None, note=''):
    h, w = img.shape[:2]
    geo = {'w': round(w / 2, 2), 'h': round(h / 2, 2),
           'slots': [{k: round(v / 2, 2) for k, v in s.items()} for s in slots],
           'asset2x': [w, h]}
    if field:
        geo['field'] = {k: round(v / 2, 2) for k, v in field.items()}
    with open(os.path.join(out_dir, 'bar-slim-geometry.json'), 'w') as f:
        json.dump(geo, f, indent=2)
    const = name.upper() + '_SLIM'
    body = ('/**\n'
            f' * GENERATED by scripts/hud-real/build-slim-bars.py ({name}) — do not edit by hand.\n'
            f' * Slim top-row bar for the signed blueprint (PLAN-112 F4{note}). Design px; asset 2x.\n */\n'
            f'export const {const}_BAR = ' + json.dumps(geo, indent=2) + ' as const;\n')
    with open(ts_path, 'w') as f:
        f.write(body)
    print(name, json.dumps(geo))


def build_resources():
    # R-376 (Director 2026-11-21): the regenerated bar is natively specular —
    # pointed leaf caps with emeralds at BOTH ends, no medallion/cage/pendant.
    # The slim is ONE proportional resize to the signed top-row height: the
    # stadium slot band keeps its shape (no cluster surgery, no band squash).
    im = cv2.imread(f'{ROOT}/public/assets/ui/hud-real/resources/bar.webp', cv2.IMREAD_UNCHANGED)
    H = 124                                     # signed top-row height (62 CSS px x2)
    W = round(im.shape[1] * H / im.shape[0])
    # Slots: the signed full-bar geometry scaled by the resize factor gives the
    # SEED rects (where a pill 'would' sit); the emitted slot rect is then
    # measured on the painted pill itself — `painted_pill_slots` — so the chip
    # centres on the visible stadium, not on the theoretical box.
    geo = json.load(open(f'{ROOT}/public/assets/ui/hud-real/resources/bar-geometry.json'))
    k = W / geo['asset2x'][0]
    out = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA)
    out = match_gold(out)
    seeds = [{kk: round(v * 2 * k, 2) for kk, v in s.items()} for s in geo['slots']]
    out = teal_lacquer(out, seeds)
    # R-379: `bar.webp` still bakes the discarded ornate caps — the Time finial is
    # grafted over both ends; the seed rects protect the slot interiors while the
    # cap changes around them (the feathered mask covers the pill drift).
    out = graft_time_finials(out, seeds)
    # equalise the alcoves: the middle stadium is painted ~19% wider — narrow it
    # to the outer pills' span before measuring anything.
    out = narrow_center_pill(out)
    # measure the painted pills on the FINAL art: the finial beak swallows the
    # outer tip differently than the old caps did.
    slots = painted_pill_slots(out, seeds)
    # keep the signed H: the finial does not reach the old caps' extreme rows, so
    # crop only the x ink extent (the old caps kept the bbox at 124 anyway).
    ys, xs = np.where(out[..., 3] > 8)
    ox = int(xs.min())
    slots = [dict(s, x=round(s['x'] - ox, 2), y=round(s['y'], 2)) for s in slots]
    out = out[:, ox:int(xs.max()) + 1]
    cv2.imwrite(f'{ROOT}/public/assets/ui/hud-real/resources/bar-slim.webp', out,
                [cv2.IMWRITE_WEBP_QUALITY, 98])
    emit('resources', out, slots,
         f'{ROOT}/public/assets/ui/hud-real/resources',
         f'{ROOT}/src/ui/idleVillage/hudReal/resourcesSlimGeometry.ts',
         note='; symmetric pointed-cap bar, proportional resize (R-376)')


def build_time():
    im = cv2.imread(f'{ROOT}/public/assets/ui/hud-real/time/bar.webp', cv2.IMREAD_UNCHANGED)
    # medallion block = dial + gold knot bridge (full ink extent ~x215; the field frame starts ~213)
    med = im[:, :215]
    pill = im[16:, 213:]                        # pill starts inside the field's gold left frame: clean seam
    slim, _ = squash_bands(pill, 34, 118, 14)
    med2 = cv2.resize(med, (int(med.shape[1] * 104 / med.shape[0]), 104), interpolation=cv2.INTER_AREA)
    H = slim.shape[0]
    W = 840                                     # 420 CSS px x2
    out = np.zeros((H, W, 4), np.uint8)
    pw = W - (med2.shape[1] - 14)               # the dial kisses only the pill's left shoulder
    pill2 = cv2.resize(slim, (pw, H), interpolation=cv2.INTER_AREA)
    out[:, -pw:] = pill2
    over(out, med2, 0, (H - 104) // 2)
    out = match_gold(out)
    out = save_webp(out, f'{ROOT}/public/assets/ui/hud-real/time/bar-slim.webp')
    emit('time', out, dark_slots(out, 4, square=True),
         f'{ROOT}/public/assets/ui/hud-real/time',
         f'{ROOT}/src/ui/idleVillage/hudReal/timeSlimGeometry.ts',
         field=widest_dark_field(out),
         note='; squashed ornament bands, native socket row')


if __name__ == '__main__':
    build_resources()
    build_time()

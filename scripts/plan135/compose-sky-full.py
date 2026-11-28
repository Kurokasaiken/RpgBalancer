#!/usr/bin/env python3
"""Full sky test composer: graded world + panel strip + flank wisps + stars.
Reusable. Writes night/dawn frames and mockup comparison board."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
rng = np.random.default_rng(7)

strip = np.array(Image.open(ROOT/'.mw/specs/mappa2-apron/sky-strip-mockup/sky-strip-panels-loop.webp').convert('RGB')).astype(np.float32)
v7 = np.array(Image.open(ROOT/'.mw/specs/mappa2-apron/recomposed-candidate-v7-skya/mappa2-recomposed-candidate.webp').convert('RGB')).astype(np.float32)
mask = np.array(Image.open(ROOT/'.mw/specs/mappa2-apron/recomposed-candidate-v7-skya/diagnostic-skyAlpha.png').convert('L')).astype(np.float32)/255
stars_im = Image.open(ROOT/'public/assets/world/mappa2/base/fx/sky/sky-wheel-stars.webp').convert('RGBA')
clouds = []
for i in [2, 3, 5, 6]:
    clouds.append(np.array(Image.open(ROOT/f'public/assets/world/mappa2/base/fx/clouds/mappa2_cloud_{i:02d}.webp').convert('RGBA')).astype(np.float32))
h, w = v7.shape[:2]

WINDOW = 0.18
SKY_TOP = 135.0
SKY_HORIZON = 330.0

def sample_strip(t_center):
    sh, sw = strip.shape[:2]
    span = WINDOW*sw; x0 = t_center*sw - span/2
    xx = (x0 + np.arange(w)*(span/w)) % sw
    yn = np.clip((np.arange(h)-SKY_TOP)/(SKY_HORIZON-SKY_TOP), 0, 1)
    yf = yn*(sh-1)
    y0i = np.floor(yf).astype(int); y1i = np.clip(y0i+1, 0, sh-1)
    fy = (yf-y0i).astype(np.float32)
    x0i = np.floor(xx).astype(int) % sw; x1i = (x0i+1) % sw
    fx = (xx-np.floor(xx)).astype(np.float32)
    a00 = strip[y0i[:, None], x0i[None, :]].astype(np.float32); a01 = strip[y0i[:, None], x1i[None, :]].astype(np.float32)
    a10 = strip[y1i[:, None], x0i[None, :]].astype(np.float32); a11 = strip[y1i[:, None], x1i[None, :]].astype(np.float32)
    fxv = fx[None, :, None]; fyv = fy[:, None, None]
    return (a00*(1-fxv)+a01*fxv)*(1-fyv)+(a10*(1-fxv)+a11*fxv)*fyv

def grade(img, mult, add=(0, 0, 0), sat=1.0):
    out = img*np.array(mult, dtype=np.float32)[None, None, :]+np.array(add, dtype=np.float32)[None, None, :]
    if sat != 1.0:
        lum = out.mean(axis=2, keepdims=True)
        out = lum+(out-lum)*sat
    return out

# FLANKS ONLY — nothing in x 950..1850 (crest zone: sky direct behind peaks)
layout = []
for x in [40, 330, 640, 2090, 2380, 2640]:
    ci = int(rng.integers(0, len(clouds)))
    layout.append((ci, x, float(rng.uniform(240, 290)), float(rng.uniform(2.2, 3.0)), float(rng.uniform(0.38, 0.55)), bool(rng.integers(0, 2)), 0.42))
for x in [500, 2200]:
    ci = int(rng.integers(0, len(clouds)))
    layout.append((ci, x, float(rng.uniform(140, 170)), float(rng.uniform(1.2, 1.5)), 0.25, bool(rng.integers(0, 2)), 0.35))

def build_cloud_layer(mult, add, sat):
    layer = np.zeros((h, w, 4), dtype=np.float32)
    for ci, x, y, s, a, flip, sqy in layout:
        cl = clouds[ci]
        ch, cw = cl.shape[:2]
        nw, nh = int(cw*s), max(4, int(ch*s*sqy))
        im = Image.fromarray(cl.astype(np.uint8)).resize((nw, nh), Image.Resampling.LANCZOS)
        if flip:
            im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        arr = np.array(im).astype(np.float32)
        arr[..., :3] = grade(arr[..., :3], mult, add, sat)
        arr[..., 3] *= a
        x0 = max(0, x-nw//2); y0 = max(0, int(y)-nh//2)
        x1 = min(w, x0+nw); y1 = min(h, y0+nh)
        if x1 <= x0 or y1 <= y0:
            continue
        sub = arr[:y1-y0, :x1-x0]
        region = layer[y0:y1, x0:x1]
        sa = sub[..., 3:4]/255.0
        ra = region[..., 3:4]/255.0
        outa = sa+ra*(1-sa)
        rgb = (sub[..., :3]*sa+region[..., :3]*ra*(1-sa))/np.maximum(outa, 1e-6)
        region[..., :3] = rgb; region[..., 3:4] = outa*255.0
        layer[y0:y1, x0:x1] = region
    return layer

def stars_overlay(comp, m, strength):
    sa = np.array(stars_im).astype(np.float32)
    sh2, sw2 = sa.shape[:2]
    yy = np.minimum(np.arange(h), sh2-1); xx = (np.arange(w) % sw2)
    tile = sa[yy[:, None], xx[None, :]]
    yn = np.clip((np.arange(h)-SKY_TOP)/(SKY_HORIZON-SKY_TOP), 0, 1)
    vert = np.clip(1.3-yn*1.2, 0, 1)[:, None, None]
    eff = (tile[..., 3:4]/255.0)*m*vert*strength
    return comp*(1-eff)+tile[..., :3]*eff

def frame(t, mult, add, sat, strength):
    world = grade(v7, mult, add, sat)
    sky = sample_strip(t)
    m = mask[..., None]
    comp = world*(1-m)+sky*m
    if strength > 0:
        comp = stars_overlay(comp, m, strength)
    cl = build_cloud_layer(mult, add, sat)
    ca = cl[..., 3:4]/255.0
    comp = comp*(1-ca)+cl[..., :3]*ca
    return Image.fromarray(np.clip(comp, 0, 255).astype(np.uint8))

NIGHT = dict(t=0.85, mult=(0.30, 0.38, 0.55), add=(4, 7, 16), sat=0.75, strength=1.0)
DAWN = dict(t=0.02, mult=(0.82, 0.78, 0.82), add=(14, 6, 2), sat=0.9, strength=0.15)

def main():
    mine_night = frame(**NIGHT)
    mine_dawn = frame(**DAWN)
    mine_night.save(ROOT/'test-results/plan135-ms3/night-final-v7c.png')

    study = np.array(Image.open(ROOT/'.mw/specs/mappa2-apron/visual-fork/night11-north-study.png').convert('RGB'))
    dawn_study = Image.fromarray(study).crop((24, 125, 505, 318))
    night_study = Image.fromarray(study).crop((24, 382, 505, 565))

    def crest_crop(im):
        return im.crop((500, 20, 2252, 430))
    cellw, cellh = 940, 300
    board = Image.new('RGB', (cellw*2, cellh*2), (14, 17, 23))
    d = ImageDraw.Draw(board)
    cells = [
        (dawn_study, 'MOCKUP Night 11 — alba'),
        (crest_crop(mine_dawn), 'MIA v7c — alba'),
        (night_study, 'MOCKUP Night 11 — notte'),
        (crest_crop(mine_night), 'MIA v7c — notte stellata'),
    ]
    for i, (im, lab) in enumerate(cells):
        c = im.copy(); c.thumbnail((cellw-16, cellh-36), Image.Resampling.LANCZOS)
        cx, cy = (i % 2)*cellw, (i//2)*cellh
        d.text((cx+10, cy+8), lab, fill=(240, 220, 160))
        board.paste(c, (cx+8, cy+30))
    board.save(ROOT/'test-results/plan135-ms3/mockup-vs-v7c-comparison.png')
    print('saved both')

if __name__ == '__main__':
    main()

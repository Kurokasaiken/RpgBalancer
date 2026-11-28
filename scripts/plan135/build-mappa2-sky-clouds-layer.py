#!/usr/bin/env python3
"""PLAN-135 prova a pezzi, passo 2: cielo stellato + banco di nuvole a nord (2026-11-27).

Riferimento: Night 11 (cielo blu profondo con stelle in alto, cumuli bianchi che
abbracciano le cime e gli angoli). Qui NON si copia il dipinto del mockup: si
riusano gli sprite di nuvola e le stelle del progetto (fx/clouds, fx/sky).

Legge la candidate a pezzi e la maschera della terra composta (land-out.png), cosi il
cielo e le nuvole non coprono mai la terra "per sbaglio": le nuvole stanno SOPRA la
terra solo dove sono volute (bordo basso del banco), il cielo mai.

Output (cartella candidata, il pack canonico non viene toccato):
  sky-layer.png      RGBA  solo cielo + stelle (dietro cresta/nuvole nel runtime)
  clouds-layer.png   RGBA  solo nuvole
  candidate-sky.png  RGB   composito dimostrativo
Deterministico: stesso seed -> stessi pixel.
"""
import argparse
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
FX = ROOT / 'public/assets/world/mappa2/base/fx'
W, H = 2752, 1536
CS = 1.0
YS = 0.0  # vertical shift of the whole sky/cloud design (set from --y-shift)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1).astype(np.float32)
    return t * t * (3 - 2 * t)


def value_noise(shape, cells, seed):
    rng = np.random.default_rng(seed)
    h, w = shape
    cy, cx = cells
    g = rng.random((cy + 2, cx + 2)).astype(np.float32)
    return cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)


def over_rgba(dst, src):
    """dst, src float32 RGBA premultiplied-free (straight) in 0..1."""
    sa = src[..., 3:4]
    da = dst[..., 3:4]
    oa = sa + da * (1 - sa)
    orgb = (src[..., :3] * sa + dst[..., :3] * da * (1 - sa)) / np.maximum(oa, 1e-5)
    return np.concatenate([orgb, oa], axis=-1)


def load_cloud(i):
    im = Image.open(FX / f'clouds/mappa2_cloud_{i:02d}.webp').convert('RGBA')
    return np.array(im).astype(np.float32) / 255.0


def paste_sprite(layer, sprite, cx, cy, scale, flip, tint, bright):
    s = sprite
    if flip:
        s = s[:, ::-1]
    nw, nh = max(2, int(s.shape[1] * scale)), max(2, int(s.shape[0] * scale))
    s = cv2.resize(s, (nw, nh), interpolation=cv2.INTER_AREA if scale < 1 else cv2.INTER_CUBIC)
    rgb = np.clip(s[..., :3] * bright + (1 - bright) * 0.0, 0, 1)
    rgb = rgb * (1 - tint[3]) + np.array(tint[:3], np.float32) * tint[3]
    s = np.concatenate([np.clip(rgb, 0, 1), s[..., 3:4]], axis=-1)
    x0, y0 = int(cx - nw / 2), int(cy - nh / 2)
    xa, ya = max(0, x0), max(0, y0)
    xb, yb = min(W, x0 + nw), min(H, y0 + nh)
    if xa >= xb or ya >= yb:
        return
    dst = layer[ya:yb, xa:xb]
    src = s[ya - y0:yb - y0, xa - x0:xb - x0]
    layer[ya:yb, xa:xb] = over_rgba(dst, src)


def build_sky(land, horizon, seed):
    """Night sky: navy at the top, deeper-teal glow toward the horizon, stars on top."""
    yy = np.arange(H, dtype=np.float32)[:, None]
    t = np.clip(yy / (340.0 + YS), 0, 1)
    top = np.array([8, 15, 48], np.float32) / 255
    mid = np.array([16, 36, 98], np.float32) / 255
    low = np.array([22, 64, 118], np.float32) / 255  # deep blue-teal near the horizon (a bright teal read as an oval halo)
    col = np.where(t[..., None] < 0.6, top + (mid - top) * (t[..., None] / 0.6),
                   mid + (low - mid) * ((t[..., None] - 0.6) / 0.4))
    col = np.broadcast_to(col, (H, W, 3)).copy()
    nz = value_noise((H, W), (5, 11), seed) - 0.5
    col += nz[..., None] * np.array([0.05, 0.07, 0.10], np.float32)
    # stars: constellation sheet (top 280px, scaled 1.5x) tiled twice, second tile mirrored
    st = Image.open(FX / 'sky/sky-wheel-stars.webp').convert('RGBA').crop((0, 0, 1024, 300))
    st = st.resize((1536, 450), Image.LANCZOS)
    star_layer = np.zeros((H, W, 4), np.float32)
    sa = np.array(st).astype(np.float32) / 255
    star_layer[:450, :1536] = sa
    mir = sa[:, ::-1]
    star_layer[:450, 1536:2752] = mir[:, :2752 - 1536]
    # vanish stars toward the horizon so they do not read as dots on sea
    fade = 1 - smoothstep(horizon * 0.72, horizon, yy)
    star_layer[..., 3] *= fade
    sky_a = 1 - smoothstep(horizon - 150, horizon + 10, yy + (value_noise((H, W), (4, 22), seed + 7) - 0.5) * 36)
    sky_a = sky_a * (1 - np.clip(land, 0, 1))
    rgb = col * (1 - star_layer[..., 3:4]) + star_layer[..., :3] * star_layer[..., 3:4]
    return np.concatenate([np.clip(rgb, 0, 1), sky_a[..., None]], axis=-1)


def build_clouds(seed, density_fn):
    rng = np.random.default_rng(seed)
    layer = np.zeros((H, W, 4), np.float32)
    sprites = {i: load_cloud(i) for i in range(1, 14)}
    big, mid, small = [1, 2, 3, 4], [5, 6, 7], [8, 9, 10, 11, 12, 13]
    # back row (further, bluer, darker), then front row (brighter, larger)
    rows = [
        # y centre, spread, count-scale, size range, bright, tint(b,g,r,alpha)
        dict(yc=240 + YS, ys=22, n=1.0, sz=(0.65, 1.05), bright=0.80, tint=(0.46, 0.58, 0.80, 0.28), pool=big + mid),
        dict(yc=292 + YS, ys=22, n=1.0, sz=(0.75, 1.25), bright=0.93, tint=(0.70, 0.80, 0.92, 0.08), pool=big + mid),
        dict(yc=340 + YS, ys=20, n=0.85, sz=(0.6, 1.05), bright=1.00, tint=(0.95, 0.98, 1.0, 0.0), pool=mid + small),
    ]
    xs = np.arange(0, W, 95, dtype=np.float32)
    for row in rows:
        for x in xs:
            d = density_fn(x)
            if rng.random() > d * row['n']:
                continue
            i = int(rng.choice(row['pool']))
            sc = float(rng.uniform(*row['sz'])) * CS
            y = row['yc'] + float(rng.normal(0, row['ys']))
            y -= 60 * (1 - d)  # sparse zones: sit lower... clouds hug the land edge there
            paste_sprite(layer, sprites[i], x + rng.uniform(-20, 20), y, sc, bool(rng.integers(0, 2)),
                         row['tint'], row['bright'])
    return layer


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--cand-dir', default='.mw/specs/mappa2-apron/recomposed-candidate-v8-pieces')
    ap.add_argument('--seed', type=int, default=13527)
    ap.add_argument('--horizon-side', type=float, default=330)
    ap.add_argument('--horizon-center', type=float, default=190)
    ap.add_argument('--y-shift', type=float, default=0.0)
    ap.add_argument('--land-cloud', type=float, default=0.5)
    ap.add_argument('--cloud-scale', type=float, default=1.0)
    ap.add_argument('--tag', default='')
    args = ap.parse_args()
    global YS, CS
    YS = args.y_shift
    CS = args.cloud_scale
    land_cloud = args.land_cloud

    d = ROOT / args.cand_dir
    cand = np.array(Image.open(d / 'candidate.png').convert('RGB')).astype(np.float32) / 255
    land = np.array(Image.open(d / 'land-out.png').convert('L')).astype(np.float32) / 255
    land = cv2.GaussianBlur(cv2.dilate((land > 0.3).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 2.5)

    xs = np.arange(W, dtype=np.float32)
    side = smoothstep(0.30, 0.62, np.abs(xs - W / 2) / (W / 2))
    horizon_x = args.horizon_center + YS * 0.4 + (args.horizon_side + YS - args.horizon_center - YS * 0.4) * side
    horizon = np.broadcast_to(horizon_x[None, :], (H, W))
    yy = np.arange(H, dtype=np.float32)[:, None]

    # The land mask has a thin straight spike on top of the continent (pre-existing defect of
    # land_mask.webp). Where the candidate pixel is plainly sea-coloured near the northern edge,
    # do not let that spike protect it from the sky, or a teal triangle survives in the dark sky.
    r, g, b = cand[..., 0], cand[..., 1], cand[..., 2]
    seaish = ((b - r > 0.20) & (g - r > 0.10) & (b > 0.33)).astype(np.float32)
    seaish = cv2.GaussianBlur(seaish, (0, 0), 1.5)
    north = (np.arange(H, dtype=np.float32)[:, None] < 520 + YS * 0.4).astype(np.float32)
    land_sky = land * (1 - seaish * north)
    sky = build_sky(land_sky, horizon, args.seed)
    # sky composited over candidate
    out = np.concatenate([cand, np.ones((H, W, 1), np.float32)], axis=-1)
    out = over_rgba(out, sky)

    def density(x):
        # dense at both sides, sparse in the centre behind the peak
        u = abs(x - W / 2) / (W / 2)
        return float(0.10 + 0.55 * smoothstep(0.30, 0.62, u))

    clouds = build_clouds(args.seed, density)
    # clouds never reach below the lower belt limit: fade them out going down
    belt_fade = 1 - smoothstep(430 + YS, 540 + YS, yy)
    clouds[..., 3] *= belt_fade
    # keep the central crest clear: no cloud over land in the middle third
    xx = np.arange(W, dtype=np.float32)[None, :]
    centre_w = 1 - smoothstep(0.22, 0.46, np.abs(xx - W / 2) / (W / 2))
    clouds[..., 3] *= 1 - land * (land_cloud + (1 - land_cloud) * centre_w)
    out = over_rgba(out, clouds)

    out_rgb = np.clip(out[..., :3] * 255, 0, 255).astype(np.uint8)
    Image.fromarray(out_rgb).save(d / f'candidate-sky{args.tag}.png')
    Image.fromarray(np.clip(sky * 255, 0, 255).astype(np.uint8), 'RGBA').save(d / f'sky-layer{args.tag}.png')
    Image.fromarray(np.clip(clouds * 255, 0, 255).astype(np.uint8), 'RGBA').save(d / f'clouds-layer{args.tag}.png')
    meta = json.loads((d / 'candidate-meta.json').read_text())
    meta['skyClouds'] = {
        'seed': args.seed, 'horizonSide': args.horizon_side, 'horizonCenter': args.horizon_center,
        'inputs': ['fx/clouds/mappa2_cloud_01..13.webp', 'fx/sky/sky-wheel-stars.webp', 'land-out.png'],
        'notIncluded': ['sun/star flare', 'animation', 'phase-driven day cycle', 'night grade of the map'],
    }
    (d / 'candidate-meta.json').write_text(json.dumps(meta, indent=2))
    print(json.dumps({'out': str(d), 'skyCoverage': float((sky[..., 3] > 0.5).mean())}))


if __name__ == '__main__':
    main()

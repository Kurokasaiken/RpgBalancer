#!/usr/bin/env python3
"""Build the eventi-body-painter tool assets (Director 2026-11-28).

Baptized inputs (refs only, never mutated):
- painting: `.mw/specs/hud-eventi/refs/ref-eventi-castle-siege-painting-2026-11-28.jpg`
  (Director-baptized dipinto corretto per Castle Siege)
- bodies: `.mw/specs/hud-real/refs/body-golden/body-v2.png` (Bar body v2, Director
  ruling 2026-11-30 — il nuovo componente battezzato; Tempo orientation → mirrored
  for Eventi; already RGBA-keyed, no magenta pass),
  `ref-body-solo-verde-2026-11-28.png`, `ref-body-solo-nero-2026-11-28.png`
  (already Eventi-oriented: gem left, bracket right).

Outputs in `public/tools/eventi-body-painter/`:
- painting-orig.png / painting-keyed.png     (magenta→alpha with despill + trim; Director 2026-11-30: UNMIRRORED, shield right)
- body-{eventi,verde,nero}-keyed.png          (magenta→alpha + trim)
- index.html                                  (composer tool, images embedded as data URLs)
"""
import base64
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/tools/eventi-body-painter'
PAINTING = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-castle-siege-painting-v2-2026-11-28.png'
BODIES = {
    'body-eventi': (ROOT / '.mw/specs/hud-real/refs/body-golden/body-v2.png', True),
    'body-verde': (ROOT / '.mw/specs/hud-real/refs/ref-body-solo-verde-2026-11-28.png', False),
    'body-nero': (ROOT / '.mw/specs/hud-real/refs/ref-body-solo-nero-2026-11-28.png', False),
}


def key_magenta(im: Image.Image, base_alpha: np.ndarray | None = None) -> Image.Image:
    """Magenta → alpha with feathered edge + despill (kills the pink halo on the fringe).

    `base_alpha` (0-255 array) multiplies the result: use it for sources already keyed,
    so residual magenta inside the opaque area goes to alpha without losing the cut.
    """
    a = np.asarray(im.convert('RGB')).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mag = np.clip((r - g) / 255.0, 0, 1) * np.clip((b - g) / 255.0, 0, 1)
    alpha = np.clip(1 - mag * 2.2, 0, 1)
    if base_alpha is not None:
        alpha = alpha * (base_alpha.astype(np.float32) / 255.0)
    ex = np.minimum(r - g, b - g)               # magenta dominance shared by r and b
    spill = np.clip(ex, 0, None)
    r = r - spill
    b = b - spill
    rgba = np.dstack([np.clip(r, 0, 255), np.clip(g, 0, 255), np.clip(b, 0, 255),
                      (alpha * 255)]).astype(np.uint8)
    return Image.fromarray(rgba, 'RGBA')


def painting_meta(keyed: Image.Image) -> dict:
    """Bottom anatomy of the keyed painting: the main 'floor' the scene sits on and
    the deeper 'gradino' block — the heavy mass that must hang below the bar edge."""
    al = np.asarray(keyed)[..., 3] > 8
    h, w = al.shape
    bottoms = np.array([np.where(al[:, x])[0].max() if al[:, x].any() else -1 for x in range(w)])
    valid = bottoms[bottoms >= 0]
    floor = int(np.median(valid))
    step_cols = bottoms > floor + 4
    meta = {'floorY': floor, 'imgH': h, 'imgW': w, 'stepDepth': int(valid.max() - floor)}
    if step_cols.any():
        xs = np.where(step_cols)[0]
        meta['stepX'] = [int(xs.min()), int(xs.max())]
    return meta


def trim_alpha(im: Image.Image, pad: int = 2) -> Image.Image:
    bb = np.asarray(im)[..., 3] > 8
    ys, xs = np.where(bb)
    if len(ys) == 0:
        return im
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    return im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))


GOLDEN = ROOT / '.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg'


def golden_alpha_zones() -> list:
    """Detect the golden reference's alpha anatomy automatically:
    - in-bar: horizontal alpha profile of the veil over lacquer+rails → ramp strips
    - above the bar: connected partial-alpha smoke regions on magenta
    Returns zones in golden-canvas px (1584x672)."""
    import cv2
    G = np.asarray(Image.open(GOLDEN).convert('RGB')).astype(np.float32)
    FRAME = (40, 254, 1320, 419)
    SEAM = 650
    U = np.zeros_like(G)
    U[..., 0], U[..., 1], U[..., 2] = 255, 0, 255
    for y in range(FRAME[1], FRAME[3]):
        U[y, FRAME[0]:FRAME[2]] = np.median(G[y, 80:SEAM - 40], axis=0)
    resid = np.linalg.norm(G - U, axis=2)
    alpha_in = np.clip(resid / 210, 0, 1)
    mag = np.clip((G[..., 0] - G[..., 1]) / 255, 0, 1) * np.clip((G[..., 2] - G[..., 1]) / 255, 0, 1)
    alpha_out = np.clip(1 - mag * 2.2, 0, 1)

    zones = []
    # in-bar ramp: alpha profile per colonna (righe centrali, fuori dalle rotaie)
    prof = alpha_in[270:405, SEAM:1320].mean(0)
    s0 = 0
    for i in range(1, prof.size + 1):
        if i == prof.size or abs(prof[i] - prof[s0:i].mean()) > 0.09:
            if i - s0 > 20:
                zones.append({'x': SEAM + s0, 'y': FRAME[1], 'w': i - s0, 'h': FRAME[3] - FRAME[1],
                              'alpha': round(float(prof[s0:i].mean()), 2), 'label': 'velo'})
            s0 = i
    # sopra: componenti connesse parziali su magenta
    part = ((alpha_out > 0.08) & (alpha_out < 0.88)).astype(np.uint8)
    top = np.zeros_like(part); top[:FRAME[1], SEAM:] = part[:FRAME[1], SEAM:]
    top = cv2.morphologyEx(top, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab = cv2.connectedComponents(top)
    for i in range(1, n):
        ys, xs = np.where(lab == i)
        if len(ys) < 800:
            continue
        zones.append({'x': int(xs.min()), 'y': int(ys.min()), 'w': int(xs.max() - xs.min() + 1),
                      'h': int(ys.max() - ys.min() + 1), 'alpha': round(float(alpha_out[lab == i].mean()), 2),
                      'label': 'fumo'})
    return zones


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    src = Image.open(PAINTING)
    base_alpha = np.asarray(src)[..., 3] if src.mode == 'RGBA' else None
    # Director 2026-11-30: the painting is used UNMIRRORED — shield/step mass on the
    # RIGHT (the earlier mirror put it left, wrong vs the reference). flipX toggle in
    # the tool still allows comparison.
    orig = src.convert('RGB')
    orig.save(OUT / 'painting-orig.png')
    keyed = trim_alpha(key_magenta(orig, base_alpha))
    keyed.save(OUT / 'painting-keyed.png')
    meta = painting_meta(keyed)
    print('painting keyed', keyed.size, 'meta', meta)

    for name, (src, mirror) in BODIES.items():
        im = Image.open(src)
        if mirror:
            im = ImageOps.mirror(im)
        im.save(OUT / f'{name}.png')
        # body-final is already RGBA-cut; older RGB bodies need the magenta key.
        keyed_body = trim_alpha(im) if im.mode == 'RGBA' else trim_alpha(key_magenta(im.convert('RGB')))
        if name == 'body-eventi':
            # Director 2026-11-30: «togliere la punta a destra (la parte con il fregio)» —
            # Eventi body ends before the curled ornament (flipped v2 tip ~x867+); the
            # painting's mass covers the open end, as in the golden where the frame
            # tapers and disappears under the shield.
            CUT, FADE = 872, 18
            a = np.asarray(keyed_body).copy()
            for x in range(CUT - FADE, a.shape[1]):
                a[:, x, 3] = (a[:, x, 3] * max(0.0, (CUT - x) / FADE)).astype(np.uint8)
            keyed_body = trim_alpha(Image.fromarray(a))
        keyed_body.save(OUT / f'{name}-keyed.png')
        print(name, '->', keyed_body.size)

    imgs = {}
    for f in ['body-eventi-keyed.png', 'body-verde-keyed.png', 'body-nero-keyed.png', 'painting-keyed.png']:
        imgs[f] = 'data:image/png;base64,' + base64.b64encode((OUT / f).read_bytes()).decode()

    # golden alpha zones -> body-eventi-keyed px (frame (40,254,1280,165) -> body box)
    try:
        gz = golden_alpha_zones()
    except ImportError:
        gz = []
        print('cv2 missing: golden zones skipped')
    bw, bh = Image.open(OUT / 'body-eventi-keyed.png').size
    sx, sy = bw / 1280, bh / 165
    golden_zones = [{'x': round((z['x'] - 40) * sx, 1), 'y': round((z['y'] - 254) * sy, 1),
                     'w': round(z['w'] * sx, 1), 'h': round(z['h'] * sy, 1),
                     'alpha': z['alpha'], 'label': z['label']} for z in gz]

    html = (Path(__file__).parent / 'eventi-body-painter-template.html').read_text()
    html = (html.replace('__IMGS_JSON__', json.dumps(imgs))
                .replace('__PAINT_META__', json.dumps(meta))
                .replace('__GOLDEN_ZONES__', json.dumps(golden_zones)))
    (OUT / 'index.html').write_text(html)
    print('index.html', (OUT / 'index.html').stat().st_size, 'golden zones:', len(golden_zones))


if __name__ == '__main__':
    main()

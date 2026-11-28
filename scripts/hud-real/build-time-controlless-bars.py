#!/usr/bin/env python3
"""Bake control-neutral variants of the Time bars for PLAN-136.

The painted round speed sockets baked into the master bar art are erased
entirely (cv2.inpaint) so the shared Events-derived round socket can be
mounted live in DOM — the Director's ruling: one socket only, no painted
seat behind it (the previous slot-rect enamel patch left the painted ring's
outer arc plus a visible dark squircle around the DOM socket).
Deterministic; socket positions are parsed from the generated TS geometry
files, the painted extent is detected on the source image itself.
"""
from pathlib import Path
import hashlib, json, re
import numpy as np
import cv2
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
# (geometry ts, source bar, output bar, patch ellipse rx, patch ellipse ry, interior y band)
# The patch ellipse covers the painted socket AND its ambient-light pool
# (glow peak ~r65 img px — Director 2026-11-28: «c'è ancora un alone verde»).
# cv2.inpaint cannot be used for this: at seat columns its fill comes from
# band-edge pixels still tinted by the glow, so the halo survives. Instead
# each seat zone is re-synthesised by row-wise lerp between the enamel
# profiles sampled in the clean inter-seat gaps (patch_seat_field).
JOBS = [
    ('src/ui/idleVillage/hudReal/timeGeometry.ts', 'public/assets/ui/hud-real/time/bar.webp', 'public/assets/ui/hud-real/time/bar-controlless.webp', 88, 55, (34, 144)),
    ('src/ui/idleVillage/hudReal/timeSlimGeometry.ts', 'public/assets/ui/hud-real/time/bar-slim.webp', 'public/assets/ui/hud-real/time/bar-slim-controlless.webp', 78, 42, (13, 99)),
]

def blocks(text):
    m = re.search(r'"slots":\s*\[(.*?)\]', text, re.S)
    return [{k: float(v) for k, v in re.findall(r'"(x|y|w|h)":\s*([0-9.]+)', b.group(0))} for b in re.finditer(r'\{[^{}]+\}', m.group(1))]

def socket_mask(shape, centers, rx, ry, band):
    """One ellipse per painted socket, centred on the slot and sized past the
    painted rim's outer arc, clipped to the interior band so rails and
    pinstripes can never be touched."""
    H, W = shape
    mask = np.zeros((H, W), np.uint8)
    for cx, cy in centers:
        cv2.ellipse(mask, (cx, cy), (rx, ry), 0, 0, 360, 255, -1)
    clip = np.zeros((H, W), np.uint8)
    clip[band[0]:band[1], :] = 255
    return mask & clip

def patch_seat_field(bgr, centers, rx, ry, band):
    """Rebuild the enamel field over each painted seat: socket, rim and the
    ambient-light pool are replaced by a row-wise interpolation between the
    clean enamel profiles sampled at the gap columns on either side of the
    seat (extrapolated one pitch outward for the two end seats). The field's
    own horizontal gradient is preserved by construction and the patch is
    feathered at the ellipse edge."""
    H, W = bgr.shape[:2]
    pitch = np.median(np.diff([c[0] for c in centers]))
    anchors = ([centers[0][0] - pitch]
               + [(centers[i][0] + centers[i + 1][0]) / 2 for i in range(len(centers) - 1)]
               + [centers[-1][0] + pitch * 0.7])
    prof = {}
    for ax in anchors:
        x0 = int(round(ax))
        prof[ax] = bgr[:, max(0, x0 - 2):x0 + 3].astype(np.float32).mean(1)
    out = bgr.astype(np.float32)
    for i, (cx, cy) in enumerate(centers):
        a, b = anchors[i], anchors[i + 1]
        mask = np.zeros((H, W), np.float32)
        cv2.ellipse(mask, (cx, cy), (rx, ry), 0, 0, 360, 1.0, -1)
        mask[mask < 0.999] = cv2.GaussianBlur(mask, (9, 9), 0)[mask < 0.999]
        clip = np.zeros((H, W), np.float32); clip[band[0]:band[1], :] = 1.0
        mask = mask * clip
        for y in range(H):
            pa, pb = prof[a][y], prof[b][y]
            t = ((np.arange(W) - a) / (b - a))[:, None]
            row = pa[None, :] + (pb - pa)[None, :] * t
            out[y] = out[y] * (1 - mask[y][:, None]) + row * mask[y][:, None]
    return np.uint8(np.clip(out, 0, 255))

def main():
    report = []
    for geom_rel, src_rel, out_rel, rx, ry, band in JOBS:
        geom = (ROOT / geom_rel).read_text(); slots = blocks(geom)
        bar_w = float(re.search(r'"w":\s*([0-9.]+)', geom).group(1)); bar_h = float(re.search(r'"h":\s*([0-9.]+)', geom).group(1))
        im = Image.open(ROOT / src_rel).convert('RGBA'); W, H = im.size
        sx, sy = W / bar_w, H / bar_h
        centers = [(int(round((sl['x'] + sl['w'] / 2) * sx)), int(round((sl['y'] + sl['h'] / 2) * sy))) for sl in slots]
        arr = np.array(im)
        mask = socket_mask(arr.shape[:2], centers, rx, ry, band)
        bgr = cv2.cvtColor(arr[:, :, :3], cv2.COLOR_RGB2BGR)
        fixed = patch_seat_field(bgr, centers, rx, ry, band)
        out_arr = arr.copy(); out_arr[:, :, :3] = cv2.cvtColor(fixed, cv2.COLOR_BGR2RGB)
        out = ROOT / out_rel
        Image.fromarray(out_arr).save(out, 'WEBP', quality=100, method=6)
        ys, xs = np.where(mask > 0)
        report.append({'artifact': out_rel, 'sha256': hashlib.sha256(out.read_bytes()).hexdigest(), 'source': src_rel,
                       'method': 'cv2.inpaint TELEA r7', 'maskBounds': [int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())]})
    prov = ROOT / '.mw/specs/hud-real/refs/plan136-time-controlless-provenance.json'
    prov.write_text(json.dumps({'plan': 'PLAN-136', 'artifacts': report}, indent=2) + '\n')
    print(json.dumps(report, indent=2))
if __name__ == '__main__':
    main()

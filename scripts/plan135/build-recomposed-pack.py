#!/usr/bin/env python3
"""PLAN-135 P5 — build the recomposed pack variant (2026-11-28, geometry ruled 2026-11-30).

Emits the Director-ruled composition (continent 0.91/+75 about canvas centre —
peak clears the resources bar with ~11px screen margin, corner masses identity,
sea-filled north; sky band deferred per «attualmente lascia vuoto sopra»)
as a reversible pack:

- `base/layers/rc_*.webp` — painted base/sea/foreground recomposed from the
  approved candidate layers (canonical files untouched);
- `mappa2/rc/` — full pack mirror: regenerated masks, remapped coordinate
  JSONs, remapped raster indexes, symlinks to unchanged art;
- `rc/manifest.json` — single manifest with packRoot → rc/ and rc layer
  file names (surface layer URLs are hardcoded to base/layers/ at runtime).
  PLAN-140 F0: the former `base/manifest.rc.json` copy was retired — two
  copies of the same data diverge at the first rebuild.

Deterministic: same inputs → same bytes for generated rasters/JSON.
"""
import json
import os
import shutil
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'public/assets/world/mappa2/base'
RC = ROOT / 'public/assets/world/mappa2/rc'
CAND = ROOT / '.mw/specs/mappa2-apron/r400-cand-s0.91c'
W, H = 2752, 1536
CX, CY, S, DY = 1376.0, 768.0, 0.91, 75.0
ISLAND_D = (0.0, 0.0)

# diagnostic-owner.png classes (target space)
OWNER_LEFT = (90, 200, 120)     # left corner  → identity
OWNER_RIGHT = (200, 90, 200)    # right corner → identity
OWNER_CONT = (230, 210, 150)    # continent    → central 0.90+58
OWNER_ISLAND = (255, 120, 40)   # manual island → translate ISLAND_D


def central(x, y):
    return CX + (x - CX) * S, CY + (y - CY) * S + DY


_CONT_MASK = None


def _cont_mask():
    """Continent-owner footprint (target space) from diagnostic-owner.png,
    dilated a little so coast-edge anchors still count as 'on the piece'."""
    global _CONT_MASK
    if _CONT_MASK is None:
        own = load(CAND / 'diagnostic-owner.png')[..., :3].astype(np.int32)
        _CONT_MASK = cv2.dilate(np.all(own == OWNER_CONT, axis=2).astype(np.uint8),
                                np.ones((25, 25), np.uint8)) > 0
    return _CONT_MASK


def moved(x, y):
    """Piece-aware rule: the target lands inside the continent-owner footprint
    only for points that belong to the moved piece. Corner masses and open sea
    keep identity — §«laterali identità», «il resto lo lasciamo così com'è»."""
    tx, ty = central(x, y)
    ix, iy = int(round(tx)), int(round(ty))
    return tx, ty, bool(0 <= ix < W and 0 <= iy < H and _cont_mask()[iy, ix])


def move(x, y):
    tx, ty, mv = moved(x, y)
    return (tx, ty) if mv else (x, y)


_COAST_DISTS = None


def _coast_dists():
    """Distance fields (canonical space) to land owned by each moved piece —
    continent and manual island separately, so a coast-side point rides the
    transform of the piece it was decorating."""
    global _COAST_DISTS
    if _COAST_DISTS is None:
        own = load(CAND / 'diagnostic-owner.png')[..., :3].astype(np.int32)
        orig = mask_alpha('land_mask.webp') > 127
        mc, mi = moved_land_sources(own, orig)
        inv = np.uint8
        dc = cv2.distanceTransform((~mc).astype(inv), cv2.DIST_L2, 5)
        di = cv2.distanceTransform((~mi).astype(inv), cv2.DIST_L2, 5) if mi.any() \
            else np.full((H, W), 1e9, np.float32)
        _COAST_DISTS = (dc, di)
    return _COAST_DISTS


def move_coast(x, y, radius=380):
    """Sea-anchored rule: a point beside a moved landmass rides that piece's
    forward transform (it was decorating that coast); farther out — or beside
    surviving land — it keeps its canonical spot."""
    ix, iy = int(round(x)), int(round(y))
    if not (0 <= ix < W and 0 <= iy < H):
        return (x, y)
    dc, di = _coast_dists()
    if dc[iy, ix] < radius and dc[iy, ix] <= di[iy, ix]:
        return central(x, y)
    if di[iy, ix] < radius:
        return (x + ISLAND_D[0], y + ISLAND_D[1])
    return (x, y)


def warp_rect(r):
    pts = [move(r['x'], r['y']), move(r['x'] + r['width'], r['y'] + r['height'])]
    (x0, y0), (x1, y1) = pts
    out = {'x': round(min(x0, x1)), 'y': round(min(y0, y1)),
           'width': round(abs(x1 - x0)), 'height': round(abs(y1 - y0))}
    for k in ('sourceWidth', 'sourceHeight'):
        if k in r:
            out[k] = r[k]
    return out


def load(path):
    return np.array(Image.open(path))


def save_webp(rgba_or_a, path, quality=90):
    path.parent.mkdir(parents=True, exist_ok=True)
    # Never write through a leftover pack symlink — PIL follows it and would
    # overwrite the CANONICAL base asset the link points at.
    if path.is_symlink() or path.exists():
        path.unlink()
    Image.fromarray(rgba_or_a).save(path, 'WEBP', quality=quality, method=4)


def alpha_webp(alpha, path):
    """White RGB + mask in alpha, matching the pack mask convention."""
    rgba = np.zeros((*alpha.shape, 4), np.uint8)
    rgba[..., :3] = 255
    rgba[..., 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    save_webp(rgba, path, quality=95)


def piecewise_inverse_maps():
    """Per-target-pixel inverse source coords from diagnostic-owner.png, plus the
    piece-owned footprint: used for semantic raster data (region/biome/canopy)
    and coordinate ownership — strict piece footprints only."""
    own = load(CAND / 'diagnostic-owner.png')[..., :3].astype(np.int32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    mx, my = xx.copy(), yy.copy()
    cont = np.all(own == OWNER_CONT, axis=2)
    isl = np.all(own == OWNER_ISLAND, axis=2)
    mx[cont] = CX + (xx[cont] - CX) / S
    my[cont] = CY + (yy[cont] - CY - DY) / S
    mx[isl] = xx[isl] - ISLAND_D[0]
    my[isl] = yy[isl] - ISLAND_D[1]
    owned = np.any(own != 0, axis=2).astype(np.float32)
    owned_soft = cv2.GaussianBlur(owned, (0, 0), 1.2)
    return mx, my, owned_soft, own


def extend_maps_to_sea(mx, my, own, radius=340):
    """Backdrop pixels within `radius` of a piece adopt the NEAREST piece's
    inverse transform: painted shore detail (shallow/foam/surf whitelist,
    grade glow) extends ~300px into the sea, so without this the recomposed
    coasts carry no sea-side detail. Semantic rasters must NOT use this map.
    Also returns `served_moved`: backdrop pixels whose nearest piece is a
    MOVED piece — their extended sample lands inside the moved land's source
    (canonical land values ≈ 0 for sea masks), so they need no stale kill."""
    owned = np.any(own != 0, axis=2)
    cont = np.all(own == OWNER_CONT, axis=2)
    isl = np.all(own == OWNER_ISLAND, axis=2)
    dist, labels = cv2.distanceTransformWithLabels(
        (~owned).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    near = ~owned & (dist < radius)
    cls_map = np.zeros((H, W), np.int32)
    if near.any():
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        lab = labels[near] - 1  # flat index of the nearest piece pixel
        lyy, lxx = np.divmod(lab, W)
        own_cls = np.zeros((H, W), np.int32)
        own_cls[cont] = 1
        own_cls[isl] = 2
        cls_map[near] = own_cls[lyy, lxx]
        mxe, mye = mx.copy(), my.copy()
        sel_c = near & (cls_map == 1)
        sel_i = near & (cls_map == 2)
        mxe[sel_c] = CX + (xx[sel_c] - CX) / S
        mye[sel_c] = CY + (yy[sel_c] - CY - DY) / S
        mxe[sel_i] = xx[sel_i] - ISLAND_D[0]
        mye[sel_i] = yy[sel_i] - ISLAND_D[1]
        served_moved = near & (cls_map > 0)
        return mxe, mye, served_moved
    return mx, my, np.zeros((H, W), bool)


def warp_owner(src, mx, my, nearest=True):
    interp = cv2.INTER_NEAREST if nearest else cv2.INTER_LINEAR
    return cv2.remap(src, mx, my, interp, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def warp_central(src, nearest=False):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    mx = CX + (xx - CX) / S
    my = CY + (yy - CY - DY) / S
    return cv2.remap(src, mx, my, cv2.INTER_NEAREST if nearest else cv2.INTER_LINEAR,
                     borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def mask_alpha(name):
    im = load(BASE / f'masks/{name}')
    return im[..., 3] if im.ndim == 3 else im


def over(dst, src_rgba):
    a = (src_rgba[..., 3:4].astype(np.float32)) / 255.0
    dst[...] = dst * (1 - a) + src_rgba[..., :3] * a
    return dst


def diffuse_fill(img, hole_mask):
    """Harmonic colour diffusion: unknown pixels relax toward the mean of the
    valid ones at 1/8 res, then upsample — smooth, boundary-coherent fill with
    no patch seams (used for the vacated-land sea)."""
    sw, sh = W // 8, H // 8
    small = cv2.resize(img, (sw, sh), interpolation=cv2.INTER_AREA).astype(np.float32)
    valid = cv2.resize((~hole_mask).astype(np.uint8), (sw, sh), interpolation=cv2.INTER_AREA) > 0.5
    fill = small.copy()
    fill[~valid] = small[valid].mean(axis=0)
    for _ in range(400):
        blur = cv2.GaussianBlur(fill, (0, 0), 1.2)
        fill[~valid] = blur[~valid]
    return cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC)


def moved_land_sources(own, orig_land):
    """Canonical-land pixels classified by which moved piece claims them:
    for each land pixel, push it through the continent (then island) forward
    transform and check the owner class at the landing point."""
    cont_own = np.all(own == OWNER_CONT, axis=2)
    isl_own = np.all(own == OWNER_ISLAND, axis=2)
    yy, xx = np.mgrid[0:H, 0:W]
    tx = np.rint(CX + (xx - CX) * S).astype(np.int32)
    ty = np.rint(CY + (yy - CY) * S + DY).astype(np.int32)
    inb = (tx >= 0) & (tx < W) & (ty >= 0) & (ty < H)
    is_cont = np.zeros((H, W), bool)
    is_cont[inb] = cont_own[ty[inb], tx[inb]]
    moved_cont = orig_land & is_cont
    tx = np.clip(np.rint(xx + ISLAND_D[0]).astype(np.int32), 0, W - 1)
    ty = np.clip(np.rint(yy + ISLAND_D[1]).astype(np.int32), 0, H - 1)
    moved_isl = orig_land & ~moved_cont & isl_own[ty, tx]
    return moved_cont, moved_isl


def main():
    RC.mkdir(parents=True, exist_ok=True)

    # ---------- ownership / coastal zones ----------
    mx, my, owned, own = piecewise_inverse_maps()
    mxe, mye, served_moved = extend_maps_to_sea(mx, my, own)
    orig_land = mask_alpha('land_mask.webp') > 127
    moved_cont_src, moved_isl_src = moved_land_sources(own, orig_land)
    moved_src = moved_cont_src | moved_isl_src
    # Surviving land = canonical land FAR from a moved piece: islets and corner
    # masses. Coast-edge slivers of the continent itself fail the forward test
    # by a few px — the distance threshold keeps them out of "static".
    static_land = orig_land & (cv2.distanceTransform(
        (~moved_src).astype(np.uint8), cv2.DIST_L2, 5) > 60)
    k = np.ones((501, 501), np.uint8)
    apron_was = cv2.dilate(moved_src.astype(np.uint8), k) > 0
    apron_still = cv2.dilate(static_land.astype(np.uint8), k) > 0
    # Stale = backdrop inside the moved-land apron, far from surviving land,
    # NOT served by a moved piece's extended warp: served pixels sample the
    # moved land's source (mask values ≈ 0) so the extension already silences
    # them; the rest keeps canonical detail that must die here — and only here.
    stale = (owned < 0.5) & apron_was & ~apron_still & ~served_moved
    keep = 1.0 - cv2.GaussianBlur(stale.astype(np.float32), (0, 0), 1.5)

    # ---------- painted layers ----------
    sea = load(CAND / 'layer-sea-backing.png')[..., :3].astype(np.float32)
    # The candidate fill over vacated land tiles real-sea patches: visible as
    # squared blocks with dark smudges. The synthetic area is exactly where the
    # backing diverges from the canonical sea — refill it by harmonic diffusion
    # of the surviving painted sea (clean empty water per the ruling).
    # Fill wherever the backing actually shows: owner maps the piece's CLAIM
    # region, but its painted sea apron is translucent — the patch fill bleeds
    # through wherever total piece alpha < ~0.9. Interior lake holes (backing
    # fully enclosed by coverage) keep their painted bed; shallows around
    # surviving islets are outside the moved-land apron.
    covered = np.zeros((H, W), np.float32)
    for name in ('layer-continent.png', 'layer-left-corner.png',
                 'layer-right-corner.png', 'layer-manual-island.png'):
        lp = CAND / name
        if lp.exists():
            covered = np.maximum(covered, load(lp)[..., 3].astype(np.float32) / 255.0)
    shows_backing = (covered < 0.9).astype(np.uint8)
    # Interior holes = shows_backing components that never touch the canvas
    # border (lakes/ponds fully enclosed by a piece) — connectedComponents is
    # seed-free, unlike floodFill which dies when piece corners cover the edge.
    n, lab = cv2.connectedComponents(shows_backing)
    border_lab = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    interior = shows_backing.astype(bool) & ~np.isin(lab, border_lab)
    interior_holes = cv2.dilate(interior.astype(np.uint8), np.ones((81, 81), np.uint8)) > 0
    # The compositor's own removal mask bounds the synthetic fill exactly —
    # diffusion wins everywhere it removed content; canonical sea outside it
    # (islet shallows included) keeps its painted detail.
    removal_path = CAND / 'diagnostic-removal.png'
    if removal_path.exists():
        rem = load(removal_path)
        removal = (rem[..., 3] if rem.ndim == 3 else rem) > 127
        if rem.ndim == 3 and rem.shape[2] == 3:
            removal = rem.max(axis=2) > 127
    else:
        removal = apron_was
    fill_region = (shows_backing > 0) & removal & ~interior_holes
    vmask = cv2.GaussianBlur(fill_region.astype(np.float32), (0, 0), 4)[..., None]
    sea = sea * (1 - vmask) + diffuse_fill(sea, fill_region | orig_land) * vmask
    base = sea.copy()
    for name in ('layer-continent.png', 'layer-left-corner.png',
                 'layer-right-corner.png', 'layer-manual-island.png'):
        layer_path = CAND / name
        if not layer_path.exists():
            continue
        base = over(base, load(layer_path).astype(np.float32))
    base_rgb = np.clip(base, 0, 255).astype(np.uint8)
    save_webp(base_rgb, BASE / 'layers/rc_base_flat.nocanopy.v2.webp', quality=88)
    save_webp(base_rgb, BASE / 'layers/rc_base_flat.v2.webp', quality=88)

    save_webp(np.clip(sea, 0, 255).astype(np.uint8),
              BASE / 'layers/rc_Mare.v2.webp', quality=88)

    fg = np.zeros((H, W, 4), np.float32)
    for name in ('layer-foreground-left-corner.png', 'layer-foreground-right-corner.png'):
        layer = load(CAND / name).astype(np.float32)
        a = layer[..., 3:4] / 255.0
        fg[..., :3] = fg[..., :3] * (1 - a) + layer[..., :3] * a
        fg[..., 3] = np.maximum(fg[..., 3], layer[..., 3])
    save_webp(np.clip(fg[1118:1536], 0, 255).astype(np.uint8),
              BASE / 'layers/rc_Foreground.webp', quality=88)

    # ---------- masks ----------
    M = RC / 'masks'
    M.mkdir(parents=True, exist_ok=True)

    land = load(CAND / 'land-out.png')
    land = (land[..., 3] if land.ndim == 3 else land) > 127
    alpha_webp(land.astype(np.uint8) * 255, M / 'land_mask.webp')

    iw = warp_central(mask_alpha('internal_water_mask.webp')) > 127
    alpha_webp(iw.astype(np.uint8) * 255, M / 'internal_water_mask.webp')

    sea = ~land & ~iw
    alpha_webp(sea.astype(np.uint8) * 255, M / 'sea_mask.webp')

    coast = cv2.distanceTransform(sea.astype(np.uint8), cv2.DIST_L2, 5)
    alpha_webp(np.clip(coast, 0, 255), M / 'coast_distance.webp')
    alpha_webp(np.clip(cv2.resize(coast, (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'coast_distance.half.webp')
    alpha_webp(np.clip(cv2.resize(coast, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'coast_distance.hi.webp')

    ldist = cv2.distanceTransform(land.astype(np.uint8), cv2.DIST_L2, 5)
    alpha_webp(np.clip(ldist, 0, 255), M / 'land_distance.webp')
    alpha_webp(np.clip(cv2.resize(ldist, (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'land_distance.half.webp')
    alpha_webp(np.clip(cv2.resize(ldist, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR), 0, 255),
               M / 'land_distance.hi.webp')

    # Painted-detail shore masks ride the piece warp extended into the sea, so
    # the shoreline's painted falloff lands on the new coasts. Detail dies only
    # on stale sea (was moved land / its old ring, far from surviving land):
    # real sea keeps its canonical mask so animated surf/foam play there again.
    for name in ('shallow_mask', 'foam_mask', 'foam_clean', 'foam_strokes'):
        alpha_webp(warp_owner(mask_alpha(f'{name}.webp'), mxe, mye, nearest=False) * keep, M / f'{name}.webp')
    alpha_webp(cv2.resize(warp_owner(mask_alpha('foam_clean.webp'), mxe, mye, nearest=False) * keep,
                          (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), M / 'foam_clean.half.webp')
    alpha_webp(cv2.resize(warp_owner(mask_alpha('foam_strokes.webp'), mxe, mye, nearest=False) * keep,
                          (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), M / 'foam_strokes.half.webp')

    # Surf/sea zone whitelists gate where the animated surf shader may play:
    # symlinked to canonical geography they run the effect on the OLD coasts.
    # surf_zones = white RGB + alpha field; sea_zones packs zones in RGB.
    surf = warp_owner(mask_alpha('surf_zones.webp'), mxe, mye, nearest=False) * keep
    alpha_webp(surf, M / 'surf_zones.webp')
    alpha_webp(cv2.resize(surf, (W * 2, H * 2), interpolation=cv2.INTER_LINEAR), M / 'surf_zones.hi.webp')
    sz = load(BASE / 'masks/sea_zones.webp')[..., :3].astype(np.float32)
    szw = warp_owner(sz, mxe, mye, nearest=False) * keep[..., None]
    save_webp(np.clip(szw, 0, 255).astype(np.uint8), M / 'sea_zones.webp', quality=95)
    save_webp(np.clip(cv2.resize(szw, (W // 2, H // 2), interpolation=cv2.INTER_LINEAR), 0, 255).astype(np.uint8),
              M / 'sea_zones.half.webp', quality=95)

    for name in ('canopy_mask',):
        alpha_webp(warp_owner(mask_alpha(f'{name}.webp'), mx, my), M / f'{name}.webp')
    for name in ('lake_shimmer_mask', 'waterfall_mask', 'waterfall_impact_mask',
                 'waterfall_basin_mask', 'waterfall_lake_mask', 'river_flow_mask'):
        src = BASE / f'masks/{name}.webp'
        if src.exists():
            alpha_webp(warp_central(mask_alpha(f'{name}.webp')), M / f'{name}.webp')
    for name in ('foam_mask.hi', 'foam_clean.hi', 'foam_strokes.hi',
                 'shallow_mask.hi', 'internal_water_mask.hi', 'land_mask.hi', 'sea_mask.hi'):
        src = BASE / f'masks/{name}.webp'
        if src.exists():
            stem = name.split('.')[0]
            lo = load(RC / f'masks/{stem}.webp')
            alpha_webp(cv2.resize(lo[..., 3], (W * 2, H * 2), interpolation=cv2.INTER_LINEAR),
                       M / f'{name}.webp')

    # raster indexes — piecewise warp (land classes keep their piece transform)
    for name in ('region_ids.png', 'biome_ids.png'):
        src = BASE / name
        if src.exists():
            im = load(src)
            dst = RC / name
            if dst.is_symlink() or dst.exists():
                dst.unlink()
            Image.fromarray(warp_owner(im, mx, my, nearest=True)).save(dst)

    # ---------- geography-aligned grade plates ----------
    # The combined game grade (mult + add) and the split lab sheets are painted
    # light/shade plates aligned to the canonical geography: symlinked verbatim
    # they multiply the OLD coastline over the recomposed map (ghost peaks,
    # stale coast glows, dirty sea). Warp them with the same piecewise map, then
    # inpaint the pixels the recomposition vacated (backdrop-owned sea that was
    # land before, plus the painted coast-glow apron) from the surrounding sea
    # grade — the plate keeps its sea tint and drops the stale shore detail.
    # Pixels whose warped sample falls outside the canvas (e.g. owner-mapped
    # continent pixels above the moved-down peaks read source y<0 → black) are
    # holes too: inpaint fills them from the surrounding plate. Stale sea
    # (vacated land + its old shore ring, far from surviving land) joins the
    # hole so the old coast's glow dies; surviving coasts keep their painted
    # grade and the extended warp pulls the shore detail onto the new line.
    inbounds = (mxe >= 0) & (mxe < W) & (mye >= 0) & (mye < H)
    hole = ((stale | ~inbounds).astype(np.uint8) * 255)

    FX = RC / 'fx'
    FX.mkdir(parents=True, exist_ok=True)
    for name in ('game-grade-mult.webp', 'game-grade-add.webp',
                 'game-grade-noclarity-mult.webp', 'game-grade-noclarity-add.webp',
                 'mountain-shade.webp', 'mountain-clarity.webp',
                 'sea-sapphire-mult.webp', 'sea-sapphire-add.webp',
                 'night/night-mult.webp', 'night/night-add.webp',
                 'night/bio-a.webp', 'night/bio-b.webp'):
        src = BASE / f'fx/{name}'
        if not src.exists():
            continue
        rgb = load(src)[..., :3].astype(np.uint8)
        warped = warp_owner(rgb, mxe, mye, nearest=False).astype(np.float32)
        # Hole fill by density-weighted diffusion (blur of valid pixels only):
        # smoother than TELEA inpaint on large soft plates — no dark streaks
        # pulled in from the warped mountain shade.
        num = cv2.GaussianBlur(np.where(hole[..., None] > 0, 0, warped), (0, 0), 24)
        den = cv2.GaussianBlur((hole == 0).astype(np.float32), (0, 0), 24)
        fill = num / np.maximum(den, 1e-4)[..., None]
        fixed = np.where(hole[..., None] > 0, fill, warped).clip(0, 255).astype(np.uint8)
        dst = FX / name
        if dst.is_symlink():
            dst.unlink()
        save_webp(fixed, dst, quality=90)
        half = BASE / f'fx/{name.replace(".webp", ".half.webp")}'
        half_dst = FX / half.name
        if half.exists():
            if half_dst.is_symlink():
                half_dst.unlink()
            save_webp(cv2.resize(fixed, (W // 2, H // 2), interpolation=cv2.INTER_AREA),
                      half_dst, quality=90)

    # ---------- coordinate JSONs ----------
    J = RC

    # distance to new land — sea/coast marks dropped where the coast moved away
    # leave the freed band empty («attualmente lascia vuoto sopra»).
    d2l = cv2.distanceTransform((~land).astype(np.uint8), cv2.DIST_L2, 5)

    def remap_points(d):
        out = dict(d)
        pts = []
        for p in d['points']:
            fn = move_coast if p.get('type') in ('sea', 'shallow', 'coast') else move
            nx, ny = fn(p['x'], p['y'])
            ix, iy = int(round(nx)), int(round(ny))
            if p.get('type') in ('sea', 'shallow', 'coast') and 0 <= ix < W and 0 <= iy < H \
                    and d2l[iy, ix] > 110:
                continue
            pts.append(dict(p, x=round(nx, 2), y=round(ny, 2)))
        out['points'] = pts
        if 'wonder' in d and d['wonder']:
            w = dict(d['wonder'])
            if 'x' in w and 'y' in w:
                w['x'], w['y'] = map(lambda v: round(v, 2), move(w['x'], w['y']))
            out['wonder'] = w
        return out

    d = json.load(open(BASE / 'points.json'))
    json.dump(remap_points(d), open(J / 'points.json', 'w'))

    # regions.json / biomes.json — bounds + normalized centres
    for fname, key in (('regions.json', 'regions'), ('biomes.json', 'biomes')):
        d = json.load(open(BASE / fname))
        items = []
        for r in d[key]:
            r = dict(r)
            mv = False
            if 'bounds' in r:
                r['bounds'] = warp_rect(r['bounds'])
            if 'center' in r:
                cx, cy = r['center'][0] * W, r['center'][1] * H
                mv = moved(cx, cy)[2]
                nx, ny = move(cx, cy)
                r['center'] = [round(nx / W, 4), round(ny / H, 4)]
            if 'areaFraction' in r and mv:
                r['areaFraction'] = round(r['areaFraction'] * S * S, 5)
            items.append(r)
        out = dict(d)
        out[key] = items
        json.dump(out, open(J / fname, 'w'))

    # land-life / weather anchors — points + radius on continent
    for fname in ('land-life-anchors.json', 'weather-anchors.json'):
        d = json.load(open(BASE / fname))
        out = dict(d)
        if 'anchors' in d:
            out['anchors'] = []
            for a in d['anchors']:
                a = dict(a)
                mv = False
                if 'x' in a:
                    mv = moved(a['x'], a['y'])[2]
                    a['x'], a['y'] = map(lambda v: round(v, 2), move(a['x'], a['y']))
                if 'radius' in a and mv:
                    a['radius'] = round(a['radius'] * S, 2)
                out['anchors'].append(a)
        json.dump(out, open(J / fname, 'w'))

    # ambient-director — cells / routes / exclusion geometry all world-px
    d = json.load(open(BASE / 'ambient-director.json'))
    out = dict(d)
    if 'zones' in d:
        zones = []
        for z in d['zones']:
            z = dict(z)
            moved_any = False
            if 'cells' in z:
                cells = []
                for c in z['cells']:
                    nx, ny = move(c[0], c[1])
                    moved_any = moved_any or (nx != c[0] or ny != c[1])
                    cells.append([round(nx, 1), round(ny, 1)] + list(c[2:]))
                z['cells'] = cells
            for k in ('maxTravelPx', 'coastPx'):
                if k in z and moved_any:
                    z[k] = round(z[k] * S, 2)
            zones.append(z)
        out['zones'] = zones
    for key in ('routes', 'exclusions'):
        if key in d:
            arr = []
            for item in d[key]:
                it = dict(item)
                for pk in ('points', 'poly', 'polygon', 'path'):
                    if pk in it:
                        it[pk] = [[round(v, 1) for v in move(p[0], p[1])] + list(p[2:]) for p in it[pk]]
                for ck in ('x', 'y'):
                    if ck in it:
                        it['x'], it['y'] = map(lambda v: round(v, 1), move(it['x'], it['y']))
                        break
                arr.append(it)
            out[key] = arr
    json.dump(out, open(J / 'ambient-director.json', 'w'))

    # fauna / sea-life — {x,y} dicts plus [x,y] pairs only under coordinate keys
    COORD_KEYS = {'points', 'poly', 'polygon', 'polygons', 'path', 'cells', 'route',
                  'waypoints', 'anchors', 'takeoffs', 'exclusions', 'zones', 'safePolygons'}

    def walk_coords(node, fn=move, in_coords=False):
        if isinstance(node, dict):
            node = dict(node)
            if 'x' in node and 'y' in node and isinstance(node['x'], (int, float)) and isinstance(node['y'], (int, float)):
                node['x'], node['y'] = map(lambda v: round(v, 2), fn(node['x'], node['y']))
            for k, v in node.items():
                if k in ('x', 'y'):
                    continue
                node[k] = walk_coords(v, fn, in_coords or k in COORD_KEYS)
            return node
        if isinstance(node, list):
            if in_coords and len(node) == 2 and all(isinstance(v, (int, float)) for v in node):
                return [round(v, 2) for v in fn(node[0], node[1])]
            return [walk_coords(v, fn, in_coords) for v in node]
        return node

    def scale_local(node):
        """Plate-local layouts: multiply every numeric coord by S (§17 inventory scale-local)."""
        if isinstance(node, dict):
            return {k: scale_local(v) for k, v in node.items()}
        if isinstance(node, list):
            return [scale_local(v) for v in node]
        if isinstance(node, (int, float)) and not isinstance(node, bool):
            return node * S
        return node

    # fauna lives on land → land-anchor rule; sea-life decorates coasts →
    # coast rule (a school beside moved land rides its piece, open-sea stays).
    for fname, fn in (('fauna.json', move), ('sea-life.json', move_coast)):
        d = json.load(open(BASE / fname))
        json.dump(walk_coords(d, fn), open(J / fname, 'w'))

    # secondary-water — rivers/lakes/confluences/basin all on the continent
    d = json.load(open(BASE / 'secondary-water.json'))
    out = dict(d)
    def warp_poly_list(polys):
        return [[[round(v, 2) for v in move_coast(p[0], p[1])] + list(p[2:]) for p in poly] for poly in polys]
    def warp_glints(pts):
        return [dict(p, **dict(zip(('x', 'y'), map(lambda v: round(v, 2), move_coast(p['x'], p['y']))))) for p in pts]
    for key in ('rivers', 'lakes', 'confluences'):
        if key in d:
            items = []
            for it in d[key]:
                it = dict(it)
                if 'glintPoints' in it:
                    it['glintPoints'] = warp_glints(it['glintPoints'])
                if 'safePolygons' in it:
                    it['safePolygons'] = warp_poly_list(it['safePolygons'])
                items.append(it)
            out[key] = items
    if 'basin' in d:
        b = dict(d['basin'])
        for kk in list(b.keys()):
            if isinstance(b[kk], dict) and 'rect' in b[kk]:
                b[kk] = dict(b[kk], rect=warp_rect(b[kk]['rect']))
        out['basin'] = b
    json.dump(out, open(J / 'secondary-water.json', 'w'))

    # fx JSONs
    fx = J / 'fx'
    (fx / 'night').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/night/night-lights.json'))
    out = dict(d)
    out['lights'] = [dict(l, **dict(zip(('x', 'y'), map(lambda v: round(v, 2), move(l['x'], l['y'])))),
                          **({'r': round(l['r'] * S, 2)} if 'r' in l and moved(l['x'], l['y'])[2] else {}))
                     for l in d['lights']]
    json.dump(out, open(fx / 'night/night-lights.json', 'w'))

    (fx / 'volcano').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/volcano/crater.json'))
    out = dict(d)
    x0, y0 = move(d['x'], d['y'])
    out['x'], out['y'] = round(x0, 2), round(y0, 2)
    out['w'], out['h'] = round(d['w'] * S, 2), round(d['h'] * S, 2)
    out['centre'] = [round(v, 2) for v in move(*d['centre'])]
    out['semiAxes'] = [round(a * S, 3) for a in d['semiAxes']]
    json.dump(out, open(fx / 'volcano/crater.json', 'w'))

    (fx / 'village').mkdir(parents=True, exist_ok=True)
    d = json.load(open(BASE / 'fx/village/village.json'))
    out = dict(d)
    z = d['zone']
    zx, zy = move(z['x'], z['y'])
    out['zone'] = {'x': round(zx, 2), 'y': round(zy, 2), 'w': round(z['w'] * S, 2),
                   'h': round(z['h'] * S, 2),
                   'feather': dict(z['feather'], px=round(z['feather']['px'] * S, 2))}
    json.dump(out, open(fx / 'village/village.json', 'w'))
    # plate-local layouts scale ×0.9 (local coords, not world transform)
    for sub in ('elements/elements.json', 'parts/bastions.json'):
        src = BASE / f'fx/village/{sub}'
        if src.exists():
            d = json.load(open(src))
            (fx / 'village' / sub.split('/')[0]).mkdir(parents=True, exist_ok=True)
            json.dump(scale_local(d), open(fx / f'village/{sub}', 'w'))

    # ---------- atmosphere marks ----------
    # Wave/sea foam marks are authored in TS config on canonical geography:
    # the runtime reads them verbatim, so under rc they would play on the OLD
    # coasts (frozen foam specks, concentric rings on open water). Emit the
    # anchor points remapped by the coast rule; the renderer rebuilds the same
    # seeded marks on the new positions.
    SEA_MARK_COAST = [
        (1880, 298), (1549, 2261), (580, 1118), (3114, 2534), (273, 2054),
        (1996, 2377), (3834, 1598), (2708, 2609), (3909, 2468), (1027, 571),
        (803, 2004), (878, 2592), (3751, 696), (3669, 2137), (2956, 373),
        (1507, 422), (2360, 315), (3917, 1135), (389, 1631), (1698, 2633),
        (3528, 2575), (3321, 522), (547, 2377), (663, 729)]
    SEA_MARK_OPEN = [
        (50, 99), (3992, 1408), (2840, 257), (754, 2675), (166, 596),
        (1482, 157), (3925, 2012), (1673, 2749), (4025, 2575), (3569, 472)]
    WAVE_MARKS = [
        (3822, 1408), (75, 1499), (1142, 157), (26, 596),
        (3585, 2012), (314, 182), (3229, 472)]
    marks_payload = {
        'schemaVersion': 1,
        'seaMarks': {
            'coast': [dict(zip(('x', 'y'), (round(v, 2) for v in move_coast(*p)))) for p in SEA_MARK_COAST],
            'open': [dict(zip(('x', 'y'), (round(v, 2) for v in move_coast(*p)))) for p in SEA_MARK_OPEN],
        },
        'waves': {'marks': [dict(zip(('x', 'y'), (round(v, 2) for v in move_coast(*p)))) for p in WAVE_MARKS]},
    }
    json.dump(marks_payload, open(J / 'atmosphere-marks.json', 'w'))

    # ---------- manifest clone ----------
    m = json.load(open(BASE / 'manifest.json'))
    m['pack']['packRoot'] = '/assets/world/mappa2/rc/'
    m['pack']['generator'] = dict(m['pack'].get('generator', {}),
                                pipelineVersion='mappa2-recomposed-v1')
    rename = {'base_flat.webp': 'rc_base_flat.v2.webp', 'Mare.webp': 'rc_Mare.v2.webp',
              'Foreground.webp': 'rc_Foreground.webp'}
    for l in m['surfaceLayers']:
        if l['file'] in rename:
            l['file'] = rename[l['file']]
    m['pack']['canopyLayers'] = []  # canopy art is baked into the recomposed base
    for rk in ('flowRect', 'impactRect', 'basinRect', 'lakeRect', 'paintedFlowRect'):
        if rk in m['pack']['waterfall']:
            m['pack']['waterfall'][rk] = warp_rect(m['pack']['waterfall'][rk])
    if 'regions' in m:
        m['regions'] = [dict(r, bounds=warp_rect(r['bounds'])) for r in m['regions']]
    json.dump(m, open(RC / 'manifest.json', 'w'), indent=1)

    # ---------- symlink farm for unchanged art ----------
    skip_dirs = {'layers', 'tiles', 'debug', 'masks'}
    rewritten = set()
    for p in RC.rglob('*'):
        if p.is_file() and not p.is_symlink():
            rewritten.add(p.relative_to(RC))
    linked = 0
    for p in BASE.rglob('*'):
        rel = p.relative_to(BASE)
        if rel.parts[0] in skip_dirs or not p.is_file() or rel in rewritten:
            continue
        dst = RC / rel
        if dst.exists() or dst.is_symlink():
            continue
        dst.parent.mkdir(parents=True, exist_ok=True)
        os.symlink(os.path.relpath(p, dst.parent), dst)
        linked += 1
    # masks not regenerated → link the remainder
    for p in (BASE / 'masks').rglob('*'):
        rel = Path('masks') / p.name if p.is_file() else None
        if rel is None:
            continue
        dst = RC / rel
        if not dst.exists() and not dst.is_symlink():
            dst.parent.mkdir(parents=True, exist_ok=True)
            os.symlink(os.path.relpath(p, dst.parent), dst)
            linked += 1
    print(f'pack: {linked} symlinks, masks+layers+JSON written under {RC.relative_to(ROOT)}')


if __name__ == '__main__':
    main()

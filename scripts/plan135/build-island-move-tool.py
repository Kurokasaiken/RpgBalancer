#!/usr/bin/env python3
"""Build a self-contained offline island placement tool for PLAN-135/139.

The tool is visual/authoring only: it does not touch canonical assets. It uses
the validated v10-islandfix-snowcap layer stack, removes the selected island
cluster from the continent layer, and lets the Director drag that cluster over
an otherwise unchanged map. The original composition is shown underneath.
"""
import base64
import io
import json
from pathlib import Path

import cv2
import importlib.util
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
CAND = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v10-islandfix-snowcap'
V9 = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v9'
OUT = ROOT / '.mw/specs/mappa2-apron/island-move-tool'
BASE = ROOT / 'public/assets/world/mappa2/base'
CLUSTER_IDS = [3]
SCALE = 0.9
CENTER_X, CENTER_Y, DY = 1376.0, 768.0, 58.0
HALO, FEATHER = 44, 22.0


def load_rgba(path):
    return np.array(Image.open(path).convert('RGBA'))


def over(dst_rgb, src_rgb, alpha):
    a = alpha[..., None].astype(np.float32)
    return dst_rgb * (1 - a) + src_rgb * a


def disk(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1, 2*r+1))


def dilate(mask, r):
    return cv2.dilate(mask.astype(np.uint8), disk(r)) > 0


def soft(mask, blur):
    return cv2.GaussianBlur(mask.astype(np.float32), (0, 0), blur)


def edge_fade(shape, feather=42):
    h, w = shape
    yy = np.arange(h, dtype=np.float32)[:, None]
    xx = np.arange(w, dtype=np.float32)[None, :]
    dist = np.minimum(np.minimum(xx, w-1-xx), np.minimum(yy, h-1-yy))
    t = np.clip(dist / float(feather), 0, 1)
    return t*t*(3-2*t)


def affine(scale, ax, ay, dx=0.0, dy=0.0):
    return np.array([[scale, 0, ax - ax*scale + dx], [0, scale, ay - ay*scale + dy]], dtype=np.float32)


def warp_premult(rgb, alpha, M, w, h):
    a = cv2.warpAffine(alpha.astype(np.float32), M, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    num = cv2.warpAffine(rgb.astype(np.float32) * alpha[..., None], M, (w, h), flags=cv2.INTER_AREA, borderMode=cv2.BORDER_CONSTANT)
    safe = np.maximum(a, 1e-4)[..., None]
    return np.clip(num / safe, 0, 255), np.clip(a, 0, 1)


def painted_source():
    base = load_rgba(BASE / 'layers/base_flat.webp')[..., :3].astype(np.float32)
    sea = load_rgba(BASE / 'layers/Mare.webp').astype(np.float32)
    return over(base, sea[..., :3], sea[..., 3] / 255.0)


def cluster_overlay():
    painted = painted_source()
    h, w = painted.shape[:2]
    land = np.array(Image.open(V9 / 'diagnostic-landmask-sanitized.png').convert('L')) > 0
    merged = dilate(land, 3)
    n, labels, stats, _ = cv2.connectedComponentsWithStats(merged.astype(np.uint8), 8)
    own = np.zeros((h, w), bool)
    for cid in CLUSTER_IDS:
        own |= (labels == cid) & land
    halo = dilate(own, HALO)
    alpha = np.clip(soft(halo, FEATHER) * 1.15, 0, 1)
    alpha = np.maximum(alpha, own.astype(np.float32))
    M = affine(1.0, w/2, h/2, 0, 0)  # current left-corner ownership is identity; manual placement decides the correction
    rgb, a = warp_premult(painted, alpha, M, w, h)
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = np.clip(rgb, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(a*255, 0, 255).astype(np.uint8)
    return rgba, own


def composer_module():
    spec = importlib.util.spec_from_file_location('pieces_composer', ROOT / 'scripts/plan135/build-mappa2-pieces-candidate.py')
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def backing_without_cluster(backing, own):
    """Remove the fixed-island ghost already baked into the v9/v10 sea backing.

    The production composer erases only moving land. Component 3 is currently
    misclassified as fixed-left, so its source pixels survive in the backing even
    when the fixed-corner layer is removed. For the authoring tool we rebuild a
    localized sea patch with the same deterministic real-sea donor machinery.
    """
    composer = composer_module()
    painted = painted_source()
    land_raw = load_rgba(BASE / 'masks/land_mask.webp')[..., 3] > 128
    sea = load_rgba(BASE / 'masks/sea_mask.webp')[..., 3] > 128
    land, _ = composer.sanitize_land_mask(painted, land_raw)
    removal = dilate(own, 102)
    donor_sea = sea & ~dilate(land, 70)
    filled, _ = composer.build_backdrop(
        painted, removal, donor_sea, detail_strength=0.75,
        donor_lowfreq=False, mid_strength=0.55, spatial_sea=None,
        patch_size=192, patch_spacing=128, stable_sea_mask=None, detail_mode='patch')
    a = soft(removal, 14)
    # Localize the replacement to the NW island basin so the correction cannot
    # alter unrelated backing reconstructed for the moving continent.
    local = np.zeros_like(a)
    local[0:340, 540:1060] = 1.0
    a *= local
    return over(backing, filled, a)


def recompose_without_cluster(cluster_alpha, crop_box, own):
    backing = np.array(Image.open(CAND / 'layer-sea-backing.png').convert('RGB')).astype(np.float32)
    backing = backing_without_cluster(backing, own)
    out = backing.copy()
    continent = load_rgba(CAND / 'layer-continent.png').astype(np.float32)
    left_corner = load_rgba(CAND / 'layer-left-corner.png').astype(np.float32)
    # Remove only the selected NW island footprint/halo. This island is currently
    # owned by the left fixed corner (identity transform), which is exactly the bug.
    x0, y0, x1, y1 = crop_box
    erase_alpha = np.zeros_like(cluster_alpha)
    erase_alpha[y0:y1, x0:x1] = cluster_alpha[y0:y1, x0:x1]
    left_corner[..., 3] = np.maximum(0, left_corner[..., 3] - erase_alpha * 255.0)
    for arr in [continent, left_corner, load_rgba(CAND / 'layer-right-corner.png').astype(np.float32), load_rgba(CAND / 'layer-foreground-left-corner.png').astype(np.float32), load_rgba(CAND / 'layer-foreground-right-corner.png').astype(np.float32)]:
        out = over(out, arr[..., :3], arr[..., 3] / 255.0)
    return np.clip(out, 0, 255).astype(np.uint8)


def b64_image(im, fmt='PNG', quality=90):
    buf = io.BytesIO()
    if fmt == 'JPEG':
        im.convert('RGB').save(buf, format='JPEG', quality=quality, optimize=True)
    else:
        im.save(buf, format='PNG', optimize=True)
    return base64.b64encode(buf.getvalue()).decode('ascii')


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    cluster, own = cluster_overlay()
    ys, xs = np.where(cluster[..., 3] > 2)
    # Restrict to the island basin; this removes numeric residue elsewhere.
    sel = (xs >= 600) & (xs <= 980) & (ys >= 0) & (ys <= 290)
    xs2, ys2 = xs[sel], ys[sel]
    x0, x1 = max(0, int(xs2.min())-2), min(cluster.shape[1], int(xs2.max())+3)
    y0, y1 = max(0, int(ys2.min())-2), min(cluster.shape[0], int(ys2.max())+3)
    cut = cluster[y0:y1, x0:x1].copy()
    Image.fromarray(cut, 'RGBA').save(OUT / 'island-cluster-cutout.png')
    noisland = recompose_without_cluster(cluster[..., 3]/255.0, (x0, y0, x1, y1), own)
    Image.fromarray(noisland).save(OUT / 'candidate-no-island.png')
    original = Image.open(V9 / 'original-same-layers.png').convert('RGB')
    base64_bg = b64_image(Image.fromarray(noisland), 'JPEG', 88)
    base64_cut = b64_image(Image.fromarray(cut, 'RGBA'), 'PNG')
    base64_orig = b64_image(original, 'JPEG', 86)
    meta = {'cutout': {'x': x0, 'y': y0, 'width': x1-x0, 'height': y1-y0}, 'sourceComponents': CLUSTER_IDS, 'referenceBBox': [682, 14, 216, 170], 'baseline': str(CAND.relative_to(ROOT))}
    html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Island move tool</title><style>
body{{margin:0;background:#061820;color:#eaf7f4;font-family:system-ui,sans-serif}}header{{padding:10px 14px;background:#0b2833;display:flex;gap:10px;align-items:center;flex-wrap:wrap}}button,input{{font:inherit}}button{{background:#1f6f78;color:white;border:1px solid #62b7bd;border-radius:5px;padding:5px 9px}}canvas{{display:block;width:100%;height:auto;touch-action:none}}#stage{{border-top:2px solid #1f6370;border-bottom:2px solid #1f6370;cursor:grab}}#ref{{width:72%;margin:18px auto 30px;display:block;border:1px solid #2f707a}}.wrap{{position:relative}}#coords{{min-width:280px}}small{{color:#a9c7c2}}</style></head><body>
<header><b>Island move tool — offline</b><span id="coords"></span><button id="reset">Reset posizione attuale</button><button id="copy">Copia JSON posizione</button><button id="png">Scarica composite PNG</button><small>trascina l’isola; frecce = 1px, shift+frecce = 10px</small></header>
<canvas id="stage"></canvas><h2 style="margin:18px 22px 8px;font-size:18px">Originale sotto — riferimento posizione sorgente</h2><canvas id="ref"></canvas>
<script>
const bg=new Image(),cut=new Image(),orig=new Image();
bg.src='data:image/jpeg;base64,{base64_bg}';cut.src='data:image/png;base64,{base64_cut}';orig.src='data:image/jpeg;base64,{base64_orig}';
const meta={json.dumps(meta)};const stage=document.getElementById('stage'),ctx=stage.getContext('2d'),ref=document.getElementById('ref'),rctx=ref.getContext('2d');
stage.width=2752;stage.height=1536;ref.width=2752;ref.height=1536;
let pos={{x:meta.cutout.x,y:meta.cutout.y}},drag=null;
function draw(){{ctx.clearRect(0,0,stage.width,stage.height);ctx.drawImage(bg,0,0);ctx.drawImage(cut,pos.x,pos.y);document.getElementById('coords').textContent=`x=${{Math.round(pos.x)}} y=${{Math.round(pos.y)}}  dx=${{Math.round(pos.x-meta.cutout.x)}} dy=${{Math.round(pos.y-meta.cutout.y)}}`}}
function drawRef(){{rctx.drawImage(orig,0,0);rctx.strokeStyle='#ff3b30';rctx.lineWidth=5;const rb=meta.referenceBBox;rctx.strokeRect(rb[0],rb[1],rb[2],rb[3]);rctx.fillStyle='#ff3b30';rctx.font='28px system-ui';rctx.fillText('bbox isola sorgente',rb[0]+8,Math.max(28,rb[1]-10))}}
function loaded(){{if(bg.complete&&cut.complete&&orig.complete&&bg.naturalWidth&&cut.naturalWidth&&orig.naturalWidth){{draw();drawRef()}}}}
[bg,cut,orig].forEach(im=>im.onload=loaded);loaded();
function pt(e){{const r=stage.getBoundingClientRect();return{{x:(e.clientX-r.left)*stage.width/r.width,y:(e.clientY-r.top)*stage.height/r.height}}}}
stage.addEventListener('pointerdown',e=>{{const p=pt(e);drag={{x:p.x-pos.x,y:p.y-pos.y}};stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing'}});
stage.addEventListener('pointermove',e=>{{if(drag){{const p=pt(e);pos.x=p.x-drag.x;pos.y=p.y-drag.y;draw()}}}});
stage.addEventListener('pointerup',()=>{{drag=null;stage.style.cursor='grab'}});
window.addEventListener('keydown',e=>{{const st=e.shiftKey?10:1;let used=true;if(e.key==='ArrowLeft')pos.x-=st;else if(e.key==='ArrowRight')pos.x+=st;else if(e.key==='ArrowUp')pos.y-=st;else if(e.key==='ArrowDown')pos.y+=st;else used=false;if(used){{e.preventDefault();draw()}}}});
document.getElementById('reset').onclick=()=>{{pos={{x:meta.cutout.x,y:meta.cutout.y}};draw()}};
document.getElementById('copy').onclick=async()=>{{const data={{cutoutX:Math.round(pos.x),cutoutY:Math.round(pos.y),dx:Math.round(pos.x-meta.cutout.x),dy:Math.round(pos.y-meta.cutout.y),cutout:meta.cutout,components:meta.sourceComponents}};await navigator.clipboard.writeText(JSON.stringify(data,null,2));document.getElementById('copy').textContent='Copiato';setTimeout(()=>document.getElementById('copy').textContent='Copia JSON posizione',1200)}};
document.getElementById('png').onclick=()=>{{const a=document.createElement('a');a.download='candidate-island-moved.png';a.href=stage.toDataURL('image/png');a.click()}};
</script></body></html>'''
    (OUT / 'index.html').write_text(html)
    (OUT / 'tool-manifest.json').write_text(json.dumps(meta, indent=2))
    print(json.dumps({'tool': str(OUT/'index.html'), 'cutout': meta['cutout'], 'noIsland': str(OUT/'candidate-no-island.png')}, indent=2))

if __name__ == '__main__':
    main()

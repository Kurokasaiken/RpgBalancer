#!/usr/bin/env python3
"""Build a self-contained offline bar-zone move tool for PLAN-135/PLAN-138.

Authoring only — nothing canonical is touched. Baseline is the approved
`recomposed-candidate-v12-manual-island` stack (manual NW island + PLAN-139 reefs
are NOT re-composited here; the reef layer is optional overlay metadata).

Three draggable pieces over a sea-patched base:
  A "scoglio-barra"  — components [1,6]: the sea rock poking over the bar's top edge
  B "roccia-est"     — component  [9]  : isolated rock under the bar's right end
  C "massa-ne"       — component  [2]  : the whole right lateral mass
                       (fixed by Director ruling 2026-11-26 — moving it IS the ruling)

The Events-bar footprint is drawn in world coords for the contract viewports
(measured live via __worldCam, scripts/plan135/probe-bar-footprint.mjs):
  1440x900  -> world rect [1806.9, -6.7, 2522.9, 149.7]
  2000x1024 -> world rect [2108.7, 58.1, 2686.0, 184.2]
"""
import base64
import io
import json
from pathlib import Path

import cv2
import importlib.util
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
CAND = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v12-manual-island'
V9 = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v9'
OUT = ROOT / '.mw/specs/mappa2-apron/bar-move-tool'
BASE = ROOT / 'public/assets/world/mappa2/base'

PIECES = [
    {'id': 'scoglio-barra', 'components': [1, 6], 'label': 'A — scoglio sotto la barra (libero)'},
    {'id': 'roccia-est', 'components': [9], 'label': 'B — roccia est sotto la barra (libero)'},
    {'id': 'massa-ne', 'components': [2], 'label': 'C — massa laterale NE (ferma per ruling 26/11)'},
]

BAR_RECTS = {
    'v1440x900': {'rect': [1806.9, -6.7, 2522.9, 149.7], 'color': '#ffb02e'},
    'v2000x1024': {'rect': [2108.7, 58.1, 2686.0, 184.2], 'color': '#3ee6ff'},
}

HALO, FEATHER = 44, 22.0


def _import(path, name):
    spec = importlib.util.spec_from_file_location(name, path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


island_tool = _import(ROOT / 'scripts/plan135/build-island-move-tool.py', 'island_tool')
composer = _import(ROOT / 'scripts/plan135/build-mappa2-pieces-candidate.py', 'pieces_composer')

load_rgba = island_tool.load_rgba
over = island_tool.over
dilate = island_tool.dilate
soft = island_tool.soft
disk = island_tool.disk
painted_source = island_tool.painted_source


def font(size):
    for candidate in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf', '/System/Library/Fonts/Supplemental/Arial.ttf']:
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            pass
    return ImageFont.load_default()


def component_masks():
    land = np.array(Image.open(V9 / 'diagnostic-landmask-sanitized.png').convert('L')) > 0
    merged = dilate(land, 3)
    _, labels, _, _ = cv2.connectedComponentsWithStats(merged.astype(np.uint8), 8)
    return land, labels


def piece_overlay(own):
    """Painted cutout of a piece at identity transform (right/fixed ownership)."""
    painted = painted_source()
    h, w = painted.shape[:2]
    halo = dilate(own, HALO)
    alpha = np.clip(soft(halo, FEATHER) * 1.15, 0, 1)
    alpha = np.maximum(alpha, own.astype(np.float32))
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = np.clip(painted, 0, 255).astype(np.uint8)
    rgba[..., 3] = np.clip(alpha * 255, 0, 255).astype(np.uint8)
    return rgba


def patch_backing(backing, removals):
    """Fill the removal zones in the sea backing with deterministic real-sea donors."""
    painted = painted_source()
    land_raw = load_rgba(BASE / 'masks/land_mask.webp')[..., 3] > 128
    sea = load_rgba(BASE / 'masks/sea_mask.webp')[..., 3] > 128
    land, _ = composer.sanitize_land_mask(painted, land_raw)
    donor_sea = sea & ~dilate(land, 70)
    out = backing.copy()
    for own in removals:
        removal = dilate(own, 102)
        filled, _ = composer.build_backdrop(
            painted, removal, donor_sea, detail_strength=0.75,
            donor_lowfreq=False, mid_strength=0.55, spatial_sea=None,
            patch_size=192, patch_spacing=128, stable_sea_mask=None, detail_mode='patch')
        a = soft(removal, 14)
        ys, xs = np.where(removal)
        x0, x1 = max(0, xs.min() - 60), min(removal.shape[1], xs.max() + 61)
        y0, y1 = max(0, ys.min() - 60), min(removal.shape[0], ys.max() + 61)
        local = np.zeros_like(a)
        local[y0:y1, x0:x1] = 1.0
        out = over(out, filled, a * local)
    return out


def recompose_base(piece_owns):
    backing = np.array(Image.open(CAND / 'layer-sea-backing.png').convert('RGB')).astype(np.float32)
    backing = patch_backing(backing, piece_owns)
    right = load_rgba(CAND / 'layer-right-corner.png').astype(np.float32)
    for own in piece_owns:
        halo = dilate(own, HALO)
        erase = np.clip(soft(halo, FEATHER) * 1.15, 0, 1)
        erase = np.maximum(erase, own.astype(np.float32))
        right[..., 3] = np.maximum(0, right[..., 3] - erase * 255.0)
    out = backing.copy()
    for name in ['layer-continent', 'layer-left-corner', 'layer-manual-island', 'layer-foreground-left-corner', 'layer-foreground-right-corner']:
        arr = load_rgba(CAND / f'{name}.png').astype(np.float32)
        out = over(out, arr[..., :3], arr[..., 3] / 255.0)
    out = over(out, right[..., :3], right[..., 3] / 255.0)
    return np.clip(out, 0, 255).astype(np.uint8)


def b64_image(im, fmt='PNG', quality=90):
    buf = io.BytesIO()
    if fmt == 'JPEG':
        im.convert('RGB').save(buf, format='JPEG', quality=quality, optimize=True)
    else:
        im.save(buf, format='PNG', optimize=True)
    return base64.b64encode(buf.getvalue()).decode('ascii')


def annotated_reference(cutouts, base_img):
    im = Image.fromarray(base_img).copy()
    d = ImageDraw.Draw(im)
    f = font(26)
    colors = {'scoglio-barra': (255, 80, 80), 'roccia-est': (255, 210, 60), 'massa-ne': (255, 0, 255)}
    for p in cutouts:
        c = colors.get(p['id'], (255, 255, 255))
        x, y, w, h = p['cutout']['x'], p['cutout']['y'], p['cutout']['width'], p['cutout']['height']
        d.rectangle([x, y, x + w, y + h], outline=c, width=4)
        d.text((x + 6, max(4, y - 30)), p['id'], font=f, fill=c)
    for name, spec in BAR_RECTS.items():
        x0, y0, x1, y1 = spec['rect']
        col = (255, 176, 46) if '1440' in name else (62, 230, 255)
        d.rectangle([x0, y0, x1, y1], outline=col, width=3)
        d.text((x0 + 6, y1 + 6), name, font=f, fill=col)
    return im


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    land, labels = component_masks()

    cutouts = []
    owns = []
    painted = None
    for piece in PIECES:
        own = np.isin(labels, piece['components']) & land
        owns.append(own)
        rgba = piece_overlay(own)
        ys, xs = np.where(rgba[..., 3] > 2)
        x0, x1 = max(0, int(xs.min()) - 2), min(rgba.shape[1], int(xs.max()) + 3)
        y0, y1 = max(0, int(ys.min()) - 2), min(rgba.shape[0], int(ys.max()) + 3)
        cut = rgba[y0:y1, x0:x1].copy()
        Image.fromarray(cut, 'RGBA').save(OUT / f"{piece['id']}-cutout.png")
        cutouts.append({'id': piece['id'], 'label': piece['label'], 'components': piece['components'],
                        'cutout': {'x': int(x0), 'y': int(y0), 'width': int(x1 - x0), 'height': int(y1 - y0)},
                        'b64': b64_image(Image.fromarray(cut, 'RGBA'), 'PNG')})

    base_img = recompose_base(owns)
    Image.fromarray(base_img).save(OUT / 'candidate-no-pieces.png')
    ref = annotated_reference(cutouts, np.array(Image.open(CAND / 'candidate.png').convert('RGB')))
    ref.save(OUT / 'reference-bar-zone.png')

    base64_bg = b64_image(Image.fromarray(base_img), 'JPEG', 88)
    base64_ref = b64_image(ref, 'JPEG', 86)
    meta = {
        'baseline': str(CAND.relative_to(ROOT)),
        'pieces': [{k: v for k, v in c.items() if k != 'b64'} for c in cutouts],
        'barRects': BAR_RECTS,
    }
    pieces_js = json.dumps([{k: v for k, v in c.items()} for c in cutouts])
    rects_js = json.dumps(BAR_RECTS)

    html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Bar-zone move tool</title><style>
body{{margin:0;background:#061820;color:#eaf7f4;font-family:system-ui,sans-serif}}header{{padding:10px 14px;background:#0b2833;display:flex;gap:10px;align-items:center;flex-wrap:wrap}}button{{background:#1f6f78;color:white;border:1px solid #62b7bd;border-radius:5px;padding:5px 9px;font:inherit}}button.on{{background:#2e9aa5}}canvas{{display:block;width:100%;height:auto;touch-action:none}}#stage{{border-top:2px solid #1f6370;border-bottom:2px solid #1f6370;cursor:grab}}#coords{{min-width:340px;font-size:13px}}small{{color:#a9c7c2}}#ref{{width:72%;margin:14px auto 30px;display:block;border:1px solid #2f707a}}</style></head><body>
<header><b>Bar-zone move tool — offline v12manual</b><span id="coords"></span><button id="reset">Reset posizioni</button><button id="bars" class="on">Barre: ON</button><button id="copy">Copia JSON posizioni</button><button id="png">Scarica composite PNG</button><small>trascina i pezzi · frecce=1px shift=10px · C=massa laterale ferma per ruling 26/11 (muoverla = nuovo ruling)</small></header>
<canvas id="stage"></canvas><h2 style="margin:14px 22px 6px;font-size:17px">Reference — pezzi + ingombro barra su candidate v12</h2><canvas id="ref"></canvas>
<script>
const bg=new Image(),ref=new Image();bg.src='data:image/jpeg;base64,{base64_bg}';ref.src='data:image/jpeg;base64,{base64_ref}';
const pieces={pieces_js},barRects={rects_js};
const stage=document.getElementById('stage'),ctx=stage.getContext('2d'),refc=document.getElementById('ref'),rctx=refc.getContext('2d');
stage.width=2752;stage.height=1536;refc.width=2752;refc.height=1536;
const imgs=pieces.map(p=>{{const im=new Image();im.src='data:image/png;base64,'+p.b64;p.img=im;return im}});
const pos=pieces.map(p=>({{x:p.cutout.x,y:p.cutout.y}}));
let drag=null,showBars=true,active=0;
function rect(r,label){{ctx.strokeStyle=r.color;ctx.lineWidth=3;ctx.setLineDash([14,8]);ctx.strokeRect(r.rect[0],r.rect[1],r.rect[2]-r.rect[0],r.rect[3]-r.rect[1]);ctx.setLineDash([]);ctx.font='30px system-ui';ctx.fillStyle=r.color;ctx.fillText(label,r.rect[0]+8,r.rect[1]+34)}}
function draw(){{ctx.clearRect(0,0,stage.width,stage.height);ctx.drawImage(bg,0,0);pieces.forEach((p,i)=>ctx.drawImage(p.img,pos[i].x,pos[i].y));if(showBars){{rect(barRects.v1440x900,'barra 1440x900');rect(barRects.v2000x1024,'barra 2000x1024')}}pieces.forEach((p,i)=>{{if(i===active){{ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.setLineDash([8,6]);ctx.strokeRect(pos[i].x,pos[i].y,p.img.naturalWidth,p.img.naturalHeight);ctx.setLineDash([])}}}});document.getElementById('coords').textContent=pieces.map((p,i)=>`${{p.id}}${{i===active?'*':''}}: dx=${{Math.round(pos[i].x-p.cutout.x)}} dy=${{Math.round(pos[i].y-p.cutout.y)}}`).join('   ')}}
function drawRef(){{rctx.drawImage(ref,0,0)}}
function loaded(){{if(bg.complete&&ref.complete&&imgs.every(i=>i.complete&&i.naturalWidth)){{draw();drawRef()}}}}
[bg,ref,...imgs].forEach(im=>im.onload=loaded);loaded();
function pt(e){{const r=stage.getBoundingClientRect();return{{x:(e.clientX-r.left)*stage.width/r.width,y:(e.clientY-r.top)*stage.height/r.height}}}}
stage.addEventListener('pointerdown',e=>{{const p=pt(e);for(let i=pieces.length-1;i>=0;i--){{const w=pieces[i].img.naturalWidth,h=pieces[i].img.naturalHeight;if(p.x>=pos[i].x&&p.x<=pos[i].x+w&&p.y>=pos[i].y&&p.y<=pos[i].y+h){{active=i;break}}}}drag={{x:p.x-pos[active].x,y:p.y-pos[active].y}};stage.setPointerCapture(e.pointerId);stage.style.cursor='grabbing';draw()}});
stage.addEventListener('pointermove',e=>{{if(drag){{const p=pt(e);pos[active].x=p.x-drag.x;pos[active].y=p.y-drag.y;draw()}}}});
stage.addEventListener('pointerup',()=>{{drag=null;stage.style.cursor='grab'}});
window.addEventListener('keydown',e=>{{const st=e.shiftKey?10:1;let used=true;if(e.key==='ArrowLeft')pos[active].x-=st;else if(e.key==='ArrowRight')pos[active].x+=st;else if(e.key==='ArrowUp')pos[active].y-=st;else if(e.key==='ArrowDown')pos[active].y+=st;else used=false;if(used){{e.preventDefault();draw()}}}});
document.getElementById('reset').onclick=()=>{{pieces.forEach((p,i)=>{{pos[i].x=p.cutout.x;pos[i].y=p.cutout.y}});draw()}};
document.getElementById('bars').onclick=ev=>{{showBars=!showBars;ev.target.textContent='Barre: '+(showBars?'ON':'OFF');ev.target.classList.toggle('on',showBars);draw()}};
document.getElementById('copy').onclick=async()=>{{const data={{pieces:pieces.map((p,i)=>({{id:p.id,components:p.components,cutout:p.cutout,dx:Math.round(pos[i].x-p.cutout.x),dy:Math.round(pos[i].y-p.cutout.y)}})),barRects}};await navigator.clipboard.writeText(JSON.stringify(data,null,2));document.getElementById('copy').textContent='Copiato';setTimeout(()=>document.getElementById('copy').textContent='Copia JSON posizioni',1200)}};
document.getElementById('png').onclick=()=>{{const a=document.createElement('a');a.download='candidate-bar-zone-moved.png';a.href=stage.toDataURL('image/png');a.click()}};
</script></body></html>'''
    (OUT / 'index.html').write_text(html)
    (OUT / 'tool-manifest.json').write_text(json.dumps(meta, indent=2))
    print(json.dumps({'tool': str(OUT / 'index.html'), 'pieces': meta['pieces'], 'barRects': BAR_RECTS}, indent=2))


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""bake v2 — right-vignette composition + 3D element pop-out.
Text panel stays intact; painting lives in the right vignette; discrete
elements of the SAME painting are repainted ON TOP of the shell rails
(with soft mask + contact shadow) so they read as coming out of the bar.
"""
import cv2, numpy as np, os, json, sys

SHELL = 'public/assets/ui/hud-real/events/bar-battle-empty.webp'
INNER = (205, 42, 1130, 190)          # full painted field
VIGN_X0 = 640                          # painting zone starts (right ~55%)
PAD = 100

def soft_rect(shape, x0,y0,x1,y1, f=18):
    m = np.zeros(shape[:2], np.float32); m[y0:y1, x0:x1] = 1.0
    return cv2.GaussianBlur(m,(0,0),f)

def soft_ellipse(shape, x0,y0,x1,y1, f=22):
    m = np.zeros(shape[:2], np.float32)
    cv2.ellipse(m, ((x0+x1)//2,(y0+y1)//2), ((x1-x0)//2,(y1-y0)//2), 0,0,360, 1.0, -1)
    return cv2.GaussianBlur(m,(0,0),f)

def bake(src_file, sx,sy,sw,sh, overlays):
    """overlays: list of raster rects (x0,y0,x1,y1) in canvas coords (PAD space)
    whose painting content is re-painted OVER the shell — the 3D pop-outs.
    Returns canvas (BGRA) and the painting placement rect."""
    shell = cv2.imread(SHELL, cv2.IMREAD_UNCHANGED)
    SH, SW = shell.shape[:2]
    H = SH + 2*PAD
    src = cv2.imread('public/assets/scene-library/'+src_file, cv2.IMREAD_COLOR)
    canvas = np.zeros((H,SW,4), np.uint8)
    ix,iy,iw,ih = INNER
    zx0, zw = VIGN_X0, ix+iw-VIGN_X0
    # source band scaled to vignette height; extra rows above/below for
    # overflow continuity (same painting continues past the frame)
    ext = int(PAD * (sw/zw))
    y0 = max(0,sy-ext); y1 = min(src.shape[0], sy+sh+ext)
    strip = cv2.resize(src[y0:y1, sx:sx+sw], (zw, int(ih*(y1-y0)/sh)))
    py = iy + PAD - int(ih*(sy-y0)/sh)
    # interior mask: vignette rect + left feather into the ornate border
    mask = np.zeros((H,SW), np.float32)
    mask[iy+PAD:iy+ih+PAD, zx0:ix+iw] = 1.0
    lf = np.zeros((H,SW), np.float32); lf[iy+PAD:iy+ih+PAD, zx0-130:zx0] = 1.0
    mask = np.maximum(mask, cv2.GaussianBlur(lf,(0,0),30)*0.85)
    r0, r1 = max(0,py), min(H, py+strip.shape[0])
    sub = canvas[r0:r1, zx0:zx0+zw]
    m = mask[r0:r1, zx0:zx0+zw][:,:,None]
    s = strip[r0-py:r1-py]
    sub[:,:,:3] = (s[:,:,:3]*m + sub[:,:,:3]*(1-m)).astype(np.uint8)
    canvas[:,:,3] = 255
    # shell over everything
    sh = shell.copy(); sh[iy:iy+ih, ix:ix+iw, 3] = 0
    a = (sh[:,:,3:4]/255.0).astype(np.float32)
    roi = canvas[PAD:PAD+SH]
    roi[:,:,:3] = (sh[:,:,:3].astype(np.float32)*a + roi[:,:,:3].astype(np.float32)*(1-a)).astype(np.uint8)
    # 3D overlays: repaint painting content ON TOP of the shell
    for (ox0,oy0,ox1,oy1,f) in overlays:
        rx0, ry0 = ox0+zx0, oy0+py   # overlay rect -> source-strip coords
        patch = np.zeros((oy1-oy0, ox1-ox0, 4), np.uint8)
        # region of the strip that corresponds to the overlay rect:
        # overlay rect is in CANVAS coords already? -> use canvas coords:
        # here we interpret overlay rect in canvas coords (x incl. zx0 space)
        x0c,y0c,x1c,y1c = ox0, oy0+PAD*0, ox1, oy1  # canvas coords (y already canvas)
        sm = soft_ellipse(canvas.shape, x0c,y0c,x1c,y1c, f)
        region = canvas[y0c:y1c, x0c:x1c, :3]  # what's under (shell+raster)
        # the painting pixels at same location: reconstruct from strip
        # strip occupies canvas[py:py+th, zx0:zx0+zw]
        srcpix = np.zeros_like(region)
        sy0 = y0c - py; sy1 = y1c - py
        sx0 = x0c - zx0; sx1 = x1c - zx0
        cy0,cy1 = max(0,sy0), min(strip.shape[0], sy1)
        cx0,cx1 = max(0,sx0), min(strip.shape[1], sx1)
        if cy1>cy0 and cx1>cx0:
            srcpix[cy0-sy0:cy0-sy0+(cy1-cy0), cx0-sx0:cx0-sx0+(cx1-cx0)] = strip[cy0:cy1, cx0:cx1]
        mm = sm[y0c:y1c, x0c:x1c][:,:,None]
        canvas[y0c:y1c, x0c:x1c, :3] = (srcpix*mm + region*(1-mm)).astype(np.uint8)
        # contact shadow: dark band under the overlay on the rail side
        shd = np.zeros((H,SW), np.float32)
        edge = 'top' if y0c < PAD+iy else 'bot'
        if edge=='top': shd[y1c:y1c+18, x0c:x1c] = 0.45
        else: shd[max(0,y0c-18):y0c, x0c:x1c] = 0.45
        shd = cv2.GaussianBlur(shd,(0,0),10)
        subm = shd[y0c:y1c, x0c:x1c][:,:,None] * mm
        canvas[y0c:y1c, x0c:x1c, :3] = (region*(1-subm*0.8)).astype(np.uint8)
    return canvas, (zx0, py, zw, strip.shape[0])

if __name__ == '__main__':
    os.makedirs('test-results/plan138-t4-board-v2', exist_ok=True)
    cands = [
        # overlays in canvas coords; shell y=100..350, top rail ~123-140,
        # bottom rail ~340-352. Element rect must CROSS the rail and stick
        # out only ~40-60px beyond the silhouette.
        ('P-A gob-top+floor-bot', 'incalzare-v2.png', 0, 90, 1024, 170,
            [(940,70,1160,150,20), (790,315,1000,398,20)]),
        ('P-B bird+shrooms', 'incalzare-v2.png', 0, 130, 1024, 170,
            [(1165,55,1340,150,20), (890,315,1160,398,20)]),
        ('P-C hive+ferns', 'incalzare-v2.png', 0, 40, 1024, 170,
            [(635,55,835,150,20), (1050,315,1310,398,20)]),
        ('Q totem-spears', 'totem-goblin.jpg', 817, 608, 1534, 256,
            [(865,50,1190,150,22), (970,315,1340,398,20)]),
    ]
    from PIL import Image, ImageDraw
    ims=[]
    for i,(label,f,sx,sy,sw,sh,ov) in enumerate(cands):
        b,(zx0,py,zw,th) = bake(f,sx,sy,sw,sh,ov)
        cv2.imwrite(f'test-results/plan138-t4-board-v2/cand-{i}.png', b)
        print(label, 'vign',zx0,'strip',zw,'x',th)
        ims.append((label,b))
    S=860
    sheet = Image.new('RGB',(S*2,((S*450//1534)+34)*2),'#141414'); d=ImageDraw.Draw(sheet)
    for i,(label,b) in enumerate(ims):
        im = Image.fromarray(cv2.cvtColor(b, cv2.COLOR_BGRA2RGB)).resize((S, S*b.shape[0]//b.shape[1]))
        r,c=divmod(i,2); oy=r*(im.size[1]+34)+26
        sheet.paste(im,(c*S,oy)); d.text((c*S+4,r*(im.size[1]+34)+4),label,fill='white')
    sheet.save('test-results/plan138-t4-board-v2/board-2x2.jpg', quality=90)
    print('board', sheet.size)

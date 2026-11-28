#!/usr/bin/env python3
"""A14-A16 scene-art gate: run before presenting ANY generated scene.

Usage: python scripts/check-scene-art.py <image.png> [ref.png ...]
Reports per-image global stats + per-zone hue families / complementary
pairs / vibrancy / murk, and (when refs passed) the warm/green/cool
profile of each baptized reference for comparison (A17).

Profile `--profile hero-bar` (PLAN-138, Events hero bar, Director 2026-11-28): a hero bar is
dark on purpose for half its length and backlit, so the full-image thresholds would reject
even the golden reference (murk 66.9). This profile judges ONLY the subject — the last third
of the bar — with thresholds calibrated on the golden reference's subject (murk 0.1, brown
37.8-41.4, vibr 1.3-1.8, val 0.47, impasto 17.0-17.5, 2 hue families), and adds:
  H2 the background is clean magenta (only when the plate is the magenta one);
  H3 the left half is unchanged vs the template (only with --template).
It exits 1 on any FAIL. The default profile `scene` is unchanged.
"""

import sys
from PIL import Image
import numpy as np

NAMES=['red','orange','yellow','chart.','green','spring','cyan','azure','blue','violet','magenta','rose']
def hues(px):
    r,g,b = px[...,0],px[...,1],px[...,2]
    mx=px.max(-1);mn=px.min(-1)
    d=mx-mn;h=np.zeros_like(d);m=d>0
    rm=(mx==r)&m;gm=(mx==g)&m;bm=(mx==b)&m
    h[rm]=(60*((g-b)/np.maximum(d,1)))[rm]%360
    h[gm]=(60*((b-r)/np.maximum(d,1))+120)[gm]
    h[bm]=(60*((r-g)/np.maximum(d,1))+240)[bm]
    return h,sat_of(px),mx/255
def sat_of(px):
    mx=px.max(-1);mn=px.min(-1)
    return np.where(mx>0,(mx-mn)/np.maximum(mx,1),0)

def zone_report(px,label):
    h,s,v = hues(px)
    mask=(s>0.4)&(v>0.3); hh=h[mask]
    tot=max(len(hh),1)
    fams={NAMES[i]:round((hh//30==i).mean()*100,1) for i in range(12)}
    fams={k:v for k,v in fams.items() if v>3}
    # complementary contrast: pairs ~150-210° apart both >=6%
    bins=(hh//15).astype(int)%24
    bc=np.bincount(bins,minlength=24)/tot
    comp=[]
    for i in range(24):
        j=(i+10)%24  # ~150°
        if bc[i]>=0.06 and bc[j]>=0.06:
            comp.append(f"{i*15}°+{j*15}°")
    vibrant=((s>0.6)&(v>0.45)).mean()*100
    murk=((v<0.13)&(s<0.35)).mean()*100
    # warm-carpet check (A21): the ground field must not read as one warm
    # carpet — day forest keeps moss/shadow/wet breaks (reds+orange+yellow)
    wshare=((hh<60)).mean()*100
    wflag=''
    if label=='fg' and wshare>=60 and ar.moment in ('day','dawn','dusk'):
        wflag=f' WARM-CARPET({wshare:.0f}%>=60)'
    dom = max(fams.values()) if fams else 0
    dflag = ' MONO-FIELD' if dom >= 55 and label != 'sky' else ''
    print(f"  {label}: fams {fams} | comp-pairs {comp[:3]} | vibr {vibrant:.1f}% murk {murk:.1f}%{dflag}{wflag}")

def check(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    h,w,_=a.shape;px=a.reshape(-1,3)
    r,g,b=px[:,0],px[:,1],px[:,2]
    mx=px.max(1);mn=px.min(1)
    sat=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0);val=mx/255
    hue_all,_,_=hues(px)
    murk=((val<0.13)&(sat<0.35)).mean()*100
    brown=((hue_all>15)&(hue_all<45)&(sat>0.25)&(sat<0.75)&(val>0.18)&(val<0.62)).mean()*100
    vibrant=((sat>0.6)&(val>0.45)).mean()*100
    # impasto proxy
    lum=a.mean(2);lv=[lum[y:y+8,x:x+8].std() for y in range(0,h-8,8) for x in range(0,w-8,8) if lum[y:y+8,x:x+8].mean()>20]
    print(f"{path.split('/')[-1]}: murk {murk:.1f} brown {brown:.1f} vibr {vibrant:.1f} val {val.mean():.2f} impasto-std {np.mean(lv):.1f}")
    # green quality split (luminous vs bottle) — A20, moment-aware threshold
    gm=((hue_all>60)&(hue_all<190)&(sat>0.25)&(val>0.15))
    gv=val[gm]
    if len(gv):
        glum=(((gv>0.45)&(sat[gm]>0.4)).mean()*100)
        gdark=((gv<0.35).mean()*100)
        flag='OK' if glum>=M['green_lum']*100 else 'LOW'
        print(f"  GREEN-SPLIT luminous={glum:.0f}% dark={gdark:.0f}% mean-val={gv.mean():.2f} (moment={ar.moment} want>={int(M['green_lum']*100)}% -> {flag})")
    # zones: sky band (top 20%), upper-mid, lower-mid, fg (bottom 25%)
    zone_report(a[:int(h*0.22)],'sky')
    zone_report(a[int(h*0.22):int(h*0.55)],'mid')
    zone_report(a[int(h*0.55):int(h*0.78)],'low')
    zone_report(a[int(h*0.78):],'fg')

import argparse
ap=argparse.ArgumentParser()
ap.add_argument('files',nargs='+')
ap.add_argument('--domain',default='rude-beauty',choices=['rude-beauty','impero-solare','prismatic','dark-wasteland'])
ap.add_argument('--moment',default='day',choices=['dawn','day','golden','dusk','night','gloom'])
ap.add_argument('--profile',default='scene',choices=['scene','hero-bar'])
ap.add_argument('--frame',default='40,254,1280',help="hero-bar: frame 'x,y,width' in image px (default: the pipeline template; golden reference = 113,228,1284)")
ap.add_argument('--template',default=None,help='hero-bar: the template given to Gemini; checks the left half was not redrawn')
ar=ap.parse_args()
# moment-aware thresholds: green luminosity + value expectations shift with time
MOMENT={'dawn':dict(green_lum=0.15,min_val=0.30),'day':dict(green_lum=0.20,min_val=0.45),
        'golden':dict(green_lum=0.05,min_val=0.35),'dusk':dict(green_lum=0.05,min_val=0.25),
        'night':dict(green_lum=0.0,min_val=0.10),'gloom':dict(green_lum=0.08,min_val=0.22)}
M=MOMENT[ar.moment]
HERO_T=dict(murk_max=10.0,brown_max=50.0,vibr_min=1.0,val_min=0.35,val_max=0.65,impasto_min=12.0,fams_min=2)

def hero_check(path):
    a=np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    fx,fy,fw=[float(v) for v in ar.frame.split(',')]
    ppc=fw/419.5
    x0,x1=int(fx+300*ppc),int(fx+420*ppc); y0,y1=int(fy),int(fy+54*ppc)
    sub=a[y0:y1,x0:x1]; px=sub.reshape(-1,3)
    mx=px.max(1);mn=px.min(1);sat=np.where(mx>0,(mx-mn)/np.maximum(mx,1),0);val=mx/255
    hue,_,_=hues(px)
    murk=((val<0.13)&(sat<0.35)).mean()*100
    brown=((hue>15)&(hue<45)&(sat>0.25)&(sat<0.75)&(val>0.18)&(val<0.62)).mean()*100
    vibr=((sat>0.6)&(val>0.45)).mean()*100
    lum=sub.mean(2);H,W=lum.shape
    lv=[lum[y:y+8,x:x+8].std() for y in range(0,H-8,8) for x in range(0,W-8,8) if lum[y:y+8,x:x+8].mean()>20]
    imp=float(np.mean(lv)) if lv else 0.0
    m=(sat>0.4)&(val>0.3);hh=hue[m]
    fams=sum(1 for i in range(12) if len(hh) and (hh//30==i).mean()*100>3)
    T=HERO_T
    rows=[('H1 subject murk',murk,murk<=T['murk_max'],f"<= {T['murk_max']}"),
          ('H1 subject brown',brown,brown<=T['brown_max'],f"<= {T['brown_max']}"),
          ('H1 subject vibrancy',vibr,vibr>=T['vibr_min'],f">= {T['vibr_min']}"),
          ('H1 subject value',float(val.mean()),T['val_min']<=val.mean()<=T['val_max'],f"{T['val_min']}-{T['val_max']}"),
          ('H1 subject impasto',imp,imp>=T['impasto_min'],f">= {T['impasto_min']}"),
          ('H1 subject hue families',fams,fams>=T['fams_min'],f">= {T['fams_min']}")]
    ok=True
    print(f"{path.split('/')[-1]} [hero-bar]")
    for name,v,good,rule in rows:
        ok&=bool(good); print(f"  {'OK ' if good else 'FAIL'} {name}: {v:.2f} ({rule})")
    c=np.concatenate([a[:30,:30].reshape(-1,3),a[:30,-30:].reshape(-1,3),a[-30:,:30].reshape(-1,3),a[-30:,-30:].reshape(-1,3)])
    med=np.median(c,0)
    if med[0]>180 and med[2]>180 and med[1]<90:
        noise=float(np.abs(c-np.array([255,0,255])).max(1).mean())
        good=noise<=25
        ok&=good; print(f"  {'OK ' if good else 'FAIL'} H2 magenta background: mean deviation {noise:.1f} (<= 25)")
    else:
        print("  SKIP H2 magenta background: not the magenta plate")
    if ar.template:
        tp=np.asarray(Image.open(ar.template).convert('RGB')).astype(np.float32)
        if tp.shape!=a.shape:
            ok=False; print(f"  FAIL H3 left half: size {a.shape[1]}x{a.shape[0]} differs from template {tp.shape[1]}x{tp.shape[0]}")
        else:
            tr,tg,tb=tp[...,0],tp[...,1],tp[...,2]
            frame=((tr+tb)*0.5-tg)<140
            seam=int(fx+200*ppc)-12
            frame[:,seam:]=False
            diff=float(np.abs(a-tp).max(2)[frame].mean())
            good=diff<=22
            ok&=good; print(f"  {'OK ' if good else 'FAIL'} H3 left half unchanged: mean difference {diff:.1f} (<= 22){'' if good else '  -> left half redrawn: new chat'}")
    print('ART-GATE:', 'PASS' if ok else 'FAIL')
    return ok

if ar.profile=='hero-bar':
    sys.exit(0 if all([hero_check(p) for p in ar.files]) else 1)
for p in ar.files: check(p)

#!/usr/bin/env python3
"""Production assets of an Eventi hero bar (PLAN-138 r021): the three layers of one event.

    python3 scripts/hud-real/build-eventi-hero-assets.py <mount_dir> <name> <event-id>

<mount_dir> = output folder of mount-eventi-painting.py (it holds <name>-livello.png and <name>-velo.png);
the body is `.mw/specs/hud-eventi/sagoma/body-montato-nudo.png` (the baptized body, no veil).
Writes in public/assets/ui/hud-real/events/hero/ : <event-id>-{body,velo,painting}.webp, all with the SAME
crop of the 1584x672 canvas, and <event-id>.manifest.json (crop, sha256, sizes, source commands).
The component stacks them: body -> velo (black, alpha = the dark D) -> painting (alpha = the sagoma).
"""
import hashlib
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/assets/ui/hud-real/events/hero'
BODY = ROOT / '.mw/specs/hud-eventi/sagoma/body-montato-nudo.png'
CROP = (300, 100, 1584, 470)          # x0, y0, x1, y1 on the 1584x672 canvas (union of body and painting, with margin)


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    mdir, name, ev = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
    OUT.mkdir(parents=True, exist_ok=True)
    srcs = {'body': BODY, 'velo': mdir / f'{name}-velo.png', 'painting': mdir / f'{name}-livello.png'}
    manifest = {'event': ev, 'canvas': [1584, 672], 'crop': list(CROP), 'layers': {}}
    for k, p in srcs.items():
        im = Image.open(p).convert('RGBA').crop(CROP)
        out = OUT / f'{ev}-{k}.webp'
        im.save(out, 'WEBP', quality=92, method=6, exact=True)       # exact: keep RGB under alpha 0
        manifest['layers'][k] = {'file': out.name, 'bytes': out.stat().st_size, 'size': list(im.size), 'sha256': sha(out), 'source': str(p.relative_to(ROOT)) if p.is_relative_to(ROOT) else p.name, 'sourceSha256': sha(p)}
    (OUT / f'{ev}.manifest.json').write_text(json.dumps(manifest, indent=1))
    print(json.dumps({k: v['bytes'] for k, v in manifest['layers'].items()}))


if __name__ == '__main__':
    main()

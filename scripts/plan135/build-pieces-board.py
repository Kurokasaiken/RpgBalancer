"""PLAN-135 prova a pezzi: tavola 2x2 con camera e HUD reali di /game (mappa simulata).
Uso: python3 scripts/plan135/build-pieces-board.py <w> <hud-keyed.png> <live-camera.json>
Env: CAND_DIR, CAND_NAME, LEFT_FILE, LEFT_LABEL, RIGHT_LABEL, BOARD_TAG.
"""
"""Board: attuale vs a pezzi, same simulated /game camera + real HUD alpha."""
import json
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path('/Users/faustoboni/progetti_personali/RPG')
import os
CAND = ROOT / os.environ.get('CAND_DIR', '.mw/specs/mappa2-apron/recomposed-candidate-v8-pieces')
TAG = os.environ.get('BOARD_TAG', '')
OUT = ROOT / 'test-results/plan135-pieces'
OUT.mkdir(parents=True, exist_ok=True)


def frame(world, cam, vw, vh, hud):
    z = cam['zoom']
    x0, y0 = cam['panX'], cam['panY']
    box = (x0, y0, x0 + vw / z, y0 + vh / z)
    f = world.crop(tuple(round(v) for v in box)).resize((vw, vh), Image.LANCZOS).convert('RGBA')
    f.alpha_composite(hud)
    return f.convert('RGB')


def label(img, text):
    d = ImageDraw.Draw(img)
    try:
        font = ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Bold.ttf', 26)
    except OSError:
        font = ImageFont.load_default()
    d.rectangle((0, 0, img.width, 40), fill=(10, 16, 28))
    d.text((14, 6), text, fill=(240, 232, 210), font=font)
    return img


def main(tag, hud_path, cam_path, cand_name='candidate.png', right_label='A PEZZI'):
    cam = json.loads(Path(cam_path).read_text())
    hud = Image.open(hud_path).convert('RGBA')
    vw, vh = hud.size
    cand = Image.open(CAND / cand_name).convert('RGB')
    orig = Image.open(ROOT / os.environ.get('LEFT_FILE', '.mw/specs/mappa2-apron/recomposed-candidate-v8-pieces/candidate.png')).convert('RGB')
    a = frame(orig, cam, vw, vh, hud)
    b = frame(cand, cam, vw, vh, hud)
    
    b.save(OUT / f'cielo{TAG}-hud-{tag}.png')
    # 2x2: full frames on top, top-band detail (2x) below
    cw = vw // 2
    top_h = round(vh * 0.30)
    def detail(img):
        c = img.crop((vw // 4, 0, vw // 4 + cw, top_h // 1))
        return c.resize((vw, round(vw * top_h / cw)), Image.LANCZOS)
    da, db = detail(a), detail(b)
    pad = 40
    W = vw * 2 + 12
    H = pad + vh + 12 + pad + da.height
    board = Image.new('RGB', (W, H), (10, 16, 28))
    board.paste(label(Image.new('RGB', (vw, pad)), os.environ.get('LEFT_LABEL', f'SOLO PEZZI (senza cielo)  {vw}x{vh}  camera e HUD reali')), (0, 0))
    board.paste(label(Image.new('RGB', (vw, pad)), f'{right_label}'), (vw + 12, 0))
    board.paste(a, (0, pad))
    board.paste(b, (vw + 12, pad))
    y2 = pad + vh + 12
    board.paste(label(Image.new('RGB', (vw, pad)), os.environ.get('LEFT_DETAIL', 'dettaglio fascia alta 2x - sinistra')), (0, y2))
    board.paste(label(Image.new('RGB', (vw, pad)), os.environ.get('RIGHT_DETAIL', 'dettaglio fascia alta 2x - destra')), (vw + 12, y2))
    board.paste(da, (0, y2 + pad))
    board.paste(db, (vw + 12, y2 + pad))
    board.save(OUT / f'board-cielo{TAG}-{tag}.png')
    small = board.copy()
    small.thumbnail((2000, 2000))
    small.save(OUT / f'board{TAG}-{tag}-small.png')
    print(OUT / f'board-cielo{TAG}-{tag}.png', board.size)


if __name__ == '__main__':
    main(*sys.argv[1:4], os.environ.get('CAND_NAME', 'candidate-sky.png'), os.environ.get('RIGHT_LABEL', 'CON CIELO STELLATO E NUVOLE'))

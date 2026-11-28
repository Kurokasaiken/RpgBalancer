#!/usr/bin/env python3
"""Build square comparison boards for the Gemini open-sea constellation fork."""
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'test-results/plan135-pieces/open-sea-exploration/gemini'
BASE = ROOT / '.mw/specs/mappa2-apron/recomposed-candidate-v9/candidate.png'
CELL_W = 1120
LABEL_H = 54


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def fit_cell(path, title, subtitle, cell_w=CELL_W, cell_h=680):
    im = Image.open(path).convert('RGB')
    im.thumbnail((cell_w, cell_h - LABEL_H), Image.Resampling.LANCZOS)
    cell = Image.new('RGB', (cell_w, cell_h), (5, 20, 28))
    x = (cell_w - im.width) // 2
    y = LABEL_H + (cell_h - LABEL_H - im.height) // 2
    cell.paste(im, (x, y))
    d = ImageDraw.Draw(cell, 'RGBA')
    d.rectangle((0, 0, cell_w, LABEL_H), fill=(5, 20, 28, 235))
    d.text((18, 8), title, fill=(255, 232, 178, 255))
    d.text((18, 32), subtitle, fill=(168, 218, 220, 255))
    return cell


def board2x2(cells, out):
    w = max(c.width for c in cells)
    h = max(c.height for c in cells)
    board = Image.new('RGB', (w * 2, h * 2), (5, 20, 28))
    for i, cell in enumerate(cells):
        board.paste(cell, ((i % 2) * w, (i // 2) * h))
    board.save(out)


def normalized_to_base(path):
    im = Image.open(BASE).convert('RGB')
    gen = Image.open(path).convert('RGB')
    # Gemini edit outputs normally preserve aspect. Resize into the v9 coordinate
    # system for consistent crops; this is for review only, not production pixels.
    return gen.resize(im.size, Image.Resampling.LANCZOS)


def crop_cell(im, box, title, target_w=980):
    crop = im.crop(box)
    scale = target_w / crop.width
    crop = crop.resize((target_w, round(crop.height * scale)), Image.Resampling.LANCZOS)
    label_h = 46
    cell = Image.new('RGB', (target_w, crop.height + label_h), (5, 20, 28))
    cell.paste(crop, (0, label_h))
    d = ImageDraw.Draw(cell, 'RGBA')
    d.rectangle((0, 0, target_w, label_h), fill=(5, 20, 28, 235))
    d.text((16, 12), title, fill=(255, 232, 178, 255))
    return cell


def build_detail_board(paths, box, out, region_label):
    labels = [
        ('base', 'baseline v9'),
        ('g1', 'G1 micro-isole'),
        ('g2', 'G2 reef/scogli'),
        ('g4', 'G4 misto+faro posizionato'),
    ]
    cells = []
    for key, label in labels:
        im = Image.open(BASE).convert('RGB') if key == 'base' else normalized_to_base(paths[key])
        cells.append(crop_cell(im, box, f'{label} — {region_label}'))
    board2x2(cells, out)


def main():
    paths = {
        'g1': OUT / 'g1-microisole.png',
        'g2': OUT / 'g2-reef.png',
        'g4': OUT / 'g4-misto-faro-posizionato.png',
    }
    missing = [str(p) for p in paths.values() if not p.exists()]
    if missing:
        raise SystemExit('missing generated images: ' + ', '.join(missing))
    full = OUT / 'board-gemini-open-sea-2x2.png'
    board2x2([
        fit_cell(BASE, 'BASE — v9', 'mappa intera senza nuove aggiunte'),
        fit_cell(paths['g1'], 'G1 — MICRO-ISOLE', '4–5 isolette piccole; niente faro'),
        fit_cell(paths['g2'], 'G2 — REEF/SCOGLI', 'reef e sea stack discreti; una micro-isola max'),
        fit_cell(paths['g4'], 'G4 — MISTO + FARO POSIZIONATO', 'micro-isola E + faro SW sopra fascia HUD + reef'),
    ], full)
    west = OUT / 'board-gemini-open-sea-west-2x2.png'
    east = OUT / 'board-gemini-open-sea-east-2x2.png'
    build_detail_board(paths, (350, 850, 1150, 1300), west, 'canale ovest/SW')
    build_detail_board(paths, (1980, 600, 2730, 1050), east, 'bacino est')
    manifest = {
        'schema': 'plan135-open-sea-gemini-board/v1',
        'outputs': {},
    }
    for key, p in [('g1', paths['g1']), ('g2', paths['g2']), ('g4', paths['g4']), ('g3_archived', OUT / 'g3-misto-faro.png'), ('fullBoard', full), ('westBoard', west), ('eastBoard', east)]:
        manifest['outputs'][key] = {'path': str(p.relative_to(ROOT)), 'sha256': sha(p)}
    (OUT / 'gemini-board-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print(json.dumps(manifest['outputs'], indent=2))


if __name__ == '__main__':
    main()

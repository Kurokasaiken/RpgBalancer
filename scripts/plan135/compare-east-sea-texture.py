from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops, ImageEnhance
import json, hashlib, math, sys
try:
    import numpy as np
except Exception:
    np = None

review_name = sys.argv[2] if len(sys.argv) > 2 else 'east-sea-texture-review'
OUT = Path('.mw/specs/mappa2-apron/open-sea-reefs') / review_name
OUT.mkdir(parents=True, exist_ok=True)
CROP = tuple(int(v) for v in sys.argv[1].split(',')) if len(sys.argv) > 1 else (2050, 350, 2700, 820)
CELL_W, CELL_H = 380, 300
LABEL_H = 34
NOTE_H = 58
COLS = 3
ROWS = 3

def font(sz, bold=False):
    for path in ['/System/Library/Fonts/Supplemental/Arial Bold.ttf' if bold else '/System/Library/Fonts/Supplemental/Arial.ttf', '/System/Library/Fonts/Helvetica.ttc']:
        try:
            return ImageFont.truetype(path, sz)
        except Exception:
            pass
    return ImageFont.load_default()

f_title = font(18, True)
f_small = font(13)
f_note = font(12)

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def crop_image(path, scale=1.0):
    im = Image.open(path).convert('RGB')
    if scale != 1.0:
        box = tuple(int(round(v * scale)) for v in CROP)
    else:
        box = CROP
    cr = im.crop(box)
    return cr.resize((CELL_W, CELL_H - LABEL_H - NOTE_H), Image.Resampling.LANCZOS)

def composite_rgba_on_sea(path):
    im = Image.open(path).convert('RGBA')
    bg = Image.new('RGBA', im.size, (13, 103, 124, 255))
    bg.alpha_composite(im)
    return bg.convert('RGB')

def prepare_mare(path):
    im = composite_rgba_on_sea(path)
    return im.crop(CROP).resize((CELL_W, CELL_H - LABEL_H - NOTE_H), Image.Resampling.LANCZOS)

def texture_metrics(path):
    if np is None:
        return None
    im = Image.open(path).convert('RGB').crop(CROP)
    arr = np.asarray(im).astype('float32')
    lum = arr[:, :, 0] * 0.2126 + arr[:, :, 1] * 0.7152 + arr[:, :, 2] * 0.0722
    gx = np.diff(lum, axis=1)
    gy = np.diff(lum, axis=0)
    return {
        'lumStd': round(float(lum.std()), 2),
        'gradMean': round(float((np.abs(gx).mean() + np.abs(gy).mean()) / 2), 3),
    }

def diff_crop(a, b):
    ia = Image.open(a).convert('RGB').crop(CROP)
    ib = Image.open(b).convert('RGB').crop(CROP)
    d = ImageChops.difference(ia, ib).convert('L')
    d = ImageEnhance.Contrast(d).enhance(4.0)
    return Image.merge('RGB', (d, d, d)).resize((CELL_W, CELL_H - LABEL_H - NOTE_H), Image.Resampling.LANCZOS)

v8 = '.mw/specs/mappa2-apron/recomposed-candidate-v8-fixedcorners/candidate.png'
v9 = '.mw/specs/mappa2-apron/recomposed-candidate-v9/candidate.png'
halo = '.mw/specs/mappa2-apron/recomposed-candidate-v10-halo110/candidate.png'
spatial = '.mw/specs/mappa2-apron/recomposed-candidate-v10-halo110-spatial/candidate.png'
base = 'public/assets/world/mappa2/base/layers/base_flat.webp'
mare = 'public/assets/world/mappa2/base/layers/Mare.webp'
g2 = '.mw/specs/mappa2-apron/refs/ref-open-sea-g2-reef.png'

entries = []
def add(label, image, note, source=None):
    entries.append({'label': label, 'image': image, 'note': note, 'source': source})

add('1 base_flat originale', crop_image(base), 'Riferimento “come era prima”: stesso crop canvas, non stessa geografia esatta dopo reframe.', base)
add('2 layer Mare originale', prepare_mare(mare), 'Layer mare dipinto originale su fondo marino: mostra quanta texture esisteva nel materiale sorgente.', mare)
add('3 v8 fixedcorners', crop_image(v8), 'Candidate prima delle micro-fork inner-sea; base utile per confronto diretto con v9.', v8)
add('4 v9 baseline approvata', crop_image(v9), 'Mare attuale usato dal placement catalog: più pulito, ma il bacino est risulta quasi uniforme.', v9)
add('5 v10 halo110', crop_image(halo), 'Recupera mare reale attorno al continente; qui valutiamo se migliora anche il bacino est aperto.', halo)
add('6 v10 halo110 + spatial', crop_image(spatial), 'Versione più strutturale: scaffali/bacini e increspature più leggibili, rischio tinta sintetica/eco.', spatial)
add('7 G2 reference (½ scala)', crop_image(g2, 0.5), 'Solo direzione: non pixel-preserving. Mostra che il mare G2 ha onde/gradienti anche dove resta aperto.', g2)
add('8 diff v8→v9 amplificata ×4', diff_crop(v8, v9), 'Differenza meccanica v8/v9: se è quasi nera, il “piatto” non viene dalla sanitize nord ma era già nel backing.', None)
add('9 lettura operativa', Image.new('RGB', (CELL_W, CELL_H - LABEL_H - NOTE_H), (8, 34, 44)), 'La decisione non è “aggiungere rumore ovunque”: capire se serve texture locale, un reef extra NE, o entrambi.', None)

img_h = CELL_H - LABEL_H - NOTE_H
board = Image.new('RGB', (COLS * CELL_W, ROWS * CELL_H), (5, 24, 32))
draw = ImageDraw.Draw(board)
metrics = {}
for e in entries:
    if e['source'] and e['source'].endswith('candidate.png'):
        metrics[e['label']] = texture_metrics(e['source'])

for i, e in enumerate(entries):
    col, row = i % COLS, i // COLS
    x, y = col * CELL_W, row * CELL_H
    draw.rectangle((x, y, x + CELL_W - 1, y + CELL_H - 1), outline=(38, 92, 104), width=2)
    draw.text((x + 12, y + 7), e['label'], font=f_title, fill=(222, 242, 239))
    board.paste(e['image'], (x, y + LABEL_H))
    note_y = y + LABEL_H + img_h + 6
    words = e['note'].split()
    lines, cur = [], ''
    for w in words:
        test = (cur + ' ' + w).strip()
        if draw.textlength(test, font=f_note) <= CELL_W - 24:
            cur = test
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    for li, line in enumerate(lines[:3]):
        draw.text((x + 12, note_y + li * 16), line, font=f_note, fill=(199, 220, 216))

board_path = OUT / 'board-3x3.png'
board.save(board_path)

report = {
    'schema': 'plan139-east-sea-texture-review-v1',
    'crop': CROP,
    'purpose': 'Confronto qualitativo mare est sopra placement 3; coordinate canvas, non geografia allineata semanticamente per base_flat/Mare.',
    'inputs': {k: {'path': p, 'sha256': sha(p)} for k, p in {'base': base, 'mare': mare, 'v8': v8, 'v9': v9, 'halo110': halo, 'spatial': spatial, 'g2': g2}.items()},
    'metrics': metrics,
    'caveats': [
        'Le metriche sono calcolate sul crop intero e includono coste/terre presenti nel riquadro: servono solo da supporto, non da verdetto.',
        'G2 è mezza scala e non pixel-preserving: confronto stilistico, non misura geometrica.',
        'base_flat/Mare originali non sono allineati semanticamente al reframe 0.90; indicano il livello di texture del materiale sorgente, non la posizione finale.',
    ],
    'outputs': {'board': str(board_path), 'boardSha256': sha(board_path)},
}
report_path = OUT / 'texture-review.json'
report_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n')
print(json.dumps({'board': str(board_path), 'report': str(report_path), 'boardSha256': sha(board_path), 'metrics': metrics}, indent=2))

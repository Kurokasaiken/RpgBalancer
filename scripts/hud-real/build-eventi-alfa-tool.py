#!/usr/bin/env python3
"""Rebuild public/tools/eventi-alfa/index.html with its images EMBEDDED (data URLs), so the tool
also works when opened as a file (a file:// page cannot read canvas pixels of neighbouring files).

    python3 scripts/hud-real/build-eventi-alfa-tool.py [invasion-livello.png]

The invasion layer is the delivered painting mounted with --rampa 60 (alpha = the approved sagoma),
the tool then applies the Director's ramp on top. Source of the page: eventi-alfa-tool-template.html.
"""
import base64
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/tools/eventi-alfa'
TPL = Path(__file__).with_name('eventi-alfa-tool-template.html')
SAG = ROOT / '.mw/specs/hud-eventi/sagoma'

def b64(p): return 'data:image/png;base64,' + base64.b64encode(Path(p).read_bytes()).decode()

inv = Path(sys.argv[1]) if len(sys.argv) > 1 else OUT / 'invasion-livello.png'
import json
SUGG = json.loads((Path(__file__).with_name('eventi-alfa-suggerite.json')).read_text())
html = TPL.read_text().replace('__SUG__', json.dumps(SUGG))
html = html.replace('__BODY__', b64(SAG / 'body-montato.png')).replace('__CASTLE__', b64(SAG / 'sagoma-dipinto.png')).replace('__INVASION__', b64(inv)).replace('__ALTO__', b64(SAG / 'alto-sagoma.png'))
(OUT / 'index.html').write_text(html)
print('index.html', (OUT / 'index.html').stat().st_size)

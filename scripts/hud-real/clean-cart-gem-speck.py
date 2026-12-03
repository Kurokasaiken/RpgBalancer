#!/usr/bin/env python3
"""R-421 (Director 2026-12-02 «c'è una piccola imperfezione tra il titolo e la descrizione»).

`cart-gem.webp` (sliced from the golden by build-cassetto3-assets.py) carries a
detached brass fleck in its top-right corner (rows 0-5, x 104-117 of 132x42):
on /game it floats under the quest title. Writes `cart-gem-clean.webp` keeping
only the alpha components that are not tiny islands; the original stays untouched.

    python3 scripts/hud-real/clean-cart-gem-speck.py
"""
from pathlib import Path
from PIL import Image

DIR = Path(__file__).resolve().parents[2] / 'public/assets/ui/hud-real/slicekit/cassetto'
SRC, OUT = DIR / 'cart-gem.webp', DIR / 'cart-gem-clean.webp'
MIN_AREA = 200  # px: the ornament body is one ~2900 px component; the fleck is ~70


def main() -> None:
    im = Image.open(SRC).convert('RGBA')
    w, h = im.size
    px = im.load()
    seen = [[False] * w for _ in range(h)]
    dropped = []
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0][x0] or px[x0, y0][3] == 0:
                continue
            comp, stack = [], [(x0, y0)]
            seen[y0][x0] = True
            while stack:
                x, y = stack.pop()
                comp.append((x, y))
                for dx in (-1, 0, 1):
                    for dy in (-1, 0, 1):
                        nx, ny = x + dx, y + dy
                        if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and px[nx, ny][3] > 0:
                            seen[ny][nx] = True
                            stack.append((nx, ny))
            if len(comp) < MIN_AREA:
                dropped.append((len(comp), min(c[0] for c in comp), min(c[1] for c in comp)))
                for x, y in comp:
                    px[x, y] = (0, 0, 0, 0)
    im.save(OUT, 'WEBP', lossless=True)
    print(f'dropped islands (area, x, y): {dropped} -> {OUT.name}')


if __name__ == '__main__':
    main()

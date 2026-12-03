#!/usr/bin/env python3
"""R-421 (Director 2026-12-02 «Ricomposto va bene»): the cassetto wells wear the
same lifted marble as the Roster/Stash basins (R-420).

R-420 lifts `ground.webp` with a CSS filter on its own stone layer
(`--skin-hud-marble-stone-filter: brightness(1.55) contrast(1.35) saturate(1.15)`).
The cassetto wells paint the stone as a plain `background` under a painted
border-image frame, where a filter layer would cover the frame — so the same lift
is baked once here, in the CSS filter order, into `ground-lifted.webp`.

    python3 scripts/hud-real/build-marble-lifted.py
"""
from pathlib import Path
from PIL import Image

DIR = Path(__file__).resolve().parents[2] / 'public/assets/ui/hud-real/slicekit/cassetto'
SRC, OUT = DIR / 'ground.webp', DIR / 'ground-lifted.webp'
BRIGHT, CONTRAST, SAT = 1.55, 1.35, 1.15


def clamp(v: float) -> int:
    return 0 if v < 0 else 255 if v > 255 else int(round(v))


def main() -> None:
    im = Image.open(SRC).convert('RGB')
    # brightness → contrast (CSS: (v - 0.5) * k + 0.5), per channel
    im = im.point(lambda v: clamp(((v * BRIGHT) / 255 - 0.5) * CONTRAST * 255 + 127.5))
    # saturate(s): the CSS / filter-effects matrix (Rec.709 luma weights)
    s = SAT
    m = (
        0.2126 + 0.7874 * s, 0.7152 - 0.7152 * s, 0.0722 - 0.0722 * s, 0,
        0.2126 - 0.2126 * s, 0.7152 + 0.2848 * s, 0.0722 - 0.0722 * s, 0,
        0.2126 - 0.2126 * s, 0.7152 - 0.7152 * s, 0.0722 + 0.9278 * s, 0,
    )
    im = im.convert('RGB', m)
    im.save(OUT, 'WEBP', quality=88, method=6)
    print(f'{SRC.name} -> {OUT.name} {im.size} {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()

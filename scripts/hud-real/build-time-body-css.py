#!/usr/bin/env python3
"""Split the baptized Time body into contiguous, lossless CSS slices."""

from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / ".mw/specs/hud-real/refs/body-golden/body-v2.png"
DEST = ROOT / "public/tools/time-body-css"


def main():
    body = Image.open(SOURCE).convert("RGBA")
    assert body.size == (977, 164), body.size
    for name, left, right in (
        ("cap-left.png", 0, 132),
        ("field-center.png", 132, 808),
        ("cap-right.png", 808, 977),
    ):
        body.crop((left, 0, right, body.height)).save(DEST / name)


if __name__ == "__main__":
    main()

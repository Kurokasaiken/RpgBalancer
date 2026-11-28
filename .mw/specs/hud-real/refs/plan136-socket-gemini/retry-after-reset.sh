#!/bin/bash
# Retry the socket redraw after the Gemini image-quota reset (19:01).
# Reference = round-socket-normal (smooth generated socket, not the mockup crop).
set -u
cd "$(dirname "$0")/../../.."
R=.mw/specs/hud-real/refs/plan136-socket-gemini
now=$(date '+%H:%M'); target=$(date -j -f '%H:%M' '19:02' '+%s' 2>/dev/null || date -d '19:02' '+%s')
while [ "$(date '+%s')" -lt "$target" ]; do sleep 60; done
for i in 1 2 3; do
  echo "--- try $i $(date '+%H:%M:%S')"
  node scripts/gen-mappa2-sprite.mjs --ref "$R/socket-ref2.webp" \
    --prompt "$R/socket-redraw2.txt" --out "$R/raw/socket-redraw2" --timeout 300 2>&1 | tail -6
  if ls "$R"/raw/socket-redraw2-*.png 2>/dev/null | grep -vq -- '-page\|-NORESULT\|-ATTACHFAIL\|-PROMPTFAIL'; then
    RAW=$(ls "$R"/raw/socket-redraw2-*.png | grep -v -- '-page\|-NORESULT' | head -1)
    sed -i '' "s|raw/socket-redraw-0.png|raw/$(basename "$RAW")|" scripts/hud-real/build-time-socket-gemini.py 2>/dev/null || true
    python3 scripts/hud-real/build-time-socket-gemini.py | tail -6
    node scripts/_tmp-hires-probe.mjs | tail -3
    echo "DONE"; exit 0
  fi
  sleep 180
done
echo "FAIL"

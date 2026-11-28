#!/bin/bash
# PLAN-138 — generate the 7 event hero bars in Gemini (Director 2026-11-28: «far generare tutto da gemini»).
# One bar at a time, same CDP browser (Canary :9222, background tabs, foreground guard in the driver).
# Per bar: new chat with [half-template, golden reference (magenta), optional source/style ref] + the
# prompt from hero-bars/prompts/; then, in the SAME chat, the black-background request.
# After each magenta image: image gate --profile hero-bar (report only, the Director decides).
# Quota: on failure wait and retry (the image quota resets roughly hourly).
# Usage: scripts/plan138/hero-bars-batch.sh [bar ...]   (default: all 7, in order)
set -u
cd "$(dirname "$0")/../.." || exit 1
D=.mw/specs/composition-system/hero-bars
P=$D/prompts
O=$D/raw
mkdir -p "$O"
TPL=.mw/specs/composition-system/half/hero-half-template-magenta.png
GOLDEN=.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-magenta-2026-11-28.jpeg
ZONES=.mw/specs/composition-system/half/hero-half-zones-clean.png
BLACK=$O/black-request.txt
printf 'Same image, change nothing else: replace only the magenta background with flat pure black #000000.\n' > "$BLACK"
LOG=$O/batch.log

ref3() {
  case "$1" in
    00-vuoto|04-granary|05-harvest) echo "src/assets/mood/rude-beauty/villaggio.png" ;;
    01-invasion) echo "src/assets/mood/rude-beauty/assalto-goblin.jpg" ;;
    03-expedition) echo "public/assets/scene-library/marcia-crinale-v2.png" ;;
    06-caravan) echo "public/assets/scene-library/viaggio-andata.jpg" ;;
    *) echo "" ;;
  esac
}

# gen <outprefix> <tries> -- <driver args...> ; prints the chat URL on success
gen() {
  local outp="$1" tries="$2"; shift 2; [ "$1" = "--" ] && shift
  for i in $(seq 1 "$tries"); do
    echo "--- try $i/$tries $outp $(date '+%H:%M:%S')" >> "$LOG"
    out=$(node scripts/gen-mappa2-sprite.mjs "$@" --out "$outp" --timeout 300 --close-tab 2>&1)
    echo "$out" | tail -8 >> "$LOG"
    if ls "${outp}"-*.png 2>/dev/null | grep -vq -- '-page\|-NORESULT\|-ATTACHFAIL\|-PROMPTFAIL'; then
      echo "$out" | sed -n 's/^CHAT_URL //p' | tail -1
      return 0
    fi
    if echo "$out" | grep -q 'FOREGROUND-GUARD'; then echo "STOP: no Canary window open" >> "$LOG"; return 2; fi
    [ "$i" -lt "$tries" ] && sleep $(( i < 2 ? 120 : 1200 ))
  done
  return 1
}

BARS=("$@"); [ ${#BARS[@]} -eq 0 ] && BARS=(00-vuoto 01-invasion 02-wolves 03-expedition 04-granary 05-harvest 06-caravan)
for bar in "${BARS[@]}"; do
  echo "===== $bar $(date '+%H:%M:%S') =====" >> "$LOG"
  refs=(--ref "$TPL" --ref "$GOLDEN" --ref "$ZONES")
  r3=$(ref3 "$bar"); [ -n "$r3" ] && refs+=(--ref "$r3")
  chat=$(gen "$O/$bar-magenta" 5 -- "${refs[@]}" --prompt "$P/$bar.txt")
  rc=$?
  [ $rc -eq 2 ] && exit 2
  if [ $rc -ne 0 ] || [ -z "$chat" ]; then echo "FAIL $bar magenta" >> "$LOG"; continue; fi
  echo "CHAT $bar $chat" >> "$LOG"
  img=$(ls "$O/$bar-magenta"-*.png | grep -v -- '-page\|-NORESULT' | head -1)
  python3 scripts/check-scene-art.py --profile hero-bar --template "$TPL" "$img" >> "$LOG" 2>&1
  gen "$O/$bar-black" 5 -- --chat "$chat" --prompt "$BLACK" > /dev/null || echo "FAIL $bar black" >> "$LOG"
done
echo "===== BATCH END $(date '+%H:%M:%S') =====" >> "$LOG"

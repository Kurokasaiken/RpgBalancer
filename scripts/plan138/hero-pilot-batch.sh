#!/bin/bash
# PLAN-138 hero pilot — remaining Gemini generations after the image-quota reset
# (hit ~12:45, reset ~14:01 local; started ~14:04 like gen-queue's :04 margin).
# Sequential — same CDP browser, one Gemini request at a time.
# Retries on transient failures (NO_IMAGE_INCREMENT, quota lag) with backoff.
set -u
cd "$(dirname "$0")/../.." || exit 1
R=.mw/specs/composition-system/hero-pilot-20261128
P=$R/prompts
O=$R/raw
GOLDEN=.mw/specs/hud-eventi/refs/ref-eventi-bar-battle-empty-2026-11-27.jpeg
TPL=test-results/plan138-direction/hero-template-magenta.png
VCHAT=https://gemini.google.com/app/e4dfd794d9105ed3

# gen <outprefix> <tries> -- <gen-mappa2-sprite args...>
gen() {
  local outp="$1" tries="$2"; shift 2; [ "$1" = "--" ] && shift
  for i in $(seq 1 "$tries"); do
    echo "--- try $i/$tries $outp $(date '+%H:%M:%S')"
    node scripts/gen-mappa2-sprite.mjs "$@" --out "$outp" --timeout 300 2>&1 | tail -6
    if ls "${outp}"-*.png 2>/dev/null | grep -vq -- '-page\|-NORESULT\|-ATTACHFAIL\|-PROMPTFAIL'; then
      echo "OK $outp"; return 0
    fi
    [ "$i" -lt "$tries" ] && sleep 120
  done
  echo "FAIL $outp"; return 1
}

echo "===== STEP 1 villaggio-black $(date '+%H:%M:%S') ====="
gen "$O/villaggio-bar-black" 3 -- --chat "$VCHAT" --prompt "$P/black-bg.txt"

echo "===== STEP 2 assedio-scene $(date '+%H:%M:%S') ====="
gen "$O/assedio-scene" 3 -- --ref "$GOLDEN" --prompt "$P/assedio-scene.txt"

echo "===== STEP 3 assedio-recompose $(date '+%H:%M:%S') ====="
SCENE=$(ls "$O"/assedio-scene-*.png 2>/dev/null | grep -v -- '-page' | head -1)
ACHAT=""
if [ -z "$SCENE" ]; then
  echo "NO assedio scene raw — skip recompose"
else
  LOG="$O/assedio-bar.log"
  for i in 1 2 3; do
    echo "--- try $i/3 assedio-bar $(date '+%H:%M:%S')"
    node scripts/gen-mappa2-sprite.mjs --ref "$TPL" --ref "$SCENE" --ref "$GOLDEN" \
      --prompt "$P/assedio-recompose.txt" --out "$O/assedio-bar" --timeout 300 2>&1 | tee "$LOG" | tail -6
    ACHAT=$(grep -o 'CHAT_URL https://[^ ]*' "$LOG" | tail -1 | cut -d' ' -f2)
    if ls "$O"/assedio-bar-*.png 2>/dev/null | grep -vq -- '-page\|-NORESULT\|-ATTACHFAIL\|-PROMPTFAIL'; then
      echo "OK assedio-bar chat=$ACHAT"; break
    fi
    [ "$i" -lt 3 ] && sleep 120
  done
fi

echo "===== STEP 4 assedio-black $(date '+%H:%M:%S') ====="
if [ -n "${ACHAT:-}" ] && ls "$O"/assedio-bar-*.png 2>/dev/null | grep -vq -- '-page\|-NORESULT'; then
  gen "$O/assedio-bar-black" 3 -- --chat "$ACHAT" --prompt "$P/black-bg.txt"
else
  echo "SKIP: no assedio bar/chat"
fi

echo "===== BATCH DONE $(date '+%H:%M:%S') ====="
ls -la "$O"/ | tail -15

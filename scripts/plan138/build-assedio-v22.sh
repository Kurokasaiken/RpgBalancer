#!/bin/bash
# Assedio, Director 2026-11-28: bottom rail continues until the heavy foreground spills over it;
# upper silhouette = smoke plumes (soft, irregular, left-heavy), lower = crisp rubble mass (right-heavy).
cd "$(dirname "$0")/../.."
O=test-results/plan138-direction/painting-only
python3 scripts/plan138/build-hero-layers.py --painting $O/assedio-gemini-ibjddi.jpeg --out $O/hero-layers-assedio-$1.png --report $O/report-assedio-$1.json \
  --scale 0.80 --shift-x -22 --shift-y 4 --top-soft 0 --veil-start 226 --veil-end 298 --veil-gamma 1.0 --veil-strength 1.0 --show-from 165 --show-full 205 --zone-loss-max 0.45 \
  --no-tip --bottom-rail-end 352 --bottom-cover-start 338 --bottom-cover-ramp 8 --bottom-cover-alpha 1 --cover-alpha 0.6 --bottom-bleed 0 \
  --slope-start 305 --slope-len 45 --slope-depth 15 --slope-soft 1.5 --bottom-wobble 2.2 \
  --top-plumes "205:1.0:20,258:0.85:15,312:0.35:26,372:0.5:18,428:0.6:12" --top-base -8 --top-edge-soft 7 \
  --region-feather 12 --dark-feather 26 --dark-feather-right 13 --dark-feather-top 14 \
  --dark-region 209.7,4.5,268,49.2 --full-region 165,-24,315,6 --full-region 344.7,50.5,430.7,65.8 "${@:2}"

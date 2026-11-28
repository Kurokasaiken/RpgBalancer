#!/bin/bash
cd "$(dirname "$0")/../.."
O=test-results/plan138-direction/painting-only
python3 scripts/plan138/build-hero-layers.py --painting $O/assedio-gemini-ibjddi.jpeg --out $O/hero-layers-assedio-$1.png --report $O/report-assedio-$1.json \
  --scale 0.80 --shift-x -22 --shift-y 4 --top-soft 60 --veil-start 226 --veil-end 298 --veil-gamma 1.0 --veil-strength 1.0 --show-from 165 --show-full 205 --zone-loss-max 0.30 \
  --no-tip --bottom-rail-end 262 --bottom-cover-start 236 --bottom-cover-ramp 20 --bottom-cover-alpha 1 --cover-alpha 0.6 --bottom-bleed 4 \
  --region-feather 12 --dark-feather 26 --dark-feather-right 6 --dark-feather-top 14 \
  --dark-region 209.7,4.5,268,49.2 --full-region 165,-24,315,6 --full-region 344.7,50.5,430.7,65.8 "${@:2}"

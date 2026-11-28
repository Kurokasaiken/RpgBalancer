#!/usr/bin/env python3
"""gen-plaque-gemini.py — regenerate the Voce plaque art with Gemini image editing
(Director ruling 2026-11-28: "falla rigenerare"). Input: the current plaque art as
style reference; instruction: reproduce the same ornate horizontal banner with a
continuous intact gold frame, zero foliage/debris above the top frame line.
Output PNG is opaque — alpha shape re-applied deterministically downstream.
"""
import base64, json, sys, urllib.request
from pathlib import Path

def load_key():
    for line in Path('/Users/faustoboni/progetti_personali/mind-weaver/.env').read_text().splitlines():
        if line.startswith('GOOGLE_API_KEY='):
            return line.split('=', 1)[1].strip().strip('"').strip("'")
    sys.exit('GOOGLE_API_KEY not found')

def main():
    key = load_key()
    ref = Path('public/assets/ui/hud-real/voce/piece.webp').read_bytes()
    prompt = (
        "Redraw this fantasy game UI banner plaque as a clean production asset. "
        "Keep EXACTLY the same design language: ornate elven gold frame with scrollwork end caps, "
        "dark teal-green enamel interior panel, horizontal banner proportions. "
        "Critical requirements: (1) the top gold frame line must be continuous, straight and fully intact "
        "across the entire width — no leaves, vines or foliage above it or overlapping it; "
        "(2) the left half must be plain banner frame — no portrait, no face, no figure; "
        "(3) the interior enamel must be empty (no text); "
        "(4) the banner must fill the entire canvas edge to edge, horizontal, "
        "with decorative gold flourish end caps on left and right ends, on a solid black background. "
        "Painterly AAA game UI style, same gold hue and enamel hue as the reference."
    )
    body = {
        "contents": [{"parts": [
            {"text": prompt},
            {"inline_data": {"mime_type": "image/webp", "data": base64.b64encode(ref).decode()}},
        ]}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "2:1"} if False else {}},
    }
    import time
    for model in ("gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview", "gemini-2.5-flash-image"):
        req = urllib.request.Request(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}",
            data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                resp = json.loads(r.read())
        except Exception as e:
            if '429' in str(e):
                time.sleep(20)
                try:
                    with urllib.request.urlopen(req, timeout=180) as r:
                        resp = json.loads(r.read())
                    for part in resp.get("candidates", [{}])[0].get("content", {}).get("parts", []):
                        data = part.get("inlineData") or part.get("inline_data")
                        if data and data.get("data"):
                            out = Path('.mw/runs/r392-voce-night11/plaque-gemini-raw.png')
                            out.write_bytes(base64.b64decode(data["data"]))
                            print(f"saved {out} model={model} bytes={out.stat().st_size}")
                            return
                except Exception as e2:
                    print(f"{model} retry: {e2}", file=sys.stderr)
            print(f"{model}: {e}", file=sys.stderr)
            continue
        for part in resp.get("candidates", [{}])[0].get("content", {}).get("parts", []):
            data = part.get("inlineData") or part.get("inline_data")
            if data and data.get("data"):
                out = Path('.mw/runs/r392-voce-night11/plaque-gemini-raw.png')
                out.write_bytes(base64.b64decode(data["data"]))
                print(f"saved {out} model={model} bytes={out.stat().st_size}")
                return
        print(f"{model}: no image in response: {json.dumps(resp)[:300]}", file=sys.stderr)
    sys.exit(1)

if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""gen-eventi-painting.py — generate an Eventi bar painting via the Gemini image API
(PLAN-138 r021). Headless equivalent of the Director's Gemini chat: same prompt,
same attachments, in the same order (forma → esempio consegna → risultato montato
→ sorgente/stile del tema).

    python3 scripts/hud-real/gen-eventi-painting.py \
        --prompt <prompt.txt> --out <dir>/<name> \
        --ref <img1> [--ref <img2> ...]

API key: GOOGLE_API_KEY in mind-weaver/.env (same loader as gen-plaque-gemini.py).
Output: <name>.png (raw model answer) + <name>.meta.json (model, refs, sha256).
"""
import argparse
import base64
import hashlib
import json
import os
import sys
import time
import urllib.request
from pathlib import Path

MODELS = ("gemini-3-pro-image-preview", "gemini-3.1-flash-image-preview", "gemini-2.5-flash-image")
OPENROUTER_MODELS = ("google/gemini-3-pro-image-preview", "google/gemini-3.1-flash-image", "google/gemini-2.5-flash-image")
MIME = {".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp"}


def load_key(name):
    for line in Path('/Users/faustoboni/progetti_personali/mind-weaver/.env').read_text().splitlines():
        if line.startswith(f'{name}='):
            return line.split('=', 1)[1].strip().strip('"').strip("'")
    return None


def call_openrouter(key, model, parts):
    content = []
    for part in parts:
        if 'text' in part:
            content.append({"type": "text", "text": part["text"]})
        else:
            data = part["inline_data"]
            content.append({"type": "image_url", "image_url": {"url": f'data:{data["mime_type"]};base64,{data["data"]}'}})
    body = {"model": model, "messages": [{"role": "user", "content": content}], "modalities": ["image", "text"]}
    req = urllib.request.Request(
        "https://openrouter.ai/api/v1/chat/completions",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())


def openrouter_image_bytes(resp):
    try:
        for img in resp["choices"][0]["message"].get("images", []):
            url = (img.get("image_url") or {}).get("url", "")
            if url.startswith("data:"):
                return base64.b64decode(url.split(",", 1)[1])
    except (KeyError, IndexError, TypeError):
        return None
    return None


def call(key, model, parts, image_config):
    body = {
        "contents": [{"parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"], **({"imageConfig": image_config} if image_config else {})},
    }
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prompt', required=True)
    ap.add_argument('--out', required=True, help='output path without extension')
    ap.add_argument('--ref', action='append', default=[])
    ap.add_argument('--aspect', default='21:9', help='imageConfig.aspectRatio ("" disables)')
    a = ap.parse_args()

    prompt = Path(a.prompt).read_text().strip()
    parts = [{"text": prompt}]
    for ref in a.ref:
        p = Path(ref)
        mime = MIME.get(p.suffix.lower())
        if not mime:
            sys.exit(f'unsupported ref type: {p}')
        parts.append({"inline_data": {"mime_type": mime, "data": base64.b64encode(p.read_bytes()).decode()}})

    key = load_key('GOOGLE_API_KEY')
    openrouter_key = load_key('OPENROUTER_API_KEY')
    google_models = () if os.environ.get('GEN_EVENTI_SKIP_GOOGLE') == '1' else MODELS
    out = Path(f'{a.out}.png')
    out.parent.mkdir(parents=True, exist_ok=True)
    image_config = {"aspectRatio": a.aspect} if a.aspect else {}

    for model in google_models:
        for attempt in range(3):
            try:
                resp = call(key, model, parts, image_config)
            except urllib.error.HTTPError as e:
                detail = e.read().decode()[:300]
                if e.code == 400 and image_config:
                    print(f'{model}: 400 with imageConfig, retrying without ({detail[:120]})', file=sys.stderr)
                    image_config = {}
                    continue
                if e.code in (429, 503):
                    print(f'{model}: {e.code}, retry in 25s ({detail[:120]})', file=sys.stderr)
                    time.sleep(25)
                    continue
                print(f'{model}: HTTP {e.code} ({detail[:160]})', file=sys.stderr)
                break
            except Exception as e:
                print(f'{model}: {e}', file=sys.stderr)
                break
            for part in resp.get("candidates", [{}])[0].get("content", {}).get("parts", []):
                data = part.get("inlineData") or part.get("inline_data")
                if data and data.get("data"):
                    out.write_bytes(base64.b64decode(data["data"]))
                    meta = {
                        "model": model, "transport": "google-ai-studio", "prompt": str(a.prompt), "refs": a.ref,
                        "aspect": a.aspect, "ts": time.strftime('%Y-%m-%dT%H:%M:%S'),
                        "sha256": hashlib.sha256(out.read_bytes()).hexdigest(),
                        "bytes": out.stat().st_size,
                    }
                    Path(f'{a.out}.meta.json').write_text(json.dumps(meta, indent=2))
                    print(f'saved {out} model={model} bytes={meta["bytes"]} sha={meta["sha256"][:12]}')
                    return
            print(f'{model}: no image in response: {json.dumps(resp)[:300]}', file=sys.stderr)
            break

    if openrouter_key:
        for model in OPENROUTER_MODELS:
            try:
                resp = call_openrouter(openrouter_key, model, parts)
            except urllib.error.HTTPError as e:
                print(f'openrouter {model}: HTTP {e.code} ({e.read().decode()[:160]})', file=sys.stderr)
                continue
            except Exception as e:
                print(f'openrouter {model}: {e}', file=sys.stderr)
                continue
            blob = openrouter_image_bytes(resp)
            if blob:
                out.write_bytes(blob)
                meta = {
                    "model": model, "transport": "openrouter", "prompt": str(a.prompt), "refs": a.ref,
                    "aspect": a.aspect, "ts": time.strftime('%Y-%m-%dT%H:%M:%S'),
                    "sha256": hashlib.sha256(out.read_bytes()).hexdigest(),
                    "bytes": out.stat().st_size,
                }
                Path(f'{a.out}.meta.json').write_text(json.dumps(meta, indent=2))
                print(f'saved {out} model={model} transport=openrouter bytes={meta["bytes"]} sha={meta["sha256"][:12]}')
                return
            print(f'openrouter {model}: no image in response: {json.dumps(resp)[:300]}', file=sys.stderr)
    sys.exit(1)


if __name__ == '__main__':
    main()

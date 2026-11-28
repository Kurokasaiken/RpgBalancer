#!/usr/bin/env python3
"""Build the PLAN-139 T1 placement catalog and visual review boards.

The G2 Gemini reference is only a qualitative spatial prior. Coordinates below are
authored in world pixels on the v9 candidate, then validated against the candidate's
own transformed land mask.
"""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
CANDIDATE_DIR = ROOT / ".mw/specs/mappa2-apron/recomposed-candidate-v9"
REFERENCE = ROOT / ".mw/specs/mappa2-apron/refs/ref-open-sea-g2-reef.png"
DEFAULT_OUT = ROOT / ".mw/specs/mappa2-apron/open-sea-reefs"
CANVAS_W = 2752
CANVAS_H = 1536
FOREGROUND_Y = 1118

EXPECTED_SHA = {
    "candidate": "6e5c1767f79016195eb394a4a0e1a17e9e9cb02e4d70370ddf4e1261a5da697d",
    "referenceG2": "f5cbb1f1b82e1f3decb9b4fd9147103b00ae8f6a1ead1a31a593f2963f2cc69e",
}

ENTRIES = [
    {
        "id": "osr-west-north-reef",
        "status": "approved",
        "class": "decorativeReef",
        "center": {"x": 568, "y": 492},
        "footprintEllipse": {"rx": 68, "ry": 42, "rotationDeg": -12},
        "salience": 0.55,
        "clearanceRadius": 118,
        "referenceBBox": [256, 228, 52, 35],
        "notes": "Roccia/reef isolata nel bacino ovest-nord; segnale forte in G2, mare realmente aperto in v9.",
    },
    {
        "id": "osr-west-south-islet",
        "status": "approved",
        "class": "latentCandidate",
        "center": {"x": 640, "y": 990},
        "footprintEllipse": {"rx": 82, "ry": 62, "rotationDeg": 8},
        "salience": 0.72,
        "clearanceRadius": 136,
        "referenceBBox": [296, 442, 68, 57],
        "notes": "Micro-isola verde/sabbiosa nel bacino ovest-sud; unico candidato luogo latente, nessuna UI/affordance. Rebasing v10-islandfix: spostata da (660,929) a (640,990) perché l'isola esistente ora viaggia correttamente col continente e il vecchio centro produceva overlap di halo/foam.",
    },
    {
        "id": "osr-east-sea-stack",
        "status": "approved",
        "class": "decorativeReef",
        "center": {"x": 2395, "y": 805},
        "footprintEllipse": {"rx": 44, "ry": 70, "rotationDeg": 3},
        "salience": 0.82,
        "clearanceRadius": 124,
        "referenceBBox": [1150, 328, 62, 84],
        "notes": "Sea stack est molto leggibile; rischio falso POI alto. In produzione ridurre altezza/salienza rispetto a G2.",
    },
    {
        "id": "osr-east-north-reef",
        "status": "rejected",
        "class": "decorativeReef",
        "center": {"x": 2171, "y": 576},
        "footprintEllipse": {"rx": 28, "ry": 24, "rotationDeg": 0},
        "salience": 0.34,
        "clearanceRadius": 88,
        "referenceBBox": [1077, 282, 16, 14],
        "notes": "Rifiutato al gate Director 2026-11-28: il crop mostra copertura/affollamento dall'arco roccioso esistente e il segnale Gemini è debole; il Director ha approvato solo 1/2/3.",
    },
    {
        "id": "osr-reject-east-south-reef",
        "status": "rejected",
        "class": "decorativeReef",
        "center": {"x": 2421, "y": 1081},
        "footprintEllipse": {"rx": 58, "ry": 34, "rotationDeg": -6},
        "salience": 0.48,
        "clearanceRadius": 96,
        "referenceBBox": [1191, 532, 36, 24],
        "notes": "Rifiutato in catalogazione iniziale: troppo vicino allo sea stack/foreground sud-est già esistente e alla fascia foreground.",
    },
    {
        "id": "osr-reject-southwest-rocks",
        "status": "rejected",
        "class": "decorativeReef",
        "center": {"x": 645, "y": 1360},
        "footprintEllipse": {"rx": 60, "ry": 34, "rotationDeg": 0},
        "salience": 0.5,
        "clearanceRadius": 96,
        "referenceBBox": [270, 623, 67, 67],
        "notes": "Rifiutato: la zona contiene già rocce in v9; il segnale è probabilmente variazione Gemini/non pixel-preserving.",
    },
    {
        "id": "osr-reject-west-atoll-noise",
        "status": "rejected",
        "class": "decorativeReef",
        "center": {"x": 399, "y": 1048},
        "footprintEllipse": {"rx": 28, "ry": 26, "rotationDeg": 0},
        "salience": 0.35,
        "clearanceRadius": 80,
        "referenceBBox": [195, 517, 11, 15],
        "notes": "Rifiutato: troppo vicino all'atollo/reef esistente; rischio di leggere come duplicato o artefatto di allineamento.",
    },
]

DIRECTOR_GATE = {
    "rulingAt": "2026-11-28",
    "verbatim": "1,2, 3 e sopra il 3 c'è un bel po d spazio libero, e anche il mare sembra un po' piatto, nn possiamo esaminare meglio il mare, riseptto a cme era prima?",
    "approvedIds": ["osr-west-north-reef", "osr-west-south-islet", "osr-east-sea-stack"],
    "rejectedIds": ["osr-east-north-reef", "osr-reject-east-south-reef", "osr-reject-southwest-rocks", "osr-reject-west-atoll-noise"],
    "followUp": "Esaminare mare aperto sopra osr-east-sea-stack: spazio libero e texture/backing piatto rispetto al mare originale.",
}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def font(size: int) -> ImageFont.ImageFont:
    for candidate in [
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]:
        try:
            return ImageFont.truetype(candidate, size)
        except OSError:
            pass
    return ImageFont.load_default()


def ellipse_mask(shape: tuple[int, int], center: dict, ellipse: dict) -> np.ndarray:
    h, w = shape
    yy, xx = np.mgrid[:h, :w]
    theta = np.deg2rad(ellipse.get("rotationDeg", 0))
    dx = xx - center["x"]
    dy = yy - center["y"]
    xr = dx * np.cos(theta) + dy * np.sin(theta)
    yr = -dx * np.sin(theta) + dy * np.cos(theta)
    return (xr / ellipse["rx"]) ** 2 + (yr / ellipse["ry"]) ** 2 <= 1.0


def validate_entries(land_mask: np.ndarray) -> dict:
    results = []
    for entry in ENTRIES:
        x, y = entry["center"]["x"], entry["center"]["y"]
        inside = 0 <= x < CANVAS_W and 0 <= y < CANVAS_H
        mask = ellipse_mask(land_mask.shape, entry["center"], entry["footprintEllipse"])
        vals = land_mask[mask]
        land_ratio = float((vals > 128).mean()) if vals.size else 1.0
        foreground_overlap = (y + entry["footprintEllipse"]["ry"]) >= FOREGROUND_Y
        results.append(
            {
                "id": entry["id"],
                "insideCanvas": inside,
                "centerLandValue": int(land_mask[y, x]) if inside else None,
                "ellipseLandRatio": round(land_ratio, 4),
                "foregroundOverlap": foreground_overlap,
                "passesInitialSeaCheck": bool(inside and land_mask[y, x] <= 128 and not foreground_overlap),
            }
        )
    latent_count = sum(1 for e in ENTRIES if e["class"] == "latentCandidate" and e["status"] in {"proposed", "approved"})
    return {
        "entries": results,
        "latentCandidateCount": latent_count,
        "latentCountPass": latent_count <= 1,
        "allProposedInsideSea": all(r["passesInitialSeaCheck"] for r in results if next(e for e in ENTRIES if e["id"] == r["id"])["status"] in {"proposed", "approved"}),
    }


def draw_annotated(candidate: Image.Image, out_path: Path) -> None:
    im = candidate.convert("RGBA")
    overlay = Image.new("RGBA", im.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    f_label = font(30)
    f_small = font(22)
    colors = {
        "approved": (64, 255, 190, 230),
        "proposed": (64, 255, 190, 230),
        "needsDirector": (255, 190, 48, 230),
        "rejected": (255, 60, 180, 190),
    }
    for idx, entry in enumerate(ENTRIES, 1):
        x, y = entry["center"]["x"], entry["center"]["y"]
        rx, ry = entry["footprintEllipse"]["rx"], entry["footprintEllipse"]["ry"]
        color = colors[entry["status"]]
        bbox = [x - rx, y - ry, x + rx, y + ry]
        draw.ellipse(bbox, outline=color, width=5)
        cr = entry["clearanceRadius"]
        draw.ellipse([x - cr, y - cr, x + cr, y + cr], outline=color[:3] + (90,), width=2)
        label = f"{idx}"
        tx, ty = x + rx + 8, y - ry - 12
        draw.rounded_rectangle([tx - 5, ty - 4, tx + 42, ty + 38], radius=8, fill=(0, 18, 24, 210), outline=color, width=2)
        draw.text((tx + 8, ty), label, font=f_label, fill=color)
    legend_x, legend_y = 34, 28
    draw.rounded_rectangle([legend_x - 12, legend_y - 10, legend_x + 770, legend_y + 118], radius=14, fill=(0, 18, 24, 190))
    draw.text((legend_x, legend_y), "PLAN-139 T1 placement catalog — numeri nel JSON", font=f_label, fill=(240, 255, 250, 255))
    draw.text((legend_x, legend_y + 44), "verde=approved/proposed  ambra=needsDirector  magenta=rejected  anello esterno=clearance", font=f_small, fill=(215, 238, 234, 255))
    draw.text((legend_x, legend_y + 74), "G2 è prior qualitativo: coordinate authored su v9, non conversione metrica", font=f_small, fill=(215, 238, 234, 255))
    out = Image.alpha_composite(im, overlay).convert("RGB")
    out.save(out_path, quality=95)
    half = out.resize((CANVAS_W // 2, CANVAS_H // 2), Image.LANCZOS)
    half.save(out_path.with_name(out_path.stem + "-half.png"), quality=95)


def crop_pair_board(candidate: Image.Image, reference: Image.Image, out_path: Path) -> None:
    cell = 380
    label_h = 42
    board = Image.new("RGB", (cell * 3 + 40, cell * 3 + 40), (4, 22, 28))
    draw = ImageDraw.Draw(board)
    f_title = font(18)
    f_small = font(14)
    entries = ENTRIES[:6]
    half_w, half_h = reference.size
    for idx, entry in enumerate(entries):
        col, row = idx % 3, idx // 3
        ox, oy = 20 + col * cell, 20 + row * cell
        color = {"approved": (64, 255, 190), "proposed": (64, 255, 190), "needsDirector": (255, 190, 48), "rejected": (255, 60, 180)}[entry["status"]]
        draw.rounded_rectangle([ox, oy, ox + cell - 12, oy + cell - 12], radius=12, fill=(9, 34, 42), outline=color, width=2)
        draw.text((ox + 12, oy + 10), f"{idx+1} {entry['id']} — {entry['status']}", font=f_title, fill=color)
        cx, cy = entry["center"]["x"] // 2, entry["center"]["y"] // 2
        cw, ch = 118, 82
        g2crop = reference.crop((max(0, cx - cw), max(0, cy - ch), min(half_w, cx + cw), min(half_h, cy + ch))).resize((168, 112), Image.LANCZOS)
        bx, by = entry["center"]["x"], entry["center"]["y"]
        bcrop = candidate.crop((max(0, bx - cw * 2), max(0, by - ch * 2), min(CANVAS_W, bx + cw * 2), min(CANVAS_H, by + ch * 2))).resize((168, 112), Image.LANCZOS)
        draw.text((ox + 14, oy + label_h + 4), "v9", font=f_small, fill=(210, 230, 228))
        draw.text((ox + 192, oy + label_h + 4), "G2 ref", font=f_small, fill=(210, 230, 228))
        board.paste(bcrop, (ox + 14, oy + label_h + 28))
        board.paste(g2crop, (ox + 192, oy + label_h + 28))
        note = entry["notes"]
        words = note.split()
        lines, line = [], ""
        for word in words:
            if len(line + " " + word) > 48:
                lines.append(line)
                line = word
            else:
                line = (line + " " + word).strip()
        if line:
            lines.append(line)
        for li, text in enumerate(lines[:6]):
            draw.text((ox + 14, oy + 188 + li * 20), text, font=f_small, fill=(205, 222, 220))
    for idx in range(len(entries), 9):
        col, row = idx % 3, idx // 3
        ox, oy = 20 + col * cell, 20 + row * cell
        draw.rounded_rectangle([ox, oy, ox + cell - 12, oy + cell - 12], radius=12, fill=(7, 28, 34), outline=(50, 90, 96), width=1)
        if idx == 6:
            draw.text((ox + 16, oy + 16), "Legenda", font=f_title, fill=(220, 240, 238))
            draw.text((ox + 16, oy + 52), "Confronto crop equivalente v9/G2.", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 76), "G2 non è pixel-preserving: il crop", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 100), "mostra direzione, non verità metrica.", font=f_small, fill=(205, 222, 220))
        elif idx == 7:
            draw.text((ox + 16, oy + 16), "Validazione", font=f_title, fill=(220, 240, 238))
            draw.text((ox + 16, oy + 52), "Approved/proposed: centri in mare, fuori foreground,", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 76), "latentCandidate count = 1. Coordinate", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 100), "authored, non convertite da G2.", font=f_small, fill=(205, 222, 220))
        else:
            draw.text((ox + 16, oy + 16), "Decisione richiesta", font=f_title, fill=(220, 240, 238))
            draw.text((ox + 16, oy + 52), "Gate Director: 1/2/3 approvati, 4 reject.", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 76), "Open question: mare est piatto/artifact backing;", font=f_small, fill=(205, 222, 220))
            draw.text((ox + 16, oy + 100), "ridurre comunque salienza di 3 in produzione.", font=f_small, fill=(205, 222, 220))
    board.save(out_path, quality=95)


def enrich_entries(mask_report_path: Path | None) -> dict | None:
    """Attach T4 measured production data (footprint, maskPolicy, hashes) to approved entries."""
    if mask_report_path is None or not mask_report_path.exists():
        return None
    report = json.loads(mask_report_path.read_text())
    components = {
        (comp.get("sourcePlacementId") or comp.get("placementId")): comp
        for comp in report.get("components", [])
    }
    reef_layer_sha = report.get("inputs", {}).get("reefLayer", {}).get("sha256")
    composite_sha = report.get("inputs", {}).get("composite", {}).get("sha256")
    missing = []
    for entry in ENTRIES:
        if entry["status"] != "approved":
            continue
        comp = components.get(entry["id"])
        if comp is None:
            missing.append(entry["id"])
            continue
        entry["maskPolicy"] = comp["maskPolicy"]
        entry["production"] = {
            "sourcePlacementId": entry["id"],
            "footprint": {
                "solidPixels": comp["solidPixels"],
                "solidThreshold": comp["solidThreshold"],
                "bbox": comp["bbox"],
                "centroid": comp["centroid"],
            },
            "hashes": {k: v for k, v in {"reefLayer": reef_layer_sha, "composite": composite_sha}.items() if v},
        }
    return {
        "maskReport": {"path": str(mask_report_path.relative_to(ROOT)), "sha256": sha256(mask_report_path)},
        "missingApprovedIds": missing,
    }


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    parser.add_argument(
        "--mask-report",
        type=Path,
        default=ROOT / ".mw/specs/mappa2-apron/open-sea-reefs/masks-proposed/mask-proposals-report.json",
        help="T4 mask-proposals report providing measured footprint/maskPolicy/hashes for approved entries",
    )
    args = parser.parse_args()
    out_dir = args.out_dir
    out_dir.mkdir(parents=True, exist_ok=True)

    candidate_path = CANDIDATE_DIR / "candidate.png"
    land_path = CANDIDATE_DIR / "land-out.png"
    candidate = Image.open(candidate_path).convert("RGB")
    reference = Image.open(REFERENCE).convert("RGB")
    land = np.array(Image.open(land_path).convert("L"))
    if candidate.size != (CANVAS_W, CANVAS_H) or land.shape != (CANVAS_H, CANVAS_W):
        raise SystemExit("candidate/land canvas mismatch")

    mask_report = args.mask_report if args.mask_report.is_absolute() else ROOT / args.mask_report
    provenance = enrich_entries(mask_report)
    validation = validate_entries(land)
    catalog = {
        "schema": "open-sea-reefs-placement/v2",
        "canvas": {"width": CANVAS_W, "height": CANVAS_H, "space": "world_pixels", "origin": "top_left"},
        "vocabulary": {
            "status": ["proposed", "needsDirector", "approved", "rejected"],
            "class": ["decorativeReef", "latentCandidate", "obstacle"],
            "maskPolicy": ["solidObstacle", "foamOnly", "visualOnly"],
        },
        "inputs": {
            "candidate": {"path": str(candidate_path.relative_to(ROOT)), "sha256": sha256(candidate_path), "expectedSha256": EXPECTED_SHA["candidate"]},
            "referenceG2": {"path": str(REFERENCE.relative_to(ROOT)), "sha256": sha256(REFERENCE), "expectedSha256": EXPECTED_SHA["referenceG2"]},
            "landMask": {"path": str(land_path.relative_to(ROOT)), "sha256": sha256(land_path)},
        },
        "method": "G2 qualitative prior + authored world-pixel placement; no metric conversion assumed",
        "directorGate": DIRECTOR_GATE,
        "constraints": {
            "maxLatentCandidates": 1,
            "foregroundY": FOREGROUND_Y,
            "northSkyReserved": True,
            "noBakedShips": True,
        },
        "entries": ENTRIES,
        "validation": validation,
        "productionProvenance": provenance,
        "consumption": "Geography/obstacle/latentCandidate records only: no POI/runtime/UI keys, no activation, no labels. Consuming this contract for gameplay requires a separate plan.",
    }
    catalog_path = out_dir / "placement-catalog.json"
    catalog_path.write_text(json.dumps(catalog, indent=2, ensure_ascii=False) + "\n")
    draw_annotated(candidate, out_dir / "placement-annotated-full.png")
    crop_pair_board(candidate, reference, out_dir / "placement-detail-board-3x3.png")
    print(json.dumps({"outDir": str(out_dir), "catalog": str(catalog_path), "validation": validation}, indent=2))
    return 0 if validation["latentCountPass"] and validation["allProposedInsideSea"] else 1


if __name__ == "__main__":
    raise SystemExit(main())

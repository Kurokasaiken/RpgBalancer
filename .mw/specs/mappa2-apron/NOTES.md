# MAPPA2 apron — note e reference approvate

## Approved references

### 2026-11-27 — open sea G2 reef/scogli

- **Ruling Director:** selezione esplicita `G2 reef/scogli` nella visual fork Gemini R-394.
- **Reference artifact:** `.mw/specs/mappa2-apron/refs/ref-open-sea-g2-reef.png` sha256 `f5cbb1f1b82e1f3decb9b4fd9147103b00ae8f6a1ead1a31a593f2963f2cc69e`.
- **Recipe/prompt:** `.mw/specs/mappa2-apron/refs/ref-open-sea-g2-reef-prompt.txt` sha256 `751f937bae82ee3956357201747d5ecff319cd2abe678091202f9ace827c62d9`; driver `scripts/plan135/gemini-image-gen.mjs`; input candidate v9 sha256 `6e5c1767f79016195eb394a4a0e1a17e9e9cb02e4d70370ddf4e1261a5da697d`.
- **Significato vincolante:** reference di direction per costellare il mare aperto con reef/scogli naturalmente integrati. Non è asset production-ready né patch applicabile: le immagini Gemini non sono pixel-preserving.
- **Vincoli ancora attivi:** v39 — sparsezza, gerarchia, nessun falso affordance; nessuna nave cotta; nessuna modifica a maschere/rotte/POI senza produzione pianificata e ruling.

## 2026-11-28 — PLAN-139 T5: data contract v2

`placement-catalog.json` è ora `open-sea-reefs-placement/v2`: vocabolario chiuso (`class`, `status`, `maskPolicy`), i 3 frammenti approved portano `production` {sourcePlacementId, footprint misurato T4, hashes reefLayer/composite} e `maskPolicy: solidObstacle`. Manifest `v12manual-input` a `open-sea-reefs-build/v2` (`sourcePlacementId`, `class`). Schema validator `scripts/plan135/validate-open-sea-placement-schema.py` + test red-first `tests/unit/plan135/openSeaPlacementSchema.test.ts` (7/7 PASS). Nessun `open-sea-landmarks.json`: nessun consumatore ancora — duplicare il catalogo in un secondo formato è YAGNI vietato dal task. Uso gameplay = piano separato.

"""Configurable hybrid matching engine.

Combines three signals:

  * text similarity   — cosine of Sentence-Transformers embeddings
                        (falls back to lexical token overlap when absent)
  * image similarity  — cosine of CLIP embeddings
  * attribute score   — structured comparison of category/brand/color/shape/
                        location/date, used as a reranking signal

The modality blend degrades gracefully: if one modality is missing it is not
weighted as zero but replaced, and a category gate prevents visually-coloured
but unrelated items from scoring highly.
"""
from __future__ import annotations

import datetime as _dt
import math
import re
from typing import Any, Optional

from app.config import get_settings

_TOKEN_RX = re.compile(r"[^\w\s]", re.UNICODE)


def _norm(value: Any) -> str:
    return _TOKEN_RX.sub(" ", str(value or "").lower().strip())


def _tokens(value: Any) -> set[str]:
    return {t for t in _norm(value).split() if t}


def _fuzzy(a: Any, b: Any) -> float:
    """Token-overlap similarity in 0..1 with a partial-substring bonus."""
    ta, tb = _tokens(a), _tokens(b)
    if not ta or not tb:
        return 0.0
    inter = ta & tb
    hits = float(len(inter))
    for x in ta - inter:
        for y in tb:
            if len(x) >= 3 and len(y) >= 3 and (x in y or y in x):
                hits += 0.6
                break
    return min(1.0, hits / len(ta))


def _cosine(a: Optional[list[float]], b: Optional[list[float]]) -> Optional[float]:
    if not a or not b or len(a) != len(b):
        return None
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(x * x for x in b))
    if na == 0 or nb == 0:
        return None
    # Normalise cosine [-1,1] → [0,1]
    return max(0.0, min(1.0, (dot / (na * nb) + 1.0) / 2.0))


def _lexical_similarity(source: dict, cand: dict) -> float:
    src_text = " ".join(
        str(source.get(k, "")) for k in ("title", "description", "category", "brand", "color", "shape", "distinguishing_marks")
    )
    cand_text = " ".join(
        str(cand.get(k, "")) for k in ("title", "description", "category", "brand", "color", "shape", "distinguishing_marks")
    )
    return _fuzzy(src_text, cand_text)


def _date_proximity(a: Optional[str], b: Optional[str]) -> float:
    if not a or not b:
        return 0.4
    try:
        da = _dt.datetime.fromisoformat(a.replace("Z", "+00:00"))
        db = _dt.datetime.fromisoformat(b.replace("Z", "+00:00"))
    except ValueError:
        return 0.4
    days = abs((da - db).total_seconds()) / 86400
    if days <= 1:
        return 1.0
    if days <= 3:
        return 0.88
    if days <= 7:
        return 0.72
    if days <= 14:
        return 0.52
    if days <= 30:
        return 0.30
    return 0.1


def _attribute_score(source: dict, cand: dict) -> tuple[float, dict, list[str]]:
    ai_s = source.get("ai_attributes") or {}
    ai_c = cand.get("ai_attributes") or {}

    cat_s = str(source.get("category") or ai_s.get("category") or "")
    cat_c = str(cand.get("category") or ai_c.get("category") or "")
    category = 1.0 if cat_s and cat_s.lower() == cat_c.lower() else (0.2 if cat_s and cat_c else 0.5)

    color_s = source.get("color") or ai_s.get("color") or ""
    color_c = cand.get("color") or ai_c.get("color") or ""
    color = _fuzzy(color_s, color_c) if (color_s or color_c) else 0.5

    brand_s = source.get("brand") or ai_s.get("brand") or ""
    brand_c = cand.get("brand") or ai_c.get("brand") or ""
    brand = _fuzzy(brand_s, brand_c) if (brand_s or brand_c) else 0.5

    shape_s = source.get("shape") or ai_s.get("shape") or ""
    shape_c = cand.get("shape") or ai_c.get("shape") or ""
    shape = _fuzzy(shape_s, shape_c) if (shape_s or shape_c) else 0.5

    loc = max(
        _fuzzy(source.get("location"), cand.get("location")),
        _fuzzy(source.get("building"), cand.get("building")),
    )
    if not (source.get("location") or source.get("building")) or not (
        cand.get("location") or cand.get("building")
    ):
        loc = 0.4

    date = _date_proximity(source.get("date"), cand.get("date"))

    components = {
        "category": (category, 0.30),
        "color": (color, 0.20),
        "brand": (brand, 0.15),
        "shape": (shape, 0.10),
        "location": (loc, 0.15),
        "date": (date, 0.10),
    }
    score = sum(value * weight for value, weight in components.values())

    matched: list[str] = []
    if category >= 0.99:
        matched.append("category")
    if color >= 0.75:
        matched.append("color")
    if brand >= 0.8:
        matched.append("brand")
    if shape >= 0.75:
        matched.append("shape")
    if loc >= 0.6:
        matched.append("location")
    if date >= 0.7:
        matched.append("date")

    return score, {k: round(v[0], 3) for k, v in components.items()}, matched


def _blend_modalities(text_sim: Optional[float], image_sim: Optional[float], lexical: float, settings) -> tuple[float, dict]:
    wt, wi = settings.weight_text, settings.weight_image
    if text_sim is not None and image_sim is not None:
        sim = (wt * text_sim + wi * image_sim) / (wt + wi)
        mode = "text+image"
    elif text_sim is not None:
        sim, mode = text_sim, "text-only"
    elif image_sim is not None:
        sim, mode = image_sim * 0.95, "image-only"
    else:
        sim, mode = lexical, "lexical-fallback"
    return sim, {"mode": mode, "text_weight": wt, "image_weight": wi}


def _reason(source: dict, cand: dict, matched: list[str], scores: dict, mode: str) -> str:
    parts: list[str] = []
    if scores["image_score"] >= 70:
        parts.append("highly similar photos")
    if scores["text_score"] >= 65:
        parts.append("very similar descriptions")
    if "color" in matched and source.get("color"):
        parts.append(f"matching {source.get('color')} color")
    if "brand" in matched and source.get("brand"):
        parts.append(f"{source.get('brand')} brand")
    if "category" in matched and source.get("category"):
        parts.append(f"same category ({source.get('category')})")
    if "location" in matched:
        parts.append("close locations")
    if "date" in matched:
        parts.append("close dates")

    if not parts:
        return "Partial similarity across description and attributes — needs manual review."
    last = parts.pop()
    return f"Matched on {', '.join(parts) + ' and ' if parts else ''}{last}."


def score_candidates(source: dict, candidates: list[dict]) -> list[dict]:
    """Scores and ranks candidate items against the source item."""
    settings = get_settings()
    results: list[dict] = []

    src_text_emb = source.get("text_embedding")
    src_img_emb = source.get("image_embedding")

    for cand in candidates:
        text_sim = _cosine(src_text_emb, cand.get("text_embedding"))
        image_sim = _cosine(src_img_emb, cand.get("image_embedding"))
        lexical = _lexical_similarity(source, cand)

        sim, blend_meta = _blend_modalities(text_sim, image_sim, lexical, settings)
        attr_score, attr_parts, matched = _attribute_score(source, cand)

        # Rerank by structured attributes.
        wa = settings.weight_attribute
        blended = sim * (1 - wa) + attr_score * wa

        # Category gate: strongly discount cross-category matches so colour
        # similarity alone cannot produce a false positive.
        cat_gate = 1.0
        if attr_parts["category"] <= 0.2:
            cat_gate = 0.55
        blended *= cat_gate

        final01 = max(0.0, min(1.0, blended))
        score = int(round(final01 * 100))

        text_pct = int(round((text_sim if text_sim is not None else lexical) * 100))
        image_pct = int(round((image_sim or 0.0) * 100))
        attr_pct = int(round(attr_score * 100))

        breakdown = {
            **blend_meta,
            "categoryGate": cat_gate,
            "attributes": attr_parts,
        }
        scores = {"text_score": text_pct, "image_score": image_pct, "attribute_score": attr_pct}

        results.append(
            {
                "item_id": cand.get("id"),
                "score": score,
                "text_score": text_pct,
                "image_score": image_pct,
                "attribute_score": attr_pct,
                "breakdown": breakdown,
                "matched_attributes": matched,
                "reason": _reason(source, cand, matched, scores, blend_meta["mode"]),
            }
        )

    results.sort(key=lambda r: r["score"], reverse=True)
    return results

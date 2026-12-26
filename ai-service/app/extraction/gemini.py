"""Attribute extraction via Google Gemini with a deterministic heuristic fallback.

Gemini output is treated as *assistive metadata only* — it never overwrites the
user's original fields. Responses are validated before use.
"""
from __future__ import annotations

import json
import logging
import re
from typing import Any

from app.config import get_settings

logger = logging.getLogger("ai.extraction")

_gemini_ready = False
_gemini_error = ""

EXTRACTION_PROMPT = """You are a precise Lost & Found data extractor for a university campus.
Extract structured attributes from the item report below.

Return ONLY a JSON object with these keys:
{
  "item_type": "generic noun, e.g. Backpack, Wallet, Laptop, Water Bottle, Earbuds, Keys",
  "brand": "if known, else empty string",
  "color": "dominant color, be specific e.g. Navy Blue",
  "material": "if identifiable, else empty string",
  "shape": "if identifiable, else empty string",
  "special_marks": "unique marks, scratches, stickers, engravings",
  "category": "one of: Electronics, Bags, Accessories, ID Cards, Keys, Books, Stationery, Clothing, Other",
  "contents": ["list", "of", "items", "inside", "if", "any"],
  "synonyms": ["equivalent", "terms"],
  "ocr_text": "any readable text visible in an attached image, else empty string",
  "vision_summary": "one concise sentence describing the item"
}
Do NOT wrap the JSON in markdown. Do NOT invent facts that are not present."""


def init_gemini() -> None:
    global _gemini_ready, _gemini_error
    settings = get_settings()
    if not settings.google_api_key:
        _gemini_error = "GOOGLE_API_KEY not configured"
        return
    try:
        import google.generativeai as genai  # noqa: WPS433

        genai.configure(api_key=settings.google_api_key)
        _gemini_ready = True
    except Exception as exc:  # noqa: BLE001
        _gemini_ready = False
        _gemini_error = f"gemini unavailable: {exc}"
        logger.warning("Could not initialise Gemini: %s", exc)


def is_ready() -> bool:
    return _gemini_ready


def _heuristic_extract(payload: dict[str, Any]) -> dict[str, Any]:
    """Regex/rule-based fallback used when Gemini is unavailable."""
    text = " ".join(
        str(payload.get(k, "")) for k in ("title", "description", "brand", "color", "shape", "distinguishing_marks")
    )
    low = text.lower()

    colors = re.findall(
        r"\b(black|white|red|blue|green|yellow|orange|purple|pink|brown|grey|gray|silver|gold|beige|navy|maroon|cream)\b",
        low,
    )
    brands = re.findall(
        r"\b(wildcraft|dell|apple|hp|lenovo|asus|acer|samsung|sony|nike|adidas|puma|reebok|contigo|stanley|levis|titan|fossil)\b",
        low,
    )
    types = re.findall(
        r"\b(backpack|bag|wallet|purse|laptop|phone|bottle|flask|earbuds|earphones|headphones|notebook|diary|keys|umbrella|watch|glasses|sunglasses|charger|powerbank)\b",
        low,
    )

    return {
        "item_type": types[0].capitalize() if types else "",
        "brand": brands[0].capitalize() if brands else payload.get("brand", ""),
        "color": colors[0].capitalize() if colors else payload.get("color", ""),
        "material": "",
        "shape": payload.get("shape", ""),
        "special_marks": payload.get("distinguishing_marks", ""),
        "category": payload.get("category", "") or "Other",
        "contents": [],
        "synonyms": [],
        "ocr_text": "",
        "vision_summary": (payload.get("description") or "")[:160],
    }


def extract_attributes(payload: dict[str, Any], image_urls: list[str] | None = None) -> dict[str, Any]:
    """Returns {attributes, ocr_text, vision_summary, source}."""
    if not _gemini_ready:
        return {"attributes": _heuristic_extract(payload), "ocr_text": "", "vision_summary": _heuristic_extract(payload).get("vision_summary", ""), "source": "heuristic"}

    settings = get_settings()
    user_block = json.dumps(payload, ensure_ascii=False)

    try:
        import google.generativeai as genai  # noqa: WPS433

        model = genai.GenerativeModel(
            settings.gemini_model,
            generation_config={"response_mime_type": "application/json", "temperature": 0.1, "max_output_tokens": 1024},
        )

        parts: list[Any] = [EXTRACTION_PROMPT, f"ITEM REPORT:\n{user_block}"]
        for url in (image_urls or [])[:2]:
            try:
                import httpx  # noqa: WPS433

                with httpx.Client(timeout=15.0, follow_redirects=True) as client:
                    resp = client.get(url)
                    resp.raise_for_status()
                mime = resp.headers.get("content-type", "image/jpeg")
                parts.append({"mime_type": mime, "data": resp.content})
            except Exception as exc:  # noqa: BLE001
                logger.warning("Skipping image for extraction (%s): %s", url, exc)

        response = model.generate_content(parts)
        raw = (response.text or "").strip()
        raw = re.sub(r"^```(json)?|```$", "", raw, flags=re.MULTILINE).strip()
        data = json.loads(raw)

        attributes = {
            "item_type": str(data.get("item_type", "")),
            "brand": str(data.get("brand", "")),
            "color": str(data.get("color", "")),
            "material": str(data.get("material", "")),
            "shape": str(data.get("shape", "")),
            "special_marks": str(data.get("special_marks", "")),
            "category": str(data.get("category", "")) or payload.get("category", "Other"),
            "contents": [str(c) for c in (data.get("contents") or [])][:10],
            "synonyms": [str(s) for s in (data.get("synonyms") or [])][:10],
        }
        return {
            "attributes": attributes,
            "ocr_text": str(data.get("ocr_text", "")),
            "vision_summary": str(data.get("vision_summary", ""))[:320],
            "source": "gemini",
        }
    except Exception as exc:  # noqa: BLE001
        logger.warning("Gemini extraction failed, using heuristic: %s", exc)
        heur = _heuristic_extract(payload)
        return {"attributes": heur, "ocr_text": "", "vision_summary": heur.get("vision_summary", ""), "source": "heuristic"}


VISUAL_COMPARE_PROMPT = """You are an expert visual comparison assistant for a university Lost & Found system.
You are given TWO images of items. Decide whether they show the SAME PHYSICAL OBJECT
(or identical brand/model/colour/condition items).

Scoring guide for same_object_score (0-100):
- 0-15: clearly different objects
- 20-40: same category but different colour/brand/size
- 45-65: same type + colour, minor differences
- 70-85: appears to be the same object (brand, colour, shape, layout match)
- 88-100: definitively the same object (unique marks/stickers/scratches/contents match)

Ignore background, lighting, angle and framing. Weight visible text (logos, nametags) heavily.
Return ONLY JSON with keys: same_object_score (int), same_type (bool), same_color (bool),
same_brand (bool), shared_marks (string array, max 4), reason_phrase (string, max 200)."""


def compare_images(source_image_url: str, candidate_image_url: str) -> dict[str, Any]:
    """Gemini image-to-image comparison. Returns a neutral result when Gemini is
    unavailable so the caller never has to special-case it."""
    neutral = {
        "same_object_score": 0,
        "same_type": False,
        "same_color": False,
        "same_brand": False,
        "shared_marks": [],
        "reason_phrase": "",
    }
    if not _gemini_ready or not source_image_url or not candidate_image_url:
        return neutral

    settings = get_settings()
    try:
        import httpx  # noqa: WPS433
        import google.generativeai as genai  # noqa: WPS433

        def _fetch(url: str) -> tuple[str, bytes]:
            with httpx.Client(timeout=15.0, follow_redirects=True) as client:
                resp = client.get(url)
                resp.raise_for_status()
                return resp.headers.get("content-type", "image/jpeg"), resp.content

        mime_a, bytes_a = _fetch(source_image_url)
        mime_b, bytes_b = _fetch(candidate_image_url)

        model = genai.GenerativeModel(
            settings.gemini_model,
            generation_config={"response_mime_type": "application/json", "temperature": 0.1, "max_output_tokens": 512},
        )
        response = model.generate_content(
            [
                VISUAL_COMPARE_PROMPT,
                "Image 1:",
                {"mime_type": mime_a, "data": bytes_a},
                "Image 2:",
                {"mime_type": mime_b, "data": bytes_b},
            ]
        )
        raw = re.sub(r"^```(json)?|```$", "", (response.text or "").strip(), flags=re.MULTILINE).strip()
        data = json.loads(raw)
        return {
            "same_object_score": int(data.get("same_object_score", 0)),
            "same_type": bool(data.get("same_type", False)),
            "same_color": bool(data.get("same_color", False)),
            "same_brand": bool(data.get("same_brand", False)),
            "shared_marks": [str(m) for m in (data.get("shared_marks") or [])][:4],
            "reason_phrase": str(data.get("reason_phrase", ""))[:200],
        }
    except Exception as exc:  # noqa: BLE001
        logger.warning("Visual comparison failed: %s", exc)
        return neutral

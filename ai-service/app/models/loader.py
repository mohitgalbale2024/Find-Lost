"""Singleton model loader.

Loads the Sentence-Transformers text encoder and the CLIP vision encoder once
on startup (or lazily on first use). Import failures are tolerated so the
service still starts — endpoints that need a missing model return a clear 503
instead of crashing the whole service.
"""
from __future__ import annotations

import logging
import threading
from typing import Optional

from app.config import get_settings

logger = logging.getLogger("ai.models")

_lock = threading.Lock()

_text_model = None
_clip_model = None
_clip_processor = None
_text_ready = False
_clip_ready = False
_last_error = ""


def _load_text_model() -> None:
    global _text_model, _text_ready, _last_error
    settings = get_settings()
    try:
        from sentence_transformers import SentenceTransformer  # noqa: WPS433

        _text_model = SentenceTransformer(settings.text_model_name)
        _text_ready = True
        logger.info("Loaded text embedding model: %s", settings.text_model_name)
    except Exception as exc:  # pragma: no cover - environment dependent
        _text_ready = False
        _last_error = f"text model unavailable: {exc}"
        logger.warning("Could not load text model: %s", exc)


def _load_clip_model() -> None:
    global _clip_model, _clip_processor, _clip_ready, _last_error
    settings = get_settings()
    try:
        from transformers import CLIPModel, CLIPProcessor  # noqa: WPS433

        _clip_model = CLIPModel.from_pretrained(settings.clip_model_name)
        _clip_model.eval()
        _clip_processor = CLIPProcessor.from_pretrained(settings.clip_model_name)
        _clip_ready = True
        logger.info("Loaded CLIP model: %s", settings.clip_model_name)
    except Exception as exc:  # pragma: no cover - environment dependent
        _clip_ready = False
        _last_error = f"clip model unavailable: {exc}"
        logger.warning("Could not load CLIP model: %s", exc)


def preload() -> None:
    """Load both models. Called on startup when PRELOAD_MODELS=true."""
    with _lock:
        if not _text_ready:
            _load_text_model()
        if not _clip_ready:
            _load_clip_model()


def ensure_text_model():
    if not _text_ready:
        with _lock:
            if not _text_ready:
                _load_text_model()
    return _text_model


def ensure_clip_model():
    global _clip_processor
    if not _clip_ready:
        with _lock:
            if not _clip_ready:
                _load_clip_model()
    return _clip_model, _clip_processor


def status() -> dict:
    return {
        "text_model_ready": _text_ready,
        "clip_model_ready": _clip_ready,
        "detail": _last_error,
    }


def get_text_model() -> Optional[object]:
    return _text_model if _text_ready else None

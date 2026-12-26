"""Semantic text embeddings using Sentence-Transformers (all-MiniLM-L6-v2)."""
from __future__ import annotations

import numpy as np
from fastapi import HTTPException, status

from app.config import get_settings
from app.models import loader


def _normalise(vec: np.ndarray) -> list[float]:
    norm = np.linalg.norm(vec)
    if norm == 0:
        return vec.tolist()
    return (vec / norm).tolist()


def embed_text(text: str) -> list[float]:
    """Returns a normalised 384-d embedding for the given text."""
    settings = get_settings()
    text = (text or "").strip()
    if not text:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Text is required")

    model = loader.ensure_text_model()
    if model is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Text embedding model is not available. Install torch + sentence-transformers.",
        )

    vec = model.encode(text, normalize_embeddings=True, convert_to_numpy=True)
    embedding = _normalise(np.asarray(vec, dtype=np.float32))
    if len(embedding) != settings.text_embedding_dim:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected embedding dimension {len(embedding)} (expected {settings.text_embedding_dim})",
        )
    return embedding

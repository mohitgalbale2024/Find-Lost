"""Visual embeddings using CLIP (openai/clip-vit-base-patch32 → 512-d)."""
from __future__ import annotations

import base64
import io

import httpx
import numpy as np
from fastapi import HTTPException, status
from PIL import Image

from app.config import get_settings
from app.models import loader


def _load_image_bytes(image_url: str, image_base64: str | None) -> bytes:
    settings = get_settings()
    if image_base64:
        try:
            raw = image_base64.split(",")[-1]
            return base64.b64decode(raw)
        except Exception as exc:  # noqa: BLE001
            raise HTTPException(status_code=422, detail=f"Invalid base64 image: {exc}") from exc

    if not image_url:
        raise HTTPException(status_code=422, detail="image_url is required")

    try:
        with httpx.Client(timeout=15.0, follow_redirects=True) as client:
            resp = client.get(image_url)
            resp.raise_for_status()
            data = resp.content
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Could not fetch image: {exc}") from exc

    if len(data) > settings.max_image_bytes:
        raise HTTPException(status_code=413, detail="Image exceeds maximum allowed size")
    return data


def embed_image(image_url: str, image_base64: str | None = None) -> list[float]:
    """Returns a normalised 512-d CLIP image embedding."""
    import torch  # imported lazily so the service can start without torch installed

    settings = get_settings()
    model, processor = loader.ensure_clip_model()
    if model is None or processor is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="CLIP model is not available. Install torch + transformers.",
        )

    raw = _load_image_bytes(image_url, image_base64)
    try:
        image = Image.open(io.BytesIO(raw)).convert("RGB")
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=422, detail=f"Unreadable image: {exc}") from exc

    inputs = processor(images=image, return_tensors="pt")
    with torch.no_grad():
        features = model.get_image_features(**inputs)

    vec = features[0].cpu().numpy().astype(np.float32)
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm

    embedding = vec.tolist()
    if len(embedding) != settings.image_embedding_dim:
        raise HTTPException(
            status_code=500,
            detail=f"Unexpected image embedding dimension {len(embedding)} (expected {settings.image_embedding_dim})",
        )
    return embedding

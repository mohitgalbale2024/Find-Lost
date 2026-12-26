"""Atlas Vector Search index definitions and helpers.

The *actual* vector queries run in the Express backend (which holds the Mongo
connection). This module owns the canonical index definitions so they live in
one place, and exposes them via an API endpoint for setup/documentation.
"""
from __future__ import annotations

from app.config import get_settings


def index_definitions() -> list[dict]:
    """Returns the Atlas Vector Search index definitions that must be created
    on the `items` collection (one per modality)."""
    settings = get_settings()
    return [
        {
            "name": "item_text_vector",
            "type": "vectorSearch",
            "definition": {
                "fields": [
                    {
                        "type": "vector",
                        "path": "textEmbedding",
                        "numDimensions": settings.text_embedding_dim,
                        "similarity": "cosine",
                    },
                    {"type": "filter", "path": "type"},
                    {"type": "filter", "path": "status"},
                    {"type": "filter", "path": "category"},
                ]
            },
        },
        {
            "name": "item_image_vector",
            "type": "vectorSearch",
            "definition": {
                "fields": [
                    {
                        "type": "vector",
                        "path": "imageEmbedding",
                        "numDimensions": settings.image_embedding_dim,
                        "similarity": "cosine",
                    },
                    {"type": "filter", "path": "type"},
                    {"type": "filter", "path": "status"},
                    {"type": "filter", "path": "category"},
                ]
            },
        },
    ]

"""Pydantic request/response schemas for the AI service."""
from typing import Any, Optional

from pydantic import BaseModel, Field


class TextEmbeddingRequest(BaseModel):
    text: str = Field(min_length=1, max_length=8000)


class EmbeddingResponse(BaseModel):
    embedding: list[float]
    dim: int
    model: str


class ImageEmbeddingRequest(BaseModel):
    image_url: str
    # Optional inline base64 fallback when the URL is not publicly reachable
    image_base64: Optional[str] = None


class AttributeExtractionRequest(BaseModel):
    title: str = ""
    description: str = ""
    category: str = ""
    brand: str = ""
    color: str = ""
    shape: str = ""
    distinguishing_marks: str = ""
    image_urls: list[str] = Field(default_factory=list)


class AttributeExtractionResponse(BaseModel):
    attributes: dict[str, Any]
    ocr_text: str = ""
    vision_summary: str = ""
    source: str = "gemini"  # "gemini" | "heuristic"


class ItemPayload(BaseModel):
    id: str
    type: str
    title: str = ""
    description: str = ""
    category: str = ""
    brand: str = ""
    color: str = ""
    shape: str = ""
    distinguishing_marks: str = ""
    location: str = ""
    building: str = ""
    date: Optional[str] = None
    ai_attributes: dict[str, Any] = Field(default_factory=dict)
    ocr_text: str = ""
    has_image: bool = False
    text_embedding: Optional[list[float]] = None
    image_embedding: Optional[list[float]] = None


class RankRequest(BaseModel):
    source: ItemPayload
    candidates: list[ItemPayload]


class MatchScore(BaseModel):
    item_id: str
    score: int
    text_score: int
    image_score: int
    attribute_score: int
    breakdown: dict[str, Any]
    matched_attributes: list[str]
    reason: str


class RankResponse(BaseModel):
    matches: list[MatchScore]


class VisualCompareItem(BaseModel):
    id: str


class VisualCompareRequest(BaseModel):
    source_image_url: str
    candidate_image_url: str


class VisualCompareResponse(BaseModel):
    same_object_score: int
    same_type: bool = False
    same_color: bool = False
    same_brand: bool = False
    shared_marks: list[str] = Field(default_factory=list)
    reason_phrase: str = ""


class HealthResponse(BaseModel):
    status: str
    text_model_ready: bool
    clip_model_ready: bool
    gemini_ready: bool
    detail: str = ""

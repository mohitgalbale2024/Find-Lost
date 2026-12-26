"""Find Lost AI — FastAPI AI/ML microservice.

Endpoints (all require X-Internal-Token when configured):
  GET  /health
  POST /extract/attributes
  POST /embeddings/text
  POST /embeddings/image
  POST /matching/rank
  POST /matching/visual-compare
  GET  /vector-search/indexes
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI

from app.config import get_settings
from app.embeddings.text import embed_text
from app.embeddings.image import embed_image
from app.extraction import gemini as gemini_extract
from app.matching.scorer import score_candidates
from app.models import loader
from app.schemas.models import (
    AttributeExtractionRequest,
    AttributeExtractionResponse,
    EmbeddingResponse,
    HealthResponse,
    ImageEmbeddingRequest,
    RankRequest,
    RankResponse,
    TextEmbeddingRequest,
    VisualCompareRequest,
    VisualCompareResponse,
)
from app.security import require_internal_token
from app.vector_search.indexes import index_definitions

logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
logger = logging.getLogger("ai")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    logger.info("Starting AI service (preload_models=%s)", settings.preload_models)
    gemini_extract.init_gemini()
    if settings.preload_models:
        loader.preload()
    yield
    logger.info("Shutting down AI service")


app = FastAPI(title="Find Lost AI — AI Service", version="1.0.0", lifespan=lifespan)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    st = loader.status()
    return HealthResponse(
        status="ok",
        text_model_ready=st["text_model_ready"],
        clip_model_ready=st["clip_model_ready"],
        gemini_ready=gemini_extract.is_ready(),
        detail=st["detail"],
    )


@app.post("/embeddings/text", response_model=EmbeddingResponse, dependencies=[Depends(require_internal_token)])
async def text_embedding(req: TextEmbeddingRequest) -> EmbeddingResponse:
    settings = get_settings()
    embedding = embed_text(req.text)
    return EmbeddingResponse(embedding=embedding, dim=len(embedding), model=settings.text_model_name)


@app.post("/embeddings/image", response_model=EmbeddingResponse, dependencies=[Depends(require_internal_token)])
async def image_embedding(req: ImageEmbeddingRequest) -> EmbeddingResponse:
    settings = get_settings()
    embedding = embed_image(req.image_url, req.image_base64)
    return EmbeddingResponse(embedding=embedding, dim=len(embedding), model=settings.clip_model_name)


@app.post("/extract/attributes", response_model=AttributeExtractionResponse, dependencies=[Depends(require_internal_token)])
async def extract_attributes(req: AttributeExtractionRequest) -> AttributeExtractionResponse:
    payload = req.model_dump(exclude={"image_urls"})
    result = gemini_extract.extract_attributes(payload, req.image_urls)
    return AttributeExtractionResponse(
        attributes=result["attributes"],
        ocr_text=result.get("ocr_text", ""),
        vision_summary=result.get("vision_summary", ""),
        source=result.get("source", "heuristic"),
    )


@app.post("/matching/rank", response_model=RankResponse, dependencies=[Depends(require_internal_token)])
async def rank(req: RankRequest) -> RankResponse:
    matches = score_candidates(req.source.model_dump(), [c.model_dump() for c in req.candidates])
    return RankResponse(matches=matches)


@app.post("/matching/visual-compare", response_model=VisualCompareResponse, dependencies=[Depends(require_internal_token)])
async def visual_compare(req: VisualCompareRequest) -> VisualCompareResponse:
    result = gemini_extract.compare_images(req.source_image_url, req.candidate_image_url)
    return VisualCompareResponse(**result)


@app.get("/vector-search/indexes", dependencies=[Depends(require_internal_token)])
async def vector_indexes() -> dict:
    return {"indexes": index_definitions()}

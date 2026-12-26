"""HTTP-level tests for the FastAPI app using an in-process TestClient.

Only endpoints that do not need the heavy ML models are exercised, so the suite
runs on any machine without torch/transformers installed.
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app

SOURCE = {
    "id": "src",
    "type": "lost",
    "title": "Navy blue backpack",
    "description": "Navy blue canvas backpack with a laptop sleeve",
    "category": "Bags",
    "color": "Navy Blue",
    "brand": "Samsonite",
    "location": "Central Library",
    "building": "Library",
    "date": "2026-01-15T00:00:00+00:00",
    "text_embedding": [1.0, 0.0, 0.0],
}

MATCHING_PAYLOAD = {
    "source": SOURCE,
    "candidates": [
        {**SOURCE, "id": "c-good", "type": "found", "text_embedding": [0.98, 0.05, 0.0]},
        {
            **SOURCE,
            "id": "c-bad",
            "type": "found",
            "title": "Wireless mouse",
            "description": "Black wireless mouse",
            "category": "Electronics",
            "color": "Black",
            "text_embedding": [0.0, 1.0, 0.0],
        },
    ],
}


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health_reports_service_status(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    for key in ("text_model_ready", "clip_model_ready", "gemini_ready"):
        assert key in body


def test_rank_returns_matches_ordered_by_score(client):
    res = client.post("/matching/rank", json=MATCHING_PAYLOAD)
    assert res.status_code == 200
    matches = res.json()["matches"]
    assert len(matches) == 2
    assert matches[0]["item_id"] == "c-good"
    assert matches[0]["score"] >= matches[1]["score"]
    for match in matches:
        assert 0 <= match["score"] <= 100
        assert match["reason"]


def test_rank_rejects_malformed_payload(client):
    res = client.post("/matching/rank", json={"source": {"id": "x"}})
    assert res.status_code == 422


def test_text_embedding_rejects_blank_text_without_loading_models(client):
    # The request is valid against the schema but blank after stripping, so the
    # endpoint returns 422 before touching the (possibly absent) model.
    res = client.post("/embeddings/text", json={"text": "   "})
    assert res.status_code == 422


def test_vector_index_definitions_are_exposed(client):
    res = client.get("/vector-search/indexes")
    assert res.status_code == 200
    assert "indexes" in res.json()


def test_internal_token_is_enforced_when_configured(client, monkeypatch):
    from app.config import get_settings

    monkeypatch.setenv("INTERNAL_TOKEN", "super-secret")
    get_settings.cache_clear()

    denied = client.post("/matching/rank", json=MATCHING_PAYLOAD)
    assert denied.status_code == 401

    allowed = client.post(
        "/matching/rank",
        json=MATCHING_PAYLOAD,
        headers={"X-Internal-Token": "super-secret"},
    )
    assert allowed.status_code == 200

"""Unit tests for the hybrid matching/scoring engine.

These tests exercise pure-Python logic only — they never require torch, CLIP or
Gemini, which is exactly how the scorer is designed to degrade.
"""
from app.matching.scorer import (
    _cosine,
    _date_proximity,
    _fuzzy,
    score_candidates,
)

BASE = {
    "id": "src",
    "type": "lost",
    "title": "Navy blue backpack",
    "description": "Navy blue canvas backpack with a laptop sleeve and front pocket",
    "category": "Bags",
    "brand": "Samsonite",
    "color": "Navy Blue",
    "shape": "Rectangular",
    "distinguishing_marks": "small tear on the left strap",
    "location": "Central Library 2nd floor",
    "building": "Library",
    "date": "2026-01-15T00:00:00+00:00",
    "text_embedding": [1.0, 0.0, 0.0],
    "image_embedding": None,
}

GOOD = {
    **BASE,
    "id": "good",
    "type": "found",
    "text_embedding": [0.99, 0.05, 0.0],
}

UNRELATED = {
    **BASE,
    "id": "bad",
    "type": "found",
    "title": "Wireless gaming mouse",
    "description": "Black wireless gaming mouse with RGB lighting",
    "category": "Electronics",
    "brand": "Logitech",
    "color": "Black",
    "shape": "Oval",
    "location": "Sports Complex",
    "building": "Gym",
    "text_embedding": [0.0, 1.0, 0.0],
}


def _by_id(results):
    return {r["item_id"]: r for r in results}


def test_cosine_identical_vectors_is_one():
    assert _cosine([1.0, 0.0], [1.0, 0.0]) == 1.0


def test_cosine_orthogonal_vectors_is_half():
    # cosine 0 is normalised into [0, 1] => 0.5
    assert _cosine([1.0, 0.0], [0.0, 1.0]) == 0.5


def test_cosine_mismatched_dimensions_returns_none():
    assert _cosine([1.0, 0.0], [1.0, 0.0, 0.0]) is None


def test_cosine_missing_vector_returns_none():
    assert _cosine(None, [1.0]) is None


def test_fuzzy_token_overlap():
    assert _fuzzy("navy blue", "navy blue") == 1.0
    assert _fuzzy("navy blue", "") == 0.0
    assert 0.0 < _fuzzy("navy blue backpack", "navy backpack") <= 1.0


def test_date_proximity_decays_with_distance():
    assert _date_proximity("2026-01-15T00:00:00+00:00", "2026-01-15T12:00:00+00:00") == 1.0
    assert _date_proximity("2026-01-15T00:00:00+00:00", "2026-02-20T00:00:00+00:00") < 0.5
    # Missing dates fall back to a neutral mid value.
    assert _date_proximity(None, None) == 0.4


def test_scores_are_ranked_high_to_low():
    results = score_candidates(BASE, [UNRELATED, GOOD])
    scores = [r["score"] for r in results]
    assert scores == sorted(scores, reverse=True)
    # The genuinely similar item must rank first.
    assert results[0]["item_id"] == "good"


def test_similar_item_scores_far_above_unrelated():
    ranked = _by_id(score_candidates(BASE, [GOOD, UNRELATED]))
    assert ranked["good"]["score"] > ranked["bad"]["score"]
    assert ranked["good"]["score"] >= 60
    assert ranked["bad"]["score"] <= 55


def test_scores_stay_within_bounds_and_have_explanations():
    for result in score_candidates(BASE, [GOOD, UNRELATED]):
        assert 0 <= result["score"] <= 100
        assert 0 <= result["text_score"] <= 100
        assert 0 <= result["attribute_score"] <= 100
        assert isinstance(result["reason"], str) and result["reason"]
        assert "mode" in result["breakdown"]


def test_category_gate_penalises_cross_category_matches():
    """Same colour/words but a different category must be discounted."""
    same_cat = {**GOOD, "id": "same-cat"}
    cross_cat = {**GOOD, "id": "cross-cat", "category": "Electronics"}
    ranked = _by_id(score_candidates(BASE, [same_cat, cross_cat]))
    assert ranked["same-cat"]["score"] > ranked["cross-cat"]["score"]
    assert ranked["cross-cat"]["breakdown"]["categoryGate"] < 1.0


def test_degrades_to_lexical_when_no_embeddings_available():
    source = {**BASE, "text_embedding": None, "image_embedding": None}
    lexical = {**source, "id": "lex", "type": "found"}
    results = score_candidates(source, [lexical])
    assert results[0]["breakdown"]["mode"] == "lexical-fallback"
    assert results[0]["score"] > 0


def test_image_only_signal_is_used_when_text_missing():
    source = {**BASE, "text_embedding": None, "image_embedding": [0.0, 1.0, 0.0]}
    candidate = {
        **source,
        "id": "img",
        "type": "found",
        "image_embedding": [0.0, 1.0, 0.0],
    }
    results = score_candidates(source, [candidate])
    assert results[0]["breakdown"]["mode"] == "image-only"
    assert results[0]["image_score"] == 100

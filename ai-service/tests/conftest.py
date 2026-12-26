"""Shared test configuration.

Environment variables are forced before the app package is imported so tests
never try to download models, call Gemini, or require an internal token.
"""
import os

os.environ.setdefault("PRELOAD_MODELS", "false")
os.environ.setdefault("INTERNAL_TOKEN", "")
os.environ.setdefault("GOOGLE_API_KEY", "")

import pytest  # noqa: E402

from app.config import get_settings  # noqa: E402


@pytest.fixture(autouse=True)
def _fresh_settings():
    """Drop the lru_cache around Settings before and after every test."""
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()

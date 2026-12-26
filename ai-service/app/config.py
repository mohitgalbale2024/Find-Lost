"""Find Lost AI — configuration loaded from environment variables."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Service
    ai_service_host: str = "0.0.0.0"
    ai_service_port: int = 8000
    internal_token: str = ""

    # Gemini
    google_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"
    gemini_timeout_ms: int = 20000

    # Models
    text_model_name: str = "sentence-transformers/all-MiniLM-L6-v2"
    clip_model_name: str = "openai/clip-vit-base-patch32"
    text_embedding_dim: int = 384
    image_embedding_dim: int = 512
    preload_models: bool = True

    # Matching
    weight_text: float = 0.60
    weight_image: float = 0.40
    weight_attribute: float = 0.30

    # Files
    max_image_bytes: int = 6 * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()

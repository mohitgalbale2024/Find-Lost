"""Internal-token authentication for the AI microservice.

The service is meant to be reachable only by the Express backend. Requests must
carry the shared `X-Internal-Token` header. If no token is configured (local
dev), authentication is skipped with a warning.
"""
from fastapi import Header, HTTPException, status

from app.config import get_settings


async def require_internal_token(x_internal_token: str | None = Header(default=None)) -> None:
    settings = get_settings()
    if not settings.internal_token:
        # Not configured → allow (development convenience).
        return
    if x_internal_token != settings.internal_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing internal token",
        )

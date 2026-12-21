
import secrets

from fastapi import Header, HTTPException, status

from app.core.config import settings


async def verify_internal_api_key(
    x_internal_api_key: str = Header(
        default="",
        alias="x-internal-api-key",
    ),
):
    if not x_internal_api_key or not secrets.compare_digest(
        x_internal_api_key,
        settings.INTERNAL_API_KEY,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid internal API key.",
        )

    return True

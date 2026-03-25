from fastapi import APIRouter, Depends
from sqlalchemy import text

from app.core.config import Settings
from app.core.dependencies import get_redis_store, get_sessionmaker, get_settings_dependency
from app.core.errors import AppError

router = APIRouter(tags=["health"])


@router.get("/v1/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@router.get("/v1/ready")
async def ready(
    settings: Settings = Depends(get_settings_dependency),
    redis_store=Depends(get_redis_store),
    sessionmaker=Depends(get_sessionmaker),
) -> dict[str, str]:
    if not settings.openrouter_api_key:
        raise AppError("INTERNAL_CONFIG_ERROR", "OPENROUTER_API_KEY is not configured")

    await redis_store.ping()
    async with sessionmaker() as session:
        await session.execute(text("SELECT 1"))
    return {"status": "ready"}


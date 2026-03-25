import asyncio

from app.core.config import get_settings
from app.storage.db import create_engine_and_sessionmaker
from app.storage.models import apps, audit_logs, jobs, usage_records  # noqa: F401
from app.storage.models.base import Base


async def main() -> None:
    settings = get_settings()
    engine, _ = create_engine_and_sessionmaker(settings.database_url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

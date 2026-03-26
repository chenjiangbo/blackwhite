import asyncio

from app.core.config import get_settings
from app.storage.db import create_engine_and_sessionmaker
from app.storage.schema import ensure_schema


async def main() -> None:
    settings = get_settings()
    engine, _ = create_engine_and_sessionmaker(settings.database_url)
    await ensure_schema(engine)
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

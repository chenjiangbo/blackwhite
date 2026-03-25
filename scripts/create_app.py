import argparse
import asyncio
import hashlib

from app.core.config import get_settings
from app.storage.db import create_engine_and_sessionmaker
from app.storage.models import apps, audit_logs, jobs, usage_records  # noqa: F401
from app.storage.models.apps import AppCredential
from app.storage.models.base import Base


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--app-id", required=True)
    parser.add_argument("--app-name", required=True)
    parser.add_argument("--api-key", required=True)
    parser.add_argument("--tenant-id")
    args = parser.parse_args()

    settings = get_settings()
    engine, sessionmaker = create_engine_and_sessionmaker(settings.database_url)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    key_hash = hashlib.sha256(args.api_key.encode("utf-8")).hexdigest()
    async with sessionmaker() as session:
        session.add(
            AppCredential(
                app_id=args.app_id,
                app_name=args.app_name,
                tenant_id=args.tenant_id,
                api_key_hash=key_hash,
                is_enabled=True,
            )
        )
        await session.commit()
    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

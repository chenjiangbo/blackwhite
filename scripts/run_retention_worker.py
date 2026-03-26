import asyncio

from app.core.config import get_settings
from app.services.retention import RetentionService
from app.storage.db import create_engine_and_sessionmaker
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.jobs import JobRepository
from app.storage.repositories.usage_records import UsageRecordRepository


async def main() -> None:
    settings = get_settings()
    engine, sessionmaker = create_engine_and_sessionmaker(settings.database_url)
    service = RetentionService(
        settings=settings,
        audit_repository=AuditLogRepository(sessionmaker),
        job_repository=JobRepository(sessionmaker),
        usage_repository=UsageRecordRepository(sessionmaker),
    )
    await service.startup()
    try:
        while True:
            await asyncio.sleep(3600)
    finally:
        await service.shutdown()
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

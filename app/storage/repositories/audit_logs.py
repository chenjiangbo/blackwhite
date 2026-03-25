from app.storage.models.audit_logs import AuditLog


class AuditLogRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    async def create(self, **kwargs) -> AuditLog:
        async with self._sessionmaker() as session:
            record = AuditLog(**kwargs)
            session.add(record)
            await session.commit()
            await session.refresh(record)
            return record


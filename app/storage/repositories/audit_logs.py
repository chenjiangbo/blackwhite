from datetime import datetime

from sqlalchemy import delete, func, select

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

    async def list_recent(
        self,
        limit: int = 100,
        *,
        since: datetime | None = None,
        event_type: str | None = None,
        query: str | None = None,
        job_id: str | None = None,
        page: int = 1,
        page_size: int | None = None,
    ) -> tuple[list[AuditLog], int]:
        page_size = page_size or limit
        offset = (page - 1) * page_size
        async with self._sessionmaker() as session:
            stmt = select(AuditLog)
            if since is not None:
                stmt = stmt.where(AuditLog.created_at >= since)
            if event_type:
                stmt = stmt.where(AuditLog.event_type == event_type)
            if job_id:
                stmt = stmt.where(AuditLog.job_id == job_id)
            if query:
                pattern = f"%{query.strip()}%"
                stmt = stmt.where(AuditLog.event_type.ilike(pattern) | AuditLog.job_id.ilike(pattern))
            count_stmt = select(func.count()).select_from(AuditLog)
            if since is not None:
                count_stmt = count_stmt.where(AuditLog.created_at >= since)
            if event_type:
                count_stmt = count_stmt.where(AuditLog.event_type == event_type)
            if job_id:
                count_stmt = count_stmt.where(AuditLog.job_id == job_id)
            if query:
                pattern = f"%{query.strip()}%"
                count_stmt = count_stmt.where(AuditLog.event_type.ilike(pattern) | AuditLog.job_id.ilike(pattern))
            total = int((await session.execute(count_stmt)).scalar_one())
            result = await session.execute(stmt.order_by(AuditLog.created_at.desc()).offset(offset).limit(page_size))
            return list(result.scalars().all()), total

    async def delete_older_than(self, before: datetime) -> int:
        async with self._sessionmaker() as session:
            result = await session.execute(delete(AuditLog).where(AuditLog.created_at < before))
            await session.commit()
            return int(result.rowcount or 0)

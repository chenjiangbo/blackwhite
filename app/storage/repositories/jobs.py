from datetime import datetime

from sqlalchemy import delete, func, select, update

from app.core.utils import utcnow
from app.storage.models.jobs import Job


class JobRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    async def create(self, **kwargs) -> Job:
        async with self._sessionmaker() as session:
            job = Job(**kwargs)
            session.add(job)
            await session.commit()
            await session.refresh(job)
            return job

    async def get_by_job_id(self, job_id: str) -> Job | None:
        async with self._sessionmaker() as session:
            result = await session.execute(select(Job).where(Job.job_id == job_id))
            return result.scalar_one_or_none()

    async def list_recent(
        self,
        limit: int = 100,
        *,
        since: datetime | None = None,
        status: str | None = None,
        app_id: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
        page: int = 1,
        page_size: int | None = None,
    ) -> tuple[list[Job], int]:
        page_size = page_size or limit
        offset = (page - 1) * page_size
        async with self._sessionmaker() as session:
            stmt = select(Job)
            if since is not None:
                stmt = stmt.where(Job.created_at >= since)
            if status:
                stmt = stmt.where(Job.status == status)
            if app_id:
                stmt = stmt.where(Job.app_id == app_id)
            if endpoint_type:
                stmt = stmt.where(Job.endpoint_type == endpoint_type)
            if query:
                pattern = f"%{query.strip()}%"
                stmt = stmt.where(Job.job_id.ilike(pattern) | Job.app_id.ilike(pattern) | Job.endpoint_type.ilike(pattern))
            count_stmt = select(func.count()).select_from(Job)
            if since is not None:
                count_stmt = count_stmt.where(Job.created_at >= since)
            if status:
                count_stmt = count_stmt.where(Job.status == status)
            if app_id:
                count_stmt = count_stmt.where(Job.app_id == app_id)
            if endpoint_type:
                count_stmt = count_stmt.where(Job.endpoint_type == endpoint_type)
            if query:
                pattern = f"%{query.strip()}%"
                count_stmt = count_stmt.where(
                    Job.job_id.ilike(pattern) | Job.app_id.ilike(pattern) | Job.endpoint_type.ilike(pattern)
                )
            total = int((await session.execute(count_stmt)).scalar_one())
            result = await session.execute(stmt.order_by(Job.created_at.desc()).offset(offset).limit(page_size))
            return list(result.scalars().all()), total

    async def mark_running(self, job_id: str) -> None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(Job).where(Job.job_id == job_id).values(status="running", started_at=utcnow())
            )
            await session.commit()

    async def mark_succeeded(self, job_id: str, response_payload, usage_payload, cost_estimate) -> None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(Job)
                .where(Job.job_id == job_id)
                .values(
                    status="succeeded",
                    response_payload=response_payload,
                    usage_payload=usage_payload,
                    cost_estimate=cost_estimate,
                    finished_at=utcnow(),
                )
            )
            await session.commit()

    async def mark_failed(self, job_id: str, error_payload) -> None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(Job)
                .where(Job.job_id == job_id)
                .values(status="failed", error_payload=error_payload, finished_at=utcnow())
            )
            await session.commit()

    async def mark_canceled(self, job_id: str) -> None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(Job)
                .where(Job.job_id == job_id)
                .values(status="canceled", finished_at=utcnow())
            )
            await session.commit()

    async def delete_older_than(self, before: datetime) -> int:
        async with self._sessionmaker() as session:
            result = await session.execute(delete(Job).where(Job.created_at < before))
            await session.commit()
            return int(result.rowcount or 0)

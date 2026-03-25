from sqlalchemy import select, update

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


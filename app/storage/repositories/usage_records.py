from sqlalchemy import func, select

from app.storage.models.usage_records import UsageRecord


class UsageRecordRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    async def create(self, **kwargs) -> UsageRecord:
        async with self._sessionmaker() as session:
            record = UsageRecord(**kwargs)
            session.add(record)
            await session.commit()
            await session.refresh(record)
            return record

    async def summary_for_app(self, app_id: str) -> dict:
        async with self._sessionmaker() as session:
            result = await session.execute(
                select(
                    func.count(UsageRecord.id),
                    func.coalesce(func.sum(UsageRecord.prompt_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.completion_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.total_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0),
                ).where(UsageRecord.app_id == app_id)
            )
            request_count, prompt_tokens, completion_tokens, total_tokens, estimated_cost = result.one()
            return {
                "app_id": app_id,
                "request_count": int(request_count),
                "prompt_tokens": int(prompt_tokens),
                "completion_tokens": int(completion_tokens),
                "total_tokens": int(total_tokens),
                "estimated_cost": float(estimated_cost),
                "currency": "USD",
            }

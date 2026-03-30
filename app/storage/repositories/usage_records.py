from datetime import UTC, date, datetime, timedelta

from sqlalchemy import delete, func, select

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

    def _apply_filters(
        self,
        stmt,
        *,
        since: datetime | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
    ):
        if since is not None:
            stmt = stmt.where(UsageRecord.created_at >= since)
        if app_id:
            stmt = stmt.where(UsageRecord.app_id == app_id)
        if model:
            stmt = stmt.where(UsageRecord.model == model)
        if endpoint_type:
            stmt = stmt.where(UsageRecord.endpoint_type == endpoint_type)
        if query:
            pattern = f"%{query.strip()}%"
            stmt = stmt.where(
                UsageRecord.app_id.ilike(pattern)
                | UsageRecord.model.ilike(pattern)
                | UsageRecord.endpoint_type.ilike(pattern)
            )
        return stmt

    async def summary_for_app(self, app_id: str, *, since: datetime | None = None) -> dict:
        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(
                    func.count(UsageRecord.id),
                    func.coalesce(func.sum(UsageRecord.prompt_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.completion_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.total_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0),
                ),
                since=since,
                app_id=app_id,
            )
            result = await session.execute(stmt)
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

    async def summary_all(
        self,
        *,
        since: datetime | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
    ) -> dict:
        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(
                    func.count(UsageRecord.id),
                    func.coalesce(func.sum(UsageRecord.prompt_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.completion_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.total_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0),
                ),
                since=since,
                app_id=app_id,
                model=model,
                endpoint_type=endpoint_type,
                query=query,
            )
            result = await session.execute(stmt)
            request_count, prompt_tokens, completion_tokens, total_tokens, estimated_cost = result.one()
            return {
                "request_count": int(request_count),
                "prompt_tokens": int(prompt_tokens),
                "completion_tokens": int(completion_tokens),
                "total_tokens": int(total_tokens),
                "estimated_cost": float(estimated_cost),
                "currency": "USD",
            }

    async def top_apps(self, limit: int = 10, *, since: datetime | None = None, query: str | None = None) -> list[dict]:
        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(
                    UsageRecord.app_id,
                    func.count(UsageRecord.id),
                    func.coalesce(func.sum(UsageRecord.total_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0),
                ),
                since=since,
                query=query,
            )
            result = await session.execute(
                stmt.group_by(UsageRecord.app_id)
                .order_by(func.coalesce(func.sum(UsageRecord.estimated_cost), 0).desc())
                .limit(limit)
            )
            return [
                {
                    "app_id": row[0],
                    "request_count": int(row[1]),
                    "total_tokens": int(row[2]),
                    "estimated_cost": float(row[3]),
                }
                for row in result.all()
            ]

    async def latest_usage_by_apps(self, app_ids: list[str]) -> dict[str, datetime]:
        if not app_ids:
            return {}

        async with self._sessionmaker() as session:
            result = await session.execute(
                select(
                    UsageRecord.app_id,
                    func.max(UsageRecord.created_at),
                )
                .where(UsageRecord.app_id.in_(app_ids))
                .group_by(UsageRecord.app_id)
            )
            return {
                row[0]: row[1]
                for row in result.all()
                if row[0] is not None and row[1] is not None
            }

    async def top_models(
        self,
        limit: int = 10,
        *,
        since: datetime | None = None,
        app_id: str | None = None,
        query: str | None = None,
    ) -> list[dict]:
        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(
                    UsageRecord.model,
                    func.count(UsageRecord.id),
                    func.coalesce(func.sum(UsageRecord.total_tokens), 0),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0),
                ),
                since=since,
                app_id=app_id,
                query=query,
            )
            result = await session.execute(
                stmt.group_by(UsageRecord.model)
                .order_by(func.coalesce(func.sum(UsageRecord.estimated_cost), 0).desc())
                .limit(limit)
            )
            return [
                {
                    "model": row[0],
                    "request_count": int(row[1]),
                    "total_tokens": int(row[2]),
                    "estimated_cost": float(row[3]),
                }
                for row in result.all()
            ]

    async def list_recent(
        self,
        limit: int = 100,
        *,
        since: datetime | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
        page: int = 1,
        page_size: int | None = None,
    ) -> tuple[list[UsageRecord], int]:
        page_size = page_size or limit
        offset = (page - 1) * page_size
        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(UsageRecord),
                since=since,
                app_id=app_id,
                model=model,
                endpoint_type=endpoint_type,
                query=query,
            )
            count_stmt = self._apply_filters(
                select(func.count()).select_from(UsageRecord),
                since=since,
                app_id=app_id,
                model=model,
                endpoint_type=endpoint_type,
                query=query,
            )
            total = int((await session.execute(count_stmt)).scalar_one())
            result = await session.execute(stmt.order_by(UsageRecord.created_at.desc()).offset(offset).limit(page_size))
            return list(result.scalars().all()), total

    async def delete_older_than(self, before: datetime) -> int:
        async with self._sessionmaker() as session:
            result = await session.execute(delete(UsageRecord).where(UsageRecord.created_at < before))
            await session.commit()
            return int(result.rowcount or 0)

    async def daily_costs(self, *, days: int = 14, query: str | None = None) -> list[dict]:
        if days < 1:
            return []

        end_date = datetime.now(UTC).date()
        start_date = end_date - timedelta(days=days - 1)

        async with self._sessionmaker() as session:
            stmt = self._apply_filters(
                select(
                    func.date_trunc("day", UsageRecord.created_at).label("bucket"),
                    func.coalesce(func.sum(UsageRecord.estimated_cost), 0).label("estimated_cost"),
                ),
                since=datetime.combine(start_date, datetime.min.time(), tzinfo=UTC),
                query=query,
            )
            result = await session.execute(
                stmt.group_by("bucket").order_by("bucket")
            )
            rows = result.all()

        by_date: dict[date, float] = {}
        for bucket, estimated_cost in rows:
            if bucket is None:
                continue
            bucket_date = bucket.date() if hasattr(bucket, "date") else bucket
            by_date[bucket_date] = float(estimated_cost)

        return [
            {
                "date": current.isoformat(),
                "estimated_cost": by_date.get(current, 0.0),
            }
            for current in (start_date + timedelta(days=offset) for offset in range(days))
        ]

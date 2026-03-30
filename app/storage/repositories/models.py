from datetime import datetime

from sqlalchemy import and_, asc, desc, func, or_, select, update

from app.core.utils import utcnow
from app.services.model_capabilities import derive_model_capabilities
from app.storage.models.models import ManagedModel


class ModelRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    def _apply_filters(
        self,
        stmt,
        *,
        query: str | None = None,
        enabled: bool | None = None,
        free_only: bool = False,
    ):
        if query:
            tokens = [token.strip() for token in query.split() if token.strip()]
            for token in tokens:
                pattern = f"%{token}%"
                stmt = stmt.where(
                    or_(
                        ManagedModel.model_id.ilike(pattern),
                        ManagedModel.name.ilike(pattern),
                        ManagedModel.provider.ilike(pattern),
                        ManagedModel.description.ilike(pattern),
                    )
                )
        if enabled is not None:
            stmt = stmt.where(ManagedModel.is_enabled == enabled)
        if free_only:
            stmt = stmt.where(
                and_(
                    ManagedModel.input_price.is_not(None),
                    ManagedModel.output_price.is_not(None),
                    ManagedModel.input_price == 0,
                    ManagedModel.output_price == 0,
                )
            )
        return stmt

    def _apply_ordering(self, stmt, *, sort_by: str = "relevance", query: str | None = None):
        if sort_by == "price_asc":
            price_expr = func.coalesce(ManagedModel.input_price, 999999999) + func.coalesce(ManagedModel.output_price, 999999999)
            return stmt.order_by(asc(price_expr), ManagedModel.model_id.asc())
        if sort_by == "price_desc":
            price_expr = func.coalesce(ManagedModel.input_price, 0) + func.coalesce(ManagedModel.output_price, 0)
            return stmt.order_by(desc(price_expr), ManagedModel.model_id.asc())
        if sort_by == "context_desc":
            return stmt.order_by(desc(func.coalesce(ManagedModel.context_length, 0)), ManagedModel.model_id.asc())
        if sort_by == "name_asc":
            return stmt.order_by(ManagedModel.name.asc().nullslast(), ManagedModel.model_id.asc())

        return stmt.order_by(
            ManagedModel.is_enabled.desc(),
            ManagedModel.model_id.asc(),
        )

    async def list_models(
        self,
        *,
        page: int = 1,
        page_size: int = 20,
        query: str | None = None,
        enabled: bool | None = None,
        free_only: bool = False,
        sort_by: str = "relevance",
    ) -> tuple[list[ManagedModel], int]:
        offset = (page - 1) * page_size
        async with self._sessionmaker() as session:
            base_stmt = self._apply_filters(select(ManagedModel), query=query, enabled=enabled, free_only=free_only)
            count_stmt = self._apply_filters(
                select(func.count()).select_from(ManagedModel),
                query=query,
                enabled=enabled,
                free_only=free_only,
            )
            total = int((await session.execute(count_stmt)).scalar_one())
            result = await session.execute(
                self._apply_ordering(base_stmt, sort_by=sort_by, query=query).offset(offset).limit(page_size)
            )
            return list(result.scalars().all()), total

    async def list_enabled_models(self) -> list[ManagedModel]:
        async with self._sessionmaker() as session:
            result = await session.execute(
                select(ManagedModel).where(ManagedModel.is_enabled.is_(True)).order_by(ManagedModel.model_id.asc())
            )
            return list(result.scalars().all())

    async def get_by_model_id(self, model_id: str) -> ManagedModel | None:
        async with self._sessionmaker() as session:
            result = await session.execute(select(ManagedModel).where(ManagedModel.model_id == model_id))
            return result.scalar_one_or_none()

    async def is_enabled_model(self, model_id: str) -> bool:
        async with self._sessionmaker() as session:
            result = await session.execute(
                select(ManagedModel.model_id).where(
                    ManagedModel.model_id == model_id,
                    ManagedModel.is_enabled.is_(True),
                )
            )
            return result.scalar_one_or_none() is not None

    async def sync_catalog(self, models: list[dict]) -> int:
        synced_at = utcnow()
        async with self._sessionmaker() as session:
            existing_result = await session.execute(select(ManagedModel))
            existing = {item.model_id: item for item in existing_result.scalars().all()}
            for raw in models:
                model_id = raw.get("id")
                if not model_id:
                    continue
                record = existing.get(model_id)
                prompt_price = raw.get("pricing", {}).get("prompt")
                completion_price = raw.get("pricing", {}).get("completion")
                context_length = raw.get("context_length") or (raw.get("top_provider") or {}).get("context_length")
                capabilities = derive_model_capabilities(raw)
                values = {
                    "name": raw.get("name"),
                    "provider": raw.get("top_provider", {}).get("name") or raw.get("canonical_slug"),
                    "description": raw.get("description"),
                    "input_price": float(prompt_price) if prompt_price not in (None, "") else None,
                    "output_price": float(completion_price) if completion_price not in (None, "") else None,
                    "context_length": int(context_length) if context_length not in (None, "") else None,
                    "architecture": capabilities["architecture"],
                    "supported_parameters": capabilities["supported_parameters"],
                    "supported_endpoints": capabilities["supported_endpoints"],
                    "supports_streaming": capabilities["supports_streaming"],
                    "supports_tools": capabilities["supports_tools"],
                    "supports_web_search": capabilities["supports_web_search"],
                    "synced_at": synced_at,
                }
                if record is None:
                    session.add(
                        ManagedModel(
                            model_id=model_id,
                            is_enabled=False,
                            **values,
                        )
                    )
                else:
                    for key, value in values.items():
                        setattr(record, key, value)
                    record.updated_at = synced_at
            await session.commit()
            return len(models)

    async def set_enabled(self, model_id: str, is_enabled: bool) -> ManagedModel | None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(ManagedModel)
                .where(ManagedModel.model_id == model_id)
                .values(is_enabled=is_enabled, updated_at=utcnow())
            )
            await session.commit()
            result = await session.execute(select(ManagedModel).where(ManagedModel.model_id == model_id))
            return result.scalar_one_or_none()

    async def delete_older_than_unsynced(self, before: datetime) -> int:
        async with self._sessionmaker() as session:
            result = await session.execute(
                select(ManagedModel).where(
                    ManagedModel.is_enabled.is_(False),
                    ManagedModel.synced_at.is_not(None),
                    ManagedModel.synced_at < before,
                )
            )
            items = list(result.scalars().all())
            for item in items:
                await session.delete(item)
            await session.commit()
            return len(items)

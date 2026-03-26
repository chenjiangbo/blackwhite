from sqlalchemy import func, select, update

from app.storage.models.apps import AppCredential


class AppRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    async def get_active_app_by_id(self, app_id: str) -> AppCredential | None:
        async with self._sessionmaker() as session:
            result = await session.execute(select(AppCredential).where(AppCredential.app_id == app_id))
            return result.scalar_one_or_none()

    async def list_apps(
        self,
        *,
        query: str | None = None,
        enabled: bool | None = None,
        page: int = 1,
        page_size: int = 100,
    ) -> tuple[list[AppCredential], int]:
        offset = (page - 1) * page_size
        async with self._sessionmaker() as session:
            stmt = select(AppCredential)
            if query:
                pattern = f"%{query.strip()}%"
                stmt = stmt.where(
                    AppCredential.app_id.ilike(pattern)
                    | AppCredential.app_name.ilike(pattern)
                    | AppCredential.tenant_id.ilike(pattern)
                )
            if enabled is not None:
                stmt = stmt.where(AppCredential.is_enabled == enabled)
            count_stmt = select(func.count()).select_from(AppCredential)
            if query:
                pattern = f"%{query.strip()}%"
                count_stmt = count_stmt.where(
                    AppCredential.app_id.ilike(pattern)
                    | AppCredential.app_name.ilike(pattern)
                    | AppCredential.tenant_id.ilike(pattern)
                )
            if enabled is not None:
                count_stmt = count_stmt.where(AppCredential.is_enabled == enabled)
            total = int((await session.execute(count_stmt)).scalar_one())
            result = await session.execute(stmt.order_by(AppCredential.created_at.desc()).offset(offset).limit(page_size))
            return list(result.scalars().all()), total

    async def create_app(
        self,
        *,
        app_id: str,
        app_name: str,
        api_key_hash: str,
        tenant_id: str | None,
        is_enabled: bool = True,
    ) -> AppCredential:
        async with self._sessionmaker() as session:
            app = AppCredential(
                app_id=app_id,
                app_name=app_name,
                api_key_hash=api_key_hash,
                tenant_id=tenant_id,
                is_enabled=is_enabled,
            )
            session.add(app)
            await session.commit()
            await session.refresh(app)
            return app

    async def set_enabled(self, app_id: str, is_enabled: bool) -> AppCredential | None:
        async with self._sessionmaker() as session:
            await session.execute(
                update(AppCredential).where(AppCredential.app_id == app_id).values(is_enabled=is_enabled)
            )
            await session.commit()
            result = await session.execute(select(AppCredential).where(AppCredential.app_id == app_id))
            return result.scalar_one_or_none()

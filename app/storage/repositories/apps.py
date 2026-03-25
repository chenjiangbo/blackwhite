from sqlalchemy import select

from app.storage.models.apps import AppCredential


class AppRepository:
    def __init__(self, sessionmaker) -> None:
        self._sessionmaker = sessionmaker

    async def get_active_app_by_id(self, app_id: str) -> AppCredential | None:
        async with self._sessionmaker() as session:
            result = await session.execute(select(AppCredential).where(AppCredential.app_id == app_id))
            return result.scalar_one_or_none()


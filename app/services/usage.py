from app.storage.repositories.usage_records import UsageRecordRepository


class UsageService:
    def __init__(self, usage_repository: UsageRecordRepository) -> None:
        self._usage_repository = usage_repository

    async def get_summary(self, app_id: str) -> dict:
        return await self._usage_repository.summary_for_app(app_id)

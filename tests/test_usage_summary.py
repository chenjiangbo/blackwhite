import asyncio

from app.services.usage import UsageService


class FakeUsageRepository:
    async def summary_for_app(self, app_id: str) -> dict:
        return {
            "app_id": app_id,
            "request_count": 2,
            "prompt_tokens": 11,
            "completion_tokens": 7,
            "total_tokens": 18,
            "estimated_cost": 0.123,
            "currency": "USD",
        }


def test_usage_summary_service_returns_app_scoped_aggregate():
    async def run():
        service = UsageService(FakeUsageRepository())
        result = await service.get_summary("app-a")
        assert result["app_id"] == "app-a"
        assert result["total_tokens"] == 18
        assert result["request_count"] == 2

    asyncio.run(run())


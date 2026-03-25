import asyncio

import httpx

from app.adapters.openrouter.client import OpenRouterClient


class DummySettings:
    openrouter_api_key = "test-key"
    openrouter_base_url = "https://example.com"
    openrouter_timeout_seconds = 10
    openrouter_stream_timeout_seconds = 10
    openrouter_max_retries = 2
    openrouter_retry_base_delay_seconds = 0
    openrouter_retry_max_delay_seconds = 0


def test_forward_retries_on_429_then_succeeds(monkeypatch):
    async def run():
        client = OpenRouterClient(DummySettings())
        await client.startup()

        request = client.client.build_request("POST", "/chat/completions")
        responses = [
            httpx.Response(429, request=request, json={"error": "rate limited"}),
            httpx.Response(200, request=request, json={"ok": True}),
        ]

        async def fake_post(*args, **kwargs):
            return responses.pop(0)

        monkeypatch.setattr(client.client, "post", fake_post)

        response = await client.forward("/chat/completions", b"{}", {})
        assert response.status_code == 200
        await client.shutdown()

    asyncio.run(run())


def test_forward_raises_timeout_after_exhausting_retries(monkeypatch):
    async def run():
        client = OpenRouterClient(DummySettings())
        await client.startup()

        async def fake_post(*args, **kwargs):
            raise httpx.ReadTimeout("timeout")

        monkeypatch.setattr(client.client, "post", fake_post)

        try:
            await client.forward("/chat/completions", b"{}", {})
        except Exception as exc:
            assert "timed out" in str(exc).lower()
        else:
            raise AssertionError("Expected timeout exception")
        finally:
            await client.shutdown()

    asyncio.run(run())

import asyncio
from typing import Any, Awaitable, Callable

import httpx

from app.core.config import Settings
from app.core.errors import AppError


class OpenRouterClient:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._client: httpx.AsyncClient | None = None

    async def startup(self) -> None:
        self._client = httpx.AsyncClient(
            base_url=self._settings.openrouter_base_url,
            timeout=httpx.Timeout(
                timeout=self._settings.openrouter_timeout_seconds,
                connect=self._settings.openrouter_timeout_seconds,
                read=self._settings.openrouter_stream_timeout_seconds,
            ),
            headers={
                "Authorization": f"Bearer {self._settings.openrouter_api_key}",
                "Content-Type": "application/json",
            },
        )

    async def shutdown(self) -> None:
        if self._client is not None:
            await self._client.aclose()

    @property
    def client(self) -> httpx.AsyncClient:
        if self._client is None:
            raise RuntimeError("OpenRouter client is not initialized")
        return self._client

    async def forward(self, path: str, body: bytes, headers: dict[str, str]) -> httpx.Response:
        return await self._send_with_retries(
            lambda: self.client.post(path, content=body, headers=self._sanitize_headers(headers))
        )

    async def stream(self, path: str, body: bytes, headers: dict[str, str]) -> httpx.Response:
        async def operation() -> httpx.Response:
            request = self.client.build_request("POST", path, content=body, headers=self._sanitize_headers(headers))
            return await self.client.send(request, stream=True)

        return await self._send_with_retries(operation)

    async def get(self, path: str) -> dict[str, Any]:
        response = await self._send_with_retries(lambda: self.client.get(path))
        if response.status_code >= 400:
            raise AppError("UPSTREAM_PROVIDER_ERROR", "OpenRouter returned an error", {"status_code": response.status_code})
        return response.json()

    def _sanitize_headers(self, headers: dict[str, str]) -> dict[str, str]:
        allowed_headers = {}
        for key, value in headers.items():
            lower_key = key.lower()
            if lower_key in {"accept", "content-type", "http-referer", "x-title"}:
                allowed_headers[key] = value
        allowed_headers["Authorization"] = f"Bearer {self._settings.openrouter_api_key}"
        return allowed_headers

    async def _send_with_retries(self, operation: Callable[[], Awaitable[httpx.Response]]) -> httpx.Response:
        last_exception: Exception | None = None
        total_attempts = self._settings.openrouter_max_retries + 1
        for attempt in range(total_attempts):
            try:
                response = await operation()
                if self._should_retry_response(response, attempt, total_attempts):
                    await response.aclose()
                    await asyncio.sleep(self._retry_delay(attempt))
                    continue
                return response
            except httpx.TimeoutException as exc:
                last_exception = exc
                if attempt >= total_attempts - 1:
                    raise AppError("UPSTREAM_TIMEOUT", "OpenRouter request timed out") from exc
                await asyncio.sleep(self._retry_delay(attempt))
            except httpx.HTTPError as exc:
                last_exception = exc
                if attempt >= total_attempts - 1:
                    raise AppError("UPSTREAM_UNAVAILABLE", "OpenRouter is unavailable") from exc
                await asyncio.sleep(self._retry_delay(attempt))

        if last_exception is not None:
            raise AppError("UPSTREAM_UNAVAILABLE", "OpenRouter is unavailable") from last_exception
        raise AppError("UPSTREAM_UNAVAILABLE", "OpenRouter is unavailable")

    def _should_retry_response(self, response: httpx.Response, attempt: int, total_attempts: int) -> bool:
        if attempt >= total_attempts - 1:
            return False
        return response.status_code in {429, 500, 502, 503, 504}

    def _retry_delay(self, attempt: int) -> float:
        delay = self._settings.openrouter_retry_base_delay_seconds * (2 ** attempt)
        return min(delay, self._settings.openrouter_retry_max_delay_seconds)

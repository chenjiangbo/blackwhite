import asyncio
import json
import time
from dataclasses import dataclass
from typing import Any, AsyncIterator

import httpx

from app.adapters.openrouter.client import OpenRouterClient
from app.core.config import Settings
from app.core.errors import AppError
from app.core.utils import json_dumps
from app.services.auth import AuthContext
from app.services.costs import CostService
from app.services.models import ModelCatalogService
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.usage_records import UsageRecordRepository


@dataclass(slots=True)
class ProxyResult:
    status_code: int
    headers: dict[str, str]
    content: bytes


class ProxyService:
    def __init__(
        self,
        settings: Settings,
        openrouter_client: OpenRouterClient,
        usage_repository: UsageRecordRepository,
        audit_repository: AuditLogRepository,
        cost_service: CostService,
        model_catalog_service: ModelCatalogService,
    ) -> None:
        self._settings = settings
        self._openrouter_client = openrouter_client
        self._usage_repository = usage_repository
        self._audit_repository = audit_repository
        self._cost_service = cost_service
        self._model_catalog_service = model_catalog_service

    async def forward_json(
        self,
        auth_context: AuthContext,
        request_id: str,
        endpoint_type: str,
        path: str,
        payload: dict[str, Any],
        forwarded_headers: dict[str, str],
    ) -> ProxyResult:
        await self._model_catalog_service.assert_model_allowed(payload.get("model"))
        body = json_dumps(payload).encode("utf-8")
        started_at = time.perf_counter()
        response = await self._openrouter_client.forward(path, body, forwarded_headers)
        latency_ms = int((time.perf_counter() - started_at) * 1000)
        await self._record_proxy_exchange(auth_context, request_id, endpoint_type, payload, response, latency_ms)
        return ProxyResult(
            status_code=response.status_code,
            headers={"content-type": response.headers.get("content-type", "application/json")},
            content=response.content,
        )

    async def stream(
        self,
        auth_context: AuthContext,
        request_id: str,
        endpoint_type: str,
        path: str,
        payload: dict[str, Any],
        forwarded_headers: dict[str, str],
    ) -> tuple[httpx.Response, AsyncIterator[bytes]]:
        await self._model_catalog_service.assert_model_allowed(payload.get("model"))
        body = json_dumps(payload).encode("utf-8")
        started_at = time.perf_counter()
        upstream_stream = await self._openrouter_client.stream(path, body, forwarded_headers)

        async def stream_iter() -> AsyncIterator[bytes]:
            usage_payload: dict[str, Any] | None = None
            response_model = payload.get("model")
            text_buffer = ""
            try:
                async for chunk in upstream_stream.aiter_bytes():
                    usage_payload, text_buffer = self._extract_usage_from_sse_bytes(
                        chunk=chunk,
                        existing=usage_payload,
                        response_model=response_model,
                        text_buffer=text_buffer,
                    )
                    yield chunk
            finally:
                if text_buffer:
                    usage_payload = self._extract_usage_from_sse_lines(
                        lines=[text_buffer],
                        existing=usage_payload,
                        response_model=response_model,
                    )
                asyncio.create_task(
                    self._finalize_stream(
                        auth_context=auth_context,
                        request_id=request_id,
                        endpoint_type=endpoint_type,
                        request_payload=payload if self._settings.save_request_payloads else None,
                        upstream_stream=upstream_stream,
                        usage_payload=usage_payload,
                        latency_ms=int((time.perf_counter() - started_at) * 1000),
                    )
                )

        return upstream_stream, stream_iter()

    async def _finalize_stream(
        self,
        auth_context: AuthContext,
        request_id: str,
        endpoint_type: str,
        request_payload: dict[str, Any] | None,
        upstream_stream: httpx.Response,
        usage_payload: dict[str, Any] | None,
        latency_ms: int,
    ) -> None:
        await upstream_stream.aclose()
        if usage_payload is not None:
            await self._usage_repository.create(
                job_id=None,
                app_id=auth_context.app_id,
                endpoint_type=endpoint_type,
                model=usage_payload["model"],
                prompt_tokens=usage_payload["prompt_tokens"],
                completion_tokens=usage_payload["completion_tokens"],
                total_tokens=usage_payload["total_tokens"],
                estimated_cost=usage_payload["estimated_cost"],
                raw_usage=usage_payload,
            )
        await self._audit_repository.create(
            job_id=None,
            event_type="proxy_stream_completed",
            payload={
                "request_id": request_id,
                "app_id": auth_context.app_id,
                "endpoint_type": endpoint_type,
                "status_code": upstream_stream.status_code,
                "latency_ms": latency_ms,
                "request_payload": request_payload,
                "usage": usage_payload,
            },
        )

    async def _record_proxy_exchange(
        self,
        auth_context: AuthContext,
        request_id: str,
        endpoint_type: str,
        request_payload: dict[str, Any],
        response: httpx.Response,
        latency_ms: int,
    ) -> None:
        payload: dict[str, Any]
        try:
            payload = response.json()
        except json.JSONDecodeError as exc:
            raise AppError("UPSTREAM_BAD_REQUEST", "OpenRouter returned non-JSON response") from exc

        if response.status_code < 400:
            usage_payload = self._cost_service.estimate(payload)
            await self._usage_repository.create(
                job_id=None,
                app_id=auth_context.app_id,
                endpoint_type=endpoint_type,
                model=usage_payload["model"],
                prompt_tokens=usage_payload["prompt_tokens"],
                completion_tokens=usage_payload["completion_tokens"],
                total_tokens=usage_payload["total_tokens"],
                estimated_cost=usage_payload["estimated_cost"],
                raw_usage=usage_payload,
            )
        await self._audit_repository.create(
            job_id=None,
            event_type="proxy_request_completed",
            payload={
                "request_id": request_id,
                "app_id": auth_context.app_id,
                "endpoint_type": endpoint_type,
                "status_code": response.status_code,
                "latency_ms": latency_ms,
                "request_payload": request_payload if self._settings.save_request_payloads else None,
                "response_payload": payload if self._settings.save_response_payloads else None,
                "usage": usage_payload if response.status_code < 400 else None,
                "model": payload.get("model"),
            },
        )

    def _extract_usage_from_sse_bytes(
        self,
        chunk: bytes,
        existing: dict[str, Any] | None,
        response_model: str | None,
        text_buffer: str,
    ) -> tuple[dict[str, Any] | None, str]:
        text = text_buffer + chunk.decode("utf-8", errors="ignore")
        lines = text.splitlines(keepends=True)
        complete_lines: list[str] = []
        remainder = ""
        for line in lines:
            if line.endswith("\n") or line.endswith("\r"):
                complete_lines.append(line.rstrip("\r\n"))
            else:
                remainder = line
        return self._extract_usage_from_sse_lines(complete_lines, existing, response_model), remainder

    def _extract_usage_from_sse_lines(
        self,
        lines: list[str],
        existing: dict[str, Any] | None,
        response_model: str | None,
    ) -> dict[str, Any] | None:
        usage_payload = existing
        for line in lines:
            if line.startswith(":"):
                continue
            if not line.startswith("data: "):
                continue
            data = line.removeprefix("data: ").strip()
            if not data or data == "[DONE]":
                continue
            try:
                parsed = json.loads(data)
            except json.JSONDecodeError:
                continue
            if not isinstance(parsed, dict):
                continue
            if "usage" not in parsed:
                continue
            estimate_input = {"usage": parsed["usage"], "model": parsed.get("model") or response_model}
            usage_payload = self._cost_service.estimate(estimate_input)
        return usage_payload

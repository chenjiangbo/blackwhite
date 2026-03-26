import asyncio
import contextlib
from dataclasses import dataclass
from typing import Any, AsyncIterator

from app.adapters.openrouter.client import OpenRouterClient
from app.core.config import Settings
from app.core.errors import AppError
from app.core.logging import get_logger
from app.core.utils import json_dumps, new_job_id, utcnow
from app.services.auth import AuthContext
from app.services.costs import CostService
from app.services.models import ModelCatalogService
from app.storage.models.jobs import Job
from app.storage.redis import RedisStore
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.jobs import JobRepository
from app.storage.repositories.usage_records import UsageRecordRepository

logger = get_logger(__name__)


@dataclass(slots=True)
class PublicJob:
    job_id: str
    app_id: str
    status: str
    endpoint_type: str
    error_payload: dict[str, Any] | None
    created_at: Any
    started_at: Any
    finished_at: Any

    def to_public_dict(self) -> dict[str, Any]:
        return {
            "job_id": self.job_id,
            "app_id": self.app_id,
            "status": self.status,
            "endpoint_type": self.endpoint_type,
            "error_payload": self.error_payload,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "started_at": self.started_at.isoformat() if self.started_at else None,
            "finished_at": self.finished_at.isoformat() if self.finished_at else None,
        }


class JobService:
    def __init__(
        self,
        settings: Settings,
        job_repository: JobRepository,
        usage_repository: UsageRecordRepository,
        audit_repository: AuditLogRepository,
        redis_store: RedisStore,
        openrouter_client: OpenRouterClient,
        cost_service: CostService,
        model_catalog_service: ModelCatalogService,
    ) -> None:
        self._settings = settings
        self._job_repository = job_repository
        self._usage_repository = usage_repository
        self._audit_repository = audit_repository
        self._redis_store = redis_store
        self._openrouter_client = openrouter_client
        self._cost_service = cost_service
        self._model_catalog_service = model_catalog_service
        self._tasks: dict[str, asyncio.Task[Any]] = {}

    async def shutdown(self) -> None:
        for task in self._tasks.values():
            task.cancel()
        for task in self._tasks.values():
            with contextlib.suppress(asyncio.CancelledError):
                await task

    async def create_job(
        self,
        auth_context: AuthContext,
        request_id: str,
        endpoint_type: str,
        payload: dict[str, Any],
    ) -> PublicJob:
        if payload.get("stream") is True:
            raise AppError("REQ_SCHEMA_VALIDATION_FAILED", "Job endpoints do not accept stream=true")
        await self._model_catalog_service.assert_model_allowed(payload.get("model"))

        job_id = new_job_id()
        job = await self._job_repository.create(
            job_id=job_id,
            app_id=auth_context.app_id,
            tenant_id=auth_context.tenant_id,
            upstream_type="openrouter",
            endpoint_type=endpoint_type,
            status="queued",
            request_payload=payload if self._settings.save_request_payloads else None,
        )
        await self._redis_store.set_job_status(job_id, "queued", "queued")
        await self._redis_store.publish_event(job_id, "status", {"status": "queued", "stage": "queued"})
        await self._audit_repository.create(
            job_id=job_id,
            event_type="job_created",
            payload={
                "request_id": request_id,
                "job_id": job_id,
                "app_id": auth_context.app_id,
                "endpoint_type": endpoint_type,
                "request_payload": payload if self._settings.save_request_payloads else None,
            },
        )
        task = asyncio.create_task(self._run_job(job_id, endpoint_type, payload), name=job_id)
        self._tasks[job_id] = task
        return PublicJob(
            job_id=job.job_id,
            app_id=job.app_id,
            status=job.status,
            endpoint_type=job.endpoint_type,
            error_payload=job.error_payload,
            created_at=job.created_at,
            started_at=job.started_at,
            finished_at=job.finished_at,
        )

    async def get_job_for_app(self, job_id: str, app_id: str) -> PublicJob:
        job = await self._job_repository.get_by_job_id(job_id)
        if job is None or job.app_id != app_id:
            raise AppError("JOB_NOT_FOUND", "Job not found")
        return PublicJob(
            job_id=job.job_id,
            app_id=job.app_id,
            status=job.status,
            endpoint_type=job.endpoint_type,
            error_payload=job.error_payload,
            created_at=job.created_at,
            started_at=job.started_at,
            finished_at=job.finished_at,
        )

    async def ensure_job_access(self, job_id: str, app_id: str) -> None:
        await self.get_job_for_app(job_id, app_id)

    async def stream_events(self, job_id: str) -> AsyncIterator[dict[str, str]]:
        async for event in self._redis_store.stream_events(job_id):
            yield event

    async def get_result(self, job_id: str, app_id: str) -> dict[str, Any]:
        job = await self._job_repository.get_by_job_id(job_id)
        if job is None or job.app_id != app_id:
            raise AppError("JOB_NOT_FOUND", "Job not found")
        if job.status == "canceled":
            raise AppError("JOB_CANCELLED", "Job was canceled")
        if job.status != "succeeded":
            raise AppError("JOB_NOT_COMPLETED", "Job is not completed")
        if job.response_payload is None:
            raise AppError("INTERNAL_STORAGE_ERROR", "Job result is missing")
        return job.response_payload

    async def cancel(self, job_id: str, app_id: str) -> dict[str, Any]:
        job = await self._job_repository.get_by_job_id(job_id)
        if job is None or job.app_id != app_id:
            raise AppError("JOB_NOT_FOUND", "Job not found")
        if job.status in {"succeeded", "failed", "canceled", "expired"}:
            raise AppError("JOB_ALREADY_TERMINAL", "Job is already in a terminal state")
        task = self._tasks.get(job_id)
        if task is not None:
            task.cancel()
        await self._job_repository.mark_canceled(job_id)
        await self._redis_store.set_job_status(job_id, "canceled", "canceled")
        await self._redis_store.publish_event(job_id, "status", {"status": "canceled", "stage": "canceled"})
        return {"job_id": job_id, "status": "canceled"}

    async def _run_job(self, job_id: str, endpoint_type: str, payload: dict[str, Any]) -> None:
        path = "/chat/completions" if endpoint_type == "chat_completions" else "/responses"
        try:
            await self._job_repository.mark_running(job_id)
            await self._redis_store.set_job_status(job_id, "running", "connecting_upstream")
            await self._redis_store.publish_event(job_id, "status", {"status": "running", "stage": "connecting_upstream"})
            await self._redis_store.publish_event(job_id, "status", {"status": "running", "stage": "request_sent"})
            await self._redis_store.publish_event(job_id, "status", {"status": "running", "stage": "waiting_first_chunk"})

            body = json_dumps(payload).encode("utf-8")
            response = await self._openrouter_client.forward(path, body, {})
            response_payload = response.json()
            if response.status_code >= 400:
                raise AppError(
                    "UPSTREAM_PROVIDER_ERROR",
                    "OpenRouter returned an error",
                    {"status_code": response.status_code, "payload": response_payload},
                )

            usage_payload = self._cost_service.estimate(response_payload)
            current_job = await self._job_repository.get_by_job_id(job_id)
            await self._job_repository.mark_succeeded(
                job_id=job_id,
                response_payload=response_payload,
                usage_payload=usage_payload,
                cost_estimate=usage_payload["estimated_cost"],
            )
            await self._usage_repository.create(
                job_id=job_id,
                app_id=current_job.app_id,
                endpoint_type=endpoint_type,
                model=usage_payload["model"],
                prompt_tokens=usage_payload["prompt_tokens"],
                completion_tokens=usage_payload["completion_tokens"],
                total_tokens=usage_payload["total_tokens"],
                estimated_cost=usage_payload["estimated_cost"],
                raw_usage=usage_payload,
            )
            await self._audit_repository.create(
                job_id=job_id,
                event_type="job_succeeded",
                payload={
                    "job_id": job_id,
                    "endpoint_type": endpoint_type,
                    "usage": usage_payload,
                    "model": usage_payload["model"],
                },
            )
            await self._redis_store.set_job_status(job_id, "succeeded", "completed")
            await self._redis_store.publish_event(job_id, "status", {"status": "running", "stage": "streaming_output"})
            await self._redis_store.publish_event(job_id, "status", {"status": "running", "stage": "finalizing"})
            await self._redis_store.publish_event(job_id, "status", {"status": "succeeded", "stage": "completed"})
        except asyncio.CancelledError:
            logger.info("job_cancelled", job_id=job_id)
            await self._job_repository.mark_canceled(job_id)
            await self._redis_store.set_job_status(job_id, "canceled", "canceled")
            await self._redis_store.publish_event(job_id, "status", {"status": "canceled", "stage": "canceled"})
            await self._audit_repository.create(job_id=job_id, event_type="job_canceled", payload={"job_id": job_id})
            raise
        except AppError as exc:
            await self._job_repository.mark_failed(job_id, {"code": exc.code, "message": exc.message, "details": exc.details})
            await self._redis_store.set_job_status(job_id, "failed", "failed")
            await self._redis_store.publish_event(job_id, "error", {"code": exc.code, "message": exc.message})
            await self._audit_repository.create(
                job_id=job_id,
                event_type="job_failed",
                payload={"job_id": job_id, "code": exc.code, "message": exc.message, "details": exc.details},
            )
        except Exception as exc:
            logger.exception("job_failed", job_id=job_id)
            await self._job_repository.mark_failed(job_id, {"code": "INTERNAL_UNKNOWN_ERROR", "message": str(exc)})
            await self._redis_store.set_job_status(job_id, "failed", "failed")
            await self._redis_store.publish_event(job_id, "error", {"code": "INTERNAL_UNKNOWN_ERROR", "message": "Job failed"})
            await self._audit_repository.create(
                job_id=job_id,
                event_type="job_failed",
                payload={"job_id": job_id, "code": "INTERNAL_UNKNOWN_ERROR", "message": str(exc)},
            )
        finally:
            self._tasks.pop(job_id, None)

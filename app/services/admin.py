import hashlib
import secrets
from dataclasses import asdict, dataclass
from datetime import timedelta
from typing import Any

from app.core.errors import AppError
from app.core.utils import utcnow
from app.storage.models.apps import AppCredential
from app.storage.models.audit_logs import AuditLog
from app.storage.models.jobs import Job
from app.storage.models.models import ManagedModel
from app.storage.models.usage_records import UsageRecord
from app.storage.repositories.apps import AppRepository
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.jobs import JobRepository
from app.storage.repositories.models import ModelRepository
from app.storage.repositories.usage_records import UsageRecordRepository


@dataclass(slots=True)
class DashboardSummary:
    request_count: int
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    estimated_cost: float
    estimated_cost_today: float
    estimated_cost_all_time: float
    daily_costs: list[dict[str, Any]]
    running_jobs: int
    total_jobs: int
    total_apps: int
    top_apps: list[dict[str, Any]]
    top_models: list[dict[str, Any]]


class AdminService:
    def __init__(
        self,
        app_repository: AppRepository,
        audit_repository: AuditLogRepository,
        job_repository: JobRepository,
        model_repository: ModelRepository,
        usage_repository: UsageRecordRepository,
    ) -> None:
        self._app_repository = app_repository
        self._audit_repository = audit_repository
        self._job_repository = job_repository
        self._model_repository = model_repository
        self._usage_repository = usage_repository

    def _resolve_since(self, since_hours: int | None) -> Any:
        if since_hours is None:
            return None
        return utcnow() - timedelta(hours=since_hours)

    def _generate_api_key(self) -> str:
        # API keys are only shown once and persisted as a hash.
        return f"bwk_{secrets.token_urlsafe(24)}"

    async def get_dashboard(self, *, since_hours: int | None = None, query: str | None = None) -> dict[str, Any]:
        since = self._resolve_since(since_hours)
        usage = await self._usage_repository.summary_all(since=since, query=query)
        usage_today = await self._usage_repository.daily_costs(days=1, query=query)
        usage_all_time = await self._usage_repository.summary_all(query=query)
        daily_costs = await self._usage_repository.daily_costs(days=14, query=query)
        jobs, _ = await self._job_repository.list_recent(limit=500, since=since, query=query)
        apps, _ = await self._app_repository.list_apps(query=query, page=1, page_size=500)
        top_apps = await self._usage_repository.top_apps(limit=5, since=since, query=query)
        top_models = await self._usage_repository.top_models(limit=5, since=since, query=query)
        running_jobs = sum(1 for job in jobs if job.status == "running")
        summary = DashboardSummary(
            request_count=usage["request_count"],
            prompt_tokens=usage["prompt_tokens"],
            completion_tokens=usage["completion_tokens"],
            total_tokens=usage["total_tokens"],
            estimated_cost=usage["estimated_cost"],
            estimated_cost_today=usage_today[0]["estimated_cost"] if usage_today else 0.0,
            estimated_cost_all_time=usage_all_time["estimated_cost"],
            daily_costs=daily_costs,
            running_jobs=running_jobs,
            total_jobs=len(jobs),
            total_apps=len(apps),
            top_apps=top_apps,
            top_models=top_models,
        )
        return asdict(summary)

    async def list_jobs(
        self,
        *,
        page: int = 1,
        page_size: int = 100,
        since_hours: int | None = None,
        status: str | None = None,
        app_id: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
    ) -> dict[str, Any]:
        jobs, total = await self._job_repository.list_recent(
            limit=page_size,
            page=page,
            page_size=page_size,
            since=self._resolve_since(since_hours),
            status=status,
            app_id=app_id,
            endpoint_type=endpoint_type,
            query=query,
        )
        return {
            "items": [self._serialize_job(job) for job in jobs],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def list_apps(
        self,
        *,
        query: str | None = None,
        enabled: bool | None = None,
        since_hours: int | None = None,
        page: int = 1,
        page_size: int = 100,
    ) -> dict[str, Any]:
        apps, total = await self._app_repository.list_apps(
            query=query,
            enabled=enabled,
            page=page,
            page_size=page_size,
        )
        latest_usage_by_app = await self._usage_repository.latest_usage_by_apps([app.app_id for app in apps])
        usage_by_app = {
            item["app_id"]: item
            for item in await self._usage_repository.top_apps(limit=500, since=self._resolve_since(since_hours), query=query)
        }
        return {
            "items": [
                self._serialize_app(
                    app,
                    usage_by_app.get(app.app_id),
                    latest_usage_by_app.get(app.app_id),
                )
                for app in apps
            ],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def list_logs(
        self,
        *,
        page: int = 1,
        page_size: int = 100,
        since_hours: int | None = None,
        event_type: str | None = None,
        query: str | None = None,
    ) -> dict[str, Any]:
        logs, total = await self._audit_repository.list_recent(
            limit=page_size,
            page=page,
            page_size=page_size,
            since=self._resolve_since(since_hours),
            event_type=event_type,
            query=query,
        )
        return {
            "items": [self._serialize_log(log) for log in logs],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def list_requests(
        self,
        *,
        page: int = 1,
        page_size: int = 100,
        since_hours: int | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
        status_class: str | None = None,
        status_family: str | None = None,
    ) -> dict[str, Any]:
        logs, _ = await self._audit_repository.list_recent(
            limit=page_size * 20,
            page=1,
            page_size=page_size * 20,
            since=self._resolve_since(since_hours),
            query=query,
        )
        records: list[dict[str, Any]] = []
        for log in logs:
            if log.event_type not in {"proxy_request_completed", "proxy_stream_completed"}:
                continue
            payload = log.payload or {}
            current_endpoint_type = payload.get("endpoint_type")
            status_code = payload.get("status_code")
            request_id = payload.get("request_id")
            current_app_id = payload.get("app_id")
            current_model = payload.get("model") or (payload.get("usage") or {}).get("model")
            if app_id and current_app_id != app_id:
                continue
            if model and current_model != model:
                continue
            if endpoint_type and current_endpoint_type != endpoint_type:
                continue
            if status_class == "success" and (status_code is None or status_code >= 400):
                continue
            if status_class == "error" and (status_code is None or status_code < 400):
                continue
            if status_family == "2xx" and (status_code is None or status_code < 200 or status_code >= 300):
                continue
            if status_family == "4xx" and (status_code is None or status_code < 400 or status_code >= 500):
                continue
            if status_family == "5xx" and (status_code is None or status_code < 500 or status_code >= 600):
                continue
            if query:
                haystack = " ".join(
                    [
                        str(request_id or ""),
                        str(payload.get("app_id") or ""),
                        str(current_endpoint_type or ""),
                        str(current_model or ""),
                    ]
                ).lower()
                if query.strip().lower() not in haystack:
                    continue
            records.append(
                {
                    "id": request_id,
                    "type": log.event_type,
                    "created_at": log.created_at.isoformat(),
                    "app_id": current_app_id,
                    "endpoint_type": current_endpoint_type,
                    "status_code": status_code,
                    "model": current_model,
                    "latency_ms": payload.get("latency_ms"),
                    "usage": payload.get("usage"),
                    "request_payload": payload.get("request_payload"),
                    "response_payload": payload.get("response_payload"),
                }
            )
        total = len(records)
        start = (page - 1) * page_size
        end = start + page_size
        return {
            "items": records[start:end],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def list_usage_records(
        self,
        *,
        page: int = 1,
        page_size: int = 100,
        since_hours: int | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
    ) -> dict[str, Any]:
        records, total = await self._usage_repository.list_recent(
            limit=page_size,
            page=page,
            page_size=page_size,
            since=self._resolve_since(since_hours),
            app_id=app_id,
            model=model,
            endpoint_type=endpoint_type,
            query=query,
        )
        return {
            "items": [self._serialize_usage(record) for record in records],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def get_usage_summary(
        self,
        *,
        since_hours: int | None = None,
        app_id: str | None = None,
        model: str | None = None,
        endpoint_type: str | None = None,
        query: str | None = None,
    ) -> dict[str, Any]:
        since = self._resolve_since(since_hours)
        usage = await self._usage_repository.summary_all(
            since=since,
            app_id=app_id,
            model=model,
            endpoint_type=endpoint_type,
            query=query,
        )
        usage["top_apps"] = await self._usage_repository.top_apps(limit=10, since=since, query=query)
        usage["top_models"] = await self._usage_repository.top_models(limit=10, since=since, app_id=app_id, query=query)
        return usage

    async def list_managed_models(
        self,
        *,
        page: int = 1,
        page_size: int = 20,
        query: str | None = None,
        enabled: bool | None = None,
        free_only: bool = False,
        sort_by: str = "relevance",
    ) -> dict[str, Any]:
        items, total = await self._model_repository.list_models(
            page=page,
            page_size=page_size,
            query=query,
            enabled=enabled,
            free_only=free_only,
            sort_by=sort_by,
        )
        return {
            "items": [self._serialize_model(item) for item in items],
            "pagination": self._pagination(page=page, page_size=page_size, total=total),
        }

    async def create_app(self, *, app_id: str, app_name: str, tenant_id: str | None) -> dict[str, Any]:
        existing = await self._app_repository.get_active_app_by_id(app_id)
        if existing is not None:
            raise AppError("APP_ALREADY_EXISTS", "Application already exists", {"app_id": app_id})
        api_key = self._generate_api_key()
        app = await self._app_repository.create_app(
            app_id=app_id,
            app_name=app_name,
            api_key_hash=hashlib.sha256(api_key.encode("utf-8")).hexdigest(),
            tenant_id=tenant_id,
            is_enabled=True,
        )
        await self._audit_repository.create(
            job_id=None,
            event_type="admin_app_created",
            payload={"app_id": app.app_id, "tenant_id": app.tenant_id},
        )
        return {
            **self._serialize_app(app, None, None),
            "api_key": api_key,
        }

    async def set_app_enabled(self, *, app_id: str, is_enabled: bool) -> dict[str, Any]:
        app = await self._app_repository.set_enabled(app_id, is_enabled)
        if app is None:
            raise AppError("APP_NOT_FOUND", "Application not found", {"app_id": app_id})
        await self._audit_repository.create(
            job_id=None,
            event_type="admin_app_state_changed",
            payload={"app_id": app.app_id, "is_enabled": is_enabled},
        )
        usage = await self._usage_repository.summary_for_app(app.app_id)
        return self._serialize_app(app, usage, None)

    def _serialize_job(self, job: Job) -> dict[str, Any]:
        return {
            "job_id": job.job_id,
            "app_id": job.app_id,
            "tenant_id": job.tenant_id,
            "endpoint_type": job.endpoint_type,
            "status": job.status,
            "request_payload": job.request_payload,
            "response_payload": job.response_payload,
            "error_payload": job.error_payload,
            "usage_payload": job.usage_payload,
            "cost_estimate": float(job.cost_estimate) if job.cost_estimate is not None else None,
            "created_at": job.created_at.isoformat() if job.created_at else None,
            "started_at": job.started_at.isoformat() if job.started_at else None,
            "finished_at": job.finished_at.isoformat() if job.finished_at else None,
        }

    def _serialize_model(self, item: ManagedModel) -> dict[str, Any]:
        return {
            "id": item.model_id,
            "name": item.name,
            "provider": item.provider,
            "description": item.description,
            "pricing": {
                "prompt": str(item.input_price) if item.input_price is not None else None,
                "completion": str(item.output_price) if item.output_price is not None else None,
            },
            "context_length": item.context_length,
            "architecture": item.architecture,
            "supported_parameters": item.supported_parameters,
            "supported_endpoints": item.supported_endpoints,
            "supports_streaming": item.supports_streaming,
            "supports_tools": item.supports_tools,
            "supports_web_search": item.supports_web_search,
            "is_enabled": item.is_enabled,
            "synced_at": item.synced_at.isoformat() if item.synced_at else None,
            "created_at": item.created_at.isoformat() if item.created_at else None,
            "updated_at": item.updated_at.isoformat() if item.updated_at else None,
        }

    def _serialize_app(self, app: AppCredential, usage: dict[str, Any] | None, last_used_at: Any) -> dict[str, Any]:
        return {
            "app_id": app.app_id,
            "app_name": app.app_name,
            "tenant_id": app.tenant_id,
            "is_enabled": app.is_enabled,
            "created_at": app.created_at.isoformat() if app.created_at else None,
            "last_used_at": last_used_at.isoformat() if last_used_at else None,
            "request_count": usage["request_count"] if usage else 0,
            "total_tokens": usage["total_tokens"] if usage else 0,
            "estimated_cost": usage["estimated_cost"] if usage else 0.0,
        }

    def _serialize_log(self, log: AuditLog) -> dict[str, Any]:
        return {
            "id": log.id,
            "job_id": log.job_id,
            "event_type": log.event_type,
            "payload": log.payload,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }

    def _serialize_usage(self, record: UsageRecord) -> dict[str, Any]:
        return {
            "id": record.id,
            "job_id": record.job_id,
            "app_id": record.app_id,
            "endpoint_type": record.endpoint_type,
            "model": record.model,
            "prompt_tokens": record.prompt_tokens,
            "completion_tokens": record.completion_tokens,
            "total_tokens": record.total_tokens,
            "estimated_cost": float(record.estimated_cost),
            "raw_usage": record.raw_usage,
            "created_at": record.created_at.isoformat() if record.created_at else None,
        }

    def _pagination(self, *, page: int, page_size: int, total: int) -> dict[str, int]:
        total_pages = (total + page_size - 1) // page_size if page_size else 0
        return {
            "page": page,
            "page_size": page_size,
            "total": total,
            "total_pages": total_pages,
        }

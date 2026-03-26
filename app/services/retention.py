import asyncio
from dataclasses import dataclass
from datetime import timedelta
from typing import Any

from app.core.config import Settings
from app.core.logging import get_logger
from app.core.utils import utcnow
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.jobs import JobRepository
from app.storage.repositories.usage_records import UsageRecordRepository

logger = get_logger(__name__)


@dataclass(slots=True)
class RetentionSummary:
    audit_logs_deleted: int
    jobs_deleted: int
    usage_records_deleted: int

    def as_dict(self) -> dict[str, int]:
        return {
            "audit_logs_deleted": self.audit_logs_deleted,
            "jobs_deleted": self.jobs_deleted,
            "usage_records_deleted": self.usage_records_deleted,
        }


class RetentionService:
    def __init__(
        self,
        settings: Settings,
        audit_repository: AuditLogRepository,
        job_repository: JobRepository,
        usage_repository: UsageRecordRepository,
    ) -> None:
        self._settings = settings
        self._audit_repository = audit_repository
        self._job_repository = job_repository
        self._usage_repository = usage_repository
        self._task: asyncio.Task[Any] | None = None

    def config_payload(self) -> dict[str, Any]:
        return {
            "enabled": self._settings.retention_cleanup_enabled,
            "interval_hours": self._settings.retention_cleanup_interval_hours,
            "audit_log_days": self._settings.retention_audit_log_days,
            "job_days": self._settings.retention_job_days,
            "usage_days": self._settings.retention_usage_days,
        }

    async def startup(self) -> None:
        if not self._settings.retention_cleanup_enabled:
            return
        self._task = asyncio.create_task(self._loop(), name="retention-cleanup")

    async def shutdown(self) -> None:
        if self._task is None:
            return
        self._task.cancel()
        try:
            await self._task
        except asyncio.CancelledError:
            pass

    async def run_once(self) -> dict[str, Any]:
        now = utcnow()
        audit_before = now - timedelta(days=self._settings.retention_audit_log_days)
        jobs_before = now - timedelta(days=self._settings.retention_job_days)
        usage_before = now - timedelta(days=self._settings.retention_usage_days)
        summary = RetentionSummary(
            audit_logs_deleted=await self._audit_repository.delete_older_than(audit_before),
            jobs_deleted=await self._job_repository.delete_older_than(jobs_before),
            usage_records_deleted=await self._usage_repository.delete_older_than(usage_before),
        )
        payload = {
            **summary.as_dict(),
            "ran_at": now.isoformat(),
        }
        logger.info("retention_cleanup_completed", **payload)
        return payload

    async def _loop(self) -> None:
        interval_seconds = self._settings.retention_cleanup_interval_hours * 3600
        while True:
            try:
                await self.run_once()
            except Exception:
                logger.exception("retention_cleanup_failed")
            await asyncio.sleep(interval_seconds)

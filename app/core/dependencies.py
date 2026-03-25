from dataclasses import dataclass

from fastapi import Request

from app.adapters.openrouter.client import OpenRouterClient
from app.core.config import Settings
from app.services.auth import AuthService
from app.services.costs import CostService
from app.services.jobs import JobService
from app.services.proxy import ProxyService
from app.services.usage import UsageService
from app.storage.db import create_engine_and_sessionmaker
from app.storage.redis import RedisStore
from app.storage.repositories.apps import AppRepository
from app.storage.repositories.audit_logs import AuditLogRepository
from app.storage.repositories.jobs import JobRepository
from app.storage.repositories.usage_records import UsageRecordRepository


@dataclass(slots=True)
class Container:
    settings: Settings
    db_engine: any
    sessionmaker: any
    redis: RedisStore
    openrouter: OpenRouterClient
    auth_service: AuthService
    cost_service: CostService
    proxy_service: ProxyService
    job_service: JobService
    usage_service: UsageService

    async def startup(self) -> None:
        await self.redis.connect()
        await self.openrouter.startup()

    async def shutdown(self) -> None:
        await self.job_service.shutdown()
        await self.openrouter.shutdown()
        await self.redis.close()
        await self.db_engine.dispose()


_container: Container | None = None


def build_container(settings: Settings) -> Container:
    engine, sessionmaker = create_engine_and_sessionmaker(settings.database_url)
    redis = RedisStore(settings.redis_url, settings.job_result_ttl_seconds)
    openrouter = OpenRouterClient(settings)
    app_repo = AppRepository(sessionmaker)
    audit_repo = AuditLogRepository(sessionmaker)
    usage_repo = UsageRecordRepository(sessionmaker)
    job_repo = JobRepository(sessionmaker)
    cost_service = CostService()
    auth_service = AuthService(app_repo)
    proxy_service = ProxyService(
        settings=settings,
        openrouter_client=openrouter,
        usage_repository=usage_repo,
        audit_repository=audit_repo,
        cost_service=cost_service,
    )
    usage_service = UsageService(usage_repo)
    job_service = JobService(
        settings=settings,
        job_repository=job_repo,
        usage_repository=usage_repo,
        audit_repository=audit_repo,
        redis_store=redis,
        openrouter_client=openrouter,
        cost_service=cost_service,
    )
    return Container(
        settings=settings,
        db_engine=engine,
        sessionmaker=sessionmaker,
        redis=redis,
        openrouter=openrouter,
        auth_service=auth_service,
        cost_service=cost_service,
        proxy_service=proxy_service,
        job_service=job_service,
        usage_service=usage_service,
    )


def set_container(container: Container) -> None:
    global _container
    _container = container


def get_container() -> Container:
    if _container is None:
        raise RuntimeError("Container is not initialized")
    return _container


def get_auth_service() -> AuthService:
    return get_container().auth_service


def get_job_service() -> JobService:
    return get_container().job_service


def get_openrouter_client() -> OpenRouterClient:
    return get_container().openrouter


def get_proxy_service() -> ProxyService:
    return get_container().proxy_service


def get_settings_dependency() -> Settings:
    return get_container().settings


def get_redis_store() -> RedisStore:
    return get_container().redis


def get_usage_service() -> UsageService:
    return get_container().usage_service


def get_sessionmaker():
    return get_container().sessionmaker


def get_request_id(request: Request) -> str:
    return request.state.request_id

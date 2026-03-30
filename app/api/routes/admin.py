from fastapi import APIRouter, Depends, Query, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

from app.core.dependencies import get_admin_service, get_auth_service, get_model_catalog_service, get_retention_service
from app.services.admin import AdminService
from app.services.auth import AuthService
from app.services.models import ModelCatalogService
from app.services.retention import RetentionService

router = APIRouter(tags=["admin"])


class CreateAppRequest(BaseModel):
    app_id: str = Field(min_length=3, max_length=128)
    app_name: str = Field(min_length=1, max_length=255)
    tenant_id: str | None = Field(default=None, max_length=128)


class UpdateAppRequest(BaseModel):
    is_enabled: bool


class UpdateModelRequest(BaseModel):
    is_enabled: bool


def _authenticate_admin(request: Request, auth_service: AuthService) -> None:
    auth_service.authenticate_admin(request)


@router.get("/v1/admin/dashboard")
async def admin_dashboard(
    request: Request,
    since_hours: int | None = Query(default=24, ge=1, le=24 * 365),
    query: str | None = Query(default=None, max_length=255),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(await admin_service.get_dashboard(since_hours=since_hours, query=query))


@router.get("/v1/admin/jobs")
async def admin_jobs(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    since_hours: int | None = Query(default=24, ge=1, le=24 * 365),
    status: str | None = Query(default=None, max_length=32),
    app_id: str | None = Query(default=None, max_length=128),
    endpoint_type: str | None = Query(default=None, max_length=64),
    query: str | None = Query(default=None, max_length=255),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.list_jobs(
            page=page,
            page_size=page_size,
            since_hours=since_hours,
            status=status,
            app_id=app_id,
            endpoint_type=endpoint_type,
            query=query,
        )
    )


@router.get("/v1/admin/requests")
async def admin_requests(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    since_hours: int | None = Query(default=24, ge=1, le=24 * 365),
    app_id: str | None = Query(default=None, max_length=128),
    model: str | None = Query(default=None, max_length=255),
    endpoint_type: str | None = Query(default=None, max_length=64),
    status_class: str | None = Query(default=None, pattern="^(success|error)$"),
    status_family: str | None = Query(default=None, pattern="^(2xx|4xx|5xx)$"),
    query: str | None = Query(default=None, max_length=255),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.list_requests(
            page=page,
            page_size=page_size,
            since_hours=since_hours,
            app_id=app_id,
            model=model,
            endpoint_type=endpoint_type,
            status_class=status_class,
            status_family=status_family,
            query=query,
        )
    )


@router.get("/v1/admin/logs")
async def admin_logs(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    since_hours: int | None = Query(default=24, ge=1, le=24 * 365),
    event_type: str | None = Query(default=None, max_length=128),
    query: str | None = Query(default=None, max_length=255),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.list_logs(
            page=page,
            page_size=page_size,
            since_hours=since_hours,
            event_type=event_type,
            query=query,
        )
    )


@router.get("/v1/admin/apps")
async def admin_apps(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    query: str | None = Query(default=None, max_length=255),
    enabled: bool | None = Query(default=None),
    since_hours: int | None = Query(default=24 * 365, ge=1, le=24 * 365),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.list_apps(
            page=page,
            page_size=page_size,
            query=query,
            enabled=enabled,
            since_hours=since_hours,
        )
    )


@router.post("/v1/admin/apps")
async def admin_create_app(
    request: Request,
    body: CreateAppRequest,
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.create_app(
            app_id=body.app_id,
            app_name=body.app_name,
            tenant_id=body.tenant_id,
        )
    )


@router.patch("/v1/admin/apps/{app_id}")
async def admin_update_app(
    request: Request,
    app_id: str,
    body: UpdateAppRequest,
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(await admin_service.set_app_enabled(app_id=app_id, is_enabled=body.is_enabled))


@router.get("/v1/admin/usage")
async def admin_usage(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    since_hours: int | None = Query(default=24, ge=1, le=24 * 365),
    app_id: str | None = Query(default=None, max_length=128),
    model: str | None = Query(default=None, max_length=255),
    endpoint_type: str | None = Query(default=None, max_length=64),
    query: str | None = Query(default=None, max_length=255),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        {
            "summary": await admin_service.get_usage_summary(
                since_hours=since_hours,
                app_id=app_id,
                model=model,
                endpoint_type=endpoint_type,
                query=query,
            ),
            **await admin_service.list_usage_records(
                page=page,
                page_size=page_size,
                since_hours=since_hours,
                app_id=app_id,
                model=model,
                endpoint_type=endpoint_type,
                query=query,
            ),
        }
    )


@router.get("/v1/admin/models")
async def admin_models(
    request: Request,
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=25, ge=1, le=200),
    query: str | None = Query(default=None, max_length=255),
    enabled: bool | None = Query(default=None),
    free_only: bool = Query(default=False),
    sort_by: str = Query(default="relevance", pattern="^(relevance|price_asc|price_desc|context_desc|name_asc)$"),
    auth_service: AuthService = Depends(get_auth_service),
    admin_service: AdminService = Depends(get_admin_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(
        await admin_service.list_managed_models(
            page=page,
            page_size=page_size,
            query=query,
            enabled=enabled,
            free_only=free_only,
            sort_by=sort_by,
        )
    )


@router.post("/v1/admin/models/sync")
async def admin_sync_models(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    model_catalog_service: ModelCatalogService = Depends(get_model_catalog_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(await model_catalog_service.sync_from_openrouter())


@router.patch("/v1/admin/models/{model_id:path}")
async def admin_update_model(
    request: Request,
    model_id: str,
    body: UpdateModelRequest,
    auth_service: AuthService = Depends(get_auth_service),
    model_catalog_service: ModelCatalogService = Depends(get_model_catalog_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(await model_catalog_service.set_enabled(model_id=model_id, is_enabled=body.is_enabled))


@router.get("/v1/admin/retention")
async def admin_retention_config(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    retention_service: RetentionService = Depends(get_retention_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(retention_service.config_payload())


@router.post("/v1/admin/retention/run")
async def admin_run_retention(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    retention_service: RetentionService = Depends(get_retention_service),
):
    _authenticate_admin(request, auth_service)
    return JSONResponse(await retention_service.run_once())

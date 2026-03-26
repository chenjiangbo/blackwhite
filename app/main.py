from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.api.routes.admin import router as admin_router
from app.api.routes.health import router as health_router
from app.api.routes.jobs import router as jobs_router
from app.api.routes.proxy import router as proxy_router
from app.api.routes.usage import router as usage_router
from app.core.config import get_settings
from app.core.dependencies import build_container, set_container
from app.core.errors import AppError, error_response_payload
from app.core.logging import configure_logging
from app.core.utils import new_request_id


class RequestContextMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        request.state.request_id = new_request_id()
        response = await call_next(request)
        response.headers["X-Request-Id"] = request.state.request_id
        return response


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    configure_logging(settings.log_level)
    container = build_container(settings)
    set_container(container)
    await container.startup()
    try:
        yield
    finally:
        await container.shutdown()


app = FastAPI(title="BlackWhite AI Gateway", lifespan=lifespan)
app.add_middleware(RequestContextMiddleware)
app.include_router(health_router)
app.include_router(admin_router)
app.include_router(proxy_router)
app.include_router(jobs_router)
app.include_router(usage_router)


@app.exception_handler(AppError)
async def handle_app_error(request, exc: AppError):
    return JSONResponse(
        content=error_response_payload(exc, request.state.request_id),
        status_code=exc.spec.http_status,
    )


@app.exception_handler(RequestValidationError)
async def handle_validation_error(request, exc: RequestValidationError):
    error = AppError("REQ_SCHEMA_VALIDATION_FAILED", "Request validation failed", {"errors": exc.errors()})
    return JSONResponse(
        content=error_response_payload(error, request.state.request_id),
        status_code=error.spec.http_status,
    )

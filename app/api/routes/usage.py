from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse

from app.core.dependencies import get_auth_service, get_usage_service
from app.services.auth import AuthService
from app.services.usage import UsageService

router = APIRouter(tags=["usage"])


@router.get("/v1/usage")
async def usage_summary(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    usage_service: UsageService = Depends(get_usage_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    summary = await usage_service.get_summary(auth_context.app_id)
    return JSONResponse(summary)

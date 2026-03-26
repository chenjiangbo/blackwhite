from fastapi import APIRouter, Depends, Request, Response
from fastapi.responses import JSONResponse, StreamingResponse

from app.api.request_parsing import parse_json_body
from app.core.dependencies import get_auth_service, get_model_catalog_service, get_openrouter_client, get_proxy_service
from app.services.auth import AuthService
from app.services.models import ModelCatalogService
from app.services.proxy import ProxyService

router = APIRouter(tags=["proxy"])


async def _proxy(
    request: Request,
    upstream_path: str,
    endpoint_type: str,
    auth_service: AuthService,
    proxy_service: ProxyService,
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    request_payload = await parse_json_body(request)
    upstream_headers = dict(request.headers)

    stream_requested = bool(request_payload.get("stream") is True)
    if stream_requested:
        upstream_stream, stream_iter = await proxy_service.stream(
            auth_context=auth_context,
            request_id=request.state.request_id,
            endpoint_type=endpoint_type,
            path=upstream_path,
            payload=request_payload,
            forwarded_headers=upstream_headers,
        )

        async def event_stream():
            async for chunk in stream_iter:
                yield chunk

        return StreamingResponse(
            event_stream(),
            status_code=upstream_stream.status_code,
            media_type=upstream_stream.headers.get("content-type", "text/event-stream"),
        )

    proxy_result = await proxy_service.forward_json(
        auth_context=auth_context,
        request_id=request.state.request_id,
        endpoint_type=endpoint_type,
        path=upstream_path,
        payload=request_payload,
        forwarded_headers=upstream_headers,
    )
    return Response(
        content=proxy_result.content,
        status_code=proxy_result.status_code,
        media_type=proxy_result.headers.get("content-type", "application/json"),
    )


@router.post("/proxy/openrouter/chat/completions")
async def proxy_chat_completions(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    proxy_service: ProxyService = Depends(get_proxy_service),
):
    return await _proxy(request, "/chat/completions", "chat_completions", auth_service, proxy_service)


@router.post("/proxy/openrouter/responses")
async def proxy_responses(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    proxy_service: ProxyService = Depends(get_proxy_service),
):
    return await _proxy(request, "/responses", "responses", auth_service, proxy_service)


@router.get("/proxy/openrouter/models")
async def proxy_models(request: Request, auth_service: AuthService = Depends(get_auth_service)):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    client = get_openrouter_client()
    upstream_response = await client.get("/models")
    return JSONResponse(
        content=upstream_response,
        headers={"X-Request-Id": request.state.request_id},
    )


@router.get("/v1/models")
async def list_gateway_models(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    model_catalog_service: ModelCatalogService = Depends(get_model_catalog_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    return JSONResponse(await model_catalog_service.list_enabled_for_apps(), headers={"X-Request-Id": request.state.request_id})

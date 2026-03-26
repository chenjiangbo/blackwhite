from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse, StreamingResponse

from app.api.request_parsing import parse_json_body
from app.core.dependencies import get_auth_service, get_job_service
from app.services.auth import AuthService
from app.services.jobs import JobService

router = APIRouter(tags=["jobs"])


@router.post("/jobs/openrouter/chat/completions")
async def create_chat_job(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    payload = await parse_json_body(request)
    job = await job_service.create_job(auth_context, request.state.request_id, "chat_completions", payload)
    return JSONResponse({"job_id": job.job_id, "status": job.status, "result_url": f"/jobs/{job.job_id}/result"})


@router.post("/jobs/openrouter/responses")
async def create_responses_job(
    request: Request,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    payload = await parse_json_body(request)
    job = await job_service.create_job(auth_context, request.state.request_id, "responses", payload)
    return JSONResponse({"job_id": job.job_id, "status": job.status, "result_url": f"/jobs/{job.job_id}/result"})


@router.get("/jobs/{job_id}")
async def get_job(
    request: Request,
    job_id: str,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    job = await job_service.get_job_for_app(job_id, auth_context.app_id)
    return JSONResponse(job.to_public_dict())


@router.get("/jobs/{job_id}/result")
async def get_job_result(
    request: Request,
    job_id: str,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    result = await job_service.get_result(job_id, auth_context.app_id)
    return JSONResponse(result)


@router.get("/jobs/{job_id}/events")
async def stream_job_events(
    request: Request,
    job_id: str,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    await job_service.ensure_job_access(job_id, auth_context.app_id)

    async def event_source():
        async for event in job_service.stream_events(job_id):
            if await request.is_disconnected():
                break
            yield f"event: {event['event']}\ndata: {event['data']}\n\n"

    return StreamingResponse(event_source(), media_type="text/event-stream")


@router.post("/jobs/{job_id}/cancel")
async def cancel_job(
    request: Request,
    job_id: str,
    auth_service: AuthService = Depends(get_auth_service),
    job_service: JobService = Depends(get_job_service),
):
    auth_context = await auth_service.authenticate(request)
    request.state.auth_context = auth_context
    result = await job_service.cancel(job_id, auth_context.app_id)
    return JSONResponse(result)

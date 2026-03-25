import json
from typing import Any

from fastapi import Request

from app.core.errors import AppError


async def parse_json_body(request: Request) -> dict[str, Any]:
    raw_body = await request.body()
    if not raw_body:
        raise AppError("REQ_INVALID_JSON", "Request body is empty")
    try:
        payload = json.loads(raw_body)
    except json.JSONDecodeError as exc:
        raise AppError("REQ_INVALID_JSON", "Request body is not valid JSON") from exc
    if not isinstance(payload, dict):
        raise AppError("REQ_SCHEMA_VALIDATION_FAILED", "Request body must be a JSON object")
    return payload
